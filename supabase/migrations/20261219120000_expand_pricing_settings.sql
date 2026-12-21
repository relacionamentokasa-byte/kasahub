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
