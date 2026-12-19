import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations:
    () => (key: string, params?: Record<string, string | number>) =>
      params ? `${key}(${JSON.stringify(params)})` : key,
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

import { matchMedicationSuggestions } from "@/lib/interactions/medication-suggestions";
import { MedicationInteractionList } from "@/components/interactions/medication-interaction-list";
import { SeverityDistributionChart } from "@/components/graphics/severity-distribution-chart";
import { InteractionsTable } from "@/components/herbs/interactions-table";
import { NewsletterSignup } from "@/components/marketing/newsletter-signup";
import { SafetyGlance } from "@/components/herbs/herb-safety-glance";

describe("Wave D — Clinical safety visuals, shared autocomplete, funnels & WAI-ARIA", () => {
  it("resolves brand-name medication aliases (Eliquis, Coumadin, Synthroid, Ozempic) in EN and FR", () => {
    const enEliquis = matchMedicationSuggestions("Eliquis", false);
    expect(enEliquis[0]).toEqual({
      label: "Apixaban",
      canonicalEn: "Apixaban",
      matchedAlias: "Eliquis",
    });

    const frCoumadin = matchMedicationSuggestions("Coumadin", true);
    expect(frCoumadin[0]).toEqual({
      label: "Warfarine",
      canonicalEn: "Warfarin",
      matchedAlias: "Coumadin",
    });

    const frSynthroid = matchMedicationSuggestions("Synthroid", true);
    expect(frSynthroid[0]?.label).toBe("Lévothyroxine");

    const ozempic = matchMedicationSuggestions("ozempic", false);
    expect(ozempic[0]?.canonicalEn).toBe("Semaglutide");
  });

  it("never renders green emerald styling on mild drug interactions", () => {
    const { container } = render(
      <MedicationInteractionList
        drugName="Metformin"
        fr={false}
        groups={[
          {
            severity: "mild",
            items: [
              {
                id: "ix-mild",
                herbSlug: "ginger",
                herbName: "Ginger",
                herbScientificName: "Zingiber officinale",
                severity: "mild",
                evidenceLevel: "moderate",
                description: "Additive mild glycemic effect.",
                mechanism: "Glucose uptake",
                source: "PubMed",
                sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/12345678/",
                pairHref: "/interactions/ginger/metformin",
                herbHref: "/herbs/ginger",
              },
            ],
          },
        ]}
      />
    );
    expect(container.innerHTML).not.toContain("emerald-");
    expect(container.innerHTML).toContain("yellow-");

    const { container: chartContainer } = render(
      <SeverityDistributionChart
        counts={{ contraindicated: 0, severe: 0, moderate: 1, mild: 2 }}
        total={3}
        activeSeverity="mild"
        onSelectSeverity={() => {}}
        fr={false}
      />
    );
    expect(chartContainer.innerHTML).not.toContain("emerald-");
    expect(chartContainer.innerHTML).toContain("yellow-");
  });

  it("uses role=group + aria-pressed on InteractionsTable severity filters and shows Absence != safety empty state", () => {
    render(
      <InteractionsTable
        herbSlug="turmeric"
        interactions={[
          {
            id: "1",
            drug_name: "Warfarin",
            severity: "severe",
            description: "Bleeding risk",
          },
          {
            id: "2",
            drug_name: "Aspirin",
            severity: "moderate",
            description: "Antiplatelet effect",
          },
          {
            id: "3",
            drug_name: "Metformin",
            severity: "mild",
            description: "Glycemic effect",
          },
          {
            id: "4",
            drug_name: "Tacrolimus",
            severity: "moderate",
            description: "CYP3A4",
          },
        ]}
      />
    );

    const group = screen.getByRole("group", { name: /Filter by severity/i });
    expect(group).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();

    const allBtn = screen.getByRole("button", { name: /All \(4\)/i });
    expect(allBtn).toHaveAttribute("aria-pressed", "true");

    const searchInput = screen.getByRole("searchbox");
    fireEvent.change(searchInput, { target: { value: "zzzz-unlisted-med" } });

    expect(
      screen.getByText(/Absence of a match in this table never proves/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Open full stack checker/i })
    ).toHaveAttribute(
      "href",
      "/herb-drug-interactions?herb=turmeric#stack-checker"
    );
  });

  it("renders a peri-operative surgery planner link in SafetyGlance when contraindications mention surgery or bleeding", () => {
    render(
      <SafetyGlance
        pregnancySafe={null}
        nursingSafe={null}
        contraindications={["Increased bleeding risk before surgery"]}
        interactions={[]}
        herbSlug="ginkgo-biloba"
        herbName="Ginkgo Biloba"
      />
    );
    const link = screen.getByRole("link", { name: /Open surgery planner/i });
    expect(link).toHaveAttribute(
      "href",
      "/surgery-planner?herb=Ginkgo%20Biloba"
    );
  });

  it("renders NewsletterSignup with herbarium-card, explicit email label, and role=alert on error", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("bad", { status: 400 }));
    try {
      const { container } = render(<NewsletterSignup locale="en" />);
      expect(container.querySelector(".herbarium-card")).not.toBeNull();
      const input = screen.getByLabelText("Email address");
      fireEvent.change(input, { target: { value: "bad@example.com" } });
      fireEvent.submit(input.closest("form")!);
      expect(fetchMock).not.toHaveBeenCalled();
      const consentAlert = await screen.findByRole("alert");
      expect(consentAlert).toHaveTextContent(/consent box/i);

      const checkbox = screen.getByRole("checkbox");
      fireEvent.click(checkbox);
      fireEvent.submit(input.closest("form")!);
      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(/doesn't look right/i);
    } finally {
      fetchMock.mockRestore();
    }
  });

  it("routes per-herb OG metadata to the deterministic /og-image handler with cross-origin CORP", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const pageSrc = fs.readFileSync(
      path.join(
        process.cwd(),
        "src/app/[locale]/(herb-detail)/herbs/[slug]/page.tsx"
      ),
      "utf8"
    );
    expect(pageSrc).toContain("/herbs/${slug}/og-image");
    expect(pageSrc).not.toContain("/herbs/${slug}/opengraph-image");
    const routePath = path.join(
      process.cwd(),
      "src/app/[locale]/(herb-detail)/herbs/[slug]/og-image/route.ts"
    );
    expect(fs.existsSync(routePath)).toBe(true);
    const proxySrc = fs.readFileSync(
      path.join(process.cwd(), "src/proxy.ts"),
      "utf8"
    );
    expect(proxySrc).toContain("isOgImagePath");
  });
});
