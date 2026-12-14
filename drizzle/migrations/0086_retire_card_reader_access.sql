DROP FUNCTION IF EXISTS public.save_card_capture_via_token(text, jsonb);
DROP FUNCTION IF EXISTS public.validate_quick_access_token(text);

DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname, tablename FROM pg_policies
           WHERE schemaname = 'public' AND tablename IN ('crm_card_captures', 'admin_quick_access_tokens')
  LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, p.tablename);
  END LOOP;
END $$;

ALTER TABLE public.crm_card_captures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_quick_access_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.crm_card_captures, public.admin_quick_access_tokens FROM anon, authenticated;

COMMENT ON TABLE public.crm_card_captures IS 'DEPRECATED: card reader removed (Dec 2026); no client access, rows deleted';
COMMENT ON TABLE public.admin_quick_access_tokens IS 'DEPRECATED: card reader removed (Dec 2026); no client access, rows deleted';