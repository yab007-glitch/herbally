import { describe, expect, it } from "vitest";
import fixtureRows from "./fixtures/canonical-142-medications.json";
import {
  formatCitationLabel,
  formatMatchedDrugDisplay,
} from "../format-display";

describe("formatCitationLabel", () => {
  it("replaces truncated 90-char PubMed titles ending mid-word (Aggregatio, de, warfa) with clean journal + PMID labels", () => {
    expect(
      formatCitationLabel(
        "PubMed — Drug Des Devel Ther 2021: The Synergistic Effect of Ginkgo biloba Extract 50 and Aspirin Against Platelet Aggregatio",
        "https://pubmed.ncbi.nlm.nih.gov/34429584/"
      )
    ).toBe("PubMed — Drug Des Devel Ther 2021 (PMID 34429584)");

    expect(
      formatCitationLabel(
        "PubMed — Acta Biomed 2010: Interaction between ticlopidine or warfarin or cardioaspirin with a highly standardized de",
        "https://pubmed.ncbi.nlm.nih.gov/22530457/"
      )
    ).toBe("PubMed — Acta Biomed 2010 (PMID 22530457)");

    expect(
      formatCitationLabel(
        "PubMed — Br J Clin Pharmacol 2004: Effect of St John's wort and ginseng on the pharmacokinetics and pharmacodynamics of warfa",
        "https://pubmed.ncbi.nlm.nih.gov/15089812/"
      )
    ).toBe("PubMed — Br J Clin Pharmacol 2004 (PMID 15089812)");
  });

  it("handles truncated PubMed labels without a PMID URL cleanly", () => {
    expect(
      formatCitationLabel(
        "PubMed — J Hum Reprod Sci 2017: The Effect of Metformin and Cinnamon on Serum Anti-Mullerian Hormone in Women Having PCOS:",
        null
      )
    ).toBe("PubMed — J Hum Reprod Sci 2017");
  });

  it("keeps complete PubMed titles and regulator/monograph sources unchanged", () => {
    const completePubMed =
      "PubMed — Ann Intern Med 1996: Coma from the health food store: interaction between kava and alprazolam.";
    expect(
      formatCitationLabel(
        completePubMed,
        "https://pubmed.ncbi.nlm.nih.gov/8967683/"
      )
    ).toBe(completePubMed);

    expect(
      formatCitationLabel("NCCIH", "https://www.nccih.nih.gov/health/ginkgo")
    ).toBe("NCCIH");
    expect(formatCitationLabel("EMA HMPC Monograph", null)).toBe(
      "EMA HMPC Monograph"
    );
    expect(
      formatCitationLabel(
        "PubMed PMID:32478963",
        "https://pubmed.ncbi.nlm.nih.gov/32478963/"
      )
    ).toBe("PubMed PMID:32478963");
  });

  it("falls back cleanly when source is missing", () => {
    expect(
      formatCitationLabel(null, "https://pubmed.ncbi.nlm.nih.gov/32478963/")
    ).toBe("PubMed (PMID 32478963)");
    expect(formatCitationLabel(null, null, "en")).toBe("Primary source");
    expect(formatCitationLabel("", null, "fr")).toBe("Source primaire");
  });

  it("eliminates mid-word 90-char cutoffs across every interaction row in canonical-142-medications.json", () => {
    for (const row of fixtureRows as Array<{
      source?: string | null;
      sourceUrl?: string | null;
    }>) {
      const formatted = formatCitationLabel(row.source, row.sourceUrl);
      expect(formatted.length).toBeGreaterThan(0);
      expect(formatted).not.toMatch(/Aggregatio$|warfa$/);
      if (formatted.startsWith("PubMed") && formatted.includes(":")) {
        const title = formatted.slice(formatted.indexOf(":") + 1).trim();
        expect(title).toMatch(/[.?!)\]]$/);
      }
    }
  });
});

describe("formatMatchedDrugDisplay", () => {
  it("suppresses redundant input note when drugInput is already represented in drugName", () => {
    expect(
      formatMatchedDrugDisplay("Sertraline (Zoloft)", "sertraline")
    ).toEqual({
      primary: "Sertraline (Zoloft)",
      inputNote: null,
    });
    expect(formatMatchedDrugDisplay("Sertraline (Zoloft)", "Zoloft")).toEqual({
      primary: "Sertraline (Zoloft)",
      inputNote: null,
    });
    expect(formatMatchedDrugDisplay("Warfarin (Coumadin)", "warfarin")).toEqual(
      {
        primary: "Warfarin (Coumadin)",
        inputNote: null,
      }
    );
  });

  it("preserves distinct user input such as brand aliases not in drugName", () => {
    expect(formatMatchedDrugDisplay("Apixaban", "Eliquis")).toEqual({
      primary: "Apixaban",
      inputNote: "Eliquis",
    });
    expect(formatMatchedDrugDisplay("Warfarin", null)).toEqual({
      primary: "Warfarin",
      inputNote: null,
    });
  });
});
