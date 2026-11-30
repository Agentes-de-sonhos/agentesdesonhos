CREATE TABLE public.support_ticket_email_queue (
 ticket_id uuid PRIMARY KEY REFERENCES public.support_tickets(id) ON DELETE CASCADE,
 message_id uuid NOT NULL REFERENCES public.ticket_messages(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'pending',
 attempts integer NOT NULL DEFAULT 0,
 next_attempt_at timestamptz NOT NULL DEFAULT now(),
 locked_at timestamptz,
 provider_id text,
 last_error text,
 created_at timestamptz NOT NULL DEFAULT now(),
 sent_at timestamptz
);
GRANT ALL ON public.support_ticket_email_queue TO service_role;
REVOKE ALL ON public.support_ticket_email_queue FROM anon, authenticated;
ALTER TABLE public.support_ticket_email_queue ENABLE ROW LEVEL SECURITY;
CREATE POLICY support_email_service_only ON public.support_ticket_email_queue FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE FUNCTION public.queue_support_ticket_email() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id=NEW.ticket_id AND t.user_id=NEW.sender_id)
 AND NOT EXISTS (SELECT 1 FROM public.ticket_messages m WHERE m.ticket_id=NEW.ticket_id AND m.id<>NEW.id)
 THEN
  INSERT INTO public.support_ticket_email_queue(ticket_id,message_id) VALUES (NEW.ticket_id,NEW.id) ON CONFLICT (ticket_id) DO NOTHING;
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.queue_support_ticket_email() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER support_ticket_email_on_first_message AFTER INSERT ON public.ticket_messages FOR EACH ROW EXECUTE FUNCTION public.queue_support_ticket_email();

CREATE FUNCTION public.claim_support_ticket_emails(p_limit integer DEFAULT 10)
RETURNS TABLE(ticket_id uuid, subject text, category text, content text, user_name text, agency_name text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 RETURN QUERY
 WITH due AS (
  SELECT q.ticket_id FROM public.support_ticket_email_queue q
  WHERE q.status IN ('pending','sending') AND q.attempts<5 AND q.next_attempt_at<=now()
   AND (q.locked_at IS NULL OR q.locked_at<now()-interval '10 minutes')
  ORDER BY q.created_at FOR UPDATE SKIP LOCKED LIMIT least(greatest(coalesce(p_limit,10),1),50)
 ), claimed AS (
  UPDATE public.support_ticket_email_queue q SET status='sending', attempts=q.attempts+1, locked_at=now()
  FROM due WHERE q.ticket_id=due.ticket_id RETURNING q.ticket_id,q.message_id
 )
 SELECT c.ticket_id,t.subject,t.category,m.content,p.name,p.agency_name
 FROM claimed c JOIN public.support_tickets t ON t.id=c.ticket_id
 JOIN public.ticket_messages m ON m.id=c.message_id
 LEFT JOIN public.profiles p ON p.user_id=t.user_id;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_support_ticket_emails(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_support_ticket_emails(integer) TO service_role;

CREATE FUNCTION public.complete_support_ticket_email(p_ticket_id uuid, p_provider_id text, p_error text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 UPDATE public.support_ticket_email_queue q
 SET status=CASE WHEN nullif(p_provider_id,'') IS NOT NULL THEN 'sent' WHEN q.attempts>=5 THEN 'failed' ELSE 'pending' END,
 provider_id=nullif(p_provider_id,''), last_error=left(p_error,300), locked_at=NULL,
 next_attempt_at=now()+interval '1 minute',
 sent_at=CASE WHEN nullif(p_provider_id,'') IS NOT NULL THEN now() ELSE NULL END
 WHERE q.ticket_id=p_ticket_id AND q.status='sending';
END;
$$;
REVOKE ALL ON FUNCTION public.complete_support_ticket_email(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_support_ticket_email(uuid,text,text) TO service_role;