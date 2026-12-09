CREATE TABLE public.trial_signup_email_queue (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 registered_at timestamptz NOT NULL,
 full_name text NOT NULL, email text NOT NULL, phone text NOT NULL,
 agency_name text NOT NULL, city text NOT NULL, state text NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sending','sent','failed')),
 attempts integer NOT NULL DEFAULT 0,
 next_attempt_at timestamptz NOT NULL DEFAULT now(), locked_at timestamptz,
 provider_id text, last_error text, sent_at timestamptz
);
ALTER TABLE public.trial_signup_email_queue ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.trial_signup_email_queue FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.trial_signup_email_queue TO service_role;

CREATE FUNCTION public.queue_trial_signup_email() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NEW.is_trial IS DISTINCT FROM true OR NEW.trial_started_at IS NULL OR NEW.trial_ends_at IS DISTINCT FROM NEW.trial_started_at + interval '30 days' THEN RETURN NEW; END IF;
 IF TG_OP = 'UPDATE' THEN
  IF OLD.is_trial IS TRUE AND OLD.trial_started_at IS NOT DISTINCT FROM NEW.trial_started_at THEN RETURN NEW; END IF;
 END IF;
 INSERT INTO public.trial_signup_email_queue(user_id,registered_at,full_name,email,phone,agency_name,city,state)
 SELECT u.id,u.created_at,p.name,u.email,p.phone,p.agency_name,p.city,p.state
 FROM auth.users u JOIN public.profiles p ON p.user_id=u.id
 WHERE u.id=NEW.user_id AND EXISTS (
  SELECT 1 FROM public.signup_email_verifications v WHERE v.email=u.email
   AND v.verified_at IS NOT NULL AND v.consumed_at >= now()-interval '10 minutes'
 )
 ON CONFLICT (user_id) DO NOTHING;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.queue_trial_signup_email() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER queue_trial_signup_email AFTER INSERT OR UPDATE OF is_trial,trial_started_at,trial_ends_at ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.queue_trial_signup_email();

CREATE FUNCTION public.claim_trial_signup_emails(p_limit integer DEFAULT 10)
RETURNS TABLE(user_id uuid,registered_at timestamptz,full_name text,email text,phone text,agency_name text,city text,state text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 UPDATE public.trial_signup_email_queue q SET status='failed',locked_at=NULL,last_error=coalesce(q.last_error,'Limite de tentativas atingido.')
 WHERE q.status='sending' AND q.attempts>=5 AND q.locked_at<now()-interval '10 minutes';
 RETURN QUERY WITH due AS (
 SELECT q.user_id FROM public.trial_signup_email_queue q
 WHERE q.status IN ('pending','sending') AND q.attempts<5 AND q.next_attempt_at<=now()
 AND (q.locked_at IS NULL OR q.locked_at<now()-interval '10 minutes')
 ORDER BY q.registered_at FOR UPDATE SKIP LOCKED LIMIT least(greatest(coalesce(p_limit,10),1),50)
 ), claimed AS (
 UPDATE public.trial_signup_email_queue q SET status='sending',attempts=q.attempts+1,locked_at=now()
 FROM due WHERE q.user_id=due.user_id RETURNING q.*
 ) SELECT c.user_id,c.registered_at,c.full_name,c.email,c.phone,c.agency_name,c.city,c.state FROM claimed c;
END;
$$;
CREATE FUNCTION public.complete_trial_signup_email(p_user_id uuid,p_provider_id text,p_error text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 UPDATE public.trial_signup_email_queue q SET
 status=CASE WHEN nullif(p_provider_id,'') IS NOT NULL THEN 'sent' WHEN q.attempts>=5 THEN 'failed' ELSE 'pending' END,
 provider_id=nullif(p_provider_id,''),last_error=left(p_error,300),locked_at=NULL,next_attempt_at=now()+interval '1 minute',
 sent_at=CASE WHEN nullif(p_provider_id,'') IS NOT NULL THEN now() ELSE NULL END
 WHERE q.user_id=p_user_id AND q.status='sending';
END;
$$;
REVOKE ALL ON FUNCTION public.claim_trial_signup_emails(integer),public.complete_trial_signup_email(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_trial_signup_emails(integer),public.complete_trial_signup_email(uuid,text,text) TO service_role;