import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

const { getGardenMock, mergeServerGardenMock } = vi.hoisted(() => ({
  getGardenMock: vi.fn(),
  mergeServerGardenMock: vi.fn(),
}));

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "en",
}));

vi.mock("@/components/i18n/localized-link", () => ({
  LocalizedLink: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/herbs/HerbImage", () => ({
  HerbImage: ({ name }: { name: string }) => <div>{name}</div>,
}));

vi.mock("@/lib/garden/local-garden", () => ({
  getGarden: getGardenMock,
  addToGarden: vi.fn(() => []),
  removeFromGarden: vi.fn(() => []),
  mergeServerGarden: mergeServerGardenMock,
  getGardenNote: vi.fn(() => ""),
  setGardenNote: vi.fn(),
}));

vi.mock("@/lib/garden/streaks", () => ({
  recordVisit: () => ({ current: 1, longest: 1 }),
  getExploredCount: () => 2,
}));

import { GardenClient } from "../garden-client";

describe("GardenClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("updates displayed herbs after mergeServerGarden even when merged length equals local length", async () => {
    getGardenMock.mockReturnValue([
      {
        slug: "chamomile",
        name: "Chamomile",
        scientific_name: "Matricaria chamomilla",
        savedAt: "2026-11-20T00:00:00.000Z",
      },
    ]);
    mergeServerGardenMock.mockResolvedValueOnce([
      {
        slug: "turmeric",
        name: "Turmeric",
        scientific_name: "Curcuma longa",
        savedAt: "2026-11-24T00:00:00.000Z",
      },
    ]);

    render(<GardenClient />);

    await waitFor(() => {
      expect(screen.getByText("Curcuma longa")).toBeInTheDocument();
    });
    expect(screen.queryByText("Matricaria chamomilla")).not.toBeInTheDocument();

    const removeBtn = screen.getByRole("button", {
      name: /garden\.remove Turmeric/i,
    });
    expect(removeBtn).toHaveAttribute("type", "button");
  });

  it("renders empty state heading as h2 with crawlable links", async () => {
    getGardenMock.mockReturnValue([]);
    mergeServerGardenMock.mockResolvedValueOnce([]);

    render(<GardenClient />);

    const heading = await screen.findByRole("heading", {
      level: 2,
      name: "garden.emptyTitle",
    });
    expect(heading).toHaveTextContent("garden.emptyTitle");
    expect(
      screen.getByRole("link", { name: /garden\.exploreHerbs/i })
    ).toHaveAttribute("href", "/herbs");
  });

  it("counts and renders conflicting and withheld records in live regimen screening", async () => {
    window.sessionStorage.setItem(
      "herbally-my-stack-v1",
      JSON.stringify({ herbs: ["Turmeric"], drugs: ["Warfarin"] })
    );
    getGardenMock.mockReturnValue([
      {
        slug: "turmeric",
        name: "Turmeric",
        scientific_name: "Curcuma longa",
        savedAt: "2026-11-24T00:00:00.000Z",
      },
    ]);
    mergeServerGardenMock.mockResolvedValueOnce([
      {
        slug: "turmeric",
        name: "Turmeric",
        scientific_name: "Curcuma longa",
        savedAt: "2026-11-24T00:00:00.000Z",
      },
    ]);
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          summary: {
            totalCombinations: 1,
            matchedCount: 0,
            unrecordedCount: 0,
            withheldCount: 1,
            conflictCount: 1,
            highestSeverity: null,
          },
          matches: [],
          conflicts: [
            {
              herbInput: "Turmeric",
              herbSlug: "turmeric",
              herbName: "Turmeric",
              drugInput: "Warfarin",
              drugSlug: "warfarin",
              pairUrl: "/interactions/turmeric/warfarin",
              records: [],
            },
          ],
          withheld: [
            {
              herbInput: "Turmeric",
              herbSlug: "turmeric",
              herbName: "Turmeric",
              drugInput: "Aspirin",
              status: "withheld",
              reason: "retracted_hold",
            },
          ],
          stackAlerts: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    try {
      render(<GardenClient />);

      await waitFor(() => {
        expect(screen.getByText("Conflicting records")).toBeInTheDocument();
      });
      expect(
        screen.getByText(/Record withheld due to retracted citation/i)
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: /Turmeric × Warfarin/i })
      ).toHaveAttribute("href", "/interactions/turmeric/warfarin");
      expect(
        screen.getByText("Live signals").previousElementSibling
      ).toHaveTextContent("2");
    } finally {
      window.sessionStorage.clear();
      vi.unstubAllGlobals();
    }
  });
});
