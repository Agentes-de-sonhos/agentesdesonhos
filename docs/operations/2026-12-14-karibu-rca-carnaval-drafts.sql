-- Manual operation, only in the authorized ADS database after checking tenant configuration.
-- Creates editable drafts for Karibu only. Never run as a deployment migration.
-- After running: review prices, availability, image credits and any source branding in the
-- Karibu panel, then publish there only when explicitly authorized. No public site release here.
BEGIN;

DO $$
DECLARE
  source_owner uuid := public.offer_owner_for_host('immturismo.com.br');
  target_owner uuid := public.offer_owner_for_host('kaributurismo.com.br');
  campaign_slugs text[] := ARRAY[
    'carnaval-2027-gramado', 'carnaval-2027-bonito', 'carnaval-2027-foz-do-iguacu',
    'carnaval-2027-jericoacoara', 'carnaval-2027-buenos-aires', 'carnaval-2027-santiago-do-chile'
  ];
  inserted_count integer;
BEGIN
  IF source_owner IS NULL OR target_owner IS NULL OR target_owner = source_owner
     OR NOT public.offers_module_enabled(target_owner) THEN
    RAISE EXCEPTION 'Confirmar os domínios, os titulares distintos e o módulo de ofertas da Karibu';
  END IF;

  IF (SELECT count(*) FROM public.offers o
      WHERE o.agency_owner_id = source_owner AND o.slug = ANY(campaign_slugs)
        AND 'ofertas' = ANY(o.display_channels)
        AND public.offer_is_live(o)
        AND o.travel_start BETWEEN DATE '2027-02-05' AND DATE '2027-02-07'
        AND o.travel_start > CURRENT_DATE) <> cardinality(campaign_slugs) THEN
    RAISE EXCEPTION 'Nem todas as seis ofertas RCA esperadas estão vigentes na origem; revisar sem copiar lote parcial';
  END IF;

  INSERT INTO public.offers (
    agency_owner_id, origin, slug, status, title, description, category, display_channels,
    destination, travel_start, travel_end, nights, included_services, service_types,
    cover_url, gallery, destination_photos, price_mode, currency, price_from, price_note,
    compare_at_price, max_installments, installment_amount, price_is_cash, payment_conditions
  )
  SELECT target_owner, 'manual', o.slug, 'draft', o.title, o.description, o.category, ARRAY['ofertas'],
    o.destination, o.travel_start, o.travel_end, o.nights, o.included_services, o.service_types,
    o.cover_url, o.gallery, o.destination_photos, o.price_mode, o.currency, o.price_from, o.price_note,
    o.compare_at_price, o.max_installments, o.installment_amount, o.price_is_cash, o.payment_conditions
  FROM public.offers o
  WHERE o.agency_owner_id = source_owner AND o.slug = ANY(campaign_slugs)
    AND 'ofertas' = ANY(o.display_channels) AND public.offer_is_live(o)
    AND o.travel_start BETWEEN DATE '2027-02-05' AND DATE '2027-02-07' AND o.travel_start > CURRENT_DATE
  ON CONFLICT (agency_owner_id, slug) DO NOTHING;

  GET DIAGNOSTICS inserted_count = ROW_COUNT;
  IF (SELECT count(*) FROM public.offers o
      WHERE o.agency_owner_id = target_owner AND o.slug = ANY(campaign_slugs)) <> cardinality(campaign_slugs) THEN
    RAISE EXCEPTION 'As seis ofertas não estão presentes na Karibu; revertendo o lote';
  END IF;
  RAISE NOTICE 'Novos rascunhos: %. Registros existentes preservados.', inserted_count;
END
$$;

COMMIT;
