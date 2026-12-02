-- Additive rollout. No changes to offer status, expiry, or agency ownership.
ALTER TABLE public.offers
  ADD COLUMN IF NOT EXISTS destination_photos jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (CASE WHEN jsonb_typeof(destination_photos) = 'array' THEN jsonb_array_length(destination_photos) <= 5 ELSE false END),
  ADD COLUMN IF NOT EXISTS installment_amount numeric(12,2) CHECK (installment_amount > 0),
  ADD COLUMN IF NOT EXISTS installments_use_cash_price boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS price_is_cash boolean NOT NULL DEFAULT false;
--> statement-breakpoint
-- Quote sync must not leave confirmed pricing attached to a different quote basis.
CREATE FUNCTION public.offer_clear_changed_synced_terms()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF coalesce(current_setting('app.offer_sync', true), '') = 'on'
    AND ROW(NEW.price_from, NEW.currency, NEW.base_pax, NEW.max_installments, NEW.payment_conditions)
      IS DISTINCT FROM ROW(OLD.price_from, OLD.currency, OLD.base_pax, OLD.max_installments, OLD.payment_conditions)
  THEN
    NEW.installment_amount := NULL;
    NEW.installments_use_cash_price := false;
    NEW.price_is_cash := false;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.offer_clear_changed_synced_terms() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
-- Alphabetical order: run before trg_offers_guard builds the public snapshot.
CREATE TRIGGER trg_offer_clear_changed_synced_terms BEFORE UPDATE ON public.offers
FOR EACH ROW EXECUTE FUNCTION public.offer_clear_changed_synced_terms();
--> statement-breakpoint
-- Append only these public fields, after the existing trigger builds its snapshot.
-- Do not replace the existing snapshot or tenant-scoped public readers.
CREATE FUNCTION public.offer_append_destination_public_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.public_snapshot := coalesce(NEW.public_snapshot, '{}'::jsonb) || jsonb_build_object(
    'destination_photos', NEW.destination_photos,
    'installment_amount', CASE WHEN NEW.price_mode = 'fixed' THEN NEW.installment_amount END,
    'installments_use_cash_price', NEW.price_mode = 'fixed' AND NEW.installments_use_cash_price,
    'price_is_cash', NEW.price_mode = 'fixed' AND NEW.price_is_cash
  );
  RETURN NEW;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.offer_append_destination_public_fields() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE TRIGGER trg_offers_z_destination_public_fields BEFORE INSERT OR UPDATE ON public.offers
FOR EACH ROW EXECUTE FUNCTION public.offer_append_destination_public_fields();
