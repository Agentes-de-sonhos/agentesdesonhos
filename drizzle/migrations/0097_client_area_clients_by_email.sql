CREATE OR REPLACE FUNCTION public.client_area_clients_by_email(p_agency uuid, p_email text)
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT c.id
  FROM public.clients c
  WHERE lower(btrim(c.email)) = lower(btrim(p_email))
    AND public.resolve_agency_id_for_user(c.user_id) = p_agency
  LIMIT 5;
$function$;
REVOKE ALL ON FUNCTION public.client_area_clients_by_email(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.client_area_clients_by_email(uuid, text) TO service_role;