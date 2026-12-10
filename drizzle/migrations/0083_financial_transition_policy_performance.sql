ALTER POLICY financial_transition_read ON public.financial_transition_views USING (user_id=(select auth.uid()));
ALTER POLICY financial_transition_insert ON public.financial_transition_views WITH CHECK(user_id=(select auth.uid()));
ALTER POLICY financial_transition_update ON public.financial_transition_views USING(user_id=(select auth.uid())) WITH CHECK(user_id=(select auth.uid()));