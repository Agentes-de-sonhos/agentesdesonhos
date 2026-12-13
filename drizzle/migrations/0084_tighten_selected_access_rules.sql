DROP POLICY IF EXISTS "Authenticated users can read comments" ON public.community_post_comments;
DROP POLICY IF EXISTS "Authenticated users can read likes" ON public.community_post_likes;

DROP POLICY IF EXISTS "Anyone can insert hotel rx cache" ON public.hotel_rx_cache;

ALTER POLICY "Users can insert cruise moderation log" ON public.cruise_review_moderation_log
  WITH CHECK (moderated_by = (select auth.uid()));

ALTER POLICY "Authenticated users can upload media files" ON storage.objects
  WITH CHECK (bucket_id = 'media-files' AND owner_id = (select auth.uid())::text);
ALTER POLICY "Authenticated users can upload supplier logos" ON storage.objects
  WITH CHECK (bucket_id = 'supplier-logos' AND owner_id = (select auth.uid())::text);
ALTER POLICY "Users upload showcase images" ON storage.objects
  WITH CHECK (bucket_id = 'showcase-images' AND owner_id = (select auth.uid())::text);

ALTER POLICY "Anyone can view ticket attachments" ON storage.objects
  USING (bucket_id = 'ticket-attachments' AND (owner_id = (select auth.uid())::text OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))));