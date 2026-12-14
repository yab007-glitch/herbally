import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import {
  HerbInteractionsRadarHub,
  InteractionPairRadarBridge,
  type InteractionHubPairItem,
} from "../interaction-radar-bridge";
import { readSessionStack } from "@/lib/garden/regimen-sync";

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string) => key,
}));

vi.mock("next/link", () => ({
  default: ({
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

const SAMPLE_PAIRS: InteractionHubPairItem[] = [
  {
    id: "p1",
    drugName: "Warfarin",
    localizedDrugName: "Warfarin",
    drugSlug: "warfarin",
    severity: "severe",
    evidenceLevel: "B",
    description: "May potentiate anticoagulant effect and elevate INR.",
    mechanism: "Additive antiplatelet activity.",
    sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/123456/",
    citationLabel: "PubMed 123456",
    statusBadgeLabel: "Source-checked",
    statusBadgeToneClass: "bg-muted text-foreground",
    pairHref: "/interactions/ginger/warfarin",
    drugHref: "/medications/warfarin",
  },
  {
    id: "p2",
    drugName: "Metformin",
    localizedDrugName: "Metformin",
    drugSlug: "metformin",
    severity: "moderate",
    evidenceLevel: "C",
    description: "Potential additive blood-glucose lowering.",
    mechanism: null,
    sourceUrl: null,
    citationLabel: "Recorded clinical pharmacology",
    statusBadgeLabel: "Legacy unreviewed",
    statusBadgeToneClass: "bg-muted text-foreground",
    pairHref: "/interactions/ginger/metformin",
    drugHref: "/medications/metformin",
  },
];

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe("HerbInteractionsRadarHub", () => {
  it("highlights active session medications, filters by severity/search, and writes herb into session stack", () => {
    window.sessionStorage.setItem(
      "herbally-my-stack-v1",
      JSON.stringify({ herbs: [], drugs: ["warfarin"] })
    );

    render(
      <HerbInteractionsRadarHub
        locale="en"
        herbId="h-ginger"
        herbSlug="ginger"
        herbName="Ginger"
        herbScientificName="Zingiber officinale"
        pairs={SAMPLE_PAIRS}
      />
    );

    expect(
      screen.getByText(/1 match with your active session medications/i)
    ).toBeInTheDocument();
    expect(screen.getByText("In your session")).toBeInTheDocument();

    // Severity filter narrows down to Moderate only
    fireEvent.click(screen.getByRole("button", { name: /Moderate/i }));
    expect(screen.getByText("Showing 1 of 2 interactions")).toBeInTheDocument();
    const list = screen.getByRole("list");
    expect(within(list).queryByText("Warfarin")).not.toBeInTheDocument();
    expect(within(list).getByText("Metformin")).toBeInTheDocument();

    // Reset filter & search by text
    fireEvent.click(screen.getByRole("button", { name: /All \(2\)/i }));
    fireEvent.change(
      screen.getByLabelText(/Filter interactions by medication/i),
      { target: { value: "warfarin" } }
    );
    expect(screen.getByText("Showing 1 of 2 interactions")).toBeInTheDocument();

    // Preload herb into session stack before navigating
    fireEvent.click(
      screen.getByRole("link", { name: /Screen in Full-Stack Checker/i })
    );
    const updatedStack = readSessionStack();
    expect(updatedStack.herbs).toContain("Ginger");
    expect(updatedStack.drugs).toContain("warfarin");
  });

  it("never renders Save-to-Garden for quarantined dangerous herbs", () => {
    render(
      <HerbInteractionsRadarHub
        locale="en"
        herbId="h-monkshood"
        herbSlug="monkshood"
        herbName="Monkshood"
        herbScientificName="Aconitum napellus"
        pairs={[]}
      />
    );

    expect(
      screen.queryByRole("button", { name: /Save to My Garden/i })
    ).toBeNull();
  });
});

describe("InteractionPairRadarBridge", () => {
  it("toggles drug in sessionStorage and guards dangerous herbs from Garden save", () => {
    const { rerender } = render(
      <InteractionPairRadarBridge
        locale="en"
        herbId="h-ginger"
        herbSlug="ginger"
        herbName="Ginger"
        herbScientificName="Zingiber officinale"
        drugName="Warfarin"
      />
    );

    const sessionBtn = screen.getByRole("button", {
      name: /Add Warfarin to session radar/i,
    });
    expect(sessionBtn).toHaveAttribute("aria-pressed", "false");
    expect(sessionBtn.className).toContain("whitespace-normal");
    expect(sessionBtn.className).toContain("max-w-full");
    const stackLink = screen.getByRole("link", {
      name: /Screen in Full-Stack Checker/i,
    });
    expect(stackLink.className).toContain("whitespace-normal");
    expect(stackLink.className).toContain("max-w-full");
    expect(stackLink).toHaveAttribute(
      "href",
      "/herb-drug-interactions?herb=Ginger&drug=Warfarin#stack-checker"
    );
    expect(stackLink).toHaveAttribute("rel", "nofollow");

    fireEvent.click(sessionBtn);
    expect(
      screen.getByRole("button", { name: /Warfarin in session radar/i })
    ).toHaveAttribute("aria-pressed", "true");
    expect(readSessionStack().drugs).toContain("Warfarin");

    rerender(
      <InteractionPairRadarBridge
        locale="en"
        herbId="h-monkshood"
        herbSlug="monkshood"
        herbName="Monkshood"
        herbScientificName="Aconitum napellus"
        drugName="Digoxin"
      />
    );
    expect(
      screen.queryByRole("button", { name: /Save Monkshood/i })
    ).toBeNull();
    expect(
      screen.getByRole("link", { name: /Screen in Full-Stack Checker/i })
    ).toHaveAttribute(
      "href",
      "/herb-drug-interactions?drug=Digoxin#stack-checker"
    );
  });
});
