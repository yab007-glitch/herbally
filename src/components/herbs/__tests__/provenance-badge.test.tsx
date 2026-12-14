import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const mockLocale = vi.fn<() => string>(() => "en");

vi.mock("next-intl", () => ({
  useLocale: () => mockLocale(),
  useTranslations:
    () => (key: string, params?: Record<string, string | number>) =>
      params ? `${key}:${JSON.stringify(params)}` : key,
}));

import { ProvenanceBadge } from "../provenance-badge";
import { UNVERIFIED } from "@/lib/types/provenance";

describe("ProvenanceBadge role-aware & bulk-demoted rendering", () => {
  beforeEach(() => {
    mockLocale.mockReturnValue("en");
  });

  it("demotes 00079 bulk editorial import rows from 'humanReviewed' to an editorial-check badge", () => {
    render(
      <ProvenanceBadge
        provenance={{
          ...UNVERIFIED,
          review_status: "human_reviewed",
          reviewed_by_name: "Yasser Bheekun",
          reviewed_on: "2026-11-18",
          review_role: "editorial",
          bulk_editorial_import: true,
        }}
      />
    );
    expect(screen.queryByText("humanReviewed")).toBeNull();
    expect(screen.getByText("bulkEditorialImport")).toBeTruthy();
  });

  it("renders clinicallyReviewed when review_role is explicitly clinical", () => {
    render(
      <ProvenanceBadge
        provenance={{
          ...UNVERIFIED,
          review_status: "human_reviewed",
          reviewed_by_name: "Dr. Samira Patel",
          reviewed_on: "2026-11-22",
          review_role: "clinical",
          bulk_editorial_import: false,
        }}
      />
    );
    expect(screen.getByText("clinicallyReviewed")).toBeTruthy();
  });

  it("localizes verified source names in the tooltip when locale is French", () => {
    mockLocale.mockReturnValue("fr");
    const { container } = render(
      <ProvenanceBadge
        provenance={{
          ...UNVERIFIED,
          verification_status: "verified",
          verified_source_count: 2,
          verified_sources: [
            "Health Canada LNHPD",
            "European Medicines Agency (HMPC)",
          ],
        }}
      />
    );
    const badge = container.querySelector("[title]");
    expect(badge?.getAttribute("title")).toContain("Santé Canada (BDPSNH)");
    expect(badge?.getAttribute("title")).toContain(
      "Agence européenne des médicaments (EMA HMPC)"
    );
  });

  it("strips taxonomic registries from source counts and never renders green CheckCircle2 without human review", () => {
    const { container } = render(
      <ProvenanceBadge
        provenance={{
          ...UNVERIFIED,
          verification_status: "verified",
          verified_source_count: 3,
          verified_sources: ["Health Canada LNHPD", "GBIF", "NCBI Taxonomy"],
        }}
      />
    );
    expect(screen.getByText('sourceVerified:{"count":1}')).toBeTruthy();
    expect(container.innerHTML).not.toContain("border-green-300");
  });

  it("labels taxonomic-only verified entries honestly as taxonomyOnly without green checkmark", () => {
    const { container } = render(
      <ProvenanceBadge
        provenance={{
          ...UNVERIFIED,
          verification_status: "verified",
          verified_source_count: 2,
          verified_sources: ["GBIF", "NCBI Taxonomy"],
        }}
      />
    );
    expect(screen.getByText("taxonomyOnly")).toBeTruthy();
    expect(container.innerHTML).not.toContain("border-green-300");
  });

  it("respects ai_summarized verification_method even when verification_status is verified", () => {
    const { container } = render(
      <ProvenanceBadge
        provenance={{
          ...UNVERIFIED,
          verification_method: "ai_summarized",
          verification_status: "verified",
          verified_source_count: 2,
          verified_sources: ["GBIF", "NCBI Taxonomy"],
        }}
      />
    );
    expect(screen.getByText("aiSummarized")).toBeTruthy();
    expect(container.innerHTML).not.toContain("border-green-300");

    const withRef = render(
      <ProvenanceBadge
        provenance={{
          ...UNVERIFIED,
          verification_method: "ai_summarized",
          verification_status: "verified",
          verified_source_count: 3,
          verified_sources: ["Health Canada LNHPD", "GBIF", "NCBI Taxonomy"],
        }}
      />
    );
    expect(
      withRef.getByText('aiSummarizedWithSources:{"count":1}')
    ).toBeTruthy();
  });
});
