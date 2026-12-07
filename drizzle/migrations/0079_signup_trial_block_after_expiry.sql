ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS trial_expired boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.subscriptions_end_trial_on_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF (NEW.plan IS DISTINCT FROM OLD.plan
      OR (NEW.stripe_subscription_id IS NOT NULL
          AND NEW.stripe_subscription_id IS DISTINCT FROM OLD.stripe_subscription_id)) THEN
    -- Assinou ou teve o plano trocado durante o teste: o teste acaba sem bloquear.
    IF OLD.is_trial AND NEW.is_trial THEN
      NEW.is_trial := false;
      IF NEW.expires_at IS NOT DISTINCT FROM OLD.trial_ends_at THEN
        NEW.expires_at := NULL;
      END IF;
    END IF;
    -- Assinou ou recebeu um plano depois do teste encerrado: libera a conta.
    IF OLD.trial_expired AND NEW.trial_expired THEN
      NEW.trial_expired := false;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.expire_trial_subscriptions()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_count integer;
BEGIN
  WITH upd AS (
    UPDATE public.subscriptions
       SET plan = 'start', is_trial = false, trial_expired = true, expires_at = NULL, updated_at = now()
     WHERE is_trial AND trial_ends_at <= now()
    RETURNING 1
  )
  SELECT count(*) INTO v_count FROM upd;
  RETURN v_count;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.expire_trial_subscriptions() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_trial_subscriptions() TO service_role;

-- Teste encerrado sem assinatura (da própria conta ou da conta principal do colaborador).
CREATE OR REPLACE FUNCTION public.trial_access_blocked()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.subscriptions s
     WHERE s.user_id = COALESCE(
             (SELECT m.agency_id FROM public.agency_team_members m
               WHERE m.auth_user_id = auth.uid() AND m.status = 'active'
               ORDER BY m.created_at LIMIT 1),
             auth.uid())
       AND s.stripe_subscription_id IS NULL
       AND (s.trial_expired OR (s.is_trial AND s.trial_ends_at <= now()))
  );
$$;

REVOKE EXECUTE ON FUNCTION public.trial_access_blocked() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.trial_access_blocked() TO authenticated, service_role;