-- Karibu pilot only. No change to public offers, payment recording, or other agencies.
CREATE OR REPLACE FUNCTION public.site_package_operations_apply_revision(
  _file_id uuid, _action text, _amount numeric DEFAULT NULL, _supplier text DEFAULT NULL, _reason text DEFAULT NULL,
  _expected_received numeric DEFAULT NULL,
  _expected_updated_at timestamptz DEFAULT NULL, _included_services jsonb DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
DECLARE
  f public.travel_files;
  o public.opportunities;
  s public.travel_file_services;
  op public.operations;
  closed_stage uuid;
  op_id uuid;
  total numeric;
  step_key text;
  file_status text;
  service_status text;
  current_items jsonb;
  next_items jsonb;
  next_snapshot jsonb;
  items_changed boolean := false;
  provider text := nullif(left(btrim(_supplier),200),'');
BEGIN
  f := private.assert_travel_file_access(_file_id, CASE WHEN _action='receipt' THEN 'reservations.view' ELSE 'reservations.manage' END);
  IF f.source_site_request_id IS NULL OR f.opportunity_id IS NULL THEN
    RAISE EXCEPTION 'Este pedido não é um pacote anunciado no site.';
  END IF;
  -- Same lock order as the opportunity conversion path, including retries.
  SELECT * INTO o FROM public.opportunities
    WHERE id=f.opportunity_id AND user_id=f.agency_id AND site_offer_booking_id=f.id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'A oportunidade vinculada ao pacote não foi encontrada.'; END IF;
  SELECT * INTO f FROM public.travel_files WHERE id=_file_id AND opportunity_id=o.id AND agency_id=o.user_id FOR UPDATE;
  IF NOT FOUND OR f.source_site_request_id IS NULL THEN RAISE EXCEPTION 'O vínculo da reserva foi alterado.'; END IF;
  SELECT * INTO op FROM public.operations WHERE travel_file_id=f.id AND opportunity_id=o.id AND user_id=f.agency_id FOR UPDATE;

  IF _action='receipt' AND op.site_package_customer_total IS NOT NULL THEN
    IF NOT public.can_team('operations.edit') OR NOT public.can_team('reservations.financial.manage') THEN
      RAISE EXCEPTION 'Você não tem permissão para registrar recebimentos.';
    END IF;
    IF op.stage='cancelado' THEN RAISE EXCEPTION 'A operação foi cancelada.'; END IF;
    IF _amount IS NULL OR _amount::text IN ('NaN','Infinity','-Infinity')
      OR _amount <> round(_amount,2) OR _amount < op.site_package_customer_received OR _amount > op.site_package_customer_total THEN
      RAISE EXCEPTION 'Informe o total já recebido entre o valor registrado e o total da venda.';
    END IF;
    IF _amount=op.site_package_customer_received THEN RETURN op.id; END IF;
    IF _expected_received IS DISTINCT FROM op.site_package_customer_received THEN
      RAISE EXCEPTION 'O recebimento mudou. Reabra a operação antes de registrar outro valor.';
    END IF;
    UPDATE public.operations SET site_package_customer_received=_amount,
      customer_payment_status=CASE WHEN _amount=site_package_customer_total THEN 'pago' ELSE 'parcial' END,
      updated_at=now() WHERE id=op.id;
    INSERT INTO public.travel_file_events(file_id,agency_id,event_type,payload)
      VALUES(f.id,f.agency_id,'site_package_receipt',jsonb_build_object('note','Recebimento do cliente registrado em Operações.','actor_id',auth.uid()));
    RETURN op.id;
  END IF;
  IF NOT private.site_package_operations_enabled(f.agency_id) OR f.status IN ('cancelled','sale_confirmed','in_operation','trip_completed') THEN
    RAISE EXCEPTION 'O atendimento simplificado não está disponível para este pedido.';
  END IF;
  IF NOT public.can_team('reservations.manage') OR NOT public.can_team('opportunities.edit') THEN
    RAISE EXCEPTION 'Você não tem permissão para atualizar este atendimento.';
  END IF;
  SELECT * INTO s FROM public.travel_file_services t WHERE t.file_id=f.id AND t.agency_id=f.agency_id AND t.snapshot->>'site_package'='true' FOR UPDATE;
  IF NOT FOUND OR (SELECT count(*) FROM public.travel_file_services t WHERE t.file_id=f.id AND t.status<>'cancelled')<>1 THEN
    RAISE EXCEPTION 'Este atendimento simplificado exige um único pacote ativo.';
  END IF;

  -- Check the row under its lock; a different tab may have revised the offer.
  IF _action IN ('conditions','unavailable','accept','book','receipt') THEN
    IF (_expected_updated_at IS NOT NULL AND _expected_updated_at IS DISTINCT FROM s.updated_at)
       OR (_expected_updated_at IS NULL AND s.snapshot ? 'package_revision')
       OR (_included_services IS NOT NULL AND _expected_updated_at IS NULL) THEN
      RAISE EXCEPTION 'As condições mudaram. Reabra a solicitação antes de continuar.';
    END IF;
  END IF;
  IF _included_services IS NOT NULL AND _action IS DISTINCT FROM 'conditions' THEN
    RAISE EXCEPTION 'Os itens só podem ser alterados em Revisar condições.';
  END IF;

  CASE _action
    WHEN 'check' THEN
      IF s.status NOT IN ('requested','reconfirming','unavailable') THEN RAISE EXCEPTION 'O pacote não pode voltar para conferência.'; END IF;
      service_status := 'reconfirming'; file_status := 'awaiting_reconfirmation'; step_key := 'checking';
    WHEN 'conditions' THEN
      IF s.status IN ('booked','paid','issued','delivered','cancelled') THEN RAISE EXCEPTION 'O pacote já saiu da conferência.'; END IF;
      IF _amount IS NULL OR _amount::text IN ('NaN','Infinity','-Infinity')
        OR _amount <= 0 OR _amount >= 10000000000 OR _amount<>round(_amount,2) THEN RAISE EXCEPTION 'Informe um valor total válido.'; END IF;
      current_items := CASE WHEN jsonb_typeof(s.snapshot->'included_services')='array' THEN s.snapshot->'included_services' ELSE '[]'::jsonb END;
      next_snapshot := s.snapshot;
      IF _included_services IS NOT NULL THEN
        IF jsonb_typeof(_included_services) <> 'array' OR octet_length(_included_services::text)>24000 THEN
          RAISE EXCEPTION 'Confira os itens do pacote.';
        END IF;
        IF jsonb_array_length(_included_services) NOT BETWEEN 1 AND 30 OR EXISTS (
          SELECT 1 FROM jsonb_array_elements(_included_services) item
          WHERE jsonb_typeof(item)<>'object' OR coalesce(jsonb_typeof(item->'name'),'')<>'string'
             OR coalesce(jsonb_typeof(item->'type'),'')<>'string' OR coalesce(jsonb_typeof(item->'detail'),'')<>'string'
             OR length(btrim(item->>'name')) NOT BETWEEN 1 AND 160
             OR length(btrim(item->>'type'))>80 OR length(btrim(item->>'detail'))>500
        ) THEN RAISE EXCEPTION 'Informe de 1 a 30 itens válidos, com nome e descrição dentro dos limites.'; END IF;
        SELECT jsonb_agg(jsonb_build_object('name',btrim(item->>'name'),'type',btrim(item->>'type'),'detail',btrim(item->>'detail')) ORDER BY ix)
          INTO next_items FROM jsonb_array_elements(_included_services) WITH ORDINALITY AS j(item,ix);
        -- Compare the visible fields, not extra attributes from the original offer.
        items_changed := next_items IS DISTINCT FROM (
          SELECT coalesce(jsonb_agg(jsonb_build_object('name',btrim(coalesce(item->>'name','')),
            'type',btrim(coalesce(item->>'type','')),'detail',btrim(coalesce(item->>'detail',''))) ORDER BY ix),'[]'::jsonb)
          FROM jsonb_array_elements(current_items) WITH ORDINALITY AS j(item,ix)
        );
        IF items_changed THEN
          next_snapshot := s.snapshot || jsonb_build_object(
            'original_included_services',coalesce(s.snapshot->'original_included_services',current_items),
            'included_services',next_items,
            'package_revision',coalesce((s.snapshot->>'package_revision')::int,0)+1);
        END IF;
      END IF;
      IF NOT items_changed AND _amount IS NOT DISTINCT FROM s.reconfirmed_amount
         AND s.status='awaiting_client' AND o.site_package_next_action IN ('waiting_client','book_supplier') THEN RETURN NULL; END IF;
      -- Keep a revision marker even if only the price changed, to stop an old tab
      -- from accepting or booking unseen terms.
      IF NOT items_changed AND _amount IS DISTINCT FROM s.reconfirmed_amount AND _expected_updated_at IS NOT NULL THEN
        next_snapshot := next_snapshot || jsonb_build_object('package_revision',coalesce((s.snapshot->>'package_revision')::int,0)+1);
      END IF;
      UPDATE public.travel_file_services SET reconfirmed_amount=_amount,snapshot=next_snapshot WHERE id=s.id;
      service_status := 'awaiting_client'; file_status := 'awaiting_client'; step_key := 'waiting_client';
    WHEN 'unavailable' THEN
      IF s.status IN ('booked','paid','issued','delivered','cancelled') THEN RAISE EXCEPTION 'O pacote já saiu da conferência.'; END IF;
      IF nullif(btrim(_reason),'') IS NULL THEN RAISE EXCEPTION 'Informe o motivo ou uma alternativa.'; END IF;
      service_status := 'unavailable'; file_status := 'awaiting_reconfirmation'; step_key := 'unavailable';
    WHEN 'accept' THEN
      IF s.status<>'awaiting_client' OR coalesce(s.reconfirmed_amount,0)<=0 THEN RAISE EXCEPTION 'Registre primeiro as condições enviadas ao cliente.'; END IF;
      service_status := 'awaiting_client'; file_status := 'awaiting_client'; step_key := 'book_supplier';
    WHEN 'book' THEN
      IF s.status<>'awaiting_client' OR o.site_package_next_action IS DISTINCT FROM 'book_supplier'
         OR coalesce(s.reconfirmed_amount,0)<=0 OR provider IS NULL THEN
        RAISE EXCEPTION 'Informe o fornecedor e confirme que o cliente aceitou as condições.';
      END IF;
      UPDATE public.travel_file_services SET supplier_name=provider WHERE id=s.id;
      service_status := 'booked'; file_status := 'awaiting_client'; step_key := 'waiting_receipt';
    WHEN 'receipt' THEN
      -- Only the owner may close the CRM stage through this pilot. This avoids
      -- bypassing per-stage permissions delegated to team members.
      IF auth.uid() IS DISTINCT FROM f.agency_id OR NOT public.can_team('reservations.financial.manage')
        OR NOT public.can_team('operations.create') THEN
        RAISE EXCEPTION 'No piloto, só o titular da agência pode registrar o sinal e abrir a operação.';
      END IF;
      total := s.reconfirmed_amount;
      IF s.status<>'booked' OR nullif(btrim(s.supplier_name),'') IS NULL OR coalesce(total,0)<=0 THEN
        RAISE EXCEPTION 'Confirme primeiro a reserva com o fornecedor.';
      END IF;
      IF _amount IS NULL OR _amount::text IN ('NaN','Infinity','-Infinity')
        OR _amount<=0 OR _amount>total OR _amount<>round(_amount,2) THEN
        RAISE EXCEPTION 'Informe um recebimento maior que zero e até o total da venda.';
      END IF;
      IF o.stage='lost' THEN RAISE EXCEPTION 'Reabra a oportunidade antes de registrar o sinal.'; END IF;
      SELECT id INTO closed_stage FROM public.pipeline_stages
        WHERE user_id=f.agency_id AND legacy_key='closed' ORDER BY is_default DESC, position, id LIMIT 1;
      IF o.stage_id IS NOT NULL AND closed_stage IS NULL THEN RAISE EXCEPTION 'O funil não tem uma etapa Fechada configurada.'; END IF;
      IF EXISTS (SELECT 1 FROM public.operations x WHERE x.opportunity_id=o.id
         AND (x.user_id<>f.agency_id OR x.travel_file_id IS DISTINCT FROM f.id))
         OR op.id IS NOT NULL
         OR EXISTS (SELECT 1 FROM public.sales x WHERE x.opportunity_id=o.id OR x.travel_file_id=f.id)
      THEN
        RAISE EXCEPTION 'Esta oportunidade já tem uma operação ou venda. Revise o vínculo existente; nenhum cartão novo foi criado.';
      END IF;
      INSERT INTO public.operations (user_id,client_id,opportunity_id,title,destination,
        travel_start_date,travel_end_date,passengers_count,sale_amount,stage,payment_status,customer_payment_status,
        supplier_payment_status,position,travel_file_id,conversion_key,flow_origin,
        site_package_customer_total,site_package_customer_received,site_package_currency)
      VALUES (f.agency_id,f.client_id,o.id,coalesce(f.trip_name,'Pacote solicitado'),f.primary_destination,
        f.start_date,f.end_date,f.passengers_count,total,'venda_confirmada','pendente',
        CASE WHEN _amount=total THEN 'pago' ELSE 'parcial' END,'pendente',0,
        f.id,'file:'||f.id::text,'site_package',total,_amount,f.currency)
      RETURNING id INTO op_id;
      INSERT INTO public.operation_services (operation_id,user_id,source_travel_file_service_id,service_type,name,
        supplier,destination,start_date,end_date,amount,service_data,is_confirmed,is_paid,is_issued,is_delivered,position)
      VALUES (op_id,f.agency_id,s.id,s.service_type,s.product_name,s.supplier_name,s.destination,
        s.start_date,s.end_date,total,s.snapshot||jsonb_build_object('currency',f.currency),true,false,false,false,0);
      UPDATE public.travel_file_services SET sold_amount=total,updated_at=now() WHERE id=s.id;
      UPDATE public.travel_files SET status='in_operation',final_sale_amount=total,
        operation_id=op_id,confirmed_at=now(),updated_at=now() WHERE id=f.id;
      UPDATE public.opportunities SET stage='closed',stage_id=closed_stage,site_package_next_action='in_operation',
        estimated_value=total,updated_at=now() WHERE id=o.id;
      INSERT INTO public.opportunity_history (opportunity_id, from_stage, to_stage)
        VALUES(o.id,coalesce((SELECT name FROM public.pipeline_stages WHERE id=o.stage_id),o.stage,'Em atendimento'),'Fechado');
    ELSE
      RAISE EXCEPTION 'Ação não reconhecida.';
  END CASE;

  IF _action<>'receipt' THEN
    UPDATE public.travel_file_services SET status=service_status,updated_at=now() WHERE id=s.id;
    UPDATE public.travel_files SET status=file_status,updated_at=now() WHERE id=f.id;
    UPDATE public.opportunities SET site_package_next_action=step_key,updated_at=now() WHERE id=o.id;
  END IF;
  INSERT INTO public.travel_file_events(file_id,agency_id,event_type,payload)
    VALUES(f.id,f.agency_id,'site_package_'||_action,jsonb_strip_nulls(jsonb_build_object(
      'note',nullif(left(btrim(_reason),500),''),'actor_id',auth.uid(),
      'previous_amount',CASE WHEN _action='conditions' THEN s.reconfirmed_amount END,
      'reconfirmed_amount',CASE WHEN _action='conditions' THEN _amount END,
      'previous_included_services',CASE WHEN items_changed THEN current_items END,
      'revised_included_services',CASE WHEN items_changed THEN next_items END)));
  RETURN op_id;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.site_package_operations_apply_revision(uuid,text,numeric,text,text,numeric,timestamptz,jsonb) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.site_package_operations_apply_revision(uuid,text,numeric,text,text,numeric,timestamptz,jsonb) TO authenticated;
--> statement-breakpoint
-- Old clients remain usable for non-revised records and read-only paths; they
-- cannot accept conditions they did not load.
CREATE OR REPLACE FUNCTION public.site_package_operations_apply(
  _file_id uuid, _action text, _amount numeric DEFAULT NULL, _supplier text DEFAULT NULL, _reason text DEFAULT NULL,
  _expected_received numeric DEFAULT NULL
) RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
  SELECT public.site_package_operations_apply_revision($1,$2,$3,$4,$5,$6,NULL,NULL);
$$;
