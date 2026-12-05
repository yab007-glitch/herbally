import { describe, expect, it } from "vitest";
import {
  POPULAR_COMPARISONS,
  getPopularComparisonsForHerb,
} from "@/lib/data/popular-comparisons";
import { DANGEROUS_HERB_SLUGS } from "@/lib/data/dangerous-herb-slugs";

describe("POPULAR_COMPARISONS curated set", () => {
  it("contains at least 115 unique, non-self, non-dangerous pairs", () => {
    expect(POPULAR_COMPARISONS.length).toBeGreaterThanOrEqual(115);

    const seen = new Set<string>();
    for (const { slug1, slug2 } of POPULAR_COMPARISONS) {
      expect(slug1).not.toBe(slug2);
      expect(DANGEROUS_HERB_SLUGS.has(slug1)).toBe(false);
      expect(DANGEROUS_HERB_SLUGS.has(slug2)).toBe(false);
      const canonical = [slug1, slug2].sort().join("|");
      expect(
        seen.has(canonical),
        `Duplicate comparison pair: ${canonical}`
      ).toBe(false);
      seen.add(canonical);
    }
  });

  it("returns contextual comparison links for participating herbs", () => {
    const links = getPopularComparisonsForHerb("turmeric", 4);
    expect(links.length).toBeGreaterThanOrEqual(3);
    expect(links.length).toBeLessThanOrEqual(4);
    expect(links.some((l) => l.partnerSlug === "ginger")).toBe(true);
  });
});
