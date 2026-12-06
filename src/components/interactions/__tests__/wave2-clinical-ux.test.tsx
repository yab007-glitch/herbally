import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";

let mockLocale: "en" | "fr" = "en";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    prefetch: _prefetch,
    ...props
  }: ComponentProps<"a"> & { href: string; prefetch?: boolean }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/i18n/localized-link", () => ({
  LocalizedLink: ({
    href,
    children,
    prefetch: _prefetch,
    ...props
  }: ComponentProps<"a"> & { href: string; prefetch?: boolean }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next-intl", () => ({
  useLocale: () => mockLocale,
  useTranslations:
    () => (key: string, params?: Record<string, string | number>) => {
      if (params && Object.keys(params).length > 0) {
        return `${key}:${JSON.stringify(params)}`;
      }
      return key;
    },
}));

import { MedicationDirectoryClient } from "../medication-directory-client";
import { HerbInteractionsRadarHub } from "../interaction-radar-bridge";
import { InteractionsTable } from "@/components/herbs/interactions-table";
import { GuidesBrowserClient } from "@/components/guides/guides-browser-client";
import { PregnancyAlert } from "@/components/herbs/safety-alert";

describe("Wave 2 clinical UX, SEO & FR parity components", () => {
  beforeEach(() => {
    mockLocale = "en";
  });

  it("renders MedicationDirectoryClient Clear (X), aria-pressed filters, live count, and empty state handoffs", () => {
    const { container } = render(
      <MedicationDirectoryClient
        locale="en"
        medications={[
          {
            drugSlug: "warfarin",
            drugName: "Warfarin",
            enDrugName: "Warfarin",
            totalInteractions: 14,
            publishedCount: 10,
            highestSeverity: "contraindicated",
            countsBySeverity: {
              contraindicated: 4,
              severe: 8,
              moderate: 2,
              mild: 0,
            },
            sampleHerbs: [{ slug: "turmeric", name: "Turmeric" }],
          },
          {
            drugSlug: "metformin",
            drugName: "Metformin",
            enDrugName: "Metformin",
            totalInteractions: 5,
            publishedCount: 4,
            highestSeverity: "moderate",
            countsBySeverity: {
              contraindicated: 0,
              severe: 0,
              moderate: 5,
              mild: 0,
            },
            sampleHerbs: [{ slug: "ginseng", name: "Ginseng" }],
          },
        ]}
      />
    );

    const searchInput = screen.getByRole("searchbox");
    expect(screen.getByText(/Showing 2 of 2 medications/i)).toHaveAttribute(
      "aria-live",
      "polite"
    );

    fireEvent.change(searchInput, { target: { value: "xyznonexistent" } });
    expect(
      container.querySelector(".herbarium-card [role='status']") ??
        screen.getByRole("status")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Interaction Checker" })
    ).toHaveAttribute("href", "/herb-drug-interactions");
    expect(
      screen.getByRole("link", { name: "Virtual Herbalist" })
    ).toHaveAttribute("href", "/herbalist");

    const clearBtn = screen.getByRole("button", { name: /Clear filter/i });
    fireEvent.click(clearBtn);
    expect((searchInput as HTMLInputElement).value).toBe("");

    const moderateChip = screen.getByRole("button", { name: /^Moderate/ });
    expect(moderateChip).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(moderateChip);
    expect(moderateChip).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Metformin")).toBeInTheDocument();
    expect(screen.queryByText("Warfarin")).not.toBeInTheDocument();
  });

  it("renders InteractionsTable search/filter, scope='col', aria-expanded toggle, and beforeprint/afterprint expansion", () => {
    const sampleRows = Array.from({ length: 7 }, (_, idx) => ({
      id: `pair-${idx}`,
      drug_name: idx === 0 ? "Warfarin" : `Medication ${idx}`,
      severity: (idx % 2 === 0 ? "severe" : "moderate") as
        "severe" | "moderate",
      description: `Clinical interaction note ${idx}`,
      publication_status: "published",
    }));

    const { container } = render(
      <InteractionsTable interactions={sampleRows} herbSlug="turmeric" />
    );

    const colHeaders = container.querySelectorAll("thead th[scope='col']");
    expect(colHeaders.length).toBeGreaterThanOrEqual(3);

    const tbody = screen.getByRole("table").querySelector("tbody")!;
    expect(within(tbody).getAllByRole("row")).toHaveLength(5);
    expect(screen.getByText("Medication 5").closest("tr")).toHaveAttribute(
      "hidden"
    );

    act(() => {
      window.dispatchEvent(new Event("beforeprint"));
    });
    expect(within(tbody).getAllByRole("row")).toHaveLength(7);
    expect(screen.getByText("Medication 5").closest("tr")).not.toHaveAttribute(
      "hidden"
    );

    act(() => {
      window.dispatchEvent(new Event("afterprint"));
    });
    expect(within(tbody).getAllByRole("row")).toHaveLength(5);

    const toggleBtn = screen.getByRole("button", {
      name: /interactions\.showMore/i,
    });
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute("aria-expanded", "true");
    expect(within(tbody).getAllByRole("row")).toHaveLength(7);

    const tableSearch = screen.getByRole("searchbox");
    fireEvent.change(tableSearch, { target: { value: "Warfarin" } });
    expect(screen.getByText("Warfarin")).toBeInTheDocument();
    expect(screen.queryByText("Medication 1")).not.toBeInTheDocument();
  });

  it("keeps featured guide searchable in GuidesBrowserClient without duplicating unfiltered cards", () => {
    render(
      <GuidesBrowserClient
        items={[
          {
            slug: "how-to-check-an-interaction",
            category: "safety",
            status: "published",
            title: "Featured Safety Guide",
            intro: "How to read interactions safely.",
            readMinutes: 4,
            reviewerName: "Dr. Reviewer",
            isFeatured: true,
          },
          {
            slug: "surgery-washout",
            category: "safety",
            status: "published",
            title: "Second Safety Guide",
            intro: "Stop timing before anaesthesia.",
            readMinutes: 5,
            reviewerName: "Dr. Reviewer",
          },
          {
            slug: "turmeric-guide",
            category: "herb",
            status: "published",
            title: "Turmeric Monograph Guide",
            intro: "Curcuminoids and absorption.",
            readMinutes: 6,
            reviewerName: null,
          },
        ]}
        labels={{
          searchPlaceholder: "Search guides...",
          searchAriaLabel: "Search guides",
          clearSearchAria: "Clear guide search",
          allCategory: "All",
          safetyCategory: "Safety",
          conditionCategory: "Conditions",
          herbCategory: "Herbs",
          safetyHeading: "Safety Guides",
          conditionHeading: "Condition Guides",
          herbHeading: "Herb Guides",
          reviewedTag: "Reviewed",
          draftTag: "Draft",
          minRead: "min read",
          readMore: "Read guide",
          showingCount: "{shown} of {total} guides",
          noResults: "No matching guides",
          clearFilters: "Clear filters",
        }}
      />
    );

    expect(screen.queryByText("Featured Safety Guide")).not.toBeInTheDocument();
    expect(screen.getByText("Second Safety Guide")).toBeInTheDocument();
    expect(screen.getByText("3 of 3 guides")).toHaveAttribute(
      "aria-live",
      "polite"
    );

    const search = screen.getByLabelText("Search guides");
    fireEvent.change(search, { target: { value: "Featured" } });
    expect(screen.getByText("Featured Safety Guide")).toBeInTheDocument();
    const filteredSection = screen
      .getByRole("list")
      .closest("section") as HTMLElement;
    expect(
      within(filteredSection).getByRole("heading", { level: 2 })
    ).toHaveClass("sr-only");
  });

  it("localizes PregnancyAlert 'limited' -> 'limitées' in FR and omits duplicate ⚠️ prefix", () => {
    mockLocale = "fr";
    const { rerender } = render(
      <PregnancyAlert
        pregnancySafe={true}
        nursingSafe={true}
        evidenceLevel="limited"
      />
    );
    expect(screen.getByText(/limitées/)).toBeInTheDocument();

    rerender(
      <PregnancyAlert
        pregnancySafe={false}
        nursingSafe={true}
        evidenceLevel="limited"
      />
    );
    const alertTitle = screen.getByText("safety.notSafeTitle");
    expect(alertTitle.textContent).not.toContain("⚠️");
  });

  it("renders localized FR evidence badges and filter reset in HerbInteractionsRadarHub", () => {
    render(
      <HerbInteractionsRadarHub
        locale="fr"
        herbId="h-1"
        herbSlug="turmeric"
        herbName="Curcuma"
        herbScientificName="Curcuma longa"
        pairs={[
          {
            id: "p-1",
            drugName: "Warfarin",
            localizedDrugName: "Warfarine",
            drugSlug: "warfarin",
            severity: "severe",
            evidenceLevel: "well-documented",
            description: "Risque hémorragique accru.",
            mechanism: "CYP2C9",
            sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/123456/",
            citationLabel: "Source : PubMed",
            statusBadgeLabel: "Révisé par clinicien",
            statusBadgeToneClass: "",
            pairHref: "/interactions/turmeric/warfarin",
            drugHref: "/medications/warfarin",
          },
          {
            id: "p-2",
            drugName: "Apixaban",
            localizedDrugName: "Apixaban",
            drugSlug: "apixaban",
            severity: "moderate",
            evidenceLevel: "case-report",
            description: "Rapport de cas isolé.",
            mechanism: null,
            sourceUrl: null,
            citationLabel: "Source primaire",
            statusBadgeLabel: "En révision",
            statusBadgeToneClass: "",
            pairHref: "/interactions/turmeric/apixaban",
            drugHref: "/medications/apixaban",
          },
        ]}
      />
    );

    expect(screen.getByText("Bien documentée")).toBeInTheDocument();
    expect(screen.getByText("Rapport de cas")).toBeInTheDocument();
    expect(screen.queryByText(/well-documented/)).not.toBeInTheDocument();

    const searchInput = screen.getByRole("textbox", {
      name: /Filtrer les interactions par médicament/i,
    });
    fireEvent.change(searchInput, { target: { value: "zzzznone" } });
    const resetBtn = screen.getByRole("button", {
      name: "Réinitialiser les filtres",
    });
    expect(resetBtn.closest(".herbarium-card")).not.toBeNull();
    fireEvent.click(resetBtn);
    expect(screen.getByText("Warfarine")).toBeInTheDocument();
  });
});
