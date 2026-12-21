import { describe, expect, it } from "vitest";
import {
  calculatePricing,
  DEFAULT_PRICING_PARAMETERS,
  derivePricingValues,
} from "./pricing-engine";

describe("pricing engine", () => {
  it("calculates workbook-based labor, direct cost, overhead, and price floors", () => {
    const parameters = {
      ...DEFAULT_PRICING_PARAMETERS,
      fixedMonthlyCosts: 1_000,
      variableMonthlyCosts: 500,
      teamMembers: 2,
      workdayHours: 8,
      referenceWorkdays: 20,
      productiveTimePercent: 50,
      internalHourlyCost: 50,
      taxPercent: 6,
      commissionPercent: 4,
      profitPercent: 20,
    };
    const result = calculatePricing({
      serviceType: "team",
      estimatedHours: 10,
      standardDirectCost: 100,
      thirdPartyCost: 50,
    }, parameters);

    expect(result.derived.laborCost).toBe(500);
    expect(result.derived.directCost).toBe(150);
    expect(result.derived.overheadCost).toBe(93.75);
    expect(result.floorPrice).toBeCloseTo(826.39, 2);
    expect(result.derived.recommendedPrice).toBeCloseTo(1062.5, 2);
  });

  it("adjusts hours and direct costs by quantity", () => {
    const result = calculatePricing({
      serviceType: "mixed",
      estimatedHours: 4,
      standardDirectCost: 25,
      thirdPartyCost: 100,
      quantity: 3,
    }, { ...DEFAULT_PRICING_PARAMETERS, internalHourlyCost: 50 });

    expect(result.derived.laborCost).toBe(600);
    expect(result.derived.directCost).toBe(375);
  });

  it("detects below-floor prices and excessive discounts", () => {
    const result = calculatePricing({
      serviceType: "team",
      estimatedHours: 8,
      salePrice: 200,
    }, {
      ...DEFAULT_PRICING_PARAMETERS,
      internalHourlyCost: 50,
      maxDiscountPercent: 10,
    });

    expect(result.isBelowFloor).toBe(true);
    expect(result.isBelowRecommended).toBe(true);
    expect(result.surplus).toBeLessThan(0);
  });

  it("derives the operational target from editable parameters", () => {
    const derived = derivePricingValues(DEFAULT_PRICING_PARAMETERS);
    expect(derived.operatingAndProfitTarget).toBeCloseTo(18712.905, 3);
    expect(derived.projectCostPercent).toBe(0);
  });
});
