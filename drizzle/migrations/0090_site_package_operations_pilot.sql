-- Pilot permission is managed independently of the public-offer configuration.
CREATE TABLE IF NOT EXISTS private.site_package_operations_pilot (
  agency_id uuid PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT false
);
--> statement-breakpoint
REVOKE ALL ON private.site_package_operations_pilot FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
ALTER TABLE public.opportunities ADD COLUMN IF NOT EXISTS site_package_next_action text;
--> statement-breakpoint
ALTER TABLE public.operations
  ADD COLUMN IF NOT EXISTS site_package_customer_total numeric(12,2),
  ADD COLUMN IF NOT EXISTS site_package_customer_received numeric(12,2),
  ADD COLUMN IF NOT EXISTS site_package_currency text;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION private.site_package_operations_enabled(_agency uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (SELECT 1 FROM private.site_package_operations_pilot p
    JOIN public.agency_offer_settings cfg ON cfg.agency_owner_id=p.agency_id
    WHERE p.agency_id=_agency AND p.enabled AND cfg.enabled AND cfg.booking_requests_from_site)
    AND NOT public.agency_has_entitlement(_agency, 'unified_workflow_v2')
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION private.site_package_operations_enabled(uuid) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.site_package_operations_status(_file_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
DECLARE f public.travel_files;
BEGIN
  f := private.assert_travel_file_access(_file_id, 'reservations.view');
  RETURN jsonb_build_object('next_action',(SELECT o.site_package_next_action FROM public.opportunities o
    WHERE o.id=f.opportunity_id AND o.user_id=f.agency_id AND o.site_offer_booking_id=f.id),
    'enabled', f.source_site_request_id IS NOT NULL AND (private.site_package_operations_enabled(f.agency_id) OR EXISTS (
      SELECT 1 FROM public.operations op WHERE op.travel_file_id=f.id
        AND op.user_id=f.agency_id AND op.site_package_customer_total IS NOT NULL
    )));
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.site_package_operations_status(uuid) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.site_package_operations_status(uuid) TO authenticated;
--> statement-breakpoint

-- Guard manual closing from the CRM: use the same receipt workflow instead.
CREATE OR REPLACE FUNCTION private.guard_site_package_opportunity_close()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
BEGIN
  IF NEW.site_offer_booking_id IS NOT NULL
    AND coalesce((SELECT s.legacy_key FROM public.pipeline_stages s WHERE s.id=NEW.stage_id),NEW.stage)='closed'
    AND coalesce((SELECT s.legacy_key FROM public.pipeline_stages s WHERE s.id=OLD.stage_id),OLD.stage) IS DISTINCT FROM 'closed'
    AND private.site_package_operations_enabled(NEW.user_id)
    AND NOT EXISTS (SELECT 1 FROM public.operations op
      WHERE op.user_id=NEW.user_id AND op.opportunity_id=NEW.id AND op.travel_file_id=NEW.site_offer_booking_id
        AND op.site_package_customer_received>0)
  THEN
    RAISE EXCEPTION 'Confirme a reserva e registre o sinal no cartão da oportunidade antes de fechar.';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION private.guard_site_package_opportunity_close() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
DROP TRIGGER IF EXISTS trg_guard_site_package_opportunity_close ON public.opportunities;
--> statement-breakpoint
CREATE TRIGGER trg_guard_site_package_opportunity_close BEFORE UPDATE OF stage, stage_id ON public.opportunities
FOR EACH ROW EXECUTE FUNCTION private.guard_site_package_opportunity_close();
--> statement-breakpoint

-- Normal operation edits can still change dates, stages and checklists,
-- but the customer receipt and agreed amount can only be changed by the RPC.
CREATE OR REPLACE FUNCTION private.guard_site_package_receipt_columns()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public
AS $$
BEGIN
  IF current_user IN ('authenticated','anon') THEN
    IF TG_OP='INSERT' THEN
      IF NEW.site_package_customer_total IS NOT NULL OR NEW.site_package_customer_received IS NOT NULL
        OR NEW.site_package_currency IS NOT NULL THEN
        RAISE EXCEPTION 'Registre o recebimento pelo atendimento do pacote.';
      END IF;
    ELSIF NEW.site_package_customer_total IS DISTINCT FROM OLD.site_package_customer_total
      OR NEW.site_package_customer_received IS DISTINCT FROM OLD.site_package_customer_received
      OR NEW.site_package_currency IS DISTINCT FROM OLD.site_package_currency
      OR (OLD.site_package_customer_total IS NOT NULL AND (
        NEW.customer_payment_status IS DISTINCT FROM OLD.customer_payment_status
        OR NEW.sale_amount IS DISTINCT FROM OLD.sale_amount
        OR NEW.travel_file_id IS DISTINCT FROM OLD.travel_file_id
        OR NEW.opportunity_id IS DISTINCT FROM OLD.opportunity_id
      )) THEN
      RAISE EXCEPTION 'Atualize o recebimento do cliente no controle da operação.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS trg_guard_site_package_receipt_columns ON public.operations;
--> statement-breakpoint
CREATE TRIGGER trg_guard_site_package_receipt_columns BEFORE INSERT OR UPDATE ON public.operations
FOR EACH ROW EXECUTE FUNCTION private.guard_site_package_receipt_columns();
--> statement-breakpoint

-- Amount denotes accumulated cash actually received, in the sale currency.
-- This never calls a payment provider and never marks a supplier as paid.
CREATE OR REPLACE FUNCTION public.site_package_operations_apply(
  _file_id uuid, _action text, _amount numeric DEFAULT NULL, _supplier text DEFAULT NULL, _reason text DEFAULT NULL,
  _expected_received numeric DEFAULT NULL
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

  CASE _action
    WHEN 'check' THEN
      IF s.status NOT IN ('requested','reconfirming','unavailable') THEN RAISE EXCEPTION 'O pacote não pode voltar para conferência.'; END IF;
      service_status := 'reconfirming'; file_status := 'awaiting_reconfirmation'; step_key := 'checking';
    WHEN 'conditions' THEN
      IF s.status IN ('booked','paid','issued','delivered','cancelled') THEN RAISE EXCEPTION 'O pacote já saiu da conferência.'; END IF;
      IF _amount IS NULL OR _amount::text IN ('NaN','Infinity','-Infinity')
        OR _amount <= 0 OR _amount >= 10000000000 OR _amount<>round(_amount,2) THEN RAISE EXCEPTION 'Informe um valor total válido.'; END IF;
      IF _amount IS NOT DISTINCT FROM s.reconfirmed_amount AND s.status='awaiting_client' AND o.site_package_next_action='waiting_client' THEN RETURN NULL; END IF;
      UPDATE public.travel_file_services SET reconfirmed_amount=_amount WHERE id=s.id;
      service_status := 'awaiting_client'; file_status := 'awaiting_client'; step_key := 'waiting_client';
    WHEN 'unavailable' THEN
      IF s.status IN ('booked','paid','issued','delivered','cancelled') THEN RAISE EXCEPTION 'O pacote já saiu da conferência.'; END IF;
      IF nullif(btrim(_reason),'') IS NULL THEN RAISE EXCEPTION 'Informe o motivo ou uma alternativa.'; END IF;
      service_status := 'unavailable'; file_status := 'awaiting_reconfirmation'; step_key := 'unavailable';
    WHEN 'accept' THEN
      IF s.status<>'awaiting_client' OR coalesce(s.reconfirmed_amount,0)<=0 THEN RAISE EXCEPTION 'Registre primeiro as condições enviadas ao cliente.'; END IF;
      service_status := 'awaiting_client'; file_status := 'awaiting_client'; step_key := 'book_supplier';
    WHEN 'book' THEN
      IF s.status<>'awaiting_client' OR coalesce(s.reconfirmed_amount,0)<=0 OR provider IS NULL THEN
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
      'note',nullif(left(btrim(_reason),500),''),'actor_id',auth.uid())));
  RETURN op_id;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.site_package_operations_apply(uuid,text,numeric,text,text,numeric) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.site_package_operations_apply(uuid,text,numeric,text,text,numeric) TO authenticated;
