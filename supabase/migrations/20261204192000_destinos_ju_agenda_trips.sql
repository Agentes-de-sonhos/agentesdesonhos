-- Read-only projection for the Destinos com a Ju agency agenda pilot.
-- Do not change trips RLS or grant access to wallet contents or mutations.
CREATE OR REPLACE FUNCTION public.destinos_ju_agenda_trips(p_hostname text, p_year integer)
RETURNS TABLE (
  id uuid,
  client_name text,
  destination text,
  start_date date,
  end_date date
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_hostname text := lower(btrim(p_hostname));
  v_agency uuid;
BEGIN
  IF v_uid IS NULL OR v_hostname IS NULL
     OR v_hostname NOT IN ('destinoscomaju.com.br', 'www.destinoscomaju.com.br')
     OR p_year IS NULL OR p_year NOT BETWEEN 1900 AND 2200 THEN
    RETURN;
  END IF;

  SELECT d.user_id INTO v_agency
  FROM public.agency_public_domains d
  WHERE d.hostname = v_hostname AND d.is_active IS TRUE
    AND d.admin_portal_enabled IS TRUE;

  IF v_agency IS NULL
     OR NOT COALESCE((public.agency_admin_access_check(v_hostname)->>'allowed')::boolean, false)
     OR NOT COALESCE(public.can_team('agenda.view'), false)
     OR (v_uid <> v_agency AND NOT EXISTS (
       SELECT 1 FROM public.agency_membership m
       WHERE m.user_id = v_uid AND m.agency_id = v_agency
     )) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT t.id, t.client_name::text, t.destination::text, t.start_date::date, t.end_date::date
  FROM public.trips t
  WHERE t.start_date >= make_date(p_year, 1, 1)
    AND t.start_date < make_date(p_year + 1, 1, 1)
    AND (t.user_id = v_agency OR EXISTS (
      SELECT 1 FROM public.agency_membership m
      WHERE m.user_id = t.user_id AND m.agency_id = v_agency
    ))
  ORDER BY t.start_date, t.id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.destinos_ju_agenda_trips(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.destinos_ju_agenda_trips(text, integer) TO authenticated;
