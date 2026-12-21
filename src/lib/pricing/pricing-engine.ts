export type PricingServiceType = "team" | "third_party" | "mixed" | "monthly";

export interface PricingParameters {
  baseRevenue: number;
  totalProLabore: number;
  fixedMonthlyCosts: number;
  variableMonthlyCosts: number;
  teamMembers: number;
  workdayHours: number;
  referenceWorkdays: number;
  productiveTimePercent: number;
  productiveHoursPerMember: number;
  internalHourlyCost: number;
  taxPercent: number;
  commissionPercent: number;
  profitPercent: number;
  maxDiscountPercent: number;
}

export interface PricingInput {
  serviceType: PricingServiceType;
  estimatedHours?: number;
  standardDirectCost?: number;
  thirdPartyCost?: number;
  travelCost?: number;
  externalProductionCost?: number;
  mealsCost?: number;
  otherDirectCost?: number;
  recommendedPrice?: number;
  quantity?: number;
  discountPercent?: number;
  clientCount?: number;
  salePrice?: number;
}

export interface PricingDerivedValues {
  operatingAndProfitTarget: number;
  projectCostPercent: number;
  laborCost: number;
  directCost: number;
  overheadCost: number;
  minimumPrice: number;
  recommendedPrice: number;
  discountPercent: number;
  exceedsMaximumDiscount: boolean;
}

export interface PricingScenario {
  label: string;
  price: number;
  profit: number;
  marginPercent: number;
}

export interface PricingResult {
  scenarios: PricingScenario[];
  floorPrice: number;
  salePrice: number;
  surplus: number;
  surplusPercent: number;
  isBelowFloor: boolean;
  isBelowRecommended: boolean;
  exceedsMaximumDiscount: boolean;
  derived: PricingDerivedValues;
}

export interface PricingSnapshot {
  version: 1;
  input: PricingInput;
  parameters: PricingParameters;
  derived: PricingDerivedValues;
  result: Omit<PricingResult, "derived">;
  capturedAt: string;
}

export const DEFAULT_PRICING_PARAMETERS: PricingParameters = {
  baseRevenue: 11_120.25,
  totalProLabore: 12_000,
  fixedMonthlyCosts: 2_176.83,
  variableMonthlyCosts: 1_200,
  teamMembers: 4,
  workdayHours: 8,
  referenceWorkdays: 22,
  productiveTimePercent: 60,
  productiveHoursPerMember: 105.6,
  internalHourlyCost: 28.41,
  taxPercent: 6,
  commissionPercent: 0,
  profitPercent: 30,
  maxDiscountPercent: 10,
};

const roundCurrency = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

function positive(value: number | null | undefined): number {
  return Number.isFinite(value) && Number(value) > 0 ? Number(value) : 0;
}

export function derivePricingValues(parameters: PricingParameters): PricingDerivedValues {
  const operatingAndProfitTarget =
    positive(parameters.totalProLabore) +
    positive(parameters.fixedMonthlyCosts) +
    positive(parameters.variableMonthlyCosts) +
    (positive(parameters.baseRevenue) * Math.max(parameters.profitPercent, 0)) / 100;
  const baseRevenue = positive(parameters.baseRevenue);
  const projectCostPercent = baseRevenue > 0
    ? Math.max(100 - (operatingAndProfitTarget / baseRevenue) * 100, 0)
    : 0;

  return {
    operatingAndProfitTarget,
    projectCostPercent,
    laborCost: 0,
    directCost: 0,
    overheadCost: 0,
    minimumPrice: 0,
    recommendedPrice: 0,
    discountPercent: 0,
    exceedsMaximumDiscount: false,
  };
}

export function calculatePricing(
  input: PricingInput,
  parameters: PricingParameters = DEFAULT_PRICING_PARAMETERS,
): PricingResult {
  const quantity = Math.max(positive(input.quantity), 1);
  const estimatedHours = positive(input.estimatedHours) * quantity;
  const directCost = (
    positive(input.standardDirectCost) +
    positive(input.thirdPartyCost) +
    positive(input.travelCost) +
    positive(input.externalProductionCost) +
    positive(input.mealsCost) +
    positive(input.otherDirectCost)
  ) * quantity;
  const internalHourlyCost = positive(parameters.internalHourlyCost);
  const laborCost = estimatedHours * internalHourlyCost;
  const sourceCapacity =
    positive(parameters.teamMembers) *
    positive(parameters.workdayHours) *
    positive(parameters.referenceWorkdays) *
    (Math.min(Math.max(parameters.productiveTimePercent, 0), 100) / 100);
  const monthlyCapacity = sourceCapacity || positive(parameters.teamMembers) * positive(parameters.productiveHoursPerMember);
  const overheadCost = monthlyCapacity > 0
    ? (positive(parameters.fixedMonthlyCosts) + positive(parameters.variableMonthlyCosts)) * (estimatedHours / monthlyCapacity)
    : 0;
  const costBase = laborCost + directCost + overheadCost;
  const margin = Math.min(Math.max(parameters.profitPercent, 0), 99) / 100;
  const taxAndCommission = Math.min(
    Math.max(parameters.taxPercent + parameters.commissionPercent, 0),
    99,
  ) / 100;
  const netRate = 1 - taxAndCommission;
  const floorPrice = costBase > 0 && netRate > 0 ? costBase / netRate : 0;
  const calculatedRecommendedPrice = costBase > 0 && netRate - margin > 0
    ? costBase / (netRate - margin)
    : floorPrice;
  const recommendedPrice = Math.max(positive(input.recommendedPrice), calculatedRecommendedPrice);
  const explicitDiscount = input.discountPercent != null
    ? Math.min(Math.max(Number(input.discountPercent) || 0, 0), 100)
    : null;
  const salePrice = explicitDiscount != null
    ? recommendedPrice * (1 - explicitDiscount / 100)
    : input.salePrice == null ? recommendedPrice : positive(input.salePrice);
  const discountPercent = recommendedPrice > 0
    ? Math.max(0, ((recommendedPrice - salePrice) / recommendedPrice) * 100)
    : 0;
  const exceedsMaximumDiscount = parameters.maxDiscountPercent > 0 && discountPercent > parameters.maxDiscountPercent;
  const surplus = salePrice - floorPrice;
  const scenario = (label: string, price: number): PricingScenario => ({
    label,
    price: roundCurrency(price),
    profit: roundCurrency(price * netRate - costBase),
    marginPercent: price > 0 ? roundCurrency(((price * netRate - costBase) / price) * 100) : 0,
  });
  const scenarios = [
    scenario("Preço atual/praticado", salePrice),
    scenario("Preço mínimo", floorPrice),
    scenario("Preço recomendado", recommendedPrice),
    scenario(
      "Recomendado com desconto máximo",
      recommendedPrice * (1 - Math.min(Math.max(parameters.maxDiscountPercent, 0), 100) / 100),
    ),
  ];
  const derived = {
    ...derivePricingValues(parameters),
    laborCost: roundCurrency(laborCost),
    directCost: roundCurrency(directCost),
    overheadCost: roundCurrency(overheadCost),
    minimumPrice: roundCurrency(floorPrice),
    recommendedPrice: roundCurrency(recommendedPrice),
    discountPercent: roundCurrency(discountPercent),
    exceedsMaximumDiscount,
  };

  return {
    scenarios,
    floorPrice: roundCurrency(floorPrice),
    salePrice: roundCurrency(salePrice),
    surplus: roundCurrency(surplus),
    surplusPercent: floorPrice > 0 ? roundCurrency((surplus / floorPrice) * 100) : 0,
    isBelowFloor: salePrice < floorPrice,
    isBelowRecommended: salePrice < recommendedPrice,
    exceedsMaximumDiscount,
    derived,
  };
}

export function createPricingSnapshot(input: PricingInput, parameters: PricingParameters): PricingSnapshot {
  const result = calculatePricing(input, parameters);
  const { derived, ...resultWithoutDerived } = result;
  return {
    version: 1,
    input,
    parameters,
    derived,
    result: resultWithoutDerived,
    capturedAt: new Date().toISOString(),
  };
}

export function formatPricingPercent(value: number): string {
  return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
}
