import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_PRICING_PARAMETERS,
  type PricingParameters,
} from "./pricing-engine";

import { validatePricingParameters } from "./pricing-validation";

const SETTINGS_ID = "00000000-0000-0000-0000-000000000001";

type PricingSettingsRow = Database["public"]["Tables"]["pricing_settings"]["Row"];

function fromRow(row: PricingSettingsRow | null): PricingParameters {
  if (!row) return DEFAULT_PRICING_PARAMETERS;
  return {
    baseRevenue: Number(row.base_revenue),
    totalProLabore: Number(row.total_pro_labore),
    structureCost: Number(row.structure_cost),
    fixedMonthlyCosts: Number(row.fixed_monthly_costs),
    variableMonthlyCosts: Number(row.variable_monthly_costs),
    teamMembers: Number(row.team_members),
    productiveHoursPerMember: Number(row.productive_hours_per_member),
    internalHourlyCost: Number(row.internal_hourly_cost),
    taxPercent: Number(row.tax_percent),
    commissionPercent: Number(row.commission_percent),
    maxDiscountPercent: Number(row.max_discount_percent),
    profitPercent: Number(row.profit_percent),
    billableTimePercent: Number(row.billable_time_percent),
    billableDays: Number(row.billable_days),
    dayRate: Number(row.day_rate),
    thirdPartyMultiplier: row.third_party_multiplier == null ? null : Number(row.third_party_multiplier),
    mixedThirdPartyMultiplier: Number(row.mixed_third_party_multiplier),
    urgencyPercent: Number(row.urgency_percent),
    maxFreelanceDays: Number(row.max_freelance_days),
    sizes: z.object(Object.fromEntries(["P", "M", "G", "GG"].map((size) => [size, z.object({ days: z.number().nonnegative(), defaultPrice: z.number().nonnegative() })]))).parse(row.sizes) as PricingParameters["sizes"],
  };
}

function toRow(parameters: PricingParameters) {
  return {
    base_revenue: parameters.baseRevenue,
    total_pro_labore: parameters.totalProLabore,
    structure_cost: parameters.structureCost,
    fixed_monthly_costs: parameters.fixedMonthlyCosts,
    variable_monthly_costs: parameters.variableMonthlyCosts,
    team_members: parameters.teamMembers,
    productive_hours_per_member: parameters.productiveHoursPerMember,
    internal_hourly_cost: parameters.internalHourlyCost,
    tax_percent: parameters.taxPercent,
    commission_percent: parameters.commissionPercent,
    max_discount_percent: parameters.maxDiscountPercent,
    profit_percent: parameters.profitPercent,
    billable_time_percent: parameters.billableTimePercent,
    billable_days: parameters.billableDays,
    day_rate: parameters.dayRate,
    third_party_multiplier: parameters.thirdPartyMultiplier,
    mixed_third_party_multiplier: parameters.mixedThirdPartyMultiplier ?? 0,
    urgency_percent: parameters.urgencyPercent,
    max_freelance_days: parameters.maxFreelanceDays,
    sizes: {
      P: { ...parameters.sizes.P },
      M: { ...parameters.sizes.M },
      G: { ...parameters.sizes.G },
      GG: { ...parameters.sizes.GG },
    },
  };
}

export async function fetchPricingParameters(): Promise<PricingParameters> {
  const { data, error } = await supabase
    .from("pricing_settings")
    .select("*")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return fromRow(data);
}

export async function savePricingParameters(parameters: PricingParameters): Promise<PricingParameters> {
  const errors = validatePricingParameters(parameters);
  if (errors.length) throw new Error(errors.join(" "));
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) throw new Error("Entre no sistema novamente para salvar os parâmetros.");
  const payload = { id: SETTINGS_ID, ...toRow(parameters), updated_by: userData.user?.id ?? null };
  const { data, error } = await supabase
    .from("pricing_settings")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();
  if (error) throw error;
  return fromRow(data);
}

export { validatePricingParameters } from "./pricing-validation";
