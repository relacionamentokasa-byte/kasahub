-- Partes que ainda NÃO rodaram no projeto fduofhsiahyxvlaxthhe.
-- Seções 1, 2 e 3 do manual-apply-pricing-catalog.sql já foram aplicadas.
-- Este script é idempotente: pode colar e executar inteiro no SQL Editor.
-- Se der erro em alguma linha, o editor mostra qual — copie o erro pra mim.

-- ===== Seção 4a: colunas novas em services (separadas para falhar individualmente) =====
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS service_type text NOT NULL DEFAULT 'team'
    CHECK (service_type IN ('team', 'third_party', 'mixed', 'monthly'));

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS billing_recurrence text NOT NULL DEFAULT 'one_time'
    CHECK (billing_recurrence IN ('one_time', 'monthly'));

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS price_origin text NOT NULL DEFAULT 'automatic'
    CHECK (price_origin IN ('workbook', 'automatic', 'manual', 'import'));

-- ===== Seção 4b: histórico de preços =====
CREATE TABLE IF NOT EXISTS public.service_price_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  price_type text NOT NULL CHECK (price_type IN ('practiced', 'minimum', 'recommended')),
  price numeric NOT NULL CHECK (price >= 0),
  origin text NOT NULL CHECK (origin IN ('workbook', 'automatic', 'manual', 'import')),
  changed_at timestamptz NOT NULL DEFAULT now(),
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS service_price_history_service_id_changed_at_idx
  ON public.service_price_history(service_id, changed_at DESC);

ALTER TABLE public.service_price_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Team reads service price history" ON public.service_price_history;
CREATE POLICY "Team reads service price history"
  ON public.service_price_history FOR SELECT
  TO authenticated USING (is_team_member(auth.uid()));

DROP POLICY IF EXISTS "Team inserts service price history" ON public.service_price_history;
CREATE POLICY "Team inserts service price history"
  ON public.service_price_history FOR INSERT
  TO authenticated WITH CHECK (is_team_member(auth.uid()));

-- ===== Seção 5: remove colunas legadas de pricing_settings =====
ALTER TABLE IF EXISTS public.pricing_settings DROP COLUMN IF EXISTS billable_time_percent;
ALTER TABLE IF EXISTS public.pricing_settings DROP COLUMN IF EXISTS billable_days;
ALTER TABLE IF EXISTS public.pricing_settings DROP COLUMN IF EXISTS day_rate;
ALTER TABLE IF EXISTS public.pricing_settings DROP COLUMN IF EXISTS third_party_multiplier;
ALTER TABLE IF EXISTS public.pricing_settings DROP COLUMN IF EXISTS mixed_third_party_multiplier;
ALTER TABLE IF EXISTS public.pricing_settings DROP COLUMN IF EXISTS urgency_percent;
ALTER TABLE IF EXISTS public.pricing_settings DROP COLUMN IF EXISTS max_freelance_days;
ALTER TABLE IF EXISTS public.pricing_settings DROP COLUMN IF EXISTS sizes;

-- ===== Seção 6: remove structure_cost =====
ALTER TABLE IF EXISTS public.pricing_settings DROP COLUMN IF EXISTS structure_cost;

-- ===== Recarrega o cache do PostgREST =====
NOTIFY pgrst, 'reload schema';
