-- Populate the legacy auto-created sale only. V2 already materializes its own products.
-- Deferred until commit so the existing CRM operation and booking import are available,
-- regardless of the order of the two opportunity-close triggers.
CREATE OR REPLACE FUNCTION private.closed_sale_price(_value text)
RETURNS numeric LANGUAGE sql IMMUTABLE SET search_path = pg_catalog AS $$
  SELECT CASE WHEN _value ~ '^[0-9]{1,10}(\.[0-9]{1,6})?$'
              THEN round(_value::numeric, 2) ELSE NULL END
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION private.closed_sale_service_title(_data jsonb, _fallback text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = pg_catalog AS $$
 SELECT coalesce(
  (SELECT nullif(btrim(_data->>k),'') FROM unnest(ARRAY[
   'title','name','hotel_name','cruise_name','attraction_name','venue_name',
   'transfer_name','car_model','rental_company','insurance_name','provider','airline','description'
  ]) WITH ORDINALITY AS keys(k,ord) WHERE nullif(btrim(_data->>k),'') IS NOT NULL ORDER BY ord LIMIT 1),
  nullif(btrim(_fallback),''),'Serviço')
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION private.copy_closed_opportunity_services()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  s public.sales;
  o public.opportunities;
  op public.operations;
  q public.quotes;
  w public.trips;
  raw_items jsonb := '[]';
  item jsonb;
  data jsonb;
  kind text;
  raw_id uuid;
  currency_code text;
  base_price numeric;
  source_op_service uuid;
  source_quote_service uuid;
  source_tf_service uuid;
  operator uuid;
  price_pending boolean;
  pending_items jsonb := '[]';
  trans_currency text;
  count_inserted integer := 0;
  found_source boolean := false;
  has_prices_to_review boolean := false;
  final_total numeric := 0;
  title text;
  summary text;
  supplier_label text;
  review_reason text;
BEGIN
  SELECT * INTO s FROM public.sales WHERE id=NEW.id AND opportunity_id=NEW.opportunity_id
    AND user_id=NEW.user_id AND flow_origin='legacy_close' FOR UPDATE;
  IF NOT FOUND OR EXISTS (SELECT 1 FROM public.sale_products p WHERE p.sale_id=s.id) THEN RETURN NULL; END IF;
  SELECT * INTO o FROM public.opportunities WHERE id=s.opportunity_id AND user_id=s.user_id AND stage='closed';
  IF NOT FOUND OR s.client_id IS DISTINCT FROM o.client_id THEN RETURN NULL; END IF;

  -- An explicit link wins. Otherwise avoid choosing one of multiple operations.
  SELECT x.* INTO op FROM public.operations x
   WHERE x.opportunity_id=o.id AND x.user_id=s.user_id AND x.client_id=o.client_id
     AND (x.id=s.source_operation_id OR (s.source_operation_id IS NULL AND
       (SELECT count(*) FROM public.operations ox WHERE ox.opportunity_id=o.id
        AND ox.user_id=s.user_id AND ox.client_id=o.client_id)=1));
  IF op.id IS NOT NULL THEN
    SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id',x.id,'service_type',x.service_type,'name',x.name,
      'supplier',x.supplier,'service_data',x.service_data,'amount',x.amount,
      'source_quote_service_id',x.source_quote_service_id,
      'source_travel_file_service_id',x.source_travel_file_service_id
    ) ORDER BY x.position,x.id),'[]'), count(*)>0
    INTO raw_items,found_source FROM public.operation_services x
    WHERE x.operation_id=op.id AND x.user_id=s.user_id;
    kind := 'operation';
    trans_currency := coalesce(op.site_package_currency,(
      SELECT linked.currency FROM public.quotes linked WHERE linked.id=op.quote_id
        AND linked.user_id=s.user_id AND (linked.opportunity_id IS NULL OR linked.opportunity_id=o.id)
        AND (linked.client_id IS NULL OR linked.client_id=o.client_id)
    ));
  ELSIF EXISTS (SELECT 1 FROM public.operations x WHERE x.opportunity_id=o.id
       AND x.user_id=s.user_id AND x.client_id=o.client_id) THEN
    review_reason := 'multiple_sources';
    found_source := true;
  END IF;

  -- No operation services. Use a uniquely linked quote, or the one explicitly
  -- identified by the operation. A reservation selection must never be inferred.
  IF NOT found_source THEN
    SELECT x.* INTO q FROM public.quotes x
     WHERE x.user_id=s.user_id AND (x.client_id IS NULL OR x.client_id=o.client_id)
       AND (
         (x.id=coalesce(s.source_quote_id,op.quote_id) AND (x.opportunity_id IS NULL OR x.opportunity_id=o.id))
         OR (coalesce(s.source_quote_id,op.quote_id) IS NULL AND x.opportunity_id=o.id
          AND (SELECT count(*) FROM public.quotes qx WHERE qx.user_id=s.user_id AND qx.opportunity_id=o.id
               AND (qx.client_id IS NULL OR qx.client_id=o.client_id))=1)
       );
    IF q.id IS NOT NULL THEN
      found_source := true;
      trans_currency := q.currency;
      IF q.pricing_mode='package' AND NOT coalesce(q.booking_requests_enabled,false) THEN
        SELECT string_agg(private.closed_sale_service_title(x.service_data,coalesce(x.description,x.option_label)), '; ' ORDER BY x.order_index,x.id)
          INTO summary FROM public.quote_services x
         WHERE x.quote_id=q.id AND x.choice_group_id IS NULL AND coalesce(x.selection_mode,'optional') NOT IN ('alternative','free')
           AND lower(coalesce(x.service_data->>'status','')) NOT IN ('cancelado','cancelled','canceled')
           AND lower(coalesce(x.service_data->>'cancelled','')) NOT IN ('true','1');
        IF summary IS NOT NULL THEN
          raw_items := jsonb_build_array(jsonb_build_object('id',q.id,'service_type','pacote',
            'name',concat('Pacote - ',coalesce(nullif(q.trip_title,''),q.destination,s.destination)),
            'amount',q.package_total_amount,'service_data',jsonb_build_object('included_services',left(summary,1600))));
        END IF;
        kind := 'quote_package';
      ELSE
        SELECT coalesce(jsonb_agg(jsonb_build_object('id',x.id,'service_type',x.service_type,
          'name',coalesce(nullif(x.description,''),x.option_label),'amount',x.amount,'service_data',x.service_data)
          ORDER BY x.order_index,x.id),'[]')
        INTO raw_items FROM public.quote_services x
        WHERE x.quote_id=q.id AND x.choice_group_id IS NULL
          AND q.pricing_mode IS DISTINCT FROM 'package'
          AND coalesce(x.selection_mode,'optional') NOT IN ('alternative','free')
          AND (NOT coalesce(q.booking_requests_enabled,false) OR x.selection_mode='required');
        kind := 'quote';
      END IF;
      IF coalesce(q.booking_requests_enabled,false) OR EXISTS (
        SELECT 1 FROM public.quote_services x WHERE x.quote_id=q.id
          AND (x.choice_group_id IS NOT NULL OR x.selection_mode IN ('alternative','free'))
      ) THEN review_reason := 'quote_options_pending'; END IF;
    ELSIF coalesce(s.source_quote_id,op.quote_id) IS NOT NULL OR EXISTS (
      SELECT 1 FROM public.quotes x WHERE x.user_id=s.user_id AND x.opportunity_id=o.id
         AND (x.client_id IS NULL OR x.client_id=o.client_id)
    ) THEN
      found_source := true;
      review_reason := 'multiple_sources';
    END IF;
  END IF;

  -- A single explicitly linked wallet is the fallback when there is no quote.
  IF NOT found_source THEN
    SELECT x.* INTO w FROM public.trips x
      WHERE x.user_id=s.user_id AND (x.client_id IS NULL OR x.client_id=o.client_id)
       AND ((x.id=coalesce(s.source_trip_id,op.trip_id) AND (x.opportunity_id IS NULL OR x.opportunity_id=o.id))
            OR (coalesce(s.source_trip_id,op.trip_id) IS NULL AND x.opportunity_id=o.id
            AND (SELECT count(*) FROM public.trips wx WHERE wx.user_id=s.user_id AND wx.opportunity_id=o.id
                 AND (wx.client_id IS NULL OR wx.client_id=o.client_id))=1));
    IF w.id IS NOT NULL THEN
      SELECT coalesce(jsonb_agg(jsonb_build_object('id',x.id,'service_type',x.service_type,'service_data',x.service_data)
         ORDER BY x.order_index,x.id),'[]') INTO raw_items FROM public.trip_services x WHERE x.trip_id=w.id;
      kind := 'wallet';
    ELSIF EXISTS (SELECT 1 FROM public.trips x WHERE x.opportunity_id=o.id AND x.user_id=s.user_id
        AND (x.client_id IS NULL OR x.client_id=o.client_id)) THEN
      review_reason := 'multiple_sources';
    END IF;
  END IF;

  FOR item IN SELECT value FROM jsonb_array_elements(raw_items)
  LOOP
    data := coalesce(item->'service_data','{}');
    IF lower(coalesce(data->>'status','')) IN ('cancelado','cancelled','canceled','unavailable','rejected')
      OR lower(coalesce(data->>'cancelled','')) IN ('true','1') THEN CONTINUE; END IF;

    raw_id := (item->>'id')::uuid;
    source_op_service := NULL;
    source_tf_service := NULL;
    source_quote_service := NULL;
    operator := NULL;
    -- Match supplier only by a real UUID from this agency, never by name similarity.
    SELECT t.id INTO operator FROM public.tour_operators t WHERE t.user_id=s.user_id
      AND lower(t.id::text)=lower(coalesce(data->>'supplier_operator_id',data->>'operator_id'));
    IF kind='operation' THEN
      source_op_service := raw_id;
      source_quote_service := (item->>'source_quote_service_id')::uuid;
      source_tf_service := (item->>'source_travel_file_service_id')::uuid;
      -- V2 may already use the file id on a product; don't claim that key here.
      IF EXISTS (SELECT 1 FROM public.sale_products sp WHERE sp.source_travel_file_service_id=source_tf_service) THEN
        source_tf_service := NULL;
      END IF;
    ELSIF kind='quote' THEN
      source_quote_service := raw_id;
    END IF;

    currency_code := upper(coalesce(nullif(btrim(data->>'currency'),''),nullif(btrim(trans_currency),''),'BRL'));
    IF kind='wallet' THEN
      base_price := coalesce(private.closed_sale_price(data->>'total_price'),
        private.closed_sale_price(data->>'total_amount'),private.closed_sale_price(data->>'total'),
        private.closed_sale_price(data->>'price'),private.closed_sale_price(data->>'value'),private.closed_sale_price(data->>'amount'));
    ELSE
      base_price := private.closed_sale_price(item->>'amount');
    END IF;
    price_pending := currency_code NOT IN ('BRL','R$') OR coalesce(base_price,0)<=0;
    title := CASE WHEN kind IN ('operation','quote_package') AND nullif(btrim(item->>'name'),'') IS NOT NULL
      THEN item->>'name' ELSE private.closed_sale_service_title(data,item->>'name') END;
    supplier_label := nullif(left(btrim(coalesce(nullif(item->>'supplier',''),data->>'supplier_name',data->>'operator_name','')),200),'');
    -- sale_products requires a positive BRL price. Preserve unresolved services
    -- on the sale for review; never insert a zero, fake BRL conversion or credit.
    IF price_pending THEN
      has_prices_to_review := true;
      pending_items := pending_items || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
        'id',raw_id,'kind',kind,'product_type',public.canonical_sale_product_type(item->>'service_type'),
        'description',left(title,240),'supplier_name',supplier_label,'operator_id',operator,
        'currency',currency_code,'source_amount',base_price)));
      CONTINUE;
    END IF;
    INSERT INTO public.sale_products(
      sale_id,user_id,product_type,description,sale_price,cost_price,commission_type,commission_value,
      non_commissionable_taxes,received_amount,received_date,
      supplier_name,operator_id,source_kind,source_service_id,source_operation_service_id,
      source_travel_file_service_id,source_provenance,internal_notes
    ) VALUES (
      s.id,s.user_id,public.canonical_sale_product_type(item->>'service_type'),left(title,240),
      base_price,0,'percentage',0,0,0,NULL,
      supplier_label,operator,kind,raw_id,source_op_service,source_tf_service,
      jsonb_strip_nulls(jsonb_build_object('origin','crm_close','quote_service_id',source_quote_service,
         'wallet_service_id',CASE WHEN kind='wallet' THEN raw_id ELSE NULL END,
         'source_currency',currency_code,'source_price',base_price,
         'included_services',data->'included_services')),
      NULL
    ) ON CONFLICT DO NOTHING;
    IF FOUND THEN
      count_inserted := count_inserted+1;
      final_total := final_total+base_price;
    END IF;
  END LOOP;

  IF count_inserted>0 OR has_prices_to_review OR review_reason IS NOT NULL THEN
    IF review_reason IS NULL AND (has_prices_to_review OR (coalesce(s.sale_amount,0)>0 AND s.sale_amount<>final_total)) THEN
      review_reason := 'review_amount';
    END IF;
    -- Existing financial triggers still calculate normal edits. Restore a previously
    -- recorded CRM amount when conversion can't reconcile the product prices.
    UPDATE public.sales SET sale_amount=CASE
      WHEN review_reason IS NOT NULL AND coalesce(s.sale_amount,0)>0 THEN s.sale_amount
      ELSE final_total END,
      source_operation_id=coalesce(s.source_operation_id,op.id),
      source_quote_id=coalesce(s.source_quote_id,q.id,op.quote_id),
      source_trip_id=coalesce(s.source_trip_id,w.id,op.trip_id),
      import_provenance=coalesce(s.import_provenance,'{}')||jsonb_strip_nulls(jsonb_build_object(
        'origin','crm_close','services_copied',count_inserted,'review',review_reason,'crm_total',s.sale_amount,
        'pending_services',CASE WHEN has_prices_to_review THEN pending_items ELSE NULL END)),
      updated_at=now()
    WHERE id=s.id AND user_id=s.user_id;
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION private.closed_sale_price(text), private.closed_sale_service_title(jsonb,text),
  private.copy_closed_opportunity_services() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uniq_sale_products_automatic_crm_source
ON public.sale_products(sale_id,source_kind,source_service_id)
WHERE source_service_id IS NOT NULL AND source_provenance->>'origin'='crm_close';
--> statement-breakpoint
DROP TRIGGER IF EXISTS trg_copy_closed_opportunity_services ON public.sales;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER trg_copy_closed_opportunity_services
AFTER INSERT ON public.sales DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW WHEN (NEW.opportunity_id IS NOT NULL AND NEW.flow_origin='legacy_close')
EXECUTE FUNCTION private.copy_closed_opportunity_services();
