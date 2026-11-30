import { describe, expect, it } from "vitest";
import {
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
});
