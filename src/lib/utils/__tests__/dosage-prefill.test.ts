import { describe, it, expect } from "vitest";
import { parseDosage, buildDosePrefillFromHerb } from "../dosage-prefill";

describe("dosage-prefill", () => {
  it("keeps ranges explicit without collapsing to a midpoint and blocks unverified AI doses", () => {
    expect(parseDosage("500-1000 mg daily")).toEqual({
      dose: null,
      low: 500,
      high: 1000,
      unit: "mg",
    });
    expect(parseDosage("250 mg")).toEqual({
      dose: 250,
      low: 250,
      high: null,
      unit: "mg",
    });
    expect(parseDosage("100-200-400 mg")).toEqual({
      dose: null,
      low: null,
      high: null,
      unit: "mg",
    });

    const unverified = buildDosePrefillFromHerb({
      slug: "ginger",
      name: "Ginger",
      dosage_adult: "500 mg",
      dosage_forms: ["capsule"],
      provenance: { verification_method: "ai_summarized" },
    });
    expect(unverified.verified).toBe(false);
    expect(unverified.adultDose).toBe("");

    const verified = buildDosePrefillFromHerb({
      slug: "ginger",
      name: "Ginger",
      dosage_adult: "500-1000 mg",
      dosage_forms: ["capsule"],
      provenance: {
        verification_method: "primary_source",
        verification_status: "verified",
        verified_by: "Editorial Team",
        verified_source_count: 2,
      },
    });
    expect(verified.verified).toBe(true);
    expect(verified.adultDose).toBe("");
    expect(verified.dosageRange).toEqual({ low: 500, high: 1000, unit: "mg" });
  });
});
