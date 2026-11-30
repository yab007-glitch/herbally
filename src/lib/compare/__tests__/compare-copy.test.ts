import { describe, expect, it } from "vitest";
import {
  getCompareCalculatorCtaLabel,
  getCompareFaqItems,
} from "../compare-copy";

describe("Compare page canonical Adult Dose Reference copy", () => {
  it("uses Adult Dose Reference in EN FAQ & CTA without legacy dose calculator or stripped Adult Reference wording", () => {
    const cta = getCompareCalculatorCtaLabel("Turmeric", "en");
    expect(cta).toBe("Check Turmeric Adult Dose Reference");

    const faqs = getCompareFaqItems({
      locale: "en",
      herbA: {
        name: "Turmeric",
        scientificName: "Curcuma longa",
        traditionalUses: ["Joint support"],
      },
      herbB: {
        name: "Ginger",
        scientificName: "Zingiber officinale",
        traditionalUses: ["Digestion"],
      },
      allowCompareCalculator: true,
    });

    expect(faqs).toHaveLength(3);
    expect(faqs[1].answer).toContain("Adult Dose Reference");
    expect(faqs[1].answer).not.toMatch(/\bdose calculator\b/i);
  });

  it("uses Référence posologique adulte in FR FAQ & CTA without calculateur de posologie", () => {
    const cta = getCompareCalculatorCtaLabel("Curcuma", "fr");
    expect(cta).toBe("Vérifier la Référence posologique adulte (Curcuma)");

    const faqs = getCompareFaqItems({
      locale: "fr",
      herbA: {
        name: "Curcuma",
        scientificName: "Curcuma longa",
        traditionalUses: ["Confort articulaire"],
      },
      herbB: {
        name: "Gingembre",
        scientificName: "Zingiber officinale",
        traditionalUses: ["Digestion"],
      },
      allowCompareCalculator: true,
    });

    expect(faqs).toHaveLength(3);
    expect(faqs[1].answer).toContain("Référence posologique adulte");
    expect(faqs[1].answer).not.toMatch(/calculateur de posologie/i);
  });
});
