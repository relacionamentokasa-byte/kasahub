-- =====================================================================
-- APLICAÇÃO MANUAL DAS MIGRATIONS DE PRECIFICAÇÃO/CATÁLOGO
-- Projeto: fduofhsiahyxvlaxthhe
-- Este script é idempotente (pode rodar mais de uma vez sem quebrar).
-- Ordem obrigatória: expansão da tabela -> novos campos -> seed de
-- settings -> drops legados por último.
-- Obs.: a migração 20261219124500 (seed de serviços) NÃO está incluída
-- aqui de propósito — ela criaria registros duplicados ("Plano Presença
-- Digital (mensal)" etc.). Os planos serão cadastrados pela interface,
-- nos registros existentes, após este script rodar.
-- =====================================================================

-- 1) 20261219120000 — expandir pricing_settings
ALTER TABLE public.pricing_settings
  ADD COLUMN IF NOT EXISTS fixed_monthly_costs numeric NOT NULL DEFAULT 2500 CHECK (fixed_monthly_costs >= 0),
  ADD COLUMN IF NOT EXISTS variable_monthly_costs numeric NOT NULL DEFAULT 0 CHECK (variable_monthly_costs >= 0),
  ADD COLUMN IF NOT EXISTS team_members numeric NOT NULL DEFAULT 1 CHECK (team_members >= 0),
  ADD COLUMN IF NOT EXISTS productive_hours_per_member numeric NOT NULL DEFAULT 160 CHECK (productive_hours_per_member >= 0),
  ADD COLUMN IF NOT EXISTS internal_hourly_cost numeric NOT NULL DEFAULT 0 CHECK (internal_hourly_cost >= 0),
  ADD COLUMN IF NOT EXISTS tax_percent numeric NOT NULL DEFAULT 0 CHECK (tax_percent >= 0 AND tax_percent <= 100),
  ADD COLUMN IF NOT EXISTS commission_percent numeric NOT NULL DEFAULT 0 CHECK (commission_percent >= 0 AND commission_percent <= 100),
  ADD COLUMN IF NOT EXISTS max_discount_percent numeric NOT NULL DEFAULT 0 CHECK (max_discount_percent >= 0 AND max_discount_percent <= 100);

UPDATE public.pricing_settings
SET fixed_monthly_costs = structure_cost
WHERE fixed_monthly_costs = 2500 AND structure_cost <> 2500;

-- 2) 20261219123000 — campos de preço nos serviços (CAUSA DO ERRO 400)
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS estimated_hours numeric NOT NULL DEFAULT 0 CHECK (estimated_hours >= 0),
  ADD COLUMN IF NOT EXISTS standard_direct_cost numeric NOT NULL DEFAULT 0 CHECK (standard_direct_cost >= 0),
  ADD COLUMN IF NOT EXISTS current_practiced_price numeric NOT NULL DEFAULT 0 CHECK (current_practiced_price >= 0),
  ADD COLUMN IF NOT EXISTS minimum_price numeric NOT NULL DEFAULT 0 CHECK (minimum_price >= 0),
  ADD COLUMN IF NOT EXISTS recommended_price numeric NOT NULL DEFAULT 0 CHECK (recommended_price >= 0);

-- 3) 20261220100000 — capacidade
ALTER TABLE public.pricing_settings
  ADD COLUMN IF NOT EXISTS workday_hours numeric NOT NULL DEFAULT 8 CHECK (workday_hours >= 0),
  ADD COLUMN IF NOT EXISTS reference_workdays numeric NOT NULL DEFAULT 22 CHECK (reference_workdays >= 0),
  ADD COLUMN IF NOT EXISTS productive_time_percent numeric NOT NULL DEFAULT 60 CHECK (productive_time_percent >= 0 AND productive_time_percent <= 100);

UPDATE public.pricing_settings
SET productive_time_percent = CASE
  WHEN team_members > 0 AND workday_hours > 0 AND reference_workdays > 0
    THEN LEAST(GREATEST((productive_hours_per_member / (workday_hours * reference_workdays)) * 100, 0), 100)
  ELSE 60
END
WHERE productive_time_percent = 60 AND productive_hours_per_member <> 160;

-- 4) 20261220110000 — metadados de catálogo + histórico de preço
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
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS service_price_history_service_id_changed_at_idx
  ON public.service_price_history(service_id, changed_at DESC);

ALTER TABLE public.service_price_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read service price history" ON public.service_price_history;
DROP POLICY IF EXISTS "Team reads service price history" ON public.service_price_history;
CREATE POLICY "Team reads service price history"
  ON public.service_price_history FOR SELECT
  TO authenticated USING (is_team_member(auth.uid()));

DROP POLICY IF EXISTS "Authenticated users can insert service price history" ON public.service_price_history;
DROP POLICY IF EXISTS "Team inserts service price history" ON public.service_price_history;
CREATE POLICY "Team inserts service price history"
  ON public.service_price_history FOR INSERT
  TO authenticated WITH CHECK (is_team_member(auth.uid()));

-- 5) 20261220113000 — remover colunas legadas da precificação antiga
ALTER TABLE IF EXISTS public.pricing_settings
  DROP COLUMN IF EXISTS billable_time_percent,
  DROP COLUMN IF EXISTS billable_days,
  DROP COLUMN IF EXISTS day_rate,
  DROP COLUMN IF EXISTS third_party_multiplier,
  DROP COLUMN IF EXISTS mixed_third_party_multiplier,
  DROP COLUMN IF EXISTS urgency_percent,
  DROP COLUMN IF EXISTS max_freelance_days,
  DROP COLUMN IF EXISTS sizes;

-- 6) 20261220114000 — remover structure_cost (por último)
ALTER TABLE IF EXISTS public.pricing_settings
  DROP COLUMN IF EXISTS structure_cost;

-- Recarrega o cache de schema do PostgREST (senão o erro PGRST204 persiste)
NOTIFY pgrst, 'reload schema';

-- Verificação: deve listar billing_recurrence, estimated_hours etc.
SELECT column_name
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'services'
ORDER BY column_name;
