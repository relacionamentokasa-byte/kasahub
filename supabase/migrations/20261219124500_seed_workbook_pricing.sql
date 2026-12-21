DO $$
DECLARE
  fixed_costs numeric := 2176.83;
  variable_costs numeric := 1200;
  team_members numeric := 4;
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
    structure_cost,
    profit_percent,
    billable_time_percent,
    billable_days,
    day_rate,
    fixed_monthly_costs,
    variable_monthly_costs,
    team_members,
    productive_hours_per_member,
    internal_hourly_cost,
    tax_percent,
    commission_percent,
    max_discount_percent
  ) VALUES (
    '00000000-0000-0000-0000-000000000001'::uuid,
    11120.25,
    12000,
    fixed_costs,
    desired_margin,
    60,
    22,
    0,
    fixed_costs,
    variable_costs,
    team_members,
    productive_hours / team_members,
    internal_hourly_cost,
    tax_percent,
    commission_percent,
    10
  )
  ON CONFLICT (id) DO UPDATE SET
    base_revenue = EXCLUDED.base_revenue,
    total_pro_labore = EXCLUDED.total_pro_labore,
    structure_cost = EXCLUDED.structure_cost,
    profit_percent = EXCLUDED.profit_percent,
    billable_time_percent = EXCLUDED.billable_time_percent,
    billable_days = EXCLUDED.billable_days,
    fixed_monthly_costs = EXCLUDED.fixed_monthly_costs,
    variable_monthly_costs = EXCLUDED.variable_monthly_costs,
    team_members = EXCLUDED.team_members,
    productive_hours_per_member = EXCLUDED.productive_hours_per_member,
    internal_hourly_cost = EXCLUDED.internal_hourly_cost,
    tax_percent = EXCLUDED.tax_percent,
    commission_percent = EXCLUDED.commission_percent,
    max_discount_percent = EXCLUDED.max_discount_percent;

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
        minimum_price, recommended_price
      ) VALUES (
        item.name, item.category, item.description, true, NULL, item.order_index,
        item.estimated_hours, 0, item.practiced_price,
        ROUND(total_cost / (1 - tax_percent / 100 - commission_percent / 100), 2),
        ROUND(total_cost / (1 - tax_percent / 100 - commission_percent / 100 - desired_margin / 100), 2)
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
          recommended_price = ROUND(total_cost / (1 - tax_percent / 100 - commission_percent / 100 - desired_margin / 100), 2)
      WHERE id = service_id;
    END IF;
  END LOOP;
END $$;
