ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS nationality text;

CREATE TABLE public.weekly_summary_views (
  user_id uuid NOT NULL,
  week_start date NOT NULL,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, week_start)
);

GRANT SELECT, INSERT ON public.weekly_summary_views TO authenticated;
GRANT ALL ON public.weekly_summary_views TO service_role;

ALTER TABLE public.weekly_summary_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own weekly summary views"
  ON public.weekly_summary_views FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own weekly summary views"
  ON public.weekly_summary_views FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);