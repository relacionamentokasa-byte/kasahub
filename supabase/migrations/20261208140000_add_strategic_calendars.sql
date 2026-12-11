CREATE TABLE IF NOT EXISTS public.strategic_action_calendars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  strategic_node_id uuid NOT NULL REFERENCES public.strategic_nodes(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(trim(name)) > 0),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS strategic_action_calendars_node_name_idx
  ON public.strategic_action_calendars(strategic_node_id, lower(trim(name)));

CREATE INDEX IF NOT EXISTS strategic_action_calendars_node_idx
  ON public.strategic_action_calendars(strategic_node_id, sort_order, created_at);

ALTER TABLE public.strategic_action_calendars ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.strategic_action_calendars TO authenticated;
GRANT ALL ON public.strategic_action_calendars TO service_role;

DROP POLICY IF EXISTS "Team can manage strategic action calendars"
  ON public.strategic_action_calendars;
CREATE POLICY "Team can manage strategic action calendars"
  ON public.strategic_action_calendars
  FOR ALL TO authenticated
  USING (public.is_team_member(auth.uid()))
  WITH CHECK (public.is_team_member(auth.uid()));

DROP POLICY IF EXISTS "Clients can read their strategic action calendars"
  ON public.strategic_action_calendars;
CREATE POLICY "Clients can read their strategic action calendars"
  ON public.strategic_action_calendars
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1
    FROM public.strategic_nodes AS node
    JOIN public.strategic_plans AS plan ON plan.id = node.plan_id
    JOIN public.clients AS client ON client.id = plan.client_id
    WHERE node.id = strategic_action_calendars.strategic_node_id
      AND client.portal_user_id = auth.uid()
  ));

DROP TRIGGER IF EXISTS strategic_action_calendars_updated
  ON public.strategic_action_calendars;
CREATE TRIGGER strategic_action_calendars_updated
  BEFORE UPDATE ON public.strategic_action_calendars
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.strategic_action_jobs
  ADD COLUMN IF NOT EXISTS calendar_id uuid;

INSERT INTO public.strategic_action_calendars (strategic_node_id, name, sort_order)
SELECT node.id, 'Calendário principal', 0
FROM public.strategic_nodes AS node
WHERE node.type = 'action'
ON CONFLICT DO NOTHING;

UPDATE public.strategic_action_jobs AS execution
SET calendar_id = calendar.id
FROM public.strategic_action_calendars AS calendar
WHERE calendar.strategic_node_id = execution.strategic_node_id
  AND lower(trim(calendar.name)) = 'calendário principal'
  AND execution.calendar_id IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'strategic_action_jobs_calendar_id_fkey'
      AND conrelid = 'public.strategic_action_jobs'::regclass
  ) THEN
    ALTER TABLE public.strategic_action_jobs
      ADD CONSTRAINT strategic_action_jobs_calendar_id_fkey
      FOREIGN KEY (calendar_id)
      REFERENCES public.strategic_action_calendars(id)
      ON DELETE CASCADE;
  END IF;
END $$;

ALTER TABLE public.strategic_action_jobs
  ALTER COLUMN calendar_id SET NOT NULL;

ALTER TABLE public.strategic_action_jobs
  DROP CONSTRAINT IF EXISTS strategic_action_jobs_strategic_node_id_planning_month_key;

DROP INDEX IF EXISTS public.strategic_action_jobs_strategic_node_id_planning_month_key;

CREATE UNIQUE INDEX IF NOT EXISTS strategic_action_jobs_calendar_month_unique_idx
  ON public.strategic_action_jobs(calendar_id, planning_month);

CREATE OR REPLACE FUNCTION public.validate_strategic_action_job_project()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  action_client_id uuid;
  calendar_node_id uuid;
  project_client_id uuid;
  job_client_id uuid;
  job_project_id uuid;
  job_node_id uuid;
  job_planning_month text;
BEGIN
  SELECT plan.client_id, calendar.strategic_node_id
    INTO action_client_id, calendar_node_id
  FROM public.strategic_nodes AS node
  JOIN public.strategic_plans AS plan ON plan.id = node.plan_id
  JOIN public.strategic_action_calendars AS calendar
    ON calendar.id = NEW.calendar_id
  WHERE node.id = NEW.strategic_node_id
    AND node.type = 'action'
    AND plan.status = 'active';

  IF action_client_id IS NULL OR calendar_node_id <> NEW.strategic_node_id THEN
    RAISE EXCEPTION
      'A execução precisa estar vinculada a um calendário da mesma ação estratégica ativa.';
  END IF;

  IF NEW.project_id IS NOT NULL THEN
    SELECT client_id
      INTO project_client_id
    FROM public.projects
    WHERE id = NEW.project_id;

    IF project_client_id IS NULL OR project_client_id <> action_client_id THEN
      RAISE EXCEPTION
        'A campanha precisa pertencer ao mesmo cliente da ação estratégica.';
    END IF;
  END IF;

  IF NEW.job_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT
    client_id,
    project_id,
    strategic_node_id,
    planning_month
    INTO job_client_id, job_project_id, job_node_id, job_planning_month
  FROM public.jobs
  WHERE id = NEW.job_id;

  IF job_client_id IS NULL THEN
    RAISE EXCEPTION 'A entrega vinculada não possui um cliente válido.';
  END IF;

  IF job_client_id <> action_client_id THEN
    RAISE EXCEPTION
      'A entrega precisa pertencer ao mesmo cliente da ação estratégica.';
  END IF;

  IF NEW.project_id IS DISTINCT FROM job_project_id THEN
    RAISE EXCEPTION
      'A entrega precisa permanecer na campanha desta execução mensal.';
  END IF;

  IF job_node_id IS NOT NULL AND job_node_id <> NEW.strategic_node_id THEN
    RAISE EXCEPTION
      'A entrega está vinculada a outra ação estratégica.';
  END IF;

  IF job_planning_month IS NOT NULL
     AND job_planning_month <> NEW.planning_month THEN
    RAISE EXCEPTION
      'A entrega está vinculada a outro mês de planejamento.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS strategic_action_jobs_project_validation
  ON public.strategic_action_jobs;
CREATE TRIGGER strategic_action_jobs_project_validation
  BEFORE INSERT OR UPDATE OF calendar_id, project_id, strategic_node_id, planning_month, job_id
  ON public.strategic_action_jobs
  FOR EACH ROW EXECUTE FUNCTION public.validate_strategic_action_job_project();

CREATE OR REPLACE FUNCTION public.ensure_strategic_monthly_campaign(
  p_strategic_node_id uuid,
  p_planning_month text,
  p_calendar_id uuid,
  p_name text
)
RETURNS TABLE (
  execution_id uuid,
  project_id uuid,
  project_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  action_client_id uuid;
  calendar_node_id uuid;
  existing_execution_id uuid;
  existing_project_id uuid;
  existing_job_id uuid;
  job_project_id uuid;
  job_client_id uuid;
  job_node_id uuid;
  job_planning_month text;
  campaign_name text;
  generated_project_name text;
  conflicting_execution_id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_team_member(auth.uid()) THEN
    RAISE EXCEPTION 'Apenas membros da equipe podem criar campanhas estratégicas.'
      USING ERRCODE = '42501';
  END IF;

  IF p_planning_month IS NULL
    OR p_planning_month !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' THEN
    RAISE EXCEPTION 'O mês da execução precisa estar no formato AAAA-MM.';
  END IF;

  SELECT plan.client_id, calendar.strategic_node_id
    INTO action_client_id, calendar_node_id
  FROM public.strategic_nodes AS node
  JOIN public.strategic_plans AS plan ON plan.id = node.plan_id
  JOIN public.strategic_action_calendars AS calendar
    ON calendar.id = p_calendar_id
  WHERE node.id = p_strategic_node_id
    AND node.type = 'action'
    AND plan.status = 'active'
  FOR UPDATE OF node;

  IF action_client_id IS NULL OR calendar_node_id <> p_strategic_node_id THEN
    RAISE EXCEPTION
      'O calendário precisa pertencer à ação estratégica ativa.';
  END IF;

  INSERT INTO public.strategic_action_jobs (
    strategic_node_id,
    planning_month,
    calendar_id
  )
  VALUES (
    p_strategic_node_id,
    p_planning_month,
    p_calendar_id
  )
  ON CONFLICT (calendar_id, planning_month) DO NOTHING;

  SELECT
    execution.id,
    execution.project_id,
    execution.job_id
    INTO existing_execution_id, existing_project_id, existing_job_id
  FROM public.strategic_action_jobs AS execution
  WHERE execution.calendar_id = p_calendar_id
    AND execution.planning_month = p_planning_month
  FOR UPDATE OF execution;

  IF existing_job_id IS NOT NULL THEN
    SELECT
      client_id,
      project_id,
      strategic_node_id,
      planning_month
      INTO job_client_id, job_project_id, job_node_id, job_planning_month
    FROM public.jobs
    WHERE id = existing_job_id;

    IF job_client_id IS NULL THEN
      RAISE EXCEPTION 'A entrega vinculada não possui um cliente válido.';
    END IF;

    IF job_client_id <> action_client_id THEN
      RAISE EXCEPTION 'A entrega vinculada pertence a outro cliente.';
    END IF;

    IF job_node_id IS NOT NULL AND job_node_id <> p_strategic_node_id THEN
      RAISE EXCEPTION 'A entrega vinculada pertence a outra ação estratégica.';
    END IF;

    IF job_planning_month IS NOT NULL
       AND job_planning_month <> p_planning_month THEN
      RAISE EXCEPTION 'A entrega vinculada pertence a outro mês de planejamento.';
    END IF;

    IF existing_project_id IS NOT NULL
       AND job_project_id IS DISTINCT FROM existing_project_id THEN
      RAISE EXCEPTION 'A entrega vinculada precisa permanecer na campanha desta execução mensal.';
    END IF;

    IF existing_project_id IS NULL AND job_project_id IS NOT NULL THEN
      existing_project_id := job_project_id;
    END IF;

    IF existing_project_id IS NULL THEN
      RAISE EXCEPTION 'A entrega legada vinculada precisa ser revisada antes de criar a campanha desta execução mensal.';
    END IF;
  END IF;

  IF existing_project_id IS NOT NULL THEN
    SELECT name
      INTO generated_project_name
    FROM public.projects
    WHERE id = existing_project_id
      AND client_id = action_client_id;

    IF generated_project_name IS NULL THEN
      RAISE EXCEPTION 'A campanha desta execução não pertence ao cliente da ação estratégica.';
    END IF;

    SELECT execution.id
      INTO conflicting_execution_id
    FROM public.strategic_action_jobs AS execution
    WHERE execution.project_id = existing_project_id
      AND execution.id <> existing_execution_id
    LIMIT 1;

    IF conflicting_execution_id IS NOT NULL THEN
      RAISE EXCEPTION 'Esta campanha já está vinculada a outra ação ou mês. Escolha uma campanha diferente.';
    END IF;

    UPDATE public.strategic_action_jobs
    SET project_id = existing_project_id
    WHERE id = existing_execution_id
      AND project_id IS NULL;

    RETURN QUERY SELECT
      existing_execution_id,
      existing_project_id,
      generated_project_name;
    RETURN;
  END IF;

  campaign_name := NULLIF(trim(p_name), '');
  IF campaign_name IS NULL THEN
    campaign_name := 'Campanha estratégica — ' || p_planning_month;
  END IF;

  INSERT INTO public.projects (
    name,
    client_id,
    status,
    type,
    owner_id
  )
  VALUES (
    campaign_name,
    action_client_id,
    'active',
    'special',
    auth.uid()
  )
  RETURNING id, name
    INTO existing_project_id, generated_project_name;

  UPDATE public.strategic_action_jobs
  SET project_id = existing_project_id
  WHERE id = existing_execution_id;

  RETURN QUERY SELECT
    existing_execution_id,
    existing_project_id,
    generated_project_name;
END;
$$;

CREATE OR REPLACE FUNCTION public.ensure_strategic_monthly_campaign(
  p_strategic_node_id uuid,
  p_planning_month text,
  p_name text DEFAULT NULL
)
RETURNS TABLE (
  execution_id uuid,
  project_id uuid,
  project_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  default_calendar_id uuid;
BEGIN
  SELECT id
    INTO default_calendar_id
  FROM public.strategic_action_calendars
  WHERE strategic_node_id = p_strategic_node_id
  ORDER BY sort_order, created_at, id
  LIMIT 1;

  IF default_calendar_id IS NULL THEN
    INSERT INTO public.strategic_action_calendars (strategic_node_id, name, sort_order)
    VALUES (p_strategic_node_id, 'Calendário principal', 0)
    RETURNING id INTO default_calendar_id;
  END IF;

  RETURN QUERY
  SELECT *
  FROM public.ensure_strategic_monthly_campaign(
    p_strategic_node_id,
    p_planning_month,
    default_calendar_id,
    p_name
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.ensure_strategic_monthly_campaign(uuid, text, uuid, text)
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_strategic_monthly_campaign(uuid, text, text)
  TO authenticated;

CREATE INDEX IF NOT EXISTS strategic_action_jobs_calendar_id_idx
  ON public.strategic_action_jobs(calendar_id);
