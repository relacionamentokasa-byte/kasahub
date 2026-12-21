ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS service_type text NOT NULL DEFAULT 'team'
    CHECK (service_type IN ('team', 'third_party', 'mixed', 'monthly')),
  ADD COLUMN IF NOT EXISTS billing_recurrence text NOT NULL DEFAULT 'one_time'
    CHECK (billing_recurrence IN ('one_time', 'monthly')),
  ADD COLUMN IF NOT EXISTS price_origin text NOT NULL DEFAULT 'automatic'
    CHECK (price_origin IN ('workbook', 'automatic', 'manual', 'import'));

CREATE TABLE IF NOT EXISTS public.service_price_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  price_type text NOT NULL CHECK (price_type IN ('practiced', 'minimum', 'recommended')),
  price numeric NOT NULL CHECK (price >= 0),
  origin text NOT NULL CHECK (origin IN ('workbook', 'automatic', 'manual', 'import')),
  changed_at timestamptz NOT NULL DEFAULT now(),
  changed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS service_price_history_service_id_changed_at_idx
  ON public.service_price_history(service_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS service_price_history_changed_by_idx
  ON public.service_price_history(changed_by);

GRANT SELECT, INSERT ON public.service_price_history TO authenticated;
GRANT ALL ON public.service_price_history TO service_role;
ALTER TABLE public.service_price_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read service price history" ON public.service_price_history;
CREATE POLICY "Team reads service price history"
  ON public.service_price_history FOR SELECT TO authenticated
  USING ((select public.is_team_member((select auth.uid()))));

DROP POLICY IF EXISTS "Authenticated users can insert service price history" ON public.service_price_history;
CREATE POLICY "Team inserts service price history"
  ON public.service_price_history FOR INSERT TO authenticated
  WITH CHECK ((select public.is_team_member((select auth.uid()))) AND changed_by = (select auth.uid()));