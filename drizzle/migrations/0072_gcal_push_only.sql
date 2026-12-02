ALTER TABLE public.agency_events
  ADD COLUMN IF NOT EXISTS sync_to_google boolean NOT NULL DEFAULT false;

UPDATE public.agency_events e
   SET sync_to_google = true
  FROM public.google_calendar_sync s
 WHERE s.agency_event_id = e.id
   AND s.origin = 'local'
   AND s.deleted_at IS NULL
   AND e.deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS public.google_calendar_app_calendars (
  user_id uuid PRIMARY KEY,
  calendar_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.google_calendar_app_calendars FROM anon, authenticated;
GRANT ALL ON public.google_calendar_app_calendars TO service_role;
ALTER TABLE public.google_calendar_app_calendars ENABLE ROW LEVEL SECURITY;