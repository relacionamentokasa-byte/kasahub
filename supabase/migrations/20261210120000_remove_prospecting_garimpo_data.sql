-- Remove only CRM records created by the retired Prospecção (Garimpo) module.
-- Shared CRM stages, clients, contacts, proposals and other unrelated records remain untouched.
DO $$
BEGIN
  IF to_regclass('public.leads') IS NULL THEN
    RETURN;
  END IF;

  IF to_regclass('public.lead_activities') IS NOT NULL THEN
    DELETE FROM public.lead_activities
    WHERE lead_id IN (
      SELECT id FROM public.leads WHERE source = 'Prospecção Ativa (Garimpo)'
    );
  END IF;

  IF to_regclass('public.lead_tasks') IS NOT NULL THEN
    DELETE FROM public.lead_tasks
    WHERE lead_id IN (
      SELECT id FROM public.leads WHERE source = 'Prospecção Ativa (Garimpo)'
    );
  END IF;

  IF to_regclass('public.client_timeline_events') IS NOT NULL THEN
    DELETE FROM public.client_timeline_events
    WHERE lead_id IN (
      SELECT id FROM public.leads WHERE source = 'Prospecção Ativa (Garimpo)'
    );
  END IF;

  DELETE FROM public.leads
  WHERE source = 'Prospecção Ativa (Garimpo)';
END $$;
