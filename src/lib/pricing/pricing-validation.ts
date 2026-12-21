import type { PricingParameters, PricingSize } from "./pricing-engine";

export function validatePricingParameters(parameters: PricingParameters): string[] {
  const errors: string[] = [];
  const numericFields: Array<[string, number]> = [
    ["Faturamento base", parameters.baseRevenue],
    ["Pró-labore total", parameters.totalProLabore],
    ["Estrutura", parameters.structureCost],
    ["Custos fixos mensais", parameters.fixedMonthlyCosts],
    ["Custos variáveis mensais", parameters.variableMonthlyCosts],
    ["Membros da equipe", parameters.teamMembers],
    ["Horas produtivas por membro", parameters.productiveHoursPerMember],
    ["Custo interno por hora", parameters.internalHourlyCost],
    ["Dias vendáveis", parameters.billableDays],
    ["Valor do dia", parameters.dayRate],
    ["Urgência", parameters.urgencyPercent],
    ["Limite avulso", parameters.maxFreelanceDays],
  ];
  for (const [label, value] of numericFields) {
    if (!Number.isFinite(value) || value < 0) errors.push(`${label} deve ser um número maior ou igual a zero.`);
  }
  for (const [label, value] of [["Lucro", parameters.profitPercent], ["Tempo cobrável", parameters.billableTimePercent], ["Impostos", parameters.taxPercent], ["Comissão", parameters.commissionPercent], ["Desconto máximo", parameters.maxDiscountPercent]] as const) {
    if (!Number.isFinite(value) || value < 0 || value > 100) errors.push(`${label} deve estar entre 0% e 100%.`);
  }
  for (const size of Object.keys(parameters.sizes) as PricingSize[]) {
    const config = parameters.sizes[size];
    if (!Number.isFinite(config.days) || config.days < 0 || !Number.isFinite(config.defaultPrice) || config.defaultPrice < 0) {
      errors.push(`Os valores do tamanho ${size} são inválidos.`);
    }
  }
  return errors;
}
