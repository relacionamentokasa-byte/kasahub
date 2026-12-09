CREATE TABLE IF NOT EXISTS public.job_share_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  partner_id uuid REFERENCES public.partners(id) ON DELETE SET NULL,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  revoked_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_accessed_at timestamptz
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_share_links TO authenticated;
GRANT ALL ON public.job_share_links TO service_role;
ALTER TABLE public.job_share_links ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_job_share_links_job_id
  ON public.job_share_links(job_id);
CREATE INDEX IF NOT EXISTS idx_job_share_links_partner_id
  ON public.job_share_links(partner_id);
CREATE INDEX IF NOT EXISTS idx_job_share_links_created_by
  ON public.job_share_links(created_by);

DROP POLICY IF EXISTS "Team can manage job share links" ON public.job_share_links;
CREATE POLICY "Team can manage job share links" ON public.job_share_links
  FOR ALL TO authenticated
  USING ((select public.is_team_member((select auth.uid()))))
  WITH CHECK ((select public.is_team_member((select auth.uid()))));

ALTER TABLE public.job_attachments
  ADD COLUMN IF NOT EXISTS share_link_id uuid REFERENCES public.job_share_links(id) ON DELETE SET NULL;

ALTER TABLE public.job_attachments
  ADD COLUMN IF NOT EXISTS uploaded_by_partner_id uuid REFERENCES public.partners(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_job_attachments_share_link_id
  ON public.job_attachments(share_link_id);

CREATE INDEX IF NOT EXISTS idx_job_attachments_uploaded_by_partner_id
  ON public.job_attachments(uploaded_by_partner_id);