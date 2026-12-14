ALTER TABLE public.agency_offer_settings
  ADD COLUMN IF NOT EXISTS booking_requests_from_site boolean NOT NULL DEFAULT false;
--> statement-breakpoint
ALTER TABLE public.travel_files
  ADD COLUMN IF NOT EXISTS source_site_request_id uuid REFERENCES public.agency_site_requests(id) ON DELETE SET NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS travel_files_one_per_site_offer_request
  ON public.travel_files(source_site_request_id) WHERE source_site_request_id IS NOT NULL;
--> statement-breakpoint
ALTER TABLE public.opportunities
  ADD COLUMN IF NOT EXISTS site_offer_booking_id uuid REFERENCES public.travel_files(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS site_offer_booking_status text,
  ADD COLUMN IF NOT EXISTS site_offer_currency text;
--> statement-breakpoint

-- This uses the existing Central de Reservas permissions and sale confirmation
-- flow, not quote_booking_requests (which always requires an actual quote).
CREATE OR REPLACE FUNCTION private.capture_priced_site_package(p_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $capture$
DECLARE
  req public.agency_site_requests%ROWTYPE;
  opp public.opportunities%ROWTYPE;
  snap jsonb;
  pax integer;
  currency_code text;
  unit_price numeric;
  estimate numeric;
  depart date;
  arrive date;
  file_id uuid;
  number integer;
  title text;
BEGIN
  SELECT * INTO req FROM public.agency_site_requests r WHERE r.id = p_request_id FOR UPDATE;
  IF req.id IS NULL OR req.service_key <> 'oferta' OR req.offer_snapshot IS NULL OR req.opportunity_id IS NULL THEN RETURN; END IF;
  SELECT * INTO opp FROM public.opportunities o WHERE o.id = req.opportunity_id AND o.user_id = req.agency_user_id FOR UPDATE;
  IF opp.id IS NULL OR req.client_id IS NULL OR opp.client_id IS DISTINCT FROM req.client_id THEN RETURN; END IF;
  snap := req.offer_snapshot;
  IF lower(btrim(coalesce(snap->>'category',''))) !~ '^pacotes?([[:space:]]|$)'
     OR snap->>'price_mode' IS DISTINCT FROM 'fixed'
     OR NOT COALESCE((snap->>'price_from')::numeric > 0,false) THEN RETURN; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.agency_offer_settings cfg
    WHERE cfg.agency_owner_id = req.agency_user_id AND cfg.enabled AND cfg.booking_requests_from_site
  ) THEN RETURN; END IF;
  IF opp.site_offer_booking_id IS NOT NULL THEN RETURN; END IF;

  -- Estimate from the advertised base price, never from the installment headline;
  -- it still represents no guarantee of availability, payment option or tax.
  IF lower(coalesce(snap->>'price_note','')) ~ '(por pessoa|por passageiro|por viajante|por pax|p/\s*pessoa)' THEN
    unit_price := (snap->>'price_from')::numeric;
  ELSIF coalesce(snap->>'base_pax','') ~ '^[1-9][0-9]{0,2}$' THEN
    unit_price := (snap->>'price_from')::numeric / (snap->>'base_pax')::integer;
  ELSE
    RETURN; -- ambiguous price basis: ordinary lead, never multiply an unknown total
  END IF;
  pax := coalesce(opp.adults_count,0) + coalesce(opp.children_count,0);
  IF pax < 1 OR pax > 50 THEN RETURN; END IF;
  estimate := round(unit_price * pax, 2);
  IF estimate <= 0 OR estimate >= 10000000000 THEN RETURN; END IF;
  currency_code := upper(coalesce(snap->>'currency','BRL'));
  IF currency_code !~ '^[A-Z]{3}$' THEN RETURN; END IF;
  depart := coalesce(opp.start_date,(snap->>'travel_start')::date);
  arrive := coalesce(opp.end_date,(snap->>'travel_end')::date);
  IF arrive IS NULL AND depart IS NOT NULL AND coalesce(snap->>'nights','') ~ '^[1-9][0-9]{0,2}$'
     AND (snap->>'nights')::integer <= 365 THEN
    arrive := depart + (snap->>'nights')::integer;
  END IF;

  UPDATE public.opportunities SET estimated_value=estimate,site_offer_currency=currency_code,updated_at=now()
  WHERE id=opp.id AND user_id=req.agency_user_id;

  IF NOT (
    private.reservations_owner_is_eligible(req.agency_user_id)
    OR EXISTS (SELECT 1 FROM public.user_feature_access f WHERE f.user_id=req.agency_user_id AND f.feature_key='crm_basic')
    OR public.has_role(req.agency_user_id, 'admin'::public.app_role)
    OR public.has_role(req.agency_user_id, 'promotor'::public.app_role)
  ) THEN
    -- Keep the monetary estimate for the opted-in agency even if no Central
    -- permission exists; never create a process that its owner cannot access.
    RETURN;
  END IF;

  BEGIN
  SELECT f.id INTO file_id FROM public.travel_files f WHERE f.source_site_request_id=req.id AND f.agency_id=req.agency_user_id;
  IF file_id IS NOT NULL THEN RETURN; END IF;
  number := public.next_agency_file_number(req.agency_user_id);
  title := left(coalesce(nullif(snap->>'title',''),nullif(opp.destination,''),'Pacote'),200);

  INSERT INTO public.travel_files (
    agency_id,file_number,origin,status,contractor_type,client_id,opportunity_id,
    trip_name,primary_destination,destinations,start_date,end_date,adults_count,children_count,passengers_count,
    currency,requested_amount,pricing_mode,source_site_request_id
  ) VALUES (
    req.agency_user_id,number,'manual','request_received','individual',req.client_id,opp.id,
    title,opp.destination,CASE WHEN opp.destination IS NULL THEN '{}'::text[] ELSE ARRAY[opp.destination] END,
    depart,arrive,opp.adults_count,coalesce(opp.children_count,0),pax,
    currency_code,estimate,'package',req.id
  ) RETURNING id INTO file_id;

  INSERT INTO public.travel_file_services (
    file_id,agency_id,service_type,product_name,destination,start_date,end_date,quantity,passengers_count,
    currency,requested_amount,is_required,status,snapshot
  ) VALUES (file_id,req.agency_user_id,'pacote',title,opp.destination,depart,arrive,1,pax,
    currency_code,estimate,true,'requested',jsonb_build_object(
      'site_package',true,'description',left(coalesce(snap->>'description',title),1500),
      'included_services',CASE WHEN jsonb_typeof(snap->'included_services')='array' THEN snap->'included_services' ELSE '[]'::jsonb END,
      'price_note',left(snap->>'price_note',500),'reference_unit_amount',round(unit_price,2),
      'reference_basis','advertised_base','status_note','Estimativa para todos os viajantes; condições e valores infantis a reconfirmar.'
  ));

  INSERT INTO public.travel_file_events(file_id,agency_id,event_type,payload)
  VALUES (file_id,req.agency_user_id,'site_offer_received',jsonb_build_object('note','Pedido de pacote recebido do site. Não confirmado.'));

  UPDATE public.opportunities
  SET estimated_value=estimate,site_offer_booking_id=file_id,site_offer_currency=currency_code,
      site_offer_booking_status='request_received',updated_at=now()
  WHERE id=opp.id AND user_id=req.agency_user_id;
  EXCEPTION WHEN others THEN
    -- Preserve the estimate and opportunity even if the Central insert is unavailable.
    RAISE WARNING 'Could not open the reserved package process: request %, SQLSTATE %', req.id, SQLSTATE;
  END;
END;
$capture$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION private.capture_priced_site_package(uuid) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION private.keep_site_package_requested_amount()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $keep$
BEGIN
  IF EXISTS (SELECT 1 FROM public.travel_files f WHERE f.id=OLD.file_id AND f.agency_id=OLD.agency_id AND f.source_site_request_id IS NOT NULL)
     AND OLD.snapshot->>'site_package'='true' THEN
    NEW.requested_amount := OLD.requested_amount;
  END IF;
  RETURN NEW;
END;
$keep$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS trg_keep_site_package_requested_amount ON public.travel_file_services;
--> statement-breakpoint
CREATE TRIGGER trg_keep_site_package_requested_amount BEFORE UPDATE OF requested_amount ON public.travel_file_services
FOR EACH ROW EXECUTE FUNCTION private.keep_site_package_requested_amount();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION private.site_package_reconfirmation_changed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $service$
BEGIN
  IF OLD.reconfirmed_amount IS DISTINCT FROM NEW.reconfirmed_amount AND NEW.snapshot->>'site_package'='true' THEN
    UPDATE public.travel_files f SET reconfirmed_amount=NEW.reconfirmed_amount,updated_at=now()
    WHERE f.id=NEW.file_id AND f.agency_id=NEW.agency_id AND f.source_site_request_id IS NOT NULL
      AND f.reconfirmed_amount IS DISTINCT FROM NEW.reconfirmed_amount
      AND f.status IN ('request_received','awaiting_reconfirmation','partially_available','awaiting_client');
  END IF;
  RETURN NULL;
END;
$service$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS trg_site_package_reconfirmation ON public.travel_file_services;
--> statement-breakpoint
CREATE TRIGGER trg_site_package_reconfirmation AFTER UPDATE OF reconfirmed_amount ON public.travel_file_services
FOR EACH ROW EXECUTE FUNCTION private.site_package_reconfirmation_changed();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION private.project_site_package_to_opportunity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $project$
BEGIN
  IF NEW.source_site_request_id IS NOT NULL AND NEW.opportunity_id IS NOT NULL THEN
    UPDATE public.opportunities o
    SET site_offer_booking_status=NEW.status,site_offer_currency=NEW.currency,
        estimated_value=coalesce(NEW.final_sale_amount,NEW.reconfirmed_amount,NEW.requested_amount),
        updated_at=now()
    WHERE o.id=NEW.opportunity_id AND o.user_id=NEW.agency_id AND o.site_offer_booking_id=NEW.id;
  END IF;
  RETURN NULL;
END;
$project$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS trg_project_site_package_to_opportunity ON public.travel_files;
--> statement-breakpoint
CREATE TRIGGER trg_project_site_package_to_opportunity AFTER UPDATE OF status,reconfirmed_amount,final_sale_amount ON public.travel_files
FOR EACH ROW EXECUTE FUNCTION private.project_site_package_to_opportunity();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.submit_offer_request(p_hostname text, p_slug text, p_payload jsonb)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_owner uuid := public.offer_owner_for_host(p_hostname);
  o public.offers;
  v_name text; v_phone text; v_email text; v_city text; v_adults int; v_kids int;
  v_key text; v_existing uuid; v_id uuid; v_client uuid; v_opp uuid; v_snap jsonb; v_link text;
BEGIN
  IF v_owner IS NULL THEN RETURN json_build_object('error', 'Site não encontrado.'); END IF;
  SELECT * INTO o FROM public.offers WHERE agency_owner_id = v_owner AND slug = lower(btrim(coalesce(p_slug,'')));
  IF o.id IS NULL OR NOT public.offer_is_live(o) THEN
    RETURN json_build_object('error', 'Esta oferta não está mais disponível para solicitação.');
  END IF;

  v_name := nullif(btrim(coalesce(p_payload->>'lead_name','')), '');
  v_phone := regexp_replace(coalesce(p_payload->>'lead_phone',''), '[^0-9]', '', 'g');
  v_email := lower(nullif(btrim(coalesce(p_payload->>'lead_email','')), ''));
  v_city := left(nullif(btrim(coalesce(p_payload->>'departure_city','')), ''), 120);
  v_adults := nullif(regexp_replace(coalesce(p_payload->>'adults',''), '[^0-9]', '', 'g'), '')::int;
  v_kids := nullif(regexp_replace(coalesce(p_payload->>'children',''), '[^0-9]', '', 'g'), '')::int;

  IF v_name IS NULL OR length(v_name) < 2 THEN RETURN json_build_object('error', 'Informe seu nome completo.'); END IF;
  IF length(v_phone) < 10 OR length(v_phone) > 15 THEN RETURN json_build_object('error', 'Informe um WhatsApp válido com DDD.'); END IF;
  IF v_email IS NOT NULL AND v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' THEN RETURN json_build_object('error', 'Informe um e-mail válido.'); END IF;
  IF v_adults IS NULL OR v_adults < 1 OR v_adults > 30 THEN RETURN json_build_object('error', 'Informe a quantidade de adultos.'); END IF;
  IF v_kids IS NULL OR v_kids < 0 OR v_kids > 20 THEN RETURN json_build_object('error', 'Informe a quantidade de crianças.'); END IF;
  IF v_city IS NULL THEN RETURN json_build_object('error', 'Informe a cidade de saída.'); END IF;
  IF (p_payload->>'consent') IS DISTINCT FROM 'true' THEN
    RETURN json_build_object('error', 'É necessário aceitar a Política de Privacidade para enviar.');
  END IF;

  -- Serialize existing duplicate checks for the same tenant/offer/contact.
  PERFORM pg_advisory_xact_lock(hashtextextended(v_owner::text || ':' || o.id::text || ':' || v_phone, 0));
  v_key := nullif(btrim(coalesce(p_payload->>'idempotency_key','')), '');
  IF v_key IS NOT NULL THEN
    SELECT id INTO v_existing FROM public.agency_site_requests WHERE agency_user_id = v_owner AND idempotency_key = v_key LIMIT 1;
    IF v_existing IS NOT NULL THEN RETURN json_build_object('request_id', v_existing, 'duplicate', true); END IF;
  END IF;
  SELECT id INTO v_existing FROM public.agency_site_requests
   WHERE agency_user_id = v_owner AND offer_id = o.id
     AND public._normalize_phone(lead_phone) = public._normalize_phone(v_phone)
     AND created_at > now() - interval '10 minutes'
   ORDER BY created_at DESC LIMIT 1;
  IF v_existing IS NOT NULL THEN RETURN json_build_object('request_id', v_existing, 'duplicate', true); END IF;

  v_link := left(nullif(btrim(coalesce(p_payload->>'source_url','')), ''), 500);
  v_snap := jsonb_build_object(
    'offer_id', o.id, 'slug', o.slug, 'title', o.title, 'destination', o.destination,
    'travel_start', o.travel_start, 'travel_end', o.travel_end, 'nights', o.nights,
    'category', o.category, 'base_pax', o.base_pax,
    'description', left(o.description,1500),
    'price_mode', o.price_mode,
    'price_from', CASE WHEN o.price_mode = 'fixed' THEN o.price_from END,
    'currency', o.currency, 'price_note', o.price_note,
    'payment_conditions', o.payment_conditions,
    'included_services', o.included_services,
    'expires_at', o.expires_at, 'departure_city', v_city,
    'link', v_link, 'captured_at', now()
  );

  INSERT INTO public.agency_site_requests (
    agency_user_id, hostname, service_key, service_label, lead_name, lead_phone, lead_email,
    preferred_channel, destination, summary, details, notes, consent_at, consent_version,
    source_url, utm, session_id, idempotency_key, offer_id, offer_snapshot
  ) VALUES (
    v_owner, lower(btrim(p_hostname)), 'oferta', 'Oferta do Site', left(v_name,200), v_phone, left(v_email,200),
    'whatsapp', left(o.destination, 300), left('Oferta: ' || o.title, 2000),
    jsonb_strip_nulls(jsonb_build_object(
      'ctx_destino', o.destination, 'ctx_adultos', v_adults::text, 'ctx_criancas', v_kids::text,
      'ctx_data_inicio', o.travel_start::text, 'ctx_data_fim', o.travel_end::text,
      'cidade_saida', v_city, 'oferta_titulo', left(o.title,200), 'oferta_link', v_link)),
    left(nullif(btrim(coalesce(p_payload->>'notes','')), ''), 2000),
    now(), left(coalesce(p_payload->>'consent_version','oferta-v1'), 20),
    v_link, CASE WHEN p_payload ? 'utm' THEN p_payload->'utm' END,
    left(nullif(btrim(coalesce(p_payload->>'session_id','')), ''), 100), v_key, o.id, v_snap
  ) RETURNING id INTO v_id;

  PERFORM set_config('app.offer_sync', 'on', true);
  UPDATE public.offers SET requests_count = requests_count + 1 WHERE id = o.id;
  PERFORM set_config('app.offer_sync', 'off', true);

  BEGIN
    SELECT client_id, opportunity_id INTO v_client, v_opp
      FROM public.ensure_client_and_opportunity_for_lead(v_owner, v_name, v_phone, v_email, o.destination);
    UPDATE public.agency_site_requests SET client_id = v_client, opportunity_id = v_opp WHERE id = v_id;
    IF v_opp IS NOT NULL THEN PERFORM public.apply_agency_request_to_opportunity(v_id, v_opp); END IF;
  EXCEPTION WHEN others THEN
    RAISE WARNING 'CRM sync failed for offer request %: %', v_id, SQLERRM;
  END;

  BEGIN
    -- Isolated failure never rolls back the original lead or creates a false confirmation.
    PERFORM private.capture_priced_site_package(v_id);
  EXCEPTION WHEN others THEN
    RAISE WARNING 'Could not project site offer into reservations: request %, SQLSTATE %', v_id, SQLSTATE;
  END;

  RETURN json_build_object('request_id', v_id, 'duplicate', false);
END;
$function$;
