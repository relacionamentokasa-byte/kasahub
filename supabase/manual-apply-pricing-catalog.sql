-- Aplicação idempotente do catálogo de precificação da planilha.
-- Execute depois das migrations de precificação no Supabase.

ALTER TABLE public.pricing_settings
  ADD COLUMN IF NOT EXISTS fixed_monthly_costs numeric NOT NULL DEFAULT 2500 CHECK (fixed_monthly_costs >= 0),
  ADD COLUMN IF NOT EXISTS variable_monthly_costs numeric NOT NULL DEFAULT 0 CHECK (variable_monthly_costs >= 0),
  ADD COLUMN IF NOT EXISTS team_members numeric NOT NULL DEFAULT 1 CHECK (team_members >= 0),
  ADD COLUMN IF NOT EXISTS productive_hours_per_member numeric NOT NULL DEFAULT 160 CHECK (productive_hours_per_member >= 0),
  ADD COLUMN IF NOT EXISTS internal_hourly_cost numeric NOT NULL DEFAULT 0 CHECK (internal_hourly_cost >= 0),
  ADD COLUMN IF NOT EXISTS tax_percent numeric NOT NULL DEFAULT 0 CHECK (tax_percent >= 0 AND tax_percent <= 100),
  ADD COLUMN IF NOT EXISTS commission_percent numeric NOT NULL DEFAULT 0 CHECK (commission_percent >= 0 AND commission_percent <= 100),
  ADD COLUMN IF NOT EXISTS max_discount_percent numeric NOT NULL DEFAULT 0 CHECK (max_discount_percent >= 0 AND max_discount_percent <= 100),
  ADD COLUMN IF NOT EXISTS workday_hours numeric NOT NULL DEFAULT 8 CHECK (workday_hours >= 0),
  ADD COLUMN IF NOT EXISTS reference_workdays numeric NOT NULL DEFAULT 22 CHECK (reference_workdays >= 0),
  ADD COLUMN IF NOT EXISTS productive_time_percent numeric NOT NULL DEFAULT 60 CHECK (productive_time_percent >= 0 AND productive_time_percent <= 100);

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS estimated_hours numeric NOT NULL DEFAULT 0 CHECK (estimated_hours >= 0),
  ADD COLUMN IF NOT EXISTS standard_direct_cost numeric NOT NULL DEFAULT 0 CHECK (standard_direct_cost >= 0),
  ADD COLUMN IF NOT EXISTS current_practiced_price numeric NOT NULL DEFAULT 0 CHECK (current_practiced_price >= 0),
  ADD COLUMN IF NOT EXISTS minimum_price numeric NOT NULL DEFAULT 0 CHECK (minimum_price >= 0),
  ADD COLUMN IF NOT EXISTS recommended_price numeric NOT NULL DEFAULT 0 CHECK (recommended_price >= 0),
  ADD COLUMN IF NOT EXISTS service_type text NOT NULL DEFAULT 'team' CHECK (service_type IN ('team', 'third_party', 'mixed', 'monthly')),
  ADD COLUMN IF NOT EXISTS billing_recurrence text NOT NULL DEFAULT 'one_time' CHECK (billing_recurrence IN ('one_time', 'monthly')),
  ADD COLUMN IF NOT EXISTS price_origin text NOT NULL DEFAULT 'automatic' CHECK (price_origin IN ('workbook', 'automatic', 'manual', 'import'));

DO $$
DECLARE
  fixed_costs numeric := 2176.83;
  variable_costs numeric := 1200;
  productive_hours numeric := 422.4;
  internal_hourly_cost numeric := 28.4090909091;
  tax_percent numeric := 6;
  commission_percent numeric := 0;
  desired_margin numeric := 30;
  item record;
  service_id uuid;
  total_cost numeric;
BEGIN
  INSERT INTO public.pricing_settings (
    id,
    base_revenue,
    total_pro_labore,
    fixed_monthly_costs,
    variable_monthly_costs,
    team_members,
    productive_hours_per_member,
    internal_hourly_cost,
    tax_percent,
    commission_percent,
    max_discount_percent,
    profit_percent,
    workday_hours,
    reference_workdays,
    productive_time_percent
  ) VALUES (
    '00000000-0000-0000-0000-000000000001'::uuid,
    11120.25,
    12000,
    fixed_costs,
    variable_costs,
    4,
    productive_hours / 4,
    internal_hourly_cost,
    tax_percent,
    commission_percent,
    10,
    desired_margin,
    8,
    22,
    60
  )
  ON CONFLICT (id) DO UPDATE SET
    base_revenue = EXCLUDED.base_revenue,
    total_pro_labore = EXCLUDED.total_pro_labore,
    fixed_monthly_costs = EXCLUDED.fixed_monthly_costs,
    variable_monthly_costs = EXCLUDED.variable_monthly_costs,
    team_members = EXCLUDED.team_members,
    productive_hours_per_member = EXCLUDED.productive_hours_per_member,
    internal_hourly_cost = EXCLUDED.internal_hourly_cost,
    tax_percent = EXCLUDED.tax_percent,
    commission_percent = EXCLUDED.commission_percent,
    max_discount_percent = EXCLUDED.max_discount_percent,
    profit_percent = EXCLUDED.profit_percent,
    workday_hours = EXCLUDED.workday_hours,
    reference_workdays = EXCLUDED.reference_workdays,
    productive_time_percent = EXCLUDED.productive_time_percent;

  FOR item IN
    SELECT * FROM (VALUES
      (1, 'Folder', 'Design', 'Serviço importado da planilha de precificação.', 2::numeric, 200::numeric, false),
      (2, 'Arte de camiseta', 'Design', 'Serviço importado da planilha de precificação.', 3::numeric, 250::numeric, false),
      (3, 'Outdoor', 'Design', 'Serviço importado da planilha de precificação.', 3::numeric, 250::numeric, false),
      (4, 'Rótulo e cartucho', 'Design', 'Serviço importado da planilha de precificação.', 6::numeric, 400::numeric, false),
      (5, 'Fachada', 'Design', 'Serviço importado da planilha de precificação.', 6::numeric, 500::numeric, false),
      (6, 'Apresentação comercial', 'Design', 'Serviço importado da planilha de precificação.', 8::numeric, 500::numeric, false),
      (7, 'Catálogo', 'Design', 'Serviço importado da planilha de precificação.', 12::numeric, 700::numeric, false),
      (8, 'Identidade visual', 'Branding', 'Serviço importado da planilha de precificação.', 25::numeric, 2500::numeric, false),
      (9, 'Kasa Beauty – Essencial', 'Branding', 'Serviço importado da planilha de precificação.', 20::numeric, 2000::numeric, false),
      (10, 'Kasa Beauty – Expansão', 'Branding', 'Serviço importado da planilha de precificação.', 55::numeric, 6000::numeric, false),
      (11, 'Plano Presença Digital (mensal)', 'Marketing mensal', 'Serviço recorrente mensal importado da planilha de precificação.', 18::numeric, 1300::numeric, true),
      (12, 'Plano Posicionamento Digital (mensal)', 'Marketing mensal', 'Serviço recorrente mensal importado da planilha de precificação.', 32::numeric, 2500::numeric, true),
      (13, 'Plano Autoridade de Marca (mensal)', 'Marketing mensal', 'Serviço recorrente mensal importado da planilha de precificação.', 48::numeric, 4000::numeric, true),
      (14, 'Gestão Completa de Marketing (mensal)', 'Marketing mensal', 'Serviço recorrente mensal importado da planilha de precificação.', 55::numeric, 5000::numeric, true),
      (15, 'Gestão de Tráfego Pago (mensal)', 'Marketing mensal', 'Serviço recorrente mensal importado da planilha de precificação.', 10::numeric, 1200::numeric, true),
      (16, 'Campanha de Lançamento', 'Marketing', 'Serviço importado da planilha de precificação.', 24::numeric, 2500::numeric, false)
    ) AS seed(order_index, name, category, description, estimated_hours, practiced_price, is_monthly)
  LOOP
    total_cost := item.estimated_hours * (
      internal_hourly_cost + (fixed_costs / productive_hours) + (variable_costs / productive_hours)
    );

    SELECT id INTO service_id
    FROM public.services
    WHERE name = item.name
    ORDER BY created_at
    LIMIT 1;

    IF service_id IS NULL THEN
      INSERT INTO public.services (
        name, category, description, is_active, archived_at, order_index,
        estimated_hours, standard_direct_cost, current_practiced_price,
        minimum_price, recommended_price, service_type, billing_recurrence,
        price_origin
      ) VALUES (
        item.name, item.category, item.description, true, NULL, item.order_index,
        item.estimated_hours, 0, item.practiced_price,
        ROUND(total_cost / (1 - tax_percent / 100 - commission_percent / 100), 2),
        ROUND(total_cost / (1 - tax_percent / 100 - commission_percent / 100 - desired_margin / 100), 2),
        CASE WHEN item.is_monthly THEN 'monthly' ELSE 'team' END,
        CASE WHEN item.is_monthly THEN 'monthly' ELSE 'one_time' END,
        'workbook'
      );
    ELSE
      UPDATE public.services
      SET category = item.category,
          description = item.description,
          is_active = true,
          archived_at = NULL,
          order_index = item.order_index,
          estimated_hours = item.estimated_hours,
          standard_direct_cost = 0,
          current_practiced_price = item.practiced_price,
          minimum_price = ROUND(total_cost / (1 - tax_percent / 100 - commission_percent / 100), 2),
          recommended_price = ROUND(total_cost / (1 - tax_percent / 100 - commission_percent / 100 - desired_margin / 100), 2),
          service_type = CASE WHEN item.is_monthly THEN 'monthly' ELSE 'team' END,
          billing_recurrence = CASE WHEN item.is_monthly THEN 'monthly' ELSE 'one_time' END,
          price_origin = 'workbook'
      WHERE id = service_id;
    END IF;
  END LOOP;
END $$;

NOTIFY pgrst, 'reload schema';

SELECT name, category, billing_recurrence, current_practiced_price
FROM public.services
WHERE price_origin = 'workbook'
ORDER BY order_index, name;
