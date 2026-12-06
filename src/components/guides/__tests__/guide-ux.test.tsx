import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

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

import { GuidesBrowserClient } from "../guides-browser-client";
import { GuideActionBar, GuideTocSidebar } from "../guide-reading-tools";
import { GUIDE_SEARCH_INDEX } from "@/lib/guides/guide-search-index";
import { publishedGuides } from "@/lib/guides/guides";

const SAMPLE_ITEMS = [
  {
    slug: "how-to-read-herb-evidence",
    category: "safety" as const,
    status: "published" as const,
    title: "How to read herb evidence",
    intro: "Grades A through D explained.",
    readMinutes: 3,
    reviewerName: "Yasser Bheekun",
  },
  {
    slug: "herbs-and-statins-cholesterol-medications",
    category: "herb" as const,
    status: "published" as const,
    title: "Herbs and statins",
    intro: "Red yeast rice and CYP3A4 caution.",
    readMinutes: 4,
    reviewerName: "Yasser Bheekun",
  },
  {
    slug: "liver-safety-and-herbal-supplements",
    category: "condition" as const,
    status: "published" as const,
    title: "Liver safety and herbal supplements",
    intro: "NIH LiverTox likelihood categories.",
    readMinutes: 4,
    reviewerName: "Yasser Bheekun",
  },
];

const LABELS = {
  searchPlaceholder: "Search guides...",
  searchAriaLabel: "Search guides",
  clearSearchAria: "Clear guide search",
  allCategory: "All guides",
  safetyCategory: "Safety & labels",
  conditionCategory: "Medications & conditions",
  herbCategory: "Drug classes & herbs",
  safetyHeading: "Safety, evidence & labels",
  conditionHeading: "Medications & special situations",
  herbHeading: "Drug classes, lactation & key herbs",
  reviewedTag: "Reviewed",
  draftTag: "Draft",
  minRead: "min read",
  readMore: "Read the guide",
  showingCount: "Showing {shown} of {total} guides",
  noResults: "No guides matched your filter.",
  clearFilters: "Clear filters",
};

describe("Guides UX & Reading Tools", () => {
  it("filters guides by search query, category chip, and resets empty states", () => {
    render(<GuidesBrowserClient items={SAMPLE_ITEMS} labels={LABELS} />);

    expect(screen.getByText("Showing 3 of 3 guides")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Drug classes & herbs/i })
    );
    expect(screen.getByText("Showing 1 of 3 guides")).toBeInTheDocument();
    expect(screen.getByText("Herbs and statins")).toBeInTheDocument();
    expect(
      screen.queryByText("Liver safety and herbal supplements")
    ).toBeNull();

    const searchInput = screen.getByLabelText("Search guides");
    fireEvent.change(searchInput, { target: { value: "zzzzzz" } });
    expect(
      screen.getByText("No guides matched your filter.")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText("Showing 3 of 3 guides")).toBeInTheDocument();
  });

  it("renders GuideActionBar copy & print controls and GuideTocSidebar links", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});

    render(
      <>
        <GuideActionBar
          locale="en"
          url="https://herbally.app/guides/herbs-and-statins-cholesterol-medications"
        />
        <GuideTocSidebar
          locale="en"
          variant="desktop"
          sections={[
            {
              id: "section-1",
              heading: "Mechanism overview",
              indexLabel: "01",
            },
            { id: "section-2", heading: "Clinical cautions", indexLabel: "02" },
          ]}
        />
      </>
    );

    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
    expect(writeText).toHaveBeenCalledWith(
      "https://herbally.app/guides/herbs-and-statins-cholesterol-medications"
    );

    fireEvent.click(screen.getByRole("button", { name: "Print guide" }));
    expect(printSpy).toHaveBeenCalled();

    expect(
      screen.getByRole("link", { name: /Mechanism overview/i })
    ).toHaveAttribute("href", "#section-1");
    expect(screen.getByRole("link", { name: "Open checker" })).toHaveAttribute(
      "href",
      "/herb-drug-interactions"
    );

    printSpy.mockRestore();
  });

  it("keeps GUIDE_SEARCH_INDEX strictly in sync with all published guides", () => {
    const publishedSlugs = publishedGuides()
      .map((g) => g.slug)
      .sort();
    const indexSlugs = GUIDE_SEARCH_INDEX.map((g) => g.slug).sort();
    expect(indexSlugs).toEqual(publishedSlugs);
  });
});
