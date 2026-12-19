import { describe, expect, it } from "vitest";
import { findPopularComparison } from "@/lib/data/popular-comparisons";
import { COMPARE_SEO_OVERRIDES, getCompareSeoOverride } from "../compare-seo";

describe("COMPARE_SEO_OVERRIDES", () => {
  it("covers >= 30 canonical popular comparisons with tight EN/FR SERP bounds", () => {
    const entries = Object.entries(COMPARE_SEO_OVERRIDES);
    expect(entries.length).toBeGreaterThanOrEqual(30);

    for (const [key, localized] of entries) {
      const [slug1, sep, slug2] = key.split("/");
      expect(sep).toBe("vs");
      expect(findPopularComparison(slug1, slug2).status).toBe("canonical");

      for (const locale of ["en", "fr"] as const) {
        const copy = localized[locale];
        expect(copy.metaTitle.trim().length).toBeGreaterThan(15);
        expect(copy.metaTitle.length).toBeLessThanOrEqual(60);
        expect(copy.metaDescription.trim().length).toBeGreaterThanOrEqual(80);
        expect(copy.metaDescription.length).toBeLessThanOrEqual(160);
      }
    }
  });

  it("looks up EN/FR overrides only for canonical pair order", () => {
    expect(
      getCompareSeoOverride("berberine", "turmeric", "en")?.metaTitle
    ).toContain("Berberine");
    expect(
      getCompareSeoOverride("berberine", "turmeric", "fr")?.metaTitle
    ).toContain("Berbérine");
    expect(getCompareSeoOverride("turmeric", "berberine", "en")).toBeNull();
    expect(getCompareSeoOverride("unknown", "ginger", "en")).toBeNull();
  });
});
