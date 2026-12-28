import { describe, expect, it } from "vitest";
import { isWorkbookServiceName, WORKBOOK_SERVICE_NAMES } from "../lib/workbook-services";

describe("workbook service visibility", () => {
  it("keeps every approved workbook service visible", () => {
    expect(WORKBOOK_SERVICE_NAMES).toHaveLength(16);
    for (const name of WORKBOOK_SERVICE_NAMES) {
      expect(isWorkbookServiceName(name)).toBe(true);
    }
  });

  it("hides services outside the approved workbook catalog", () => {
    const hiddenNames = [
      "Autoridade de Marca",
      "Gestão Completa de Marketing",
      "Apresentação Comercial",
      "Kasa Beauty Essencial",
    ];
    for (const name of hiddenNames) {
      expect(isWorkbookServiceName(name)).toBe(false);
    }
  });
});
