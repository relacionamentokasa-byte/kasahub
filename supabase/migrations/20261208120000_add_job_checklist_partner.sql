ALTER TABLE public.job_checklist
  ADD COLUMN IF NOT EXISTS partner_id UUID;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'job_checklist_partner_id_fkey'
      AND conrelid = 'public.job_checklist'::regclass
  ) THEN
    ALTER TABLE public.job_checklist
      ADD CONSTRAINT job_checklist_partner_id_fkey
      FOREIGN KEY (partner_id)
      REFERENCES public.partners(id)
      ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_job_checklist_partner_id
  ON public.job_checklist(partner_id);
