CREATE INDEX IF NOT EXISTS idx_job_attachments_job_id ON public.job_attachments (job_id);
CREATE INDEX IF NOT EXISTS idx_job_checklist_job_id ON public.job_checklist (job_id);
CREATE INDEX IF NOT EXISTS idx_jobs_client_id ON public.jobs (client_id);
CREATE INDEX IF NOT EXISTS idx_jobs_project_id ON public.jobs (project_id);
CREATE INDEX IF NOT EXISTS idx_jobs_service_id ON public.jobs (service_id);
CREATE INDEX IF NOT EXISTS idx_jobs_editorial_post_id ON public.jobs (editorial_post_id);

ANALYZE public.job_attachments;
ANALYZE public.job_checklist;
ANALYZE public.jobs;