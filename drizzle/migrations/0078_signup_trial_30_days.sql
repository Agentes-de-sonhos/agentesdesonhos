ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS is_trial boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS trial_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS trial_ends_at timestamptz;

CREATE INDEX IF NOT EXISTS subscriptions_trial_ends_idx
  ON public.subscriptions (trial_ends_at) WHERE is_trial;

-- Concede o teste grátis do cadastro. Só o servidor chama; nunca concede duas vezes.
CREATE OR REPLACE FUNCTION public.start_signup_trial(_user_id uuid, _plan public.subscription_plan, _days integer)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_ends timestamptz;
BEGIN
  IF _user_id IS NULL OR _plan IS NULL OR _days IS NULL OR _days < 1 OR _days > 365 THEN
    RAISE EXCEPTION 'start_signup_trial: parâmetros inválidos';
  END IF;

  INSERT INTO public.subscriptions AS s
    (user_id, plan, is_active, started_at, expires_at, is_trial, trial_started_at, trial_ends_at)
  VALUES
    (_user_id, _plan, true, now(), now() + make_interval(days => _days), true, now(), now() + make_interval(days => _days))
  ON CONFLICT (user_id) DO UPDATE
    SET plan = EXCLUDED.plan,
        is_active = true,
        started_at = EXCLUDED.started_at,
        expires_at = EXCLUDED.expires_at,
        is_trial = true,
        trial_started_at = EXCLUDED.trial_started_at,
        trial_ends_at = EXCLUDED.trial_ends_at,
        updated_at = now()
    WHERE s.trial_started_at IS NULL AND s.stripe_subscription_id IS NULL
  RETURNING s.trial_ends_at INTO v_ends;

  RETURN v_ends;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.start_signup_trial(uuid, public.subscription_plan, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.start_signup_trial(uuid, public.subscription_plan, integer) TO service_role;

-- Assinou ou teve o plano trocado: o teste acaba e o prazo do teste deixa de valer.
CREATE OR REPLACE FUNCTION public.subscriptions_end_trial_on_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF OLD.is_trial AND NEW.is_trial AND (
       NEW.plan IS DISTINCT FROM OLD.plan
       OR (NEW.stripe_subscription_id IS NOT NULL
           AND NEW.stripe_subscription_id IS DISTINCT FROM OLD.stripe_subscription_id)
     ) THEN
    NEW.is_trial := false;
    IF NEW.expires_at IS NOT DISTINCT FROM OLD.trial_ends_at THEN
      NEW.expires_at := NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_subscriptions_end_trial_on_change ON public.subscriptions;
CREATE TRIGGER trg_subscriptions_end_trial_on_change
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.subscriptions_end_trial_on_change();

-- Teste vencido sem assinatura volta ao plano gratuito.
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
       SET plan = 'start', is_trial = false, expires_at = NULL, updated_at = now()
     WHERE is_trial AND trial_ends_at <= now()
    RETURNING 1
  )
  SELECT count(*) INTO v_count FROM upd;
  RETURN v_count;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.expire_trial_subscriptions() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_trial_subscriptions() TO service_role;

SELECT cron.schedule('expire-trial-subscriptions', '10 * * * *', $cron$ select public.expire_trial_subscriptions(); $cron$);