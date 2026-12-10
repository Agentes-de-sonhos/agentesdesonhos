CREATE TABLE public.financial_transition_settings (id boolean PRIMARY KEY DEFAULT true CHECK(id), released_at timestamptz NOT NULL DEFAULT now(), transition_days integer NOT NULL DEFAULT 60 CHECK(transition_days BETWEEN 1 AND 365));
GRANT ALL ON public.financial_transition_settings TO service_role;
ALTER TABLE public.financial_transition_settings ENABLE ROW LEVEL SECURITY;
INSERT INTO public.financial_transition_settings(id) VALUES (true);
CREATE TABLE public.financial_transition_views (user_id uuid PRIMARY KEY, dismissed_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE ON public.financial_transition_views TO authenticated;
GRANT ALL ON public.financial_transition_views TO service_role;
ALTER TABLE public.financial_transition_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY financial_transition_read ON public.financial_transition_views FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE POLICY financial_transition_insert ON public.financial_transition_views FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid());
CREATE POLICY financial_transition_update ON public.financial_transition_views FOR UPDATE TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
CREATE FUNCTION public.financial_transition_state() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); started timestamptz; days integer; registered timestamptz;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Autenticação necessária'; END IF;
 SELECT released_at,transition_days INTO started,days FROM public.financial_transition_settings WHERE id=true;
 SELECT created_at INTO registered FROM auth.users WHERE id=uid;
 RETURN jsonb_build_object('legacy',COALESCE(registered<started AND now()<started+make_interval(days=>days),false),'dismissed',EXISTS(SELECT 1 FROM public.financial_transition_views WHERE user_id=uid));
END;$$;
REVOKE ALL ON FUNCTION public.financial_transition_state() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.financial_transition_state() TO authenticated,service_role;