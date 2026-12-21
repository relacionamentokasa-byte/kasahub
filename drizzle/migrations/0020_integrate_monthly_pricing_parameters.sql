ALTER TABLE public.pricing_settings
  ADD COLUMN IF NOT EXISTS fixed_monthly_costs numeric NOT NULL DEFAULT 2500 CHECK (fixed_monthly_costs >= 0),
  ADD COLUMN IF NOT EXISTS variable_monthly_costs numeric NOT NULL DEFAULT 0 CHECK (variable_monthly_costs >= 0),
  ADD COLUMN IF NOT EXISTS team_members numeric NOT NULL DEFAULT 1 CHECK (team_members >= 0),
  ADD COLUMN IF NOT EXISTS productive_hours_per_member numeric NOT NULL DEFAULT 160 CHECK (productive_hours_per_member >= 0),
  ADD COLUMN IF NOT EXISTS internal_hourly_cost numeric NOT NULL DEFAULT 0 CHECK (internal_hourly_cost >= 0),
  ADD COLUMN IF NOT EXISTS tax_percent numeric NOT NULL DEFAULT 0 CHECK (tax_percent >= 0 AND tax_percent <= 100),
  ADD COLUMN IF NOT EXISTS commission_percent numeric NOT NULL DEFAULT 0 CHECK (commission_percent >= 0 AND commission_percent <= 100),
  ADD COLUMN IF NOT EXISTS max_discount_percent numeric NOT NULL DEFAULT 0 CHECK (max_discount_percent >= 0 AND max_discount_percent <= 100);
UPDATE public.pricing_settings SET fixed_monthly_costs = structure_cost WHERE fixed_monthly_costs = 2500 AND structure_cost <> 2500;
ALTER POLICY "Team reads pricing settings" ON public.pricing_settings USING ((select public.is_team_member((select auth.uid()))));
ALTER POLICY "Admins manage pricing settings" ON public.pricing_settings WITH CHECK ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'ceo')));
ALTER POLICY "Admins update pricing settings" ON public.pricing_settings USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'ceo'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'ceo')));
ALTER POLICY "Admins read pricing history" ON public.pricing_settings_history USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'ceo')));
CREATE INDEX IF NOT EXISTS pricing_settings_updated_by_idx ON public.pricing_settings(updated_by);
CREATE INDEX IF NOT EXISTS pricing_history_settings_idx ON public.pricing_settings_history(pricing_settings_id);
CREATE INDEX IF NOT EXISTS pricing_history_changed_by_idx ON public.pricing_settings_history(changed_by);