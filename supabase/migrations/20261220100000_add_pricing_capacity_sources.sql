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
