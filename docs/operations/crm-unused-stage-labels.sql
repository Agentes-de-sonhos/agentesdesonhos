-- One-time update: never run on page load. Includes closed/lost opportunities.
-- Keep identifiers, positions, permissions, history and custom funnels unchanged.
UPDATE public.pipeline_stages AS p
SET name = CASE p.legacy_key
  WHEN 'negotiation' THEN 'Ajustes'
  WHEN 'follow_up' THEN 'Negociação'
  WHEN 'lost' THEN 'Perdido'
END
WHERE p.is_default = true
  AND ((p.legacy_key = 'negotiation' AND p.name = 'Negociação / Ajustes')
    OR (p.legacy_key = 'follow_up' AND p.name = 'Follow-up')
    OR (p.legacy_key = 'lost' AND p.name = 'Perdido / Arquivado'))
  AND NOT EXISTS (SELECT 1 FROM public.opportunities o WHERE o.user_id = p.user_id)
  AND NOT EXISTS (SELECT 1 FROM public.operations op WHERE op.user_id = p.user_id AND op.opportunity_id IS NOT NULL)
  AND NOT EXISTS (SELECT 1 FROM public.quotes q WHERE q.user_id = p.user_id AND q.opportunity_id IS NOT NULL)
  AND NOT EXISTS (SELECT 1 FROM public.pipeline_stages custom WHERE custom.user_id = p.user_id AND NOT custom.is_default)
RETURNING id, user_id, legacy_key, name;