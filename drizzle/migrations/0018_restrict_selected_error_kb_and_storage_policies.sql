DROP POLICY IF EXISTS "System can insert error logs" ON public.system_errors_log;
CREATE POLICY "System can insert error logs" ON public.system_errors_log
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "kb_team_read" ON public.kb_documents;
CREATE POLICY "kb_team_read" ON public.kb_documents
  FOR SELECT TO authenticated
  USING ((select public.is_team_member((select auth.uid()))));

DROP POLICY IF EXISTS "kb_files_team_read" ON storage.objects;
CREATE POLICY "kb_files_team_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'kasa-knowledge'
    AND (select public.is_team_member((select auth.uid())))
  );

DROP POLICY IF EXISTS "kb_files_owner_update" ON storage.objects;
CREATE POLICY "kb_files_owner_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'kasa-knowledge'
    AND (
      owner = (select auth.uid())
      OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
    )
  )
  WITH CHECK (
    bucket_id = 'kasa-knowledge'
    AND (
      owner = (select auth.uid())
      OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
    )
  );