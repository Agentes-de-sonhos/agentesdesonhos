ALTER TABLE public.quotes
  ADD COLUMN price_basis text NOT NULL DEFAULT 'total'
  CONSTRAINT quotes_price_basis_check CHECK (price_basis IN ('total', 'per_person'));

COMMENT ON COLUMN public.quotes.price_basis IS 'How the presented amount reads to the client: total (whole trip, all passengers) or per_person. Presentation only; total_amount is unchanged.';