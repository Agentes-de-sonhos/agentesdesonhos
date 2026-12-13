-- Helpers ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_platform_access()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    OR (
      COALESCE((SELECT s.is_active FROM public.subscriptions s WHERE s.user_id = auth.uid() LIMIT 1), true)
      AND (
        public.has_role(auth.uid(), 'fornecedor'::public.app_role)
        OR NOT public.trial_access_blocked()
      )
    )
  )
$$;
REVOKE EXECUTE ON FUNCTION public.has_platform_access() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_platform_access() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.survey_is_active(_survey_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.surveys s WHERE s.id = _survey_id AND s.is_active = true)
$$;

CREATE OR REPLACE FUNCTION public.showcase_accepts_stats(_showcase_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.agency_showcases s
    WHERE s.id = _showcase_id AND (s.is_active = true OR s.user_id = auth.uid())
  )
$$;

CREATE OR REPLACE FUNCTION public.business_card_accepts_stats(_card_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.business_cards c
    WHERE c.id = _card_id AND (c.is_active = true OR c.user_id = auth.uid())
  )
$$;
REVOKE EXECUTE ON FUNCTION public.survey_is_active(uuid), public.showcase_accepts_stats(uuid), public.business_card_accepts_stats(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.survey_is_active(uuid), public.showcase_accepts_stats(uuid), public.business_card_accepts_stats(uuid) TO anon, authenticated, service_role;

-- Shared content: valid accounts only ------------------------------------
DROP POLICY "Authenticated can view quiz options" ON public.quiz_options;
CREATE POLICY "Valid accounts can view quiz options" ON public.quiz_options FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated can view quiz questions" ON public.quiz_questions;
CREATE POLICY "Valid accounts can view quiz questions" ON public.quiz_questions FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated can view exam options" ON public.trail_exam_options;
CREATE POLICY "Valid accounts can view exam options" ON public.trail_exam_options FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated can view exam questions" ON public.trail_exam_questions;
CREATE POLICY "Valid accounts can view exam questions" ON public.trail_exam_questions FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated can view trail materials" ON public.trail_materials;
CREATE POLICY "Valid accounts can view trail materials" ON public.trail_materials FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated can view trail linked materials" ON public.trail_linked_materials;
CREATE POLICY "Valid accounts can view trail linked materials" ON public.trail_linked_materials FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated users can view trail speakers" ON public.trail_speakers;
CREATE POLICY "Valid accounts can view trail speakers" ON public.trail_speakers FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));

DROP POLICY "Authenticated users can view modules" ON public.mentorship_modules;
CREATE POLICY "Valid accounts can view modules" ON public.mentorship_modules FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated users can view lessons" ON public.mentorship_lessons;
CREATE POLICY "Valid accounts can view lessons" ON public.mentorship_lessons FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated users can view materials" ON public.mentorship_materials;
CREATE POLICY "Valid accounts can view materials" ON public.mentorship_materials FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated users can view videos" ON public.mentorship_videos;
CREATE POLICY "Valid accounts can view videos" ON public.mentorship_videos FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated users can view meetings" ON public.mentorship_meetings;
CREATE POLICY "Valid accounts can view meetings" ON public.mentorship_meetings FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));

DROP POLICY "Authenticated users can read feedback_settings" ON public.feedback_settings;
CREATE POLICY "Valid accounts can read feedback settings" ON public.feedback_settings FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Anyone can read academy settings" ON public.academy_settings;
CREATE POLICY "Valid accounts can read academy settings" ON public.academy_settings FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated read platform settings" ON public.platform_settings;
CREATE POLICY "Valid accounts can read platform settings" ON public.platform_settings FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated can read subcategories" ON public.client_subcategories;
CREATE POLICY "Valid accounts can read subcategories" ON public.client_subcategories FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Anyone can view vitrine categories" ON public.vitrine_categories;
CREATE POLICY "Valid accounts can view vitrine categories" ON public.vitrine_categories FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated users can view air_blocks" ON public.air_blocks;
CREATE POLICY "Valid accounts can view air blocks" ON public.air_blocks FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Leitura pública companhias" ON public.companhias_maritimas;
CREATE POLICY "Contas válidas leem companhias" ON public.companhias_maritimas FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Leitura pública companhias_perfis" ON public.companhias_maritimas_perfis;
CREATE POLICY "Contas válidas leem companhias_perfis" ON public.companhias_maritimas_perfis FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));

DROP POLICY "Premium users can view questions" ON public.qa_questions;
CREATE POLICY "Valid accounts can view questions" ON public.qa_questions FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Anyone can view answers" ON public.qa_answers;
CREATE POLICY "Valid accounts can view answers" ON public.qa_answers FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Users can view all likes" ON public.qa_answer_likes;
CREATE POLICY "Valid accounts can view answer likes" ON public.qa_answer_likes FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Users can view all votes" ON public.qa_answer_votes;
CREATE POLICY "Valid accounts can view answer votes" ON public.qa_answer_votes FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));

DROP POLICY "Authenticated users can read reviews" ON public.operator_reviews;
CREATE POLICY "Valid accounts can read operator reviews" ON public.operator_reviews FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Anyone authenticated can read supplier reviews" ON public.supplier_reviews;
CREATE POLICY "Valid accounts can read supplier reviews" ON public.supplier_reviews FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Anyone can read supplier likes" ON public.supplier_likes;
CREATE POLICY "Valid accounts can read supplier likes" ON public.supplier_likes FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated users can read cruise reviews" ON public.cruise_reviews;
CREATE POLICY "Valid accounts can read cruise reviews" ON public.cruise_reviews FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated users can read advisor reviews" ON public.advisor_reviews;
CREATE POLICY "Valid accounts can read advisor reviews" ON public.advisor_reviews FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Anyone authenticated can view comments" ON public.benefit_comments;
CREATE POLICY "Valid accounts can view benefit comments" ON public.benefit_comments FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Anyone can view likes" ON public.news_likes;
CREATE POLICY "Valid accounts can view news likes" ON public.news_likes FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Authenticated users can view community highlights" ON public.community_highlights;
CREATE POLICY "Valid accounts can view community highlights" ON public.community_highlights FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "monthly_awards_read_auth" ON public.community_monthly_awards;
CREATE POLICY "monthly_awards_read_valid_accounts" ON public.community_monthly_awards FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));
DROP POLICY "Users can view all points for ranking" ON public.gamification_points;
CREATE POLICY "Valid accounts can view points for ranking" ON public.gamification_points FOR SELECT TO authenticated USING ((SELECT public.has_platform_access()));

-- Server/admin-only data: no direct read for regular accounts ----------------
DROP POLICY "Allow authenticated read" ON public.flight_cache;
DROP POLICY "Anyone authenticated can read place_cache" ON public.place_cache;
DROP POLICY "auth users can read chunks" ON public.help_center_chunks;
DROP POLICY "Catalog readable by authenticated" ON public.team_permission_catalog;
DROP POLICY "news_curation_select_auth" ON public.news_curation;
DROP POLICY "Anyone can view promoter settings" ON public.promoter_settings;

-- Public (no sign-in) submissions ----------------------------------------
DROP POLICY "Anyone can read survey questions" ON public.survey_questions;
CREATE POLICY "Anyone can read questions of active surveys" ON public.survey_questions FOR SELECT TO anon, authenticated USING ((SELECT public.survey_is_active(survey_id)));
DROP POLICY "Anyone can submit responses" ON public.survey_responses;
CREATE POLICY "Anyone can answer active surveys" ON public.survey_responses FOR INSERT TO anon, authenticated WITH CHECK (public.survey_is_active(survey_id));
DROP POLICY "Anyone can insert stats" ON public.showcase_stats;
CREATE POLICY "Visits recorded for existing showcases" ON public.showcase_stats FOR INSERT TO anon, authenticated
  WITH CHECK (event_type IN ('page_view','item_click','item_action') AND public.showcase_accepts_stats(showcase_id));
DROP POLICY "Anyone can insert card stats" ON public.business_card_stats;
CREATE POLICY "Visits recorded for existing cards" ON public.business_card_stats FOR INSERT TO anon, authenticated
  WITH CHECK (event_type IN ('page_view','social_click','button_click','whatsapp_click','website_click','email_click','vcard_download','phone_click') AND public.business_card_accepts_stats(card_id));

-- Storage: no-login uploads limited to the exact shapes the forms produce ----
DROP POLICY "Allow anonymous uploads for public cards" ON storage.objects;
CREATE POLICY "Allow anonymous uploads for public cards" ON storage.objects FOR INSERT TO anon
  WITH CHECK (bucket_id = 'avatars' AND name ~* '^public-cards/logo_[0-9]{10,16}\.(jpg|jpeg|png|webp)$');
DROP POLICY "Anon upload temp tour guide files" ON storage.objects;
CREATE POLICY "Anon upload temp tour guide files" ON storage.objects FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'tour-guides-gallery' AND name ~* '^temp/[a-z0-9-]{4,64}/(avatar-)?[0-9a-f-]{36}\.(jpg|jpeg|png|webp|gif|heic|heif|avif)$');