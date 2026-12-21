import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_PRICING_PARAMETERS,
  type PricingParameters,
} from "./pricing-engine";

const SETTINGS_ID = "00000000-0000-0000-0000-000000000001";

type PricingSettingsRow = {
  id: string;
  base_revenue: number;
  total_pro_labore: number;
  fixed_monthly_costs: number | null;
  variable_monthly_costs: number | null;
  team_members: number | null;
  workday_hours: number | null;
  reference_workdays: number | null;
  productive_time_percent: number | null;
  productive_hours_per_member: number | null;
  internal_hourly_cost: number | null;
  tax_percent: number | null;
  commission_percent: number | null;
  max_discount_percent: number | null;
  profit_percent: number;
};

function fromRow(row: PricingSettingsRow | null): PricingParameters {
  if (!row) return DEFAULT_PRICING_PARAMETERS;
  return {
    baseRevenue: Number(row.base_revenue),
    totalProLabore: Number(row.total_pro_labore),
    fixedMonthlyCosts: Number(row.fixed_monthly_costs ?? 0),
    variableMonthlyCosts: Number(row.variable_monthly_costs ?? 0),
    teamMembers: Number(row.team_members ?? 1),
    workdayHours: Number(row.workday_hours ?? 8),
    referenceWorkdays: Number(row.reference_workdays ?? 22),
    productiveTimePercent: Number(row.productive_time_percent ?? 60),
    productiveHoursPerMember: Number(row.productive_hours_per_member ?? 160),
    internalHourlyCost: Number(row.internal_hourly_cost ?? 0),
    taxPercent: Number(row.tax_percent ?? 0),
    commissionPercent: Number(row.commission_percent ?? 0),
    maxDiscountPercent: Number(row.max_discount_percent ?? 0),
    profitPercent: Number(row.profit_percent),
  };
}

function toRow(parameters: PricingParameters) {
  return {
    base_revenue: parameters.baseRevenue,
    total_pro_labore: parameters.totalProLabore,
    fixed_monthly_costs: parameters.fixedMonthlyCosts,
    variable_monthly_costs: parameters.variableMonthlyCosts,
    team_members: parameters.teamMembers,
    workday_hours: parameters.workdayHours,
    reference_workdays: parameters.referenceWorkdays,
    productive_time_percent: parameters.productiveTimePercent,
    productive_hours_per_member: parameters.productiveHoursPerMember,
    internal_hourly_cost: parameters.internalHourlyCost,
    tax_percent: parameters.taxPercent,
    commission_percent: parameters.commissionPercent,
    max_discount_percent: parameters.maxDiscountPercent,
    profit_percent: parameters.profitPercent,
  };
}

const NON_FIXED_CATEGORY_KEYWORDS = [
  "pro labore",
  "pró-labore",
  "investimento",
  "distribuição",
  "distribuicao",
  "receita",
  "venda",
];

function isExcludedRecurringCategory(name: unknown) {
  const normalized = String(name ?? "").toLowerCase();
  return NON_FIXED_CATEGORY_KEYWORDS.some((keyword) => normalized.includes(keyword));
}

export async function fetchAnnualAverageRevenue(year: number): Promise<number> {
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    throw new Error("Ano de referência inválido.");
  }
  const startDate = `${year}-01-01`;
  const endDate = `${year}-12-31`;
  const { data, error } = await supabase
    .from("transactions")
    .select("amount, valor_previsto, valor_real, type, kind, status, payment_date, due_date")
    .eq("type", "income")
    .eq("status", "paid")
    .gte("payment_date", startDate)
    .lte("payment_date", endDate);
  if (error) throw error;

  const total = (data ?? []).reduce((sum, transaction: any) => {
    const amount = transaction.valor_real ?? transaction.valor_previsto ?? transaction.amount ?? 0;
    return sum + Math.max(Number(amount) || 0, 0);
  }, 0);
  return Math.round((total / 12) * 100) / 100;
}

export async function fetchRecurringFixedCosts(month: string): Promise<number> {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("Mês de referência inválido.");
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  const { data, error } = await supabase
    .from("transactions")
    .select("amount, valor_previsto, valor_real, type, nature, status, is_internal, category, categorias_financeiras(nome)")
    .eq("type", "expense")
    .eq("is_internal", true)
    .gte("due_date", `${month}-01`)
    .lte("due_date", `${month}-${lastDay}`);
  if (error) throw error;

  const cancelledStatuses = new Set(["cancelled", "cancelado", "estornado", "arquivado", "draft", "rascunho"]);
  return (data ?? [])
    .filter((transaction: any) => {
      const direction = transaction.kind ?? transaction.type;
      const categoryName = transaction.categorias_financeiras?.nome ?? transaction.category;
      return (
        direction === "expense" &&
        transaction.nature !== "nao_operacional" &&
        !cancelledStatuses.has(String(transaction.status ?? "").toLowerCase()) &&
        !isExcludedRecurringCategory(categoryName)
      );
    })
    .reduce((total: number, transaction: any) => {
      const amount = transaction.valor_real ?? transaction.valor_previsto ?? transaction.amount ?? 0;
      return total + Math.max(Number(amount) || 0, 0);
    }, 0);
}

export async function fetchPricingParameters(): Promise<PricingParameters> {
  const { data, error } = await (supabase as any)
    .from("pricing_settings")
    .select("*")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return fromRow(data as PricingSettingsRow | null);
}

export async function savePricingParameters(parameters: PricingParameters): Promise<PricingParameters> {
  const { data: userData } = await supabase.auth.getUser();
  const payload = { id: SETTINGS_ID, ...toRow(parameters), updated_by: userData.user?.id ?? null };
  const { data, error } = await (supabase as any)
    .from("pricing_settings")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();
  if (error) throw error;
  return fromRow(data as PricingSettingsRow);
}

export function validatePricingParameters(parameters: PricingParameters): string[] {
  const errors: string[] = [];
  const numericFields: Array<[string, number]> = [
    ["Faturamento base", parameters.baseRevenue],
    ["Pró-labore total", parameters.totalProLabore],
    ["Custos fixos mensais", parameters.fixedMonthlyCosts],
    ["Custos variáveis mensais", parameters.variableMonthlyCosts],
    ["Equipe", parameters.teamMembers],
    ["Horas do dia de trabalho", parameters.workdayHours],
    ["Dias de referência por mês", parameters.referenceWorkdays],
    ["Tempo produtivo", parameters.productiveTimePercent],
    ["Horas produtivas por pessoa", parameters.productiveHoursPerMember],
    ["Custo interno por hora", parameters.internalHourlyCost],
    ["Impostos/taxas", parameters.taxPercent],
    ["Comissão", parameters.commissionPercent],
    ["Desconto máximo", parameters.maxDiscountPercent],
  ];
  for (const [label, value] of numericFields) {
    if (!Number.isFinite(value) || value < 0) errors.push(`${label} deve ser um número maior ou igual a zero.`);
  }
  for (const [label, value] of [["Lucro", parameters.profitPercent], ["Tempo produtivo", parameters.productiveTimePercent], ["Impostos/taxas", parameters.taxPercent], ["Comissão", parameters.commissionPercent], ["Desconto máximo", parameters.maxDiscountPercent]] as const) {
    if (!Number.isFinite(value) || value < 0 || value > 100) errors.push(`${label} deve estar entre 0% e 100%.`);
  }
  return errors;
}
