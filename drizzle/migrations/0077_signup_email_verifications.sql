CREATE TABLE public.signup_email_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  verified_at timestamptz,
  token_hash text,
  token_expires_at timestamptz,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX signup_email_verifications_email_idx
  ON public.signup_email_verifications (email, created_at DESC);

GRANT ALL ON public.signup_email_verifications TO service_role;

ALTER TABLE public.signup_email_verifications ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.signup_email_verifications IS
  'Service-role only: e-mail codes for agent signup (edge function signup-email-verification). No policies on purpose.';