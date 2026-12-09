import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { HerbSources, partitionSources } from "../herb-sources";

describe("partitionSources", () => {
  it("separates regulatory/clinical sources from pure botanical taxonomy registries and pre-modern books", () => {
    const { referenceSources, taxonomySources, historicalSources } =
      partitionSources([
        "Health Canada LNHPD",
        "GBIF",
        "NCBI Taxonomy",
        "PubMed",
        "ITIS",
        "King's American Dispensatory 1898",
        "US Dispensatory 1918",
        "EMA",
        "EMA HMPC",
      ]);

    expect(referenceSources).toEqual([
      "Health Canada LNHPD",
      "PubMed",
      "European Medicines Agency (HMPC)",
    ]);
    expect(taxonomySources).toEqual(["GBIF", "NCBI Taxonomy", "ITIS"]);
    expect(historicalSources).toEqual([
      "King's American Dispensatory 1898",
      "US Dispensatory 1918",
    ]);
  });
});

describe("HerbSources", () => {
  it("counts only clinical/regulatory/literature sources and renders taxonomy registries under botanical identity", () => {
    render(
      <HerbSources
        sources={["Health Canada LNHPD", "GBIF", "NCBI Taxonomy"]}
        lastChecked="2026-11-22"
      />
    );

    expect(screen.getByText(/1 independent sources/)).toBeDefined();
    expect(screen.getByText("Botanical identity confirmed via:")).toBeDefined();
    expect(screen.getByText("GBIF")).toBeDefined();
    expect(screen.getByText("NCBI Taxonomy")).toBeDefined();
  });

  it("excludes pre-modern historical archival texts from the modern source count and deduplicates EMA aliases", () => {
    render(
      <HerbSources
        sources={[
          "EMA",
          "EMA HMPC",
          "King's American Dispensatory 1898",
          "US Dispensatory 1918",
        ]}
      />
    );

    expect(screen.getByText("1 independent sources")).toBeDefined();
    expect(screen.getByText("European Medicines Agency (HMPC)")).toBeDefined();
    expect(
      screen.getByText(
        "Historical archival texts (pre-modern, not clinical evidence):"
      )
    ).toBeDefined();
  });

  it("shows 0 independent clinical/regulatory sources when only taxonomy registries exist", () => {
    render(<HerbSources sources={["GBIF", "NCBI Taxonomy"]} />);

    expect(screen.getByText("0 independent sources")).toBeDefined();
    expect(screen.getByText("Botanical identity confirmed via:")).toBeDefined();
  });

  it("renders external links for ClinicalTrials.gov, Europe PMC, and PubChem reference sources", () => {
    render(
      <HerbSources sources={["ClinicalTrials.gov", "Europe PMC", "PubChem"]} />
    );

    expect(screen.getByText("3 independent sources")).toBeDefined();
    expect(
      screen
        .getByRole("link", { name: "ClinicalTrials.gov" })
        .getAttribute("href")
    ).toBe("https://clinicaltrials.gov/");
    expect(
      screen.getByRole("link", { name: "Europe PMC" }).getAttribute("href")
    ).toBe("https://europepmc.org/");
    expect(
      screen.getByRole("link", { name: "PubChem" }).getAttribute("href")
    ).toBe("https://pubchem.ncbi.nlm.nih.gov/");
  });

  it("links Health Canada NHP pills and respects localized historicalLabel", () => {
    render(
      <HerbSources
        sources={["Health Canada", "US Dispensatory 1918"]}
        historicalLabel="Textes d'archive historiques (prémodernes, non cliniques) :"
      />
    );

    expect(
      screen
        .getByRole("link", { name: "Health Canada NHP" })
        .getAttribute("href")
    ).toContain("canada.ca");
    expect(
      screen.getByText(
        "Textes d'archive historiques (prémodernes, non cliniques) :"
      )
    ).toBeDefined();
  });

  it("localizes regulatory source labels and Health Canada links when locale is fr", () => {
    render(
      <HerbSources
        locale="fr"
        sources={[
          "Health Canada LNHPD",
          "Health Canada NHP",
          "European Medicines Agency (HMPC)",
          "WHO Monographs",
        ]}
      />
    );

    expect(
      screen
        .getByRole("link", { name: "Santé Canada (BDPSNH)" })
        .getAttribute("href")
    ).toBe("https://health-products.canada.ca/lnhpd-bdpsnh/");
    expect(
      screen
        .getByRole("link", { name: "Santé Canada (Monographies PSN)" })
        .getAttribute("href")
    ).toBe(
      "https://www.canada.ca/fr/sante-canada/services/medicaments-produits-sante/naturels-sans-ordonnance.html"
    );
    expect(
      screen.getByRole("link", {
        name: "Agence européenne des médicaments (EMA HMPC)",
      })
    ).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Monographies de l'OMS" })
    ).toBeDefined();
  });
});
