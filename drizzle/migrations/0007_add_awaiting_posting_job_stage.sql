-- Add a dedicated posting-waiting stage between client waiting and completion.
ALTER TABLE public.jobs DROP CONSTRAINT IF EXISTS jobs_status_check;
ALTER TABLE public.jobs ADD CONSTRAINT jobs_status_check
  CHECK (status = ANY (ARRAY[
    'not_started'::text,
    'in_progress'::text,
    'review'::text,
    'paused'::text,
    'awaiting_post'::text,
    'adjustments'::text,
    'done'::text,
    'cancelled'::text
  ]));

DO $$
DECLARE
  target_order integer;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.job_stages WHERE lower(name) = 'aguardando postagem'
  ) THEN
    SELECT COALESCE(
      MIN(order_index) FILTER (WHERE is_done),
      MAX(order_index) + 1,
      0
    )
    INTO target_order
    FROM public.job_stages;

    UPDATE public.job_stages
    SET order_index = order_index + 1
    WHERE order_index >= target_order;

    INSERT INTO public.job_stages (name, color, order_index, is_done)
    VALUES ('Aguardando postagem', '#8B5CF6', target_order, false);
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_stages TO authenticated;
GRANT ALL ON public.job_stages TO service_role;
