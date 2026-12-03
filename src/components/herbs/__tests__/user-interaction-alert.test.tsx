import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/components/i18n/localized-link", () => ({
  LocalizedLink: ({
    href,
    children,
    ...props
  }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/actions/profile", () => ({
  checkUserMedicationInteractions: vi.fn().mockResolvedValue({
    success: true,
    data: { interactions: [], userMedications: [] },
  }),
}));

import { UserInteractionAlert } from "../user-interaction-alert";
import { STACK_SESSION_KEY } from "@/lib/garden/regimen-sync";

describe("UserInteractionAlert", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
    document.cookie = "";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders nothing and performs zero fetches when no cookie or session medications exist", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const { container } = render(
      <UserInteractionAlert herbSlug="turmeric" herbName="Turmeric" />
    );
    expect(container.firstChild).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("screens session medications and renders clickable pair links when sessionStorage is populated", async () => {
    window.sessionStorage.setItem(
      STACK_SESSION_KEY,
      JSON.stringify({ herbs: ["Turmeric"], drugs: ["Warfarin"] })
    );

    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        matches: [
          {
            herbInput: "Turmeric",
            herbSlug: "turmeric",
            herbName: "Turmeric",
            drugInput: "Warfarin",
            drugName: "Warfarin (Coumadin)",
            drugSlug: "warfarin",
            severity: "severe",
            description: "Increased bleeding risk with concurrent use.",
            mechanism: null,
            evidenceLevel: "moderate",
            source: null,
            sourceUrl: null,
            pairUrl: "/interactions/turmeric/warfarin",
          },
        ],
        conflicts: [],
        withheld: [],
      }),
    });
    vi.stubGlobal("fetch", fetchSpy);

    render(<UserInteractionAlert herbSlug="turmeric" herbName="Turmeric" />);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/interactions/check-stack",
      expect.objectContaining({
        method: "POST",
      })
    );
    expect(screen.getByText(/Warfarin \(Coumadin\)/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Full evidence/i })
    ).toHaveAttribute("href", "/interactions/turmeric/warfarin");
  });
});
