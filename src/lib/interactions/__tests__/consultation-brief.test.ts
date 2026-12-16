import { describe, expect, it } from "vitest";
import {
  buildConsultationBriefJson,
  formatConsultationBriefText,
  formatSinglePairPharmacistQuestions,
} from "../consultation-brief";

describe("formatSinglePairPharmacistQuestions", () => {
  it("leads no-record EN handoff with 'No record does not mean safe' and separates DB from AI", () => {
    const text = formatSinglePairPharmacistQuestions({
      herb: "Basil",
      drug: "acetaminophen",
      locale: "en",
      status: "no_record",
    });
    expect(text).toMatch(
      /^.*No record does not mean safe\. This is not clinical clearance\./im
    );
    expect(text).toContain("Basil + acetaminophen");
    expect(text).toMatch(/pharmacist/i);
    expect(text).toMatch(/No structured interaction record was found/i);
  });

  it("leads no-record FR handoff with absence ≠ safety warning", () => {
    const text = formatSinglePairPharmacistQuestions({
      herb: "Basilic",
      drug: "acétaminophène",
      locale: "fr",
      status: "no_record",
    });
    expect(text).toMatch(
      /L'absence de fiche ne signifie pas que c'est sécuritaire\. Ceci n'est pas une validation clinique\./i
    );
    expect(text).toContain("Basilic + acétaminophène");
    expect(text).toMatch(/pharmacien/i);
  });

  it("supports withheld and found pair handoffs without truncated citations", () => {
    const withheldText = formatSinglePairPharmacistQuestions({
      herb: "Sage",
      drug: "warfarin",
      locale: "en",
      status: "withheld",
    });
    expect(withheldText).toMatch(/withheld/i);
    expect(withheldText).toMatch(/pharmacist/i);

    const foundText = formatSinglePairPharmacistQuestions({
      herb: "Ginkgo biloba",
      drug: "Aspirin",
      locale: "en",
      status: "found",
      pair: {
        severity: "moderate",
        description: "Dual antiplatelet inhibition.",
        mechanism: "PAF antagonism.",
        source:
          "PubMed — Drug Des Devel Ther 2021: The Synergistic Effect of Ginkgo biloba Extract 50 and Aspirin Against Platelet Aggregatio",
        sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/34429584/",
        publicationStatus: "legacy_unreviewed",
      },
    });
    expect(foundText).toContain(
      "PubMed — Drug Des Devel Ther 2021 (PMID 34429584)"
    );
    expect(foundText).not.toContain("Aggregatio");
  });

  it("omits citation lines when found pair has no source or sourceUrl (EN & FR)", () => {
    const enNoSource = formatSinglePairPharmacistQuestions({
      herb: "Turmeric",
      drug: "Warfarin",
      locale: "en",
      status: "found",
      pair: {
        severity: "severe",
        description: "May potentiate anticoagulation.",
        mechanism: "CYP2C9 inhibition.",
        source: null,
        sourceUrl: null,
        publicationStatus: "legacy_unreviewed",
      },
    });
    expect(enNoSource).not.toContain("Source:");
    expect(enNoSource).not.toContain("Primary source");

    const frNoSource = formatSinglePairPharmacistQuestions({
      herb: "Curcuma",
      drug: "Warfarine",
      locale: "fr",
      status: "found",
      pair: {
        severity: "contraindicated",
        description: "Peut potentialiser l'effet anticoagulant.",
        mechanism: null,
        source: "",
        sourceUrl: "",
        publicationStatus: "legacy_unreviewed",
      },
    });
    expect(frNoSource).not.toContain("Source :");
    expect(frNoSource).not.toContain("Source primaire");
    expect(frNoSource).toContain("Contre-indiqué");
    expect(frNoSource).not.toContain("contraindicated");
  });

  it("explicitly identifies quarantined_collision for a single pair instead of flattening to unreviewed legacy (EN & FR)", () => {
    const enQuarantined = formatSinglePairPharmacistQuestions({
      herb: "Sage",
      drug: "Warfarin",
      locale: "en",
      status: "found",
      pair: {
        severity: "moderate",
        description: "Conflicting clinical record in quarantine.",
        publicationStatus: "quarantined_collision",
      },
    });
    expect(enQuarantined).toMatch(/quarantined collision/i);
    expect(enQuarantined).not.toContain("Unreviewed legacy record");

    const frQuarantined = formatSinglePairPharmacistQuestions({
      herb: "Sauge",
      drug: "Warfarine",
      locale: "fr",
      status: "found",
      pair: {
        severity: "moderate",
        description: "Fiche en conflit en quarantaine.",
        publicationStatus: "quarantined_collision",
      },
    });
    expect(frQuarantined).toMatch(/conflit en quarantaine/i);
    expect(frQuarantined).not.toContain("Fiche héritée non révisée");
  });

  it("formats mixed-record conflicts per entry with mixed status instead of inheriting activeConflicts[0] (EN & FR)", () => {
    const conflictsInput = [
      {
        drugName: "Anticonvulsants (published entry)",
        severity: "mild" as const,
        description: "Published low-risk note.",
        mechanism: "Minor CYP effect.",
        source: "NCCIH",
        sourceUrl: "https://www.nccih.nih.gov/example",
        publicationStatus: "published",
      },
      {
        drugName: "Carbamazepine",
        severity: "severe" as const,
        description: "Legacy severe seizure threshold warning.",
        mechanism: null,
        source: "EMA HMPC Monograph",
        sourceUrl: null,
        publicationStatus: "legacy_unreviewed",
      },
      {
        drugName: "Phenytoin",
        severity: "contraindicated" as const,
        description: "Quarantined collision entry without source.",
        mechanism: null,
        source: null,
        sourceUrl: null,
        publicationStatus: "quarantined_collision",
      },
    ];

    const enConflict = formatSinglePairPharmacistQuestions({
      herb: "Sage",
      drug: "Anticonvulsants",
      locale: "en",
      status: "conflict",
      conflicts: conflictsInput,
    } as Parameters<typeof formatSinglePairPharmacistQuestions>[0]);
    expect(enConflict).toMatch(
      /mixed publication status|multiple conflicting/i
    );
    expect(enConflict).not.toMatch(
      /^Editorial status: Published · Clinician-reviewed$/im
    );
    expect(enConflict).toContain("1. Sage + Anticonvulsants (published entry)");
    expect(enConflict).toContain("Published · Clinician-reviewed");
    expect(enConflict).toContain("Published low-risk note.");
    expect(enConflict).toContain("2. Sage + Carbamazepine");
    expect(enConflict).toContain("Unreviewed legacy record");
    expect(enConflict).toContain("Legacy severe seizure threshold warning.");
    expect(enConflict).toContain("3. Sage + Phenytoin");
    expect(enConflict).toMatch(/Quarantined collision/i);
    expect(enConflict).toContain("Contraindicated");
    expect(enConflict).not.toContain("Primary source");

    const frConflict = formatSinglePairPharmacistQuestions({
      herb: "Sauge",
      drug: "Anticonvulsivants",
      locale: "fr",
      status: "conflict",
      conflicts: conflictsInput,
    } as Parameters<typeof formatSinglePairPharmacistQuestions>[0]);
    expect(frConflict).toMatch(/statut mixte|fiches.*conflit/i);
    expect(frConflict).toContain("Contre-indiqué");
    expect(frConflict).not.toContain("contraindicated");
    expect(frConflict).not.toContain("Source primaire");

    // No spurious blank lines inside an individual numbered conflict record block
    const entry2 = enConflict.slice(
      enConflict.indexOf("2. Sage + Carbamazepine"),
      enConflict.indexOf("3. Sage + Phenytoin")
    );
    expect(entry2.trimEnd()).not.toContain("\n\n");
  });
});

describe("formatConsultationBriefText", () => {
  it("formats citations cleanly, lists unrecorded pairs explicitly, and includes no-record safety warning", () => {
    const text = formatConsultationBriefText(
      {
        checkedAt: "2026-11-30T13:00:00.000Z",
        locale: "en",
        herbs: [
          {
            input: "Ginkgo",
            found: true,
            slug: "ginkgo-biloba",
            name: "Ginkgo biloba",
            scientificName: "Ginkgo biloba",
            pairCount: 1,
          },
        ],
        drugs: ["Aspirin", "Acetaminophen"],
        summary: {
          totalCombinations: 2,
          matchedCount: 1,
          unrecordedCount: 1,
          highestSeverity: "moderate",
        },
        matches: [
          {
            herbInput: "Ginkgo",
            herbSlug: "ginkgo-biloba",
            herbName: "Ginkgo biloba",
            drugInput: "Aspirin",
            drugName: "Aspirin",
            drugSlug: "aspirin",
            severity: "moderate",
            description: "Increased bleeding tendency.",
            mechanism: "Additive platelet inhibition.",
            evidenceLevel: "moderate-evidence",
            source:
              "PubMed — Drug Des Devel Ther 2021: The Synergistic Effect of Ginkgo biloba Extract 50 and Aspirin Against Platelet Aggregatio",
            sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/34429584/",
            pairUrl: "/interactions/ginkgo-biloba/aspirin",
            publicationStatus: "legacy_unreviewed",
          },
        ],
        unrecorded: [
          {
            herbInput: "Ginkgo",
            herbSlug: "ginkgo-biloba",
            herbName: "Ginkgo biloba",
            drugInput: "Acetaminophen",
          },
        ],
        stackAlerts: [],
      },
      "en"
    );

    expect(text).toContain("PubMed — Drug Des Devel Ther 2021 (PMID 34429584)");
    expect(text).not.toContain("Aggregatio");
    expect(text).toContain("Ginkgo biloba + Acetaminophen");
    expect(text).toMatch(
      /No record does not mean safe\. This is not clinical clearance\./i
    );
  });

  it("places full no-record warning immediately after title and before timestamp/counts for unrecorded-only and mixed stacks (EN & FR)", () => {
    const enUnrecordedText = formatConsultationBriefText(
      {
        checkedAt: "2026-11-30T13:00:00.000Z",
        locale: "en",
        herbs: [
          {
            input: "Basil",
            found: true,
            slug: "basil",
            name: "Basil",
            scientificName: "Ocimum basilicum",
            pairCount: 0,
          },
        ],
        drugs: ["Acetaminophen"],
        summary: {
          totalCombinations: 1,
          matchedCount: 0,
          unrecordedCount: 1,
          highestSeverity: null,
        },
        matches: [],
        unrecorded: [
          {
            herbInput: "Basil",
            herbSlug: "basil",
            herbName: "Basil",
            drugInput: "Acetaminophen",
          },
        ],
        stackAlerts: [],
      },
      "en"
    );

    const enTitleIdx = enUnrecordedText.indexOf(
      "HERBALLY — EDUCATIONAL SCREENING SUMMARY"
    );
    const enWarnIdx = enUnrecordedText.indexOf(
      "No record does not mean safe. This is not clinical clearance."
    );
    const enTimestampIdx = enUnrecordedText.indexOf("Generated (UTC):");
    const enCountsIdx = enUnrecordedText.indexOf("COMBINATIONS EVALUATED:");
    expect(enTitleIdx).toBeGreaterThanOrEqual(0);
    expect(enWarnIdx).toBeGreaterThan(enTitleIdx);
    expect(enWarnIdx).toBeLessThan(enTimestampIdx);
    expect(enWarnIdx).toBeLessThan(enCountsIdx);

    const frMixedText = formatConsultationBriefText(
      {
        checkedAt: "2026-11-30T13:00:00.000Z",
        locale: "fr",
        herbs: [
          {
            input: "Millepertuis",
            found: true,
            slug: "st-johns-wort",
            name: "Millepertuis",
            scientificName: "Hypericum perforatum",
            pairCount: 1,
          },
        ],
        drugs: ["Sertraline", "Acétaminophène"],
        summary: {
          totalCombinations: 2,
          matchedCount: 1,
          unrecordedCount: 1,
          highestSeverity: "contraindicated",
        },
        matches: [
          {
            herbInput: "Millepertuis",
            herbSlug: "st-johns-wort",
            herbName: "Millepertuis",
            drugInput: "Sertraline",
            drugName: "Sertraline",
            drugSlug: "sertraline",
            severity: "contraindicated",
            description: "Risque sérotoninergique majeur.",
            mechanism: "Inhibition recapture sérotonine.",
            evidenceLevel: "well-documented",
            source: null,
            sourceUrl: null,
            pairUrl: "/fr/interactions/st-johns-wort/sertraline",
            publicationStatus: "legacy_unreviewed",
          },
        ],
        unrecorded: [
          {
            herbInput: "Millepertuis",
            herbSlug: "st-johns-wort",
            herbName: "Millepertuis",
            drugInput: "Acétaminophène",
          },
        ],
        stackAlerts: [
          {
            code: "serotonin_overlap",
            severity: "severe",
            title: "Chevauchement sérotoninergique",
            herbs: ["Millepertuis"],
            message: "Risque cumulatif.",
          },
        ],
      },
      "fr"
    );

    const frTitleIdx = frMixedText.indexOf(
      "HERBALLY — RÉSUMÉ ÉDUCATIF POUR CONSULTATION CLINIQUE"
    );
    const frWarnIdx = frMixedText.indexOf(
      "L'absence de fiche ne signifie pas que c'est sécuritaire. Ceci n'est pas une validation clinique."
    );
    const frTimestampIdx = frMixedText.indexOf("Horodatage UTC:");
    const frCountsIdx = frMixedText.indexOf("COMBINAISONS ÉVALUÉES:");
    expect(frTitleIdx).toBeGreaterThanOrEqual(0);
    expect(frWarnIdx).toBeGreaterThan(frTitleIdx);
    expect(frWarnIdx).toBeLessThan(frTimestampIdx);
    expect(frWarnIdx).toBeLessThan(frCountsIdx);
    expect(frMixedText).toContain("[CONTRE-INDIQUÉ");
    expect(frMixedText).toContain("[GRAVE]");
    expect(frMixedText).not.toContain("[CONTRAINDICATED");
  });

  it("does not prepend the unrecorded warning banner when unrecordedCount is 0", () => {
    const cleanText = formatConsultationBriefText(
      {
        checkedAt: "2026-11-30T13:00:00.000Z",
        locale: "en",
        herbs: [
          {
            input: "Ginkgo",
            found: true,
            slug: "ginkgo-biloba",
            name: "Ginkgo biloba",
            scientificName: "Ginkgo biloba",
            pairCount: 1,
          },
        ],
        drugs: ["Aspirin"],
        summary: {
          totalCombinations: 1,
          matchedCount: 1,
          unrecordedCount: 0,
          highestSeverity: "moderate",
        },
        matches: [
          {
            herbInput: "Ginkgo",
            herbSlug: "ginkgo-biloba",
            herbName: "Ginkgo biloba",
            drugInput: "Aspirin",
            drugName: "Aspirin",
            drugSlug: "aspirin",
            severity: "moderate",
            description: "Increased bleeding risk.",
            mechanism: null,
            evidenceLevel: "moderate-evidence",
            source: null,
            sourceUrl: null,
            pairUrl: "/interactions/ginkgo-biloba/aspirin",
            publicationStatus: "published",
          },
        ],
        unrecorded: [],
        stackAlerts: [],
      },
      "en"
    );

    const warnIdx = cleanText.indexOf(
      "No record does not mean safe. This is not clinical clearance."
    );
    const timestampIdx = cleanText.indexOf("Generated (UTC):");
    expect(warnIdx).toBeGreaterThan(timestampIdx);
  });

  it("includes preparationContext, withheld pairs, conflict counts, and conflict mechanisms/sources in brief exports", () => {
    const input = {
      checkedAt: "2026-11-30T14:00:00.000Z",
      locale: "en" as const,
      preparationContextLabel: "Concentrated extract / capsule",
      herbs: [
        {
          input: "Sage",
          found: true,
          slug: "sage",
          name: "Sage",
          scientificName: "Salvia officinalis",
          pairCount: 1,
        },
      ],
      drugs: ["Phenytoin", "Warfarin"],
      summary: {
        totalCombinations: 2,
        matchedCount: 0,
        conflictCount: 1,
        withheldCount: 1,
        unrecordedCount: 0,
        highestSeverity: "severe" as const,
      },
      matches: [],
      conflicts: [
        {
          herbInput: "Sage",
          herbSlug: "sage",
          herbName: "Sage",
          drugInput: "Phenytoin",
          drugSlug: "phenytoin",
          pairUrl: "/interactions/sage/phenytoin",
          records: [
            {
              herbInput: "Sage",
              herbSlug: "sage",
              herbName: "Sage",
              drugInput: "Phenytoin",
              drugName: "Phenytoin",
              drugSlug: "phenytoin",
              severity: "severe" as const,
              description: "Seizure threshold warning.",
              mechanism: "Thujone neurotoxicity",
              evidenceLevel: "limited",
              source: "EMA HMPC",
              sourceUrl: "https://example.org/ema-sage",
              pairUrl: "/interactions/sage/phenytoin",
              publicationStatus: "quarantined_collision",
            },
          ],
        },
      ],
      withheld: [
        {
          herbInput: "Sage",
          herbSlug: "sage",
          herbName: "Sage",
          drugInput: "Warfarin",
          status: "withheld" as const,
          reason: "retracted_hold" as const,
        },
      ],
      unrecorded: [],
      stackAlerts: [],
    };

    const text = formatConsultationBriefText(input, "en");
    expect(text).toContain("Conflicts: 1");
    expect(text).toContain("Mechanism: Thujone neurotoxicity");
    expect(text).toContain("Source: EMA HMPC (https://example.org/ema-sage)");
    expect(text).toContain("WITHHELD PAIRS");
    expect(text).toContain("Sage + Warfarin");

    const json = buildConsultationBriefJson(input, "en");
    expect(json.preparationContext).toBe("Concentrated extract / capsule");
    expect(json.withheldRetractedCount).toBe(1);
    expect(json.withheldPairs).toEqual([
      {
        herbName: "Sage",
        drugInput: "Warfarin",
        status: "withheld",
        reason: "retracted_hold",
      },
    ]);
  });

  it("surfaced quarantined toxic herbs and preserved isDangerous in TXT and JSON briefs even when matches=0 (EN & FR)", () => {
    const quarantinedInput = {
      checkedAt: "2026-12-14T00:00:00.000Z",
      locale: "en" as const,
      herbs: [
        {
          input: "Monkshood",
          found: true,
          slug: "aconite-processed",
          name: "Processed Aconite",
          scientificName: "Aconitum carmichaelii",
          pairCount: 0,
          isDangerous: true,
        },
      ],
      drugs: ["Warfarin"],
      summary: {
        totalCombinations: 1,
        matchedCount: 0,
        quarantinedCount: 1,
        unrecordedCount: 0,
        highestSeverity: null,
      },
      matches: [],
      quarantinedHerbs: [
        {
          herbInput: "Monkshood",
          herbSlug: "aconite-processed",
          herbName: "Processed Aconite",
          reason: "Aconite contains aconitine, a deadly cardiotoxin.",
          parts: "root (all forms)",
          emergencyContacts: {
            usPoisonControl: "1-800-222-1222",
            canadaPoisonControl: "1-844-764-7669",
            emergency: "911",
          },
        },
      ],
      unrecorded: [],
      stackAlerts: [],
    };

    const enText = formatConsultationBriefText(quarantinedInput, "en");
    expect(enText).toContain(
      "CRITICAL SAFETY ALERT — TOXICOLOGICAL QUARANTINE (DO NOT CONSUME):"
    );
    expect(enText).toContain(
      "Processed Aconite [QUARANTINED · DO NOT CONSUME]"
    );
    expect(enText).toContain("1-800-463-5060");
    expect(enText).toContain("1-844-764-7669");
    expect(enText).toContain("Quarantined (toxic): 1");
    expect(enText.indexOf("CRITICAL SAFETY ALERT")).toBeLessThan(
      enText.indexOf("COMBINATIONS EVALUATED:")
    );

    const frText = formatConsultationBriefText(quarantinedInput, "fr");
    expect(frText).toContain(
      "ALERTE CRITIQUE DE SÉCURITÉ — QUARANTAINE TOXICOLOGIQUE (NE PAS CONSOMMER)"
    );
    expect(frText).toContain("CAPQ) : 1-800-463-5060");

    const json = buildConsultationBriefJson(quarantinedInput, "en");
    expect(json.herbsChecked[0].isDangerous).toBe(true);
    expect(json.quarantinedBotanicalsCount).toBe(1);
    expect(json.quarantinedHerbs).toHaveLength(1);
    expect(json.quarantinedHerbs[0].herbSlug).toBe("aconite-processed");
    expect(
      json.quarantinedHerbs[0].emergencyContacts.quebecCapqPoisonControl
    ).toBe("1-800-463-5060");
    expect(json.datasetVersion).toBe("3.16.0");
    expect(json.clinicianSignedCount).toBe(0);
    expect(json.verificationUrl).toBe(
      "https://herbally.app/herb-drug-interactions"
    );
    expect(enText).toContain(
      "Dataset version: v3.16.0 (0/655 clinician-signed)"
    );
    expect(frText).toContain(
      "Version des données: v3.16.0 (0/655 paires validées par clinicien)"
    );
  });
});
