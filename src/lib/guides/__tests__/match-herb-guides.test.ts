import { describe, it, expect } from "vitest";
import { GUIDES, publishedGuides } from "../guides";
import { HERB_SAFETY_GUIDES } from "../herb-safety-guides";
import { matchGuidesForHerb } from "../match-herb-guides";

describe("matchGuidesForHerb", () => {
  it("matches blood thinners, surgery, and LiverTox guides for warfarin/LiverTox herbs", () => {
    const guides = matchGuidesForHerb({
      slug: "turmeric",
      interactions: [{ drug_name: "Warfarin (Coumadin)" }],
      sources: [{ source: "LiverTox" }],
    });
    const slugs = guides.map((g) => g.slug);
    expect(slugs).toContain("herbs-and-blood-thinners");
    expect(slugs).toContain("herbs-to-stop-before-surgery");
    expect(slugs).toContain("liver-safety-and-herbal-supplements");
    expect(guides).toHaveLength(3);
  });

  it("matches pregnancy and Health Canada guides when unsafe in pregnancy with LNHPD record", () => {
    const guides = matchGuidesForHerb({
      slug: "barosma-betulina",
      interactions: [{ drug_name: "Lithium" }],
      sources: [],
      pregnancySafe: false,
      hasRegulatory: true,
    });
    const slugs = guides.map((g) => g.slug);
    expect(slugs).toContain("pregnancy-and-herbal-teas");
    expect(slugs).toContain("how-to-read-health-canada-npn");
  });

  it("matches dedicated new guides for ashwagandha, berberine, statins, and lactation", () => {
    expect(
      matchGuidesForHerb({
        slug: "ashwagandha",
        interactions: [],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("ashwagandha-safety-thyroid-liver-interactions");

    expect(
      matchGuidesForHerb({
        slug: "berberine",
        interactions: [{ drug_name: "Cyclosporine" }],
        sources: [],
      }).map((g) => g.slug)
    ).toEqual(
      expect.arrayContaining([
        "berberine-drug-interactions-safety",
        "herbs-and-immunosuppressants-transplant",
      ])
    );

    expect(
      matchGuidesForHerb({
        slug: "garlic",
        interactions: [{ drug_name: "Atorvastatin" }],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("herbs-and-statins-cholesterol-medications");

    expect(
      matchGuidesForHerb({
        slug: "sage",
        interactions: [],
        sources: [],
        nursingSafe: false,
      }).map((g) => g.slug)
    ).toContain("breastfeeding-and-herbal-supplements");
  });

  it("falls back to core interaction/evidence guides when no specialized trigger hits", () => {
    const guides = matchGuidesForHerb({
      slug: "chamomile",
      interactions: [],
      sources: [],
    });
    const slugs = guides.map((g) => g.slug);
    expect(slugs).toContain("how-to-read-herb-evidence");
    expect(guides.length).toBeGreaterThanOrEqual(1);
    expect(guides.length).toBeLessThanOrEqual(3);
  });
});

describe("published guides registry", () => {
  it("exposes 24 published bilingual guides with complete metadata, sources, and links", () => {
    const published = publishedGuides();
    expect(published.length).toBe(24);
    expect(GUIDES.length).toBe(24);

    for (const guide of published) {
      for (const locale of ["en", "fr"] as const) {
        const copy = guide[locale];
        expect(copy.title.trim().length).toBeGreaterThan(10);
        expect(copy.metaTitle.trim().length).toBeLessThanOrEqual(80);
        expect(copy.metaDescription.trim().length).toBeGreaterThanOrEqual(80);
        expect(copy.metaDescription.trim().length).toBeLessThanOrEqual(210);
        expect(copy.sections.length).toBeGreaterThanOrEqual(2);
        expect(copy.sources.length).toBeGreaterThanOrEqual(2);
      }
      expect(guide.related.length).toBeGreaterThanOrEqual(2);
    }

    for (const guide of HERB_SAFETY_GUIDES) {
      for (const locale of ["en", "fr"] as const) {
        expect(guide[locale].metaTitle.trim().length).toBeLessThanOrEqual(60);
        expect(guide[locale].metaDescription.trim().length).toBeLessThanOrEqual(
          158
        );
        expect(guide[locale].sections.length).toBeGreaterThanOrEqual(4);
        expect(guide[locale].sources.length).toBeGreaterThanOrEqual(4);
      }
    }
  });
});
