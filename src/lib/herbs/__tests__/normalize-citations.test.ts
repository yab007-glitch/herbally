import { describe, expect, it } from "vitest";
import { inferCitationSource, normalizeCitation } from "../normalize-citations";
import { formatCitations } from "../herb-page-data";

describe("inferCitationSource & normalizeCitation", () => {
  it("preserves explicit non-empty source strings (trimmed)", () => {
    expect(
      inferCitationSource({
        source: "  NIH ODS Fact Sheets ",
        url: "https://ods.od.nih.gov/factsheets/Ginger-HealthProfessional/",
      })
    ).toBe("NIH ODS Fact Sheets");
  });

  it("infers canonical sources for 00114 sourceless objects and host URLs", () => {
    expect(
      inferCitationSource({
        pmid: "35390127",
        url: "https://pubmed.ncbi.nlm.nih.gov/35390127/",
      })
    ).toBe("PubMed");
    expect(inferCitationSource({ pmid: 34073784 })).toBe("PubMed");
    expect(
      inferCitationSource({
        url: "https://europepmc.org/article/MED/30862032",
      })
    ).toBe("Europe PMC");
    expect(
      inferCitationSource({
        url: "https://pubchem.ncbi.nlm.nih.gov/compound/965",
      })
    ).toBe("PubChem");
    expect(
      inferCitationSource({
        url: "https://clinicaltrials.gov/study/NCT00000001",
      })
    ).toBe("ClinicalTrials.gov");
    expect(
      inferCitationSource({
        url: "https://www.ema.europa.eu/en/documents/herbal-monograph/ginger_en.pdf",
      })
    ).toBe("European Medicines Agency (HMPC)");
    expect(
      inferCitationSource({
        url: "https://www.canada.ca/en/health-canada/services/example.html",
      })
    ).toBe("Health Canada");
    expect(
      inferCitationSource({
        url: "https://www.nccih.nih.gov/health/ginger",
      })
    ).toBe("NCCIH (NIH)");
    expect(
      inferCitationSource({
        url: "https://ods.od.nih.gov/factsheets/Valerian-HealthProfessional/",
      })
    ).toBe("NIH ODS");
    expect(
      inferCitationSource({
        url: "https://www.ncbi.nlm.nih.gov/books/NBK548562/",
      })
    ).toBe("LiverTox");
    expect(
      inferCitationSource({
        url: "https://www.who.int/publications/i/item/9241545178",
      })
    ).toBe("WHO Monographs");
    expect(
      inferCitationSource({
        source: null,
        url: "https://example.org/herb-study",
      })
    ).toBe("Primary literature");
  });

  it("normalizes mixed arrays and filters malformed elements via formatCitations", () => {
    const out = formatCitations([
      null as unknown as never,
      "bad-string" as unknown as never,
      {
        title:
          "Polyploidy on islands - concerted evolution and gene loss amid chromosomal stasis",
        year: 2023,
        pmid: "35390127",
        url: "https://pubmed.ncbi.nlm.nih.gov/35390127/",
      },
      {
        source: 42 as unknown as string,
        title: "Numeric pmid entry",
        pmid: 34073784,
      },
    ]);

    expect(out).toEqual([
      {
        source: "PubMed",
        title:
          "Polyploidy on islands - concerted evolution and gene loss amid chromosomal stasis",
        year: 2023,
        pmid: "35390127",
        url: "https://pubmed.ncbi.nlm.nih.gov/35390127/",
      },
      {
        source: "PubMed",
        title: "Numeric pmid entry",
        pmid: "34073784",
      },
    ]);
    expect(normalizeCitation(undefined)).toBeNull();
    expect(normalizeCitation([])).toBeNull();
  });
});
