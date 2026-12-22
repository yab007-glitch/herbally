import { describe, it, expect } from "vitest";
import { GUIDES, publishedGuides } from "../guides";
import { HERB_SAFETY_GUIDES } from "../herb-safety-guides";
import { CLINICAL_SAFETY_GUIDES } from "../clinical-safety-guides";
import {
  ADVANCED_DRUG_CLASS_GUIDES,
  ADVANCED_SAFETY_GUIDES,
  FOUNDATIONAL_SAFETY_GUIDES,
} from "../advanced-safety-guides";
import { QUEBEC_CANADA_SAFETY_GUIDES } from "../quebec-canada-guides";
import {
  matchGuidesForHerb,
  matchGuidesForMedication,
} from "../match-herb-guides";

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

  it("matches the 8 new clinical safety guides for herbs and medications", () => {
    expect(
      matchGuidesForHerb({
        slug: "citrus-paradisi",
        interactions: [{ drug_name: "Simvastatin (Zocor)" }],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("grapefruit-cyp3a4-drug-interactions");

    expect(
      matchGuidesForHerb({
        slug: "cbd-analgesic",
        interactions: [{ drug_name: "Clobazam (Onfi)" }],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("cbd-cannabidiol-drug-interactions-safety");

    expect(
      matchGuidesForHerb({
        slug: "milk-thistle",
        interactions: [],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("liver-detox-herbs-myths-and-safety");

    expect(
      matchGuidesForHerb({
        slug: "bitter-orange",
        interactions: [],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("herbs-and-adhd-stimulants");

    expect(
      matchGuidesForHerb({
        slug: "peppermint",
        interactions: [{ drug_name: "Omeprazole (Prilosec)" }],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("herbs-and-ppi-acid-reducers");

    expect(
      matchGuidesForHerb({
        slug: "meadowsweet",
        interactions: [{ drug_name: "NSAIDs (Ibuprofen, Naproxen, Aspirin)" }],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("herbs-and-nsaids-acetaminophen");

    expect(
      matchGuidesForMedication("Semaglutide (Ozempic)").map((g) => g.slug)
    ).toContain("herbs-and-glp1-ozempic-medications");

    expect(
      matchGuidesForMedication("Methylphenidate (Ritalin)").map((g) => g.slug)
    ).toContain("herbs-and-adhd-stimulants");

    expect(
      matchGuidesForMedication("Acetaminophen (Tylenol)").map((g) => g.slug)
    ).toEqual(
      expect.arrayContaining([
        "herbs-and-nsaids-acetaminophen",
        "liver-safety-and-herbal-supplements",
      ])
    );

    expect(
      matchGuidesForMedication("Omeprazole (Prilosec)").map((g) => g.slug)
    ).toContain("herbs-and-ppi-acid-reducers");

    expect(
      matchGuidesForMedication("Ciprofloxacin").map((g) => g.slug)
    ).toContain("herbs-and-antibiotics");

    expect(
      matchGuidesForMedication("Fexofenadine (Allegra)").map((g) => g.slug)
    ).toContain("grapefruit-cyp3a4-drug-interactions");

    expect(
      matchGuidesForMedication("Clobazam (Onfi)").map((g) => g.slug)
    ).toContain("cbd-cannabidiol-drug-interactions-safety");
  });

  it("matches the 8 advanced safety guides (Batch 2) for herbs and medications", () => {
    expect(
      matchGuidesForHerb({
        slug: "dong-quai",
        interactions: [{ drug_name: "Apixaban (Eliquis)" }],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("warfarin-and-doacs-herbal-deep-dive");

    expect(
      matchGuidesForHerb({
        slug: "horsetail",
        interactions: [{ drug_name: "Lithium" }],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("herbs-and-lithium-mood-stabilizers-anticonvulsants");

    expect(
      matchGuidesForHerb({
        slug: "valerian",
        interactions: [{ drug_name: "Alprazolam (Xanax)" }],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("herbs-and-sedatives-benzodiazepines-opioids");

    expect(
      matchGuidesForHerb({
        slug: "hawthorn",
        interactions: [{ drug_name: "Digoxin" }],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("herbs-and-heart-rhythm-digoxin-beta-blockers");

    expect(
      matchGuidesForHerb({
        slug: "licorice-root",
        interactions: [{ drug_name: "Prednisone" }],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("herbs-and-corticosteroids-autoimmune-medications");

    expect(
      matchGuidesForHerb({
        slug: "turmeric",
        interactions: [],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("herbal-supplement-quality-heavy-metals-adulteration");

    expect(
      matchGuidesForHerb({
        slug: "goldenseal",
        interactions: [],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("cyp450-and-p-glycoprotein-herb-interactions");

    expect(
      matchGuidesForHerb({
        slug: "comfrey",
        interactions: [],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("high-risk-and-quarantined-botanicals");

    expect(
      matchGuidesForMedication("Apixaban (Eliquis)").map((g) => g.slug)
    ).toContain("warfarin-and-doacs-herbal-deep-dive");

    expect(matchGuidesForMedication("Lithium").map((g) => g.slug)).toEqual(
      expect.arrayContaining([
        "herbs-and-lithium-mood-stabilizers-anticonvulsants",
        "herbs-and-kidney-safety",
      ])
    );

    expect(
      matchGuidesForMedication("Alprazolam (Xanax)").map((g) => g.slug)
    ).toContain("herbs-and-sedatives-benzodiazepines-opioids");

    expect(matchGuidesForMedication("Digoxin").map((g) => g.slug)).toContain(
      "herbs-and-heart-rhythm-digoxin-beta-blockers"
    );

    expect(matchGuidesForMedication("Nadolol").map((g) => g.slug)).toContain(
      "herbs-and-heart-rhythm-digoxin-beta-blockers"
    );

    expect(matchGuidesForMedication("Prednisone").map((g) => g.slug)).toContain(
      "herbs-and-corticosteroids-autoimmune-medications"
    );

    expect(matchGuidesForMedication("Tacrolimus").map((g) => g.slug)).toContain(
      "cyp450-and-p-glycoprotein-herb-interactions"
    );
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

  it("matches canonical herb slugs across white-willow, horsetail-equisetum, senna-leaf, lamiaceae-pennyroyal, monkshood, and gobernadora to live published guides", () => {
    const publishedSet = new Set(publishedGuides().map((g) => g.slug));
    const cases: Array<[string, string]> = [
      ["white-willow", "herbs-and-nsaids-acetaminophen"],
      [
        "horsetail-equisetum",
        "herbs-and-lithium-mood-stabilizers-anticonvulsants",
      ],
      ["senna-leaf", "herbs-and-heart-rhythm-digoxin-beta-blockers"],
      ["lamiaceae-pennyroyal", "high-risk-and-quarantined-botanicals"],
      ["monkshood", "high-risk-and-quarantined-botanicals"],
      ["aconite-processed", "high-risk-and-quarantined-botanicals"],
      ["gobernadora", "high-risk-and-quarantined-botanicals"],
    ];
    for (const [herbSlug, expectedGuide] of cases) {
      const matched = matchGuidesForHerb({
        slug: herbSlug,
        interactions: [],
        sources: [],
      });
      expect(matched.map((g) => g.slug)).toContain(expectedGuide);
      for (const g of matched) {
        expect(publishedSet.has(g.slug)).toBe(true);
      }
    }
    expect(
      matchGuidesForHerb({
        slug: "echinacea",
        interactions: [],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("seasonal-cold-flu-herbs-echinacea-elderberry-quebec");

    expect(
      matchGuidesForHerb({
        slug: "ginger",
        interactions: [],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("digestive-herbs-peppermint-ginger-senna-laxative-safety");

    expect(
      matchGuidesForMedication("Levothyroxine (Synthroid)").map((g) => g.slug)
    ).toEqual(
      expect.arrayContaining([
        "herbs-and-thyroid-medications",
        "iron-calcium-magnesium-herbs-absorption-spacing",
      ])
    );
  });
  it("matches the 2 new Quebec/Canada urinary & adaptogen/mushroom guides", () => {
    expect(
      matchGuidesForHerb({
        slug: "cranberry",
        interactions: [],
        sources: [],
      }).map((g) => g.slug)
    ).toEqual(
      expect.arrayContaining([
        "herbs-and-kidney-safety",
        "urinary-tract-herbs-cranberry-d-mannose-uva-ursi-safety",
      ])
    );

    expect(
      matchGuidesForHerb({
        slug: "uva-ursi",
        interactions: [],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("urinary-tract-herbs-cranberry-d-mannose-uva-ursi-safety");

    for (const slug of [
      "reishi",
      "chaga",
      "lions-mane",
      "rhodiola",
      "cordyceps",
    ]) {
      expect(
        matchGuidesForHerb({
          slug,
          interactions: [],
          sources: [],
        }).map((g) => g.slug)
      ).toContain(
        "adaptogens-and-medicinal-mushrooms-reishi-chaga-lions-mane-safety"
      );
    }

    expect(
      matchGuidesForHerb({
        slug: "horsetail-equisetum",
        interactions: [{ drug_name: "Lithium" }],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("biotin-horsetail-lab-test-interference-safety");

    expect(
      matchGuidesForHerb({
        slug: "saw-palmetto",
        interactions: [],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("prostate-bph-herbs-saw-palmetto-nettle-pygeum-safety");

    expect(
      matchGuidesForHerb({
        slug: "boswellia",
        interactions: [],
        sources: [],
      }).map((g) => g.slug)
    ).toContain("joint-arthritis-herbs-boswellia-devils-claw-turmeric-safety");

    expect(
      matchGuidesForMedication("Levothyroxine (Synthroid)").map((g) => g.slug)
    ).toContain("biotin-horsetail-lab-test-interference-safety");
  });
});

describe("published guides registry", () => {
  it("exposes 53 published bilingual guides with complete metadata, sources, and links", () => {
    const published = publishedGuides();
    expect(published.length).toBe(53);
    expect(GUIDES.length).toBe(53);
    expect(new Set(GUIDES.map((g) => g.slug)).size).toBe(53);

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

    expect(CLINICAL_SAFETY_GUIDES).toHaveLength(8);
    for (const guide of CLINICAL_SAFETY_GUIDES) {
      expect(guide.status).toBe("published");
      expect(guide.updated).toBe("2026-12-09");
      expect(guide.reviewedBy).toBe("yasser-bheekun");
      expect(guide.reviewedOn).toBe("2026-12-09");
      expect(guide.related.length).toBeGreaterThanOrEqual(2);
      for (const locale of ["en", "fr"] as const) {
        const copy = guide[locale];
        expect(copy.metaTitle.trim().length).toBeLessThanOrEqual(60);
        expect(copy.metaDescription.trim().length).toBeGreaterThanOrEqual(110);
        expect(copy.metaDescription.trim().length).toBeLessThanOrEqual(155);
        expect(copy.sections.length).toBeGreaterThanOrEqual(4);
        expect(copy.sources.length).toBeGreaterThanOrEqual(4);
      }
    }

    expect(ADVANCED_DRUG_CLASS_GUIDES).toHaveLength(5);
    expect(FOUNDATIONAL_SAFETY_GUIDES).toHaveLength(3);
    expect(ADVANCED_SAFETY_GUIDES).toHaveLength(8);
    expect(QUEBEC_CANADA_SAFETY_GUIDES).toHaveLength(13);
    for (const guide of QUEBEC_CANADA_SAFETY_GUIDES) {
      expect(guide.status).toBe("published");
      expect(guide.reviewedBy).toBe("yasser-bheekun");
      expect(guide.related.length).toBeGreaterThanOrEqual(2);
      for (const locale of ["en", "fr"] as const) {
        const copy = guide[locale];
        expect(copy.metaTitle.trim().length).toBeLessThanOrEqual(60);
        expect(copy.metaDescription.trim().length).toBeGreaterThanOrEqual(110);
        expect(copy.metaDescription.trim().length).toBeLessThanOrEqual(155);
        expect(copy.sections.length).toBeGreaterThanOrEqual(3);
        expect(copy.sources.length).toBeGreaterThanOrEqual(4);
        expect(copy.faqs?.length ?? 0).toBeGreaterThanOrEqual(3);
      }
    }
    for (const guide of ADVANCED_SAFETY_GUIDES) {
      expect(guide.status).toBe("published");
      expect(guide.updated).toBe("2026-12-10");
      expect(guide.reviewedBy).toBeUndefined();
      expect(guide.reviewedOn).toBeUndefined();
      expect(guide.related.length).toBeGreaterThanOrEqual(4);
      for (const locale of ["en", "fr"] as const) {
        const copy = guide[locale];
        expect(copy.metaTitle.trim().length).toBeLessThanOrEqual(60);
        expect(copy.metaDescription.trim().length).toBeGreaterThanOrEqual(110);
        expect(copy.metaDescription.trim().length).toBeLessThanOrEqual(155);
        expect(copy.sections.length).toBeGreaterThanOrEqual(4);
        expect(copy.sources.length).toBeGreaterThanOrEqual(6);
      }
    }
  });
});
