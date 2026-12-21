ALTER TABLE public.quotes ADD COLUMN IF NOT EXISTS created_from_site_offer boolean NOT NULL DEFAULT false;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS agency_site_requests_offer_opportunity_idx
  ON public.agency_site_requests(opportunity_id, agency_user_id) WHERE offer_snapshot IS NOT NULL;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.create_quote_from_site_offer_opportunity(
  p_opportunity_id uuid,
  p_form jsonb DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_member uuid := public.team_self_member_id();
  v_op public.opportunities%ROWTYPE;
  v_req public.agency_site_requests%ROWTYPE;
  v_snapshot jsonb;
  v_services jsonb;
  v_existing uuid;
  v_quote uuid;
  v_start date;
  v_end date;
  v_destination text;
  v_name text;
  v_adults integer;
  v_children integer;
  v_matches integer;
  v_duration_nights integer;
BEGIN
  -- Ignore browser-supplied catalog identifiers. Only use the exact stored request linked to this opportunity.
  SELECT * INTO v_op FROM public.opportunities WHERE id = p_opportunity_id;
  IF v_actor IS NULL OR v_op.id IS NULL OR NOT coalesce((
    (v_member IS NULL AND (v_actor = v_op.user_id OR public.agency_master_record_visible(v_op.user_id)))
    OR (v_member IS NOT NULL
        AND v_op.user_id = public.user_agency_id(v_actor)
        AND public.can_team('opportunities.view')
        AND public.can_team('opportunities.generate_quote')
        AND public.team_record_visible('opportunities', v_op.created_by_team_member_id, v_op.assigned_team_member_id)
        AND EXISTS (
          SELECT 1 FROM public.agency_team_stage_permissions sp
          WHERE sp.team_member_id = v_member AND sp.pipeline_type = 'opportunities'
            AND sp.stage_id = v_op.stage_id AND sp.can_view
        ))
  ), false) THEN
    RAISE EXCEPTION 'Oportunidade não encontrada.' USING ERRCODE = '42501';
  END IF;

  SELECT count(*) INTO v_matches FROM public.agency_site_requests r
  WHERE r.opportunity_id = v_op.id AND r.agency_user_id = v_op.user_id AND r.offer_snapshot IS NOT NULL;
  IF v_matches = 0 THEN RETURN jsonb_build_object('status', 'not_offer'); END IF;
  IF v_matches > 1 THEN
    RETURN jsonb_build_object('status', 'ambiguous');
  END IF;

  IF NOT coalesce((public.can_team('quotes.view') AND public.can_team('quotes.create') AND public.can_team('quotes.edit')), false) THEN
    RAISE EXCEPTION 'Você não tem permissão para criar este orçamento.' USING ERRCODE = '42501';
  END IF;

  -- The lock is shared with the existing Ofertas conversion, so two clicks cannot seed twice.
  BEGIN
    SELECT * INTO STRICT v_req FROM public.agency_site_requests r
    WHERE r.opportunity_id = v_op.id AND r.agency_user_id = v_op.user_id AND r.offer_snapshot IS NOT NULL
    FOR UPDATE;
  EXCEPTION WHEN no_data_found OR too_many_rows THEN
    RETURN jsonb_build_object('status', 'ambiguous');
  END;

  SELECT q.id INTO v_existing FROM public.quotes q
  WHERE q.user_id = v_op.user_id AND q.opportunity_id = v_op.id
  ORDER BY (q.id = v_req.converted_quote_id) DESC NULLS LAST, q.created_at DESC
  LIMIT 1;
  IF v_existing IS NOT NULL THEN
    RETURN jsonb_build_object('status', 'ready', 'quote_id', v_existing, 'existing', true);
  END IF;

  v_snapshot := v_req.offer_snapshot;
  IF p_form IS NOT NULL AND (
    jsonb_typeof(p_form) <> 'object'
    OR (p_form->>'client_id') IS DISTINCT FROM v_op.client_id::text
  ) THEN
    RAISE EXCEPTION 'Mantenha o cliente da oportunidade para importar a oferta.' USING ERRCODE = '22023';
  END IF;
  v_start := coalesce((p_form->>'start_date')::date, v_op.start_date, (v_snapshot->>'travel_start')::date);
  v_end := coalesce((p_form->>'end_date')::date, v_op.end_date, (v_snapshot->>'travel_end')::date);
  -- The published departure plus N nights yields checkout/return after N calendar days.
  -- Older or partner snapshots may have structured inclusive days instead of nights.
  -- Never guess from a title, free text, a missing duration or a malformed number.
  IF v_end IS NULL AND v_start IS NOT NULL AND isfinite(v_start) THEN
    IF coalesce(v_snapshot->>'nights', '') ~ '^[1-9][0-9]{0,2}$' THEN
      v_duration_nights := (v_snapshot->>'nights')::integer;
    ELSIF coalesce(v_snapshot->>'days', '') ~ '^[1-9][0-9]{0,2}$' THEN
      v_duration_nights := (v_snapshot->>'days')::integer - 1;
    END IF;
    IF v_duration_nights BETWEEN 0 AND 365 THEN
      v_end := v_start + v_duration_nights;
    END IF;
  END IF;
  IF v_start IS NULL OR v_end IS NULL OR NOT isfinite(v_start) OR NOT isfinite(v_end) OR v_end < v_start THEN
    RETURN jsonb_build_object('status', 'needs_period');
  END IF;
  IF v_op.client_id IS NULL THEN
    RAISE EXCEPTION 'Vincule um cliente à oportunidade antes de gerar o orçamento.' USING ERRCODE = '22023';
  END IF;
  SELECT c.name INTO v_name FROM public.clients c WHERE c.id = v_op.client_id AND c.user_id = v_op.user_id;
  IF v_name IS NULL THEN
    RAISE EXCEPTION 'Cliente da oportunidade não encontrado.' USING ERRCODE = '42501';
  END IF;

  v_destination := left(coalesce(nullif(btrim(p_form->>'destination'), ''), nullif(btrim(v_op.destination), ''), nullif(btrim(v_snapshot->>'destination'), ''), 'A definir'), 300);
  v_adults := greatest(1, coalesce((p_form->>'adults_count')::integer, v_op.adults_count, 1));
  v_children := greatest(0, coalesce((p_form->>'children_count')::integer, v_op.children_count, 0));

  INSERT INTO public.quotes (
    user_id, client_id, client_name, adults_count, children_count, destination, start_date, end_date,
    total_amount, status, currency, trip_title, opportunity_id, offer_opt_out, created_from_site_offer
  ) VALUES (
    v_op.user_id, v_op.client_id, v_name, v_adults, v_children, v_destination, v_start, v_end,
    0, 'draft', coalesce(nullif(v_snapshot->>'currency', ''), 'BRL'), left(v_snapshot->>'title', 200),
    v_op.id, true, true
  ) RETURNING id INTO v_quote;

  -- The historical snapshot is authoritative, including for manual/imported offers.
  -- Never copy current inventory, old prices or details of travelers from the source quote.
  v_services := CASE WHEN jsonb_typeof(v_snapshot->'included_services') = 'array'
    THEN v_snapshot->'included_services' ELSE '[]'::jsonb END;

  INSERT INTO public.quote_services (
    quote_id, service_type, service_data, amount, order_index, option_label, description
  )
  SELECT v_quote, mapped.kind,
    jsonb_strip_nulls(jsonb_build_object('offer_inclusion', true, 'inclusion_title', item.title,
      'inclusion_detail', item.detail) ||
      CASE mapped.kind
        WHEN 'flight' THEN jsonb_build_object('airline', item.name, 'flight_status', 'draft')
        WHEN 'hotel' THEN jsonb_build_object('hotel_name', item.name, 'city', v_destination)
        WHEN 'car_rental' THEN jsonb_build_object('car_type', item.name)
        WHEN 'transfer' THEN jsonb_build_object('location', item.name)
        WHEN 'attraction' THEN jsonb_build_object('name', item.title, 'product_name', item.title)
        WHEN 'insurance' THEN jsonb_build_object('coverage', item.name)
        WHEN 'cruise' THEN jsonb_build_object('ship_name', item.name, 'route', item.detail)
        WHEN 'circuit' THEN jsonb_build_object('circuit_name', item.name)
        WHEN 'rail_transport' THEN jsonb_build_object('operator', item.name)
        ELSE jsonb_build_object('custom_title', left(item.title, 80), 'description', item.detail)
      END),
    0, (inc.ord - 1)::integer, item.title, item.detail
  FROM jsonb_array_elements(v_services) WITH ORDINALITY AS inc(value, ord)
  CROSS JOIN LATERAL (
    SELECT
      left(nullif(btrim(inc.value->>'name'), ''), 160) AS name,
      left(coalesce(nullif(btrim(inc.value->>'name'), ''), nullif(btrim(inc.value->>'type'), '')), 160) AS title,
      left(nullif(btrim(inc.value->>'detail'), ''), 500) AS detail,
      translate(lower(btrim(coalesce(inc.value->>'type', ''))), 'áàâãäéêëíîóôõöúüç', 'aaaaaeeeiioooouuc'::text) AS normalized
  ) item
  CROSS JOIN LATERAL (
    SELECT CASE
      WHEN item.normalized ~ '^(flight|aereo|passagem aerea|voo)( |$)' THEN 'flight'
      WHEN item.normalized ~ '^(hotel|hospedagem|resort|acomodacao)( |$)' THEN 'hotel'
      WHEN item.normalized ~ '^(car_rental|locacao de|aluguel de)( |$)' THEN 'car_rental'
      WHEN item.normalized ~ '^(transfer|traslado)( |$)' THEN 'transfer'
      WHEN item.normalized ~ '^(attraction|ingresso|ingressos|atracao|atracoes|passeio|passeios)( |/|$)' THEN 'attraction'
      WHEN item.normalized ~ '^(insurance|seguro)( |$)' THEN 'insurance'
      WHEN item.normalized ~ '^(cruise|cruzeiro|cruzeiros)( |$)' THEN 'cruise'
      WHEN item.normalized ~ '^(circuit|circuito|circuitos)( |$)' THEN 'circuit'
      WHEN item.normalized ~ '^(rail_transport|transporte ferroviario|trem)( |$)' THEN 'rail_transport'
      ELSE 'other'
    END AS kind
  ) mapped
  WHERE jsonb_typeof(inc.value) = 'object' AND item.title IS NOT NULL;

  UPDATE public.agency_site_requests SET converted_quote_id = v_quote WHERE id = v_req.id;
  RETURN jsonb_build_object('status', 'ready', 'quote_id', v_quote, 'existing', false);
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.create_quote_from_site_offer_opportunity(uuid, jsonb) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.create_quote_from_site_offer_opportunity(uuid, jsonb) TO authenticated;
