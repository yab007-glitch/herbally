import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { EnCoreLocaleProvider } from "@/components/i18n/providers/en-core";
import { EnHerbsMessagesProvider } from "@/components/i18n/providers/en-herbs";
import { FrCoreLocaleProvider } from "@/components/i18n/providers/fr-core";
import { FrHerbsMessagesProvider } from "@/components/i18n/providers/fr-herbs";
import { HerbSafetyPanel } from "../herb-safety-panel";
import { HerbNarrative } from "../herb-narrative";
import { canShowDoseCalculator } from "@/lib/data/dangerous-herb-slugs";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("HerbSafetyPanel monograph safetyNotes rendering", () => {
  it("renders clinical monograph safetyNotes visibly and strips pediatric dose fragments", () => {
    render(
      <EnCoreLocaleProvider>
        <EnHerbsMessagesProvider>
          <HerbSafetyPanel
            herb={{
              slug: "green-tea",
              pregnancy_safe: false,
              nursing_safe: false,
              contraindications: ["Liver disease"],
              side_effects: ["Insomnia"],
            }}
            safetyNotes={[
              "Concentrated extracts supplying at or above 800 mg EGCG/day are linked to rare severe hepatotoxicity (EFSA)",
              "Do not take concentrated green tea extracts on an empty stomach",
              "Adults: 300 mg daily. Children 6-12 years: 50 mg daily.",
            ]}
            interactionCount={2}
            severityCounts={{
              contraindicated: 0,
              severe: 1,
              moderate: 1,
              mild: 0,
            }}
            showInteractions={false}
          />
        </EnHerbsMessagesProvider>
      </EnCoreLocaleProvider>
    );

    expect(screen.getByText("Clinical monograph safety notes")).toBeDefined();
    expect(screen.getByText(/800 mg EGCG\/day/)).toBeDefined();
    expect(screen.getByText(/empty stomach/)).toBeDefined();
    expect(screen.queryByText(/50 mg daily/)).toBeNull();
  });

  it("collapses English-only monograph safetyNotes inside a lang=en details disclosure on French pages", () => {
    const { container } = render(
      <FrCoreLocaleProvider>
        <FrHerbsMessagesProvider>
          <HerbSafetyPanel
            herb={{
              slug: "green-tea",
              pregnancy_safe: false,
              nursing_safe: false,
              contraindications: ["Maladie du foie"],
              side_effects: ["Insomnie"],
            }}
            safetyNotes={[
              "Concentrated extracts supplying at or above 800 mg EGCG/day are linked to rare severe hepatotoxicity (EFSA)",
            ]}
            interactionCount={2}
            severityCounts={{
              contraindicated: 0,
              severe: 1,
              moderate: 1,
              mild: 0,
            }}
            showInteractions={false}
          />
        </FrHerbsMessagesProvider>
      </FrCoreLocaleProvider>
    );

    const details = container.querySelector("details");
    expect(details).not.toBeNull();
    expect(details?.hasAttribute("open")).toBe(false);
    const englishList = details?.querySelector('ul[lang="en"]');
    expect(englishList).not.toBeNull();
    expect(englishList?.textContent).toContain("800 mg EGCG/day");
  });
});

describe("HerbNarrative provenance-gated pregnancy/nursing status", () => {
  it("does not emit safe-in-pregnancy prose for unverified herbs even when raw DB flags are true", () => {
    const { container } = render(
      <HerbNarrative
        herb={{
          slug: "example-unverified-herb",
          name: "Example Herb",
          pregnancy_safe: true,
          nursing_safe: true,
          provenance: { verification_method: "unverified" },
        }}
        interactionCount={0}
        locale="en"
      />
    );

    expect(container.textContent ?? "").not.toMatch(/considered safe/i);
  });
});

describe("NON_DOSABLE_PATTERN hardening", () => {
  it("blocks calculator for unstandardized safe dosage phrasing", () => {
    expect(
      canShowDoseCalculator(
        "bitter-melon-metabolic",
        "No standardized safe human dose established."
      )
    ).toBe(false);
    expect(
      canShowDoseCalculator(
        "gymnema",
        "Dosage is unstandardized across monographs."
      )
    ).toBe(false);
  });
});
