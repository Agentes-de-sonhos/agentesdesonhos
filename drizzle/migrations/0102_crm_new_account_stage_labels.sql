CREATE OR REPLACE FUNCTION public.seed_default_pipeline_stages(_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public
AS $function$
BEGIN
  IF EXISTS (SELECT 1 FROM public.pipeline_stages WHERE user_id = _user_id) THEN
    RETURN;
  END IF;
  INSERT INTO public.pipeline_stages (user_id, name, position, color, legacy_key, is_default) VALUES
    (_user_id, 'Nova oportunidade', 0, 'blue', 'new_contact', true),
    (_user_id, 'Em Atendimento', 1, 'amber', 'in_service', true),
    (_user_id, 'Orçamento em Criação', 2, 'orange', 'quote_creating', true),
    (_user_id, 'Orçamento Enviado', 3, 'violet', 'quote_sent', true),
    (_user_id, 'Ajustes', 4, 'rose', 'negotiation', true),
    (_user_id, 'Negociação', 5, 'sky', 'follow_up', true),
    (_user_id, 'Fechado', 6, 'emerald', 'closed', true),
    (_user_id, 'Perdido', 7, 'slate', 'lost', true);
END;
$function$;