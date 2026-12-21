-- Atomic submission for a verified Client Area account. This entry point is
-- private to the service role; anonymous requests retain the original RPC.
CREATE OR REPLACE FUNCTION public.submit_authenticated_trip_cart(
  p_agency_id uuid, p_account_id uuid, p_hostname text, p_payload jsonb
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_client record;
  v_stage record;
  v_req uuid;
  v_opp uuid;
  v_dest text := NULLIF(left(p_payload->>'destination', 300), '');
  v_key text;
BEGIN
  SELECT c.id, c.name, c.phone, a.email_normalized AS email INTO v_client
  FROM public.client_area_accounts a
  JOIN public.clients c ON c.id = a.client_id AND c.user_id = a.agency_id
  WHERE a.id = p_account_id AND a.agency_id = p_agency_id AND a.status = 'active';

  IF NOT FOUND THEN RAISE EXCEPTION 'Client account unavailable'; END IF;
  IF (p_payload->>'idempotency_key') IS NULL
     OR (p_payload->>'idempotency_key') !~ '^[a-zA-Z0-9-]{8,80}:[a-zA-Z0-9]{5,20}$'
     OR (p_payload->>'service_key') IS DISTINCT FROM 'pacotes' THEN
    RAISE EXCEPTION 'Invalid cart payload';
  END IF;

  -- Refresh/timeout retries are scoped to this account rather than to a phone
  -- number, which can legitimately be shared by different CRM records.
  v_key := 'cart:' || p_account_id::text || ':' || (p_payload->>'idempotency_key');
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_key, 0));
  SELECT id INTO v_req FROM public.agency_site_requests
  WHERE agency_user_id = p_agency_id AND client_id = v_client.id AND idempotency_key = v_key
  LIMIT 1;
  IF FOUND THEN RETURN jsonb_build_object('request_id', v_req, 'duplicate', true); END IF;

  SELECT id, legacy_key INTO v_stage FROM public.pipeline_stages
  WHERE user_id = p_agency_id ORDER BY position ASC LIMIT 1;

  INSERT INTO public.opportunities (user_id, client_id, destination, passengers_count,
    estimated_value, stage, stage_id, notes)
  VALUES (p_agency_id, v_client.id, COALESCE(v_dest, 'A definir'), 1, 0,
    COALESCE(v_stage.legacy_key, 'new_contact'), v_stage.id,
    'Criada automaticamente a partir de lead recebido.')
  RETURNING id INTO v_opp;

  INSERT INTO public.agency_site_requests (
    agency_user_id, hostname, client_id, opportunity_id, service_key, service_label,
    lead_name, lead_phone, lead_email, preferred_channel, destination, summary, details,
    notes, consent_at, consent_version, idempotency_key
  ) VALUES (
    p_agency_id, lower(trim(p_hostname)), v_client.id, v_opp, 'pacotes',
    left(p_payload->>'service_label', 120), left(COALESCE(NULLIF(trim(v_client.name), ''), 'Cliente'), 200),
    NULLIF(trim(v_client.phone), ''), left(v_client.email, 200),
    CASE WHEN NULLIF(trim(v_client.phone), '') IS NULL THEN 'E-mail' ELSE 'WhatsApp' END,
    v_dest, left(p_payload->>'summary', 2000), p_payload->'details',
    NULLIF(left(p_payload->>'notes', 2000), ''), now(), 'v1', v_key
  ) RETURNING id INTO v_req;

  PERFORM public.apply_agency_request_to_opportunity(v_req, v_opp);
  UPDATE public.clients SET last_interaction_at = now(), updated_at = now()
    WHERE id = v_client.id AND user_id = p_agency_id;
  RETURN jsonb_build_object('request_id', v_req, 'duplicate', false);
END;
$$;

REVOKE ALL ON FUNCTION public.submit_authenticated_trip_cart(uuid, uuid, text, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_authenticated_trip_cart(uuid, uuid, text, jsonb)
  TO service_role;
