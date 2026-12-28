import { describe, expect, it } from "vitest";
import { DEFAULT_PRICING_PARAMETERS } from "./pricing-engine";
import { validatePricingParameters } from "./pricing-validation";

describe("monthly pricing parameter validation", () => {
  it("accepts the supplied defaults", () => {
    expect(validatePricingParameters(DEFAULT_PRICING_PARAMETERS)).toEqual([]);
  });
  it.each(["fixedMonthlyCosts", "variableMonthlyCosts", "teamMembers", "workdayHours", "referenceWorkdays", "productiveHoursPerMember", "internalHourlyCost"] as const)("rejects negative or nonfinite %s", (key) => {
    for (const value of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(validatePricingParameters({ ...DEFAULT_PRICING_PARAMETERS, [key]: value }).length).toBeGreaterThan(0);
    }
  });
  it.each(["taxPercent", "commissionPercent", "maxDiscountPercent", "productiveTimePercent"] as const)("limits %s to 0–100", (key) => {
    for (const value of [-1, 100.01, Number.NaN]) {
      expect(validatePricingParameters({ ...DEFAULT_PRICING_PARAMETERS, [key]: value }).length).toBeGreaterThan(0);
    }
    for (const value of [0, 100]) {
      expect(validatePricingParameters({ ...DEFAULT_PRICING_PARAMETERS, [key]: value })).toEqual([]);
    }
  });
});