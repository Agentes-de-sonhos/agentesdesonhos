CREATE TABLE public.client_area_carts (
  account_id uuid PRIMARY KEY REFERENCES public.client_area_accounts(id) ON DELETE CASCADE,
  agency_id uuid NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.client_area_carts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.client_area_carts TO service_role;
ALTER TABLE public.client_area_carts ENABLE ROW LEVEL SECURITY;