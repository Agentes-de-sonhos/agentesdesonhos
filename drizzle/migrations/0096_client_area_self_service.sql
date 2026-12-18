-- 1) Códigos de verificação (só service role)
CREATE TABLE public.client_area_email_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id uuid NOT NULL,
  email_normalized text NOT NULL,
  purpose text NOT NULL,
  code_hash text,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  verified_at timestamptz,
  ticket_hash text,
  ticket_expires_at timestamptz,
  consumed_at timestamptz,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT client_area_email_codes_purpose_chk CHECK (purpose IN ('signup', 'recovery'))
);
CREATE INDEX client_area_email_codes_lookup_idx
  ON public.client_area_email_codes (agency_id, email_normalized, purpose, created_at DESC);
REVOKE ALL ON public.client_area_email_codes FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.client_area_email_codes TO service_role;
ALTER TABLE public.client_area_email_codes ENABLE ROW LEVEL SECURITY;

-- 2) Configuração por agência (titular)
CREATE TABLE public.agency_client_area_settings (
  agency_id uuid PRIMARY KEY,
  self_signup_enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.agency_client_area_settings TO authenticated;
GRANT ALL ON public.agency_client_area_settings TO service_role;
ALTER TABLE public.agency_client_area_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Agency owner reads own client area settings"
  ON public.agency_client_area_settings FOR SELECT TO authenticated
  USING (agency_id = (select auth.uid()));
CREATE POLICY "Agency owner creates own client area settings"
  ON public.agency_client_area_settings FOR INSERT TO authenticated
  WITH CHECK (agency_id = (select auth.uid()) AND public.agency_has_client_area((select auth.uid())));
CREATE POLICY "Agency owner updates own client area settings"
  ON public.agency_client_area_settings FOR UPDATE TO authenticated
  USING (agency_id = (select auth.uid()))
  WITH CHECK (agency_id = (select auth.uid()));

-- 3) Origem da conta e da senha
ALTER TABLE public.client_area_accounts
  ADD COLUMN origin text NOT NULL DEFAULT 'agency';
ALTER TABLE public.client_area_accounts
  ADD CONSTRAINT client_area_accounts_origin_chk CHECK (origin IN ('agency', 'self_signup'));
ALTER TABLE public.client_area_accounts DROP CONSTRAINT client_area_accounts_pwd_src_chk;
ALTER TABLE public.client_area_accounts
  ADD CONSTRAINT client_area_accounts_pwd_src_chk CHECK (
    password_set_by IN ('agency_generated', 'agency_defined', 'client_changed', 'client_created', 'client_recovered')
  );

-- 4) Etiqueta "Cadastro pelo site"
ALTER TABLE public.clients ADD COLUMN signup_source text;
ALTER TABLE public.clients
  ADD CONSTRAINT clients_signup_source_chk CHECK (signup_source IS NULL OR signup_source IN ('site'));

-- 5) Contexto do domínio passa a informar se o cadastro próprio está ligado
CREATE OR REPLACE FUNCTION public.client_area_domain_context(_hostname text)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_host text := public.normalize_public_hostname(_hostname);
  v_dom record;
  v_agency uuid;
BEGIN
  IF v_host IS NULL THEN
    RETURN json_build_object('ok', false, 'reason', 'missing_hostname');
  END IF;

  SELECT d.user_id, d.agency_slug, d.hostname, d.is_active
    INTO v_dom
  FROM public.agency_public_domains d
  WHERE d.hostname = v_host
  ORDER BY d.is_active DESC, d.is_primary DESC, d.created_at
  LIMIT 1;

  IF v_dom.user_id IS NULL THEN
    RETURN json_build_object('ok', false, 'reason', 'unknown_hostname', 'hostname', v_host);
  END IF;

  IF NOT COALESCE(v_dom.is_active, false) THEN
    RETURN json_build_object('ok', false, 'reason', 'inactive_domain', 'hostname', v_host);
  END IF;

  v_agency := public.resolve_agency_id_for_user(v_dom.user_id);

  IF NOT public.agency_has_client_area(v_agency) THEN
    RETURN json_build_object('ok', false, 'reason', 'not_eligible', 'hostname', v_host);
  END IF;

  RETURN json_build_object(
    'ok', true,
    'hostname', v_host,
    'agency_id', v_agency,
    'agency_slug', v_dom.agency_slug,
    'agency_name', (SELECT COALESCE(NULLIF(btrim(p.agency_name), ''), p.name)
                      FROM public.profiles p WHERE p.user_id = v_agency),
    'whatsapp', (SELECT p.phone FROM public.profiles p WHERE p.user_id = v_agency),
    'self_signup_enabled', COALESCE((SELECT s.self_signup_enabled
                      FROM public.agency_client_area_settings s WHERE s.agency_id = v_agency), false)
  );
END;
$function$;

-- 6) Cadastro próprio: liga ao cliente existente (mesmo e-mail) ou cria um novo
CREATE OR REPLACE FUNCTION public.client_area_self_signup(
  p_agency uuid, p_email text, p_name text, p_phone text, p_password_hash text, p_allow_create boolean
) RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_email text := lower(btrim(COALESCE(p_email, '')));
  v_name text := left(NULLIF(btrim(COALESCE(p_name, '')), ''), 200);
  v_phone text := NULLIF(regexp_replace(COALESCE(p_phone, ''), '[^0-9]', '', 'g'), '');
  v_ids uuid[];
  v_client uuid;
  v_account uuid;
  v_created boolean := false;
BEGIN
  IF p_agency IS NULL OR v_email = '' OR COALESCE(p_password_hash, '') = '' THEN
    RETURN json_build_object('status', 'invalid');
  END IF;

  IF EXISTS (SELECT 1 FROM public.client_area_accounts a
              WHERE a.agency_id = p_agency AND a.email_normalized = v_email) THEN
    RETURN json_build_object('status', 'exists');
  END IF;

  SELECT array_agg(c.id) INTO v_ids
  FROM public.clients c
  WHERE lower(btrim(c.email)) = v_email
    AND public.resolve_agency_id_for_user(c.user_id) = p_agency;

  IF COALESCE(array_length(v_ids, 1), 0) > 1 THEN
    RETURN json_build_object('status', 'ambiguous');
  ELSIF array_length(v_ids, 1) = 1 THEN
    v_client := v_ids[1];
    IF EXISTS (SELECT 1 FROM public.client_area_accounts a WHERE a.client_id = v_client) THEN
      RETURN json_build_object('status', 'conflict');
    END IF;
  ELSE
    IF NOT COALESCE(p_allow_create, false) OR v_name IS NULL THEN
      RETURN json_build_object('status', 'not_allowed');
    END IF;
    INSERT INTO public.clients (user_id, name, email, phone, status, signup_source)
    VALUES (p_agency, v_name, v_email, v_phone, 'lead', 'site')
    RETURNING id INTO v_client;
    v_created := true;
  END IF;

  INSERT INTO public.client_area_accounts (
    agency_id, client_id, email_normalized, password_hash, password_set_by, origin, must_change_password
  ) VALUES (
    p_agency, v_client, v_email, p_password_hash, 'client_created', 'self_signup', false
  ) RETURNING id INTO v_account;

  RETURN json_build_object(
    'status', CASE WHEN v_created THEN 'created' ELSE 'linked' END,
    'account_id', v_account, 'client_id', v_client
  );
EXCEPTION WHEN unique_violation THEN
  RETURN json_build_object('status', 'exists');
END;
$function$;
REVOKE ALL ON FUNCTION public.client_area_self_signup(uuid, text, text, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.client_area_self_signup(uuid, text, text, text, text, boolean) TO service_role;