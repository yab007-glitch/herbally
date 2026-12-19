import { describe, expect, it } from "vitest";
import {
  POPULAR_COMPARISONS,
  getPopularComparisonsForHerb,
} from "@/lib/data/popular-comparisons";
import { DANGEROUS_HERB_SLUGS } from "@/lib/data/dangerous-herb-slugs";

describe("POPULAR_COMPARISONS curated set", () => {
  it("contains at least 119 unique, non-self, non-dangerous pairs including GSC compare winners", () => {
    expect(POPULAR_COMPARISONS.length).toBeGreaterThanOrEqual(119);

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

    expect(seen.has(["white-willow", "devils-claw"].sort().join("|"))).toBe(
      true
    );
    expect(seen.has(["rosemary", "moroccan-rosemary"].sort().join("|"))).toBe(
      true
    );
    expect(seen.has(["blue-vervain", "valerian"].sort().join("|"))).toBe(true);
    expect(seen.has(["marshmallow-leaf", "mallow"].sort().join("|"))).toBe(
      true
    );
  });

  it("returns contextual comparison links for participating herbs", () => {
    const links = getPopularComparisonsForHerb("turmeric", 4);
    expect(links.length).toBeGreaterThanOrEqual(3);
    expect(links.length).toBeLessThanOrEqual(4);
    expect(links.some((l) => l.partnerSlug === "ginger")).toBe(true);
  });
});
