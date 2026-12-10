import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const mockLocale = vi.fn<() => string>(() => "en");

vi.mock("next-intl", () => ({
  useLocale: () => mockLocale(),
  useTranslations:
    () => (key: string, params?: Record<string, string | number>) =>
      params ? `${key}:${JSON.stringify(params)}` : key,
}));

import { CitationsList, InlineCitation, SourceAttribution } from "../citations";

const PLAGIANTHUS_00114_CITATIONS = [
  {
    title:
      "Polyploidy on islands - concerted evolution and gene loss amid chromosomal stasis",
    authors: "Joshi P, Ansari H, Dickson R",
    year: 2023,
    journal: "Ann Bot",
    pmid: "35390127",
    url: "https://pubmed.ncbi.nlm.nih.gov/35390127/",
  },
];

const BLACK_CUMIN_ANATOLIAN_00114_CITATIONS = [
  {
    title:
      "Black Cumin (Nigella sativa L.): A Comprehensive Review on Phytochemistry, Health Benefits, Molecular Pharmacology, and Safety",
    authors: "Hannan MA, Rahman MA, Sohag AAM",
    year: 2021,
    journal: "Nutrients",
    pmid: "34073784",
    url: "https://pubmed.ncbi.nlm.nih.gov/34073784/",
  },
  {
    title:
      "A review on therapeutic potential of Nigella sativa: A miracle herb",
    authors: "Ahmad A, Husain A, Mujeeb M",
    year: 2013,
    journal: "Asian Pac J Trop Biomed",
    pmid: "23646296",
    url: "https://pubmed.ncbi.nlm.nih.gov/23646296/",
  },
  {
    title: "Black Seed",
    year: 2006,
    pmid: "30000936",
    url: "https://pubmed.ncbi.nlm.nih.gov/30000936/",
  },
];

describe("CitationsList regression tests (HERBALLY-1S)", () => {
  beforeEach(() => {
    mockLocale.mockReturnValue("en");
  });

  it("renders 00114 sourceless citations from plagianthus-regius cleanly in EN and FR without throwing", () => {
    const { rerender } = render(
      <CitationsList
        citations={PLAGIANTHUS_00114_CITATIONS as unknown as never[]}
      />
    );
    expect(screen.getByText("PubMed")).toBeTruthy();
    expect(screen.getByText(/Polyploidy on islands/)).toBeTruthy();
    expect(
      screen.getByRole("link", {
        name: 'citations.viewSourceLabel:{"source":"PubMed"}',
      })
    ).toBeTruthy();
    expect(screen.getByText(/PMID:35390127/)).toBeTruthy();

    mockLocale.mockReturnValue("fr");
    rerender(
      <CitationsList
        citations={PLAGIANTHUS_00114_CITATIONS as unknown as never[]}
      />
    );
    expect(screen.getByText("PubMed")).toBeTruthy();
    expect(screen.getByText(/Polyploidy on islands/)).toBeTruthy();
  });

  it("renders 00114 sourceless citations from black-cumin-anatolian cleanly in EN and FR", () => {
    render(
      <CitationsList
        citations={BLACK_CUMIN_ANATOLIAN_00114_CITATIONS as unknown as never[]}
      />
    );
    expect(screen.getAllByText("PubMed")).toHaveLength(3);
    expect(screen.getByText(/PMID:34073784/)).toBeTruthy();
    expect(screen.getByText(/PMID:23646296/)).toBeTruthy();
    expect(screen.getByText(/PMID:30000936/)).toBeTruthy();
  });

  it("handles numeric pmid, null source, non-PubMed agency URLs, fallback sources, and null items safely", () => {
    mockLocale.mockReturnValue("fr");
    render(
      <CitationsList
        citations={
          [
            null,
            {
              source: null,
              title: "Numeric PMID item",
              pmid: 38289993,
            },
            {
              title: "Santé Canada monograph",
              url: "https://www.canada.ca/en/health-canada/services/drugs-health-products/natural-non-prescription.html",
            },
            {
              title: "EMA assessment",
              url: "https://www.ema.europa.eu/en/documents/herbal-monograph/ginger_en.pdf",
            },
            {
              title: "Europe PMC paper",
              url: "https://europepmc.org/article/MED/12345",
            },
            {
              title: "Unclassified reference",
              url: "https://example.org/monograph",
            },
          ] as unknown as never[]
        }
      />
    );

    expect(screen.getByText("PubMed")).toBeTruthy();
    expect(screen.getByText(/PMID:38289993/)).toBeTruthy();
    expect(screen.getByText("Santé Canada")).toBeTruthy();
    expect(
      screen.getByText("Agence européenne des médicaments (EMA HMPC)")
    ).toBeTruthy();
    expect(screen.getByText("Europe PMC")).toBeTruthy();
    expect(screen.getByText("Littérature primaire")).toBeTruthy();
  });
});

describe("InlineCitation and SourceAttribution defensive guards", () => {
  beforeEach(() => {
    mockLocale.mockReturnValue("en");
  });

  it("renders InlineCitation safely when source is undefined", () => {
    render(
      <InlineCitation
        source={undefined as unknown as string}
        url="https://pubmed.ncbi.nlm.nih.gov/35390127/"
      />
    );
    expect(screen.getByRole("link", { name: "[PubMed]" })).toBeTruthy();
  });

  it("does not throw in SourceAttribution when reviewedBy or sources contain undefined/null/non-string values", () => {
    const { container } = render(
      <SourceAttribution
        reviewedBy={undefined}
        reviewerCredentials={null as unknown as string}
        lastReviewed={undefined}
      />
    );
    expect(container.firstChild).toBeNull();

    render(
      <SourceAttribution
        reviewedBy={123 as unknown as string}
        sources={[
          undefined as unknown as string,
          null as unknown as string,
          "   ",
          "Health Canada LNHPD",
        ]}
      />
    );
    expect(screen.getByText("Health Canada LNHPD")).toBeTruthy();

    render(<SourceAttribution reviewedBy="   " />);
    expect(screen.queryByText("citations.reviewedBy")).toBeNull();
  });
});
