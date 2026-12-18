CREATE OR REPLACE FUNCTION public.create_quote_from_site_request(p_request_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  r public.agency_site_requests;
  v_details jsonb;
  v_client uuid;
  v_opp uuid;
  v_quote uuid;
  v_adults int;
  v_kids int;
  v_start date;
  v_end date;
  v_idx int := 0;
  v_pos int;
  v_title text;
  v_desc text;
  kv record;
BEGIN
  SELECT * INTO r FROM public.agency_site_requests WHERE id = p_request_id FOR UPDATE;
  IF r.id IS NULL OR NOT public.offer_agency_access(r.agency_user_id, true) THEN
    RETURN json_build_object('error', 'Solicitação não encontrada.');
  END IF;
  -- Membro da equipe também precisa da permissão de criar orçamentos.
  IF auth.uid() <> r.agency_user_id
     AND public.user_agency_id(auth.uid()) = r.agency_user_id
     AND NOT public.can_team('quotes.create') THEN
    RETURN json_build_object('error', 'Você não tem permissão para criar orçamentos.');
  END IF;
  -- Pedidos de oferta mantêm a conversão própria (copia os serviços da oferta).
  IF r.offer_snapshot IS NOT NULL THEN
    RETURN public.create_quote_from_offer_request(p_request_id);
  END IF;
  IF r.converted_quote_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.quotes WHERE id = r.converted_quote_id) THEN
    RETURN json_build_object('quote_id', r.converted_quote_id, 'existing', true);
  END IF;

  v_details := coalesce(r.details, '{}'::jsonb);
  v_client := r.client_id; v_opp := r.opportunity_id;
  IF v_client IS NULL THEN
    SELECT client_id, opportunity_id INTO v_client, v_opp
      FROM public.ensure_client_and_opportunity_for_lead(r.agency_user_id, r.lead_name, coalesce(r.lead_phone,''), r.lead_email, r.destination);
    UPDATE public.agency_site_requests SET client_id = v_client, opportunity_id = coalesce(opportunity_id, v_opp) WHERE id = r.id;
  END IF;

  v_adults := greatest(1, coalesce(
    NULLIF(left(regexp_replace(coalesce(public.agency_request_detail(v_details, ARRAY['ctx_adultos','adultos']), ''), '[^0-9]', '', 'g'), 3), '')::int, 1));
  v_kids := greatest(0, coalesce(
    NULLIF(left(regexp_replace(coalesce(public.agency_request_detail(v_details, ARRAY['ctx_criancas','criancas']), ''), '[^0-9]', '', 'g'), 3), '')::int, 0));
  v_start := coalesce(
    public.agency_request_date(v_details, ARRAY['ctx_data_inicio','check_in','data_ida','retirada_data','data','inicio','embarque','data_inicio']),
    current_date);
  v_end := greatest(coalesce(
    public.agency_request_date(v_details, ARRAY['ctx_data_fim','check_out','data_volta','devolucao_data','fim']),
    v_start), v_start);

  INSERT INTO public.quotes (user_id, client_name, client_id, adults_count, children_count, destination,
    start_date, end_date, total_amount, status, currency, trip_title, opportunity_id, offer_opt_out)
  VALUES (r.agency_user_id, r.lead_name, v_client, v_adults, v_kids,
    coalesce(NULLIF(btrim(coalesce(r.destination, '')), ''), 'A definir'), v_start, v_end,
    0, 'draft', 'BRL', left(coalesce(NULLIF(btrim(coalesce(r.service_label, '')), ''), 'Solicitação pelo site'), 200), v_opp, true)
  RETURNING id INTO v_quote;

  -- Cesta "Minha Viagem": um serviço a completar por item, na ordem enviada.
  FOR kv IN
    SELECT value FROM jsonb_each_text(v_details)
     WHERE key ~ '^item_[0-9]{1,2}$' AND btrim(value) <> ''
     ORDER BY substring(key from 6)::int
     LIMIT 20
  LOOP
    v_pos := position(': ' in kv.value);
    IF v_pos > 1 AND v_pos <= 121 THEN
      v_title := left(kv.value, v_pos - 1);
      v_desc := btrim(substring(kv.value from v_pos + 2));
    ELSE
      v_title := 'Item do pedido';
      v_desc := kv.value;
    END IF;
    INSERT INTO public.quote_services (quote_id, service_type, service_data, amount, order_index)
    VALUES (v_quote, 'other',
      jsonb_build_object('custom_title', v_title, 'description', v_desc, 'price', 0),
      0, v_idx);
    v_idx := v_idx + 1;
  END LOOP;

  -- Pedido avulso: um único serviço com o resumo informado pelo cliente.
  IF v_idx = 0 THEN
    INSERT INTO public.quote_services (quote_id, service_type, service_data, amount, order_index)
    VALUES (v_quote, 'other',
      jsonb_build_object(
        'custom_title', left(coalesce(NULLIF(btrim(coalesce(r.service_label, '')), ''), 'Solicitação pelo site'), 120),
        'description', left(regexp_replace(coalesce(r.summary, ''), '^Serviços solicitados: [^|]*\|\s*', ''), 2000),
        'price', 0),
      0, 0);
  END IF;

  UPDATE public.agency_site_requests SET converted_quote_id = v_quote WHERE id = r.id;
  RETURN json_build_object('quote_id', v_quote, 'existing', false);
END;
$function$;

REVOKE ALL ON FUNCTION public.create_quote_from_site_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_quote_from_site_request(uuid) TO authenticated;