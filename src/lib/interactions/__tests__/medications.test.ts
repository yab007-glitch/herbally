import { describe, expect, it } from "vitest";
import {
  aggregateMedications,
  resolveCanonicalDrugSlugFromPairs,
} from "../medications";
import type { InteractionPair } from "../pairs";

function makePair(overrides: Partial<InteractionPair>): InteractionPair {
  return {
    id: overrides.id ?? "p-1",
    herbSlug: overrides.herbSlug ?? "ginger",
    herbName: overrides.herbName ?? "Ginger",
    herbScientificName: overrides.herbScientificName ?? "Zingiber officinale",
    drugName: overrides.drugName ?? "Warfarin (Coumadin)",
    localizedDrugName: overrides.localizedDrugName,
    drugSlug: overrides.drugSlug ?? "warfarin",
    severity: overrides.severity ?? "moderate",
    description: overrides.description ?? "May increase bleeding risk.",
    mechanism: overrides.mechanism ?? "Antiplatelet effect",
    evidenceLevel: overrides.evidenceLevel ?? "clinical",
    source: overrides.source ?? "NCCIH",
    sourceUrl: overrides.sourceUrl ?? "https://nccih.nih.gov",
    evidenceNote: overrides.evidenceNote ?? null,
    updatedAt: overrides.updatedAt ?? "2026-11-18T00:00:00.000Z",
    hasFr: overrides.hasFr ?? true,
  };
}

describe("aggregateMedications", () => {
  it("groups interactions by drugSlug, computes severity counts, and sorts herbs by severity", () => {
    const pairs: InteractionPair[] = [
      makePair({
        id: "1",
        herbSlug: "chamomile",
        herbName: "Chamomile",
        severity: "mild",
        updatedAt: "2026-10-01T00:00:00.000Z",
      }),
      makePair({
        id: "2",
        herbSlug: "st-johns-wort",
        herbName: "St. John's Wort",
        severity: "contraindicated",
        drugName: "Warfarin (Coumadin)",
        updatedAt: "2026-11-19T00:00:00.000Z",
      }),
      makePair({
        id: "3",
        herbSlug: "ginkgo-biloba",
        herbName: "Ginkgo",
        severity: "severe",
        drugName: "Warfarin",
        hasFr: false,
      }),
      makePair({
        id: "4",
        herbSlug: "st-johns-wort",
        herbName: "St. John's Wort",
        drugName: "Sertraline (Zoloft)",
        drugSlug: "sertraline",
        severity: "contraindicated",
      }),
    ];

    const grouped = aggregateMedications(pairs);
    expect(grouped.size).toBe(2);

    const warfarin = grouped.get("warfarin")!;
    expect(warfarin.totalInteractions).toBe(3);
    expect(warfarin.drugName).toBe("Warfarin (Coumadin)");
    expect(warfarin.highestSeverity).toBe("contraindicated");
    expect(warfarin.countsBySeverity).toEqual({
      contraindicated: 1,
      severe: 1,
      moderate: 0,
      mild: 1,
    });
    expect(warfarin.hasFr).toBe(true);
    expect(warfarin.updatedAt).toBe("2026-11-19T00:00:00.000Z");
    expect(warfarin.interactions.map((i) => i.herbSlug)).toEqual([
      "st-johns-wort",
      "ginkgo-biloba",
      "chamomile",
    ]);
    expect(warfarin.sampleHerbs.map((h) => h.slug)).toEqual([
      "st-johns-wort",
      "ginkgo-biloba",
      "chamomile",
    ]);
  });

  it("prefers localizedDrugName when present", () => {
    const grouped = aggregateMedications([
      makePair({
        drugName: "Warfarin (Coumadin)",
        localizedDrugName: "Warfarine (Coumadin)",
        drugSlug: "warfarin",
      }),
    ]);

    const med = grouped.get("warfarin")!;
    expect(med.drugName).toBe("Warfarine (Coumadin)");
    expect(med.enDrugName).toBe("Warfarin (Coumadin)");
  });

  it("disambiguates thiazide-and-loop-diuretics from diuretics in French", () => {
    const grouped = aggregateMedications([
      makePair({
        id: "d-1",
        drugName: "Diuretics (Furosemide, Hydrochlorothiazide)",
        localizedDrugName: "Diurétiques hypokaliémiants",
        drugSlug: "diuretics",
      }),
      makePair({
        id: "d-2",
        drugName: "Thiazide and Loop Diuretics",
        localizedDrugName: "Diurétiques hypokaliémiants",
        drugSlug: "thiazide-and-loop-diuretics",
      }),
    ]);

    expect(grouped.get("diuretics")?.drugName).toBe(
      "Diurétiques hypokaliémiants"
    );
    expect(grouped.get("thiazide-and-loop-diuretics")?.drugName).toBe(
      "Diurétiques thiazidiques et de l'anse"
    );
  });

  it("resolves Quebec brand and French class aliases (statines, eliquis, synthroid) to live canonical drug slugs", () => {
    const corpus = [
      makePair({
        id: "m-statins",
        drugName:
          "Prescription Statins (Atorvastatin, Simvastatin, Rosuvastatin)",
        drugSlug: "prescription-statins",
      }),
      makePair({
        id: "m-apixaban",
        drugName: "Apixaban (Eliquis)",
        drugSlug: "apixaban",
      }),
      makePair({
        id: "m-levothyroxine",
        drugName: "Levothyroxine (Synthroid)",
        drugSlug: "levothyroxine",
      }),
      makePair({
        id: "m-rivaroxaban",
        drugName: "Rivaroxaban (Xarelto)",
        drugSlug: "rivaroxaban",
      }),
      makePair({
        id: "m-ssris",
        drugName: "SSRIs, SNRIs & MAOIs",
        drugSlug: "ssris-snris-and-maois",
      }),
      makePair({
        id: "m-antidiabetics",
        drugName: "Antidiabetic Medications",
        drugSlug: "antidiabetic-medications",
      }),
      makePair({
        id: "m-acetaminophen",
        drugName: "Acetaminophen (Tylenol)",
        drugSlug: "acetaminophen",
      }),
      makePair({
        id: "m-ibuprofen",
        drugName: "Ibuprofen",
        drugSlug: "ibuprofen",
      }),
      makePair({
        id: "m-nsaids",
        drugName: "NSAIDs",
        drugSlug: "nsaids",
      }),
      makePair({
        id: "m-alprazolam",
        drugName: "Alprazolam (Xanax)",
        drugSlug: "alprazolam",
      }),
      makePair({
        id: "m-lorazepam",
        drugName: "Lorazepam (Ativan)",
        drugSlug: "lorazepam",
      }),
      makePair({
        id: "m-digoxin",
        drugName: "Digoxin (Lanoxin)",
        drugSlug: "digoxin",
      }),
      makePair({
        id: "m-furosemide",
        drugName: "Furosemide (Lasix)",
        drugSlug: "furosemide",
      }),
      makePair({
        id: "m-corticosteroids",
        drugName: "Corticosteroids (Prednisone)",
        drugSlug: "corticosteroids",
      }),
      makePair({
        id: "m-oral-contraceptives",
        drugName: "Oral Contraceptives",
        drugSlug: "oral-contraceptives",
      }),
      makePair({
        id: "m-anticonvulsants",
        drugName: "Anticonvulsants",
        drugSlug: "anticonvulsants",
      }),
      makePair({
        id: "m-chemotherapy",
        drugName: "Chemotherapy",
        drugSlug: "chemotherapy",
      }),
    ];

    expect(resolveCanonicalDrugSlugFromPairs("statines", corpus)).toBe(
      "prescription-statins"
    );
    expect(resolveCanonicalDrugSlugFromPairs("statins", corpus)).toBe(
      "prescription-statins"
    );
    expect(resolveCanonicalDrugSlugFromPairs("ssris", corpus)).toBe(
      "ssris-snris-and-maois"
    );
    expect(resolveCanonicalDrugSlugFromPairs("glp-1", corpus)).toBe(
      "antidiabetic-medications"
    );
    expect(resolveCanonicalDrugSlugFromPairs("ozempic", corpus)).toBe(
      "antidiabetic-medications"
    );
    expect(resolveCanonicalDrugSlugFromPairs("eliquis", corpus)).toBe(
      "apixaban"
    );
    expect(resolveCanonicalDrugSlugFromPairs("synthroid", corpus)).toBe(
      "levothyroxine"
    );
    expect(resolveCanonicalDrugSlugFromPairs("xarelto", corpus)).toBe(
      "rivaroxaban"
    );
    expect(resolveCanonicalDrugSlugFromPairs("tylenol", corpus)).toBe(
      "acetaminophen"
    );
    expect(resolveCanonicalDrugSlugFromPairs("acétaminophène", corpus)).toBe(
      "acetaminophen"
    );
    expect(resolveCanonicalDrugSlugFromPairs("advil", corpus)).toBe(
      "ibuprofen"
    );
    expect(resolveCanonicalDrugSlugFromPairs("ains", corpus)).toBe("nsaids");
    expect(resolveCanonicalDrugSlugFromPairs("xanax", corpus)).toBe(
      "alprazolam"
    );
    expect(resolveCanonicalDrugSlugFromPairs("ativan", corpus)).toBe(
      "lorazepam"
    );
    expect(resolveCanonicalDrugSlugFromPairs("lanoxin", corpus)).toBe(
      "digoxin"
    );
    expect(resolveCanonicalDrugSlugFromPairs("lasix", corpus)).toBe(
      "furosemide"
    );
    expect(resolveCanonicalDrugSlugFromPairs("corticoïdes", corpus)).toBe(
      "corticosteroids"
    );
    expect(
      resolveCanonicalDrugSlugFromPairs("pilule contraceptive", corpus)
    ).toBe("oral-contraceptives");
    expect(resolveCanonicalDrugSlugFromPairs("antiépileptiques", corpus)).toBe(
      "anticonvulsants"
    );
    expect(resolveCanonicalDrugSlugFromPairs("chimiothérapie", corpus)).toBe(
      "chemotherapy"
    );
  });
});
