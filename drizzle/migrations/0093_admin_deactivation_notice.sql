-- Per-user, private notice. Never disclose it before authentication.
CREATE TABLE private.account_deactivation_notices (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  notice text NOT NULL CHECK (char_length(notice) BETWEEN 1 AND 500)
);
--> statement-breakpoint
ALTER TABLE private.account_deactivation_notices ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON TABLE private.account_deactivation_notices FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.admin_set_account_access_with_notice(
  _user_id uuid, _is_active boolean, _notice text DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
DECLARE
  actor uuid := auth.uid();
  clean_notice text := NULLIF(btrim(_notice, E' \t\n\r'), '');
BEGIN
  IF actor IS NULL OR public.has_role(actor, 'admin') IS DISTINCT FROM TRUE OR public.is_user_active(actor) IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION 'Acesso negado: apenas administradores ativos' USING ERRCODE = '42501';
  END IF;
  IF _user_id IS NULL OR _is_active IS NULL THEN
    RAISE EXCEPTION 'Parâmetros inválidos' USING ERRCODE = '22023';
  END IF;
  IF actor = _user_id AND NOT _is_active THEN
    RAISE EXCEPTION 'Você não pode desativar sua própria conta' USING ERRCODE = '22023';
  END IF;
  IF char_length(clean_notice) > 500 THEN
    RAISE EXCEPTION 'A mensagem pode ter até 500 caracteres' USING ERRCODE = '22023';
  END IF;
  UPDATE public.subscriptions SET is_active=_is_active WHERE user_id=_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'A conta não tem um registro de acesso para atualizar' USING ERRCODE = '22023';
  END IF;
  IF _is_active OR clean_notice IS NULL THEN
    DELETE FROM private.account_deactivation_notices WHERE user_id=_user_id;
  ELSE
    INSERT INTO private.account_deactivation_notices(user_id,notice) VALUES (_user_id,clean_notice)
    ON CONFLICT (user_id) DO UPDATE SET notice=EXCLUDED.notice;
  END IF;
  INSERT INTO public.admin_action_logs(admin_user_id,target_user_id,action,details)
  VALUES (actor,_user_id,CASE WHEN _is_active THEN 'user_activated' ELSE 'user_deactivated' END,
    jsonb_build_object('is_active',_is_active,'custom_notice',NOT _is_active AND clean_notice IS NOT NULL));
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.admin_set_account_access_with_notice(uuid,boolean,text) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.admin_set_account_access_with_notice(uuid,boolean,text) TO authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.my_account_access_status()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
DECLARE
  actor uuid := auth.uid();
  active boolean;
  user_notice text;
BEGIN
  IF actor IS NULL THEN RAISE EXCEPTION 'Autenticação necessária' USING ERRCODE='42501'; END IF;
  active := public.is_user_active(actor);
  IF active IS FALSE THEN
    SELECT n.notice INTO user_notice FROM private.account_deactivation_notices n WHERE n.user_id=actor;
  END IF;
  RETURN jsonb_build_object('active',active,'notice',user_notice);
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.my_account_access_status() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.my_account_access_status() TO authenticated;
--> statement-breakpoint
-- Also clear notices when existing admin or billing flows restore access.
CREATE OR REPLACE FUNCTION private.clear_restored_account_notice()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
BEGIN
  IF NEW.is_active IS TRUE AND OLD.is_active IS DISTINCT FROM TRUE THEN
    DELETE FROM private.account_deactivation_notices WHERE user_id=NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION private.clear_restored_account_notice() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE TRIGGER clear_restored_account_notice AFTER UPDATE OF is_active ON public.subscriptions
FOR EACH ROW EXECUTE FUNCTION private.clear_restored_account_notice();
