ALTER TABLE public.agency_events ADD COLUMN IF NOT EXISTS trip_id uuid NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_agency_events_trip_id ON public.agency_events(trip_id) WHERE trip_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.agency_events_auto_sync_default()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.followup_id IS NOT NULL OR NEW.trip_id IS NOT NULL THEN
    NEW.sync_to_google := true;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_agency_events_auto_sync_default ON public.agency_events;
CREATE TRIGGER trg_agency_events_auto_sync_default
  BEFORE INSERT ON public.agency_events
  FOR EACH ROW EXECUTE FUNCTION public.agency_events_auto_sync_default();

CREATE OR REPLACE FUNCTION public.sync_trip_to_agency_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_title text; v_end date;
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE public.agency_events SET deleted_at = now(), updated_at = now()
     WHERE trip_id = OLD.id AND deleted_at IS NULL;
    RETURN OLD;
  END IF;
  IF NEW.start_date IS NULL THEN
    UPDATE public.agency_events SET deleted_at = now(), updated_at = now()
     WHERE trip_id = NEW.id AND deleted_at IS NULL;
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE'
     AND NEW.start_date IS NOT DISTINCT FROM OLD.start_date
     AND NEW.end_date IS NOT DISTINCT FROM OLD.end_date
     AND NEW.client_name IS NOT DISTINCT FROM OLD.client_name
     AND NEW.destination IS NOT DISTINCT FROM OLD.destination
     AND EXISTS (SELECT 1 FROM public.agency_events WHERE trip_id = NEW.id AND deleted_at IS NULL) THEN
    RETURN NEW;
  END IF;
  v_title := '✈️ Viagem: ' || COALESCE(NULLIF(trim(NEW.client_name), ''), 'Cliente')
             || COALESCE(' — ' || NULLIF(trim(NEW.destination), ''), '');
  v_end := CASE WHEN NEW.end_date IS NOT NULL AND NEW.end_date >= NEW.start_date THEN NEW.end_date ELSE NULL END;
  INSERT INTO public.agency_events
    (user_id, title, description, event_type, event_date, end_date, all_day, color, client_id, opportunity_id, trip_id, sync_to_google)
  VALUES
    (NEW.user_id, v_title, 'Viagem: ' || COALESCE(NEW.destination, ''), 'viagem', NEW.start_date, v_end, true, '#14b8a6',
     NEW.client_id, NEW.opportunity_id, NEW.id, true)
  ON CONFLICT (trip_id) WHERE trip_id IS NOT NULL DO UPDATE
    SET title = EXCLUDED.title, description = EXCLUDED.description,
        event_date = EXCLUDED.event_date, end_date = EXCLUDED.end_date,
        client_id = EXCLUDED.client_id, user_id = EXCLUDED.user_id,
        deleted_at = NULL, updated_at = now();
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_sync_trip_to_agency_event ON public.trips;
CREATE TRIGGER trg_sync_trip_to_agency_event
  AFTER INSERT OR UPDATE OR DELETE ON public.trips
  FOR EACH ROW EXECUTE FUNCTION public.sync_trip_to_agency_event();

-- Backfill: future/recent trips and follow-ups
INSERT INTO public.agency_events
  (user_id, title, description, event_type, event_date, end_date, all_day, color, client_id, opportunity_id, trip_id, sync_to_google)
SELECT t.user_id,
       '✈️ Viagem: ' || COALESCE(NULLIF(trim(t.client_name), ''), 'Cliente') || COALESCE(' — ' || NULLIF(trim(t.destination), ''), ''),
       'Viagem: ' || COALESCE(t.destination, ''), 'viagem', t.start_date,
       CASE WHEN t.end_date >= t.start_date THEN t.end_date END, true, '#14b8a6',
       t.client_id, t.opportunity_id, t.id, true
  FROM public.trips t
 WHERE t.start_date IS NOT NULL AND COALESCE(t.end_date, t.start_date) >= current_date - 30
ON CONFLICT (trip_id) WHERE trip_id IS NOT NULL DO NOTHING;

UPDATE public.agency_events SET sync_to_google = true, updated_at = now()
 WHERE followup_id IS NOT NULL AND deleted_at IS NULL AND sync_to_google = false
   AND event_date >= current_date - 30;