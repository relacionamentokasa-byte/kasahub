import type { PricingParameters } from "./pricing-engine";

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
