-- Run only against a disposable migrated database. Synthetic data is rolled back.
BEGIN;
DO $$
DECLARE
  tenant uuid := gen_random_uuid();
  older_client uuid := gen_random_uuid();
  signed_in_client uuid := gen_random_uuid();
  account uuid := gen_random_uuid();
  result jsonb;
  retry jsonb;
  cart jsonb := '{"service_key":"pacotes","service_label":"Minha viagem (2 itens)","idempotency_key":"test-retry-key:abcde1","details":{"item_1":"Hospedagem","item_2":"Passagem aérea","total_itens":"2"}}'::jsonb;
BEGIN
  INSERT INTO public.clients (id, user_id, name, phone, email, status, created_at)
  VALUES (older_client, tenant, 'Cadastro anterior', '11987654321', 'anterior@example.invalid', 'lead', now() - interval '1 day'),
         (signed_in_client, tenant, 'Conta do portal', '11987654321', 'portal@example.invalid', 'lead', now());
  INSERT INTO public.client_area_accounts (id, agency_id, client_id, email_normalized, password_hash, status, origin, password_set_by)
  VALUES (account, tenant, signed_in_client, 'portal@example.invalid', 'synthetic-no-login', 'active', 'self_signup', 'client_created');

  result := public.submit_authenticated_trip_cart(tenant, account, 'synthetic.example.invalid', cart);
  retry := public.submit_authenticated_trip_cart(tenant, account, 'synthetic.example.invalid', cart);
  IF retry->>'request_id' IS DISTINCT FROM result->>'request_id' OR retry->>'duplicate' IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'Retry must not create a second request';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.agency_site_requests r JOIN public.opportunities o ON o.id = r.opportunity_id
    WHERE r.id = (result->>'request_id')::uuid
      AND r.agency_user_id = tenant AND o.user_id = tenant
      AND r.client_id = signed_in_client AND o.client_id = signed_in_client
      AND r.lead_email = 'portal@example.invalid' AND r.details->>'total_itens' = '2'
  ) THEN RAISE EXCEPTION 'Both records must belong to the portal client, not the shared phone'; END IF;
  IF (SELECT count(*) FROM public.opportunities WHERE user_id = tenant) <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one CRM opportunity';
  END IF;
  IF has_function_privilege('anon', 'public.submit_authenticated_trip_cart(uuid,uuid,text,jsonb)', 'EXECUTE')
    OR has_function_privilege('authenticated', 'public.submit_authenticated_trip_cart(uuid,uuid,text,jsonb)', 'EXECUTE')
  THEN RAISE EXCEPTION 'RPC must not be available from the public API'; END IF;
END;
$$;
ROLLBACK;
