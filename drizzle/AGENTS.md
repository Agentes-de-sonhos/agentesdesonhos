# Database access rules

- Shared agent content (Academy, mentorships, Q&A, reviews, rankings, reference lists, global settings) is readable only through `(select public.has_platform_access())` (admin, or active subscription and trial not blocked; suppliers exempt from the trial check); server-only caches have no client policy; no-login inserts/uploads validate the parent row, event type or file-name shape via SECURITY DEFINER helpers. Why: the database enforces the same account block the UI applies, never `USING (true)`.
