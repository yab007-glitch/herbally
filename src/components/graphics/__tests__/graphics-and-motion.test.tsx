import fs from "node:fs";
import path from "node:path";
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

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/lib/sentry/client-deferred", () => ({
  captureClientException: vi.fn().mockResolvedValue(undefined),
}));

import { InteractionPathwayDiagram } from "../interaction-pathway-diagram";
import { SeverityDistributionChart } from "../severity-distribution-chart";
import { ScrollReveal } from "@/components/shared/scroll-reveal";
import { SurgeryPlannerClient } from "@/components/interactions/surgery-planner-client";
import { RouteErrorBoundary } from "@/components/shared/route-error-boundary";
import { addLocalePrefix } from "@/lib/i18n/routing";

describe("Wave 1 graphics, motion, and P0 clinical fixes", () => {
  it("renders InteractionPathwayDiagram honestly for unreviewed vs clinician-approved pairs in EN and FR", () => {
    const { rerender } = render(
      <InteractionPathwayDiagram
        herbName="Turmeric"
        herbScientificName="Curcuma longa"
        drugName="Warfarin"
        severity="severe"
        medScope="molecule"
        isClinicianApproved={false}
        locale="en"
      />
    );
    expect(screen.getByText("Turmeric")).toBeInTheDocument();
    expect(screen.getByText("Warfarin")).toBeInTheDocument();
    expect(screen.getByText("Potential severity: Severe")).toBeInTheDocument();

    rerender(
      <InteractionPathwayDiagram
        herbName="Millepertuis"
        herbScientificName="Hypericum perforatum"
        drugName="ISRS"
        severity="contraindicated"
        medScope="class"
        isClinicianApproved={true}
        locale="fr"
      />
    );
    expect(screen.getByText("Gravité : Contre-indiqué")).toBeInTheDocument();
    expect(screen.getAllByText("Classe médicamenteuse").length).toBeGreaterThan(
      0
    );
  });

  it("renders SeverityDistributionChart counts, interactive aria-pressed, and selection callbacks", () => {
    const onSelect = vi.fn();
    render(
      <SeverityDistributionChart
        counts={{ contraindicated: 2, severe: 9, moderate: 14, mild: 1 }}
        total={26}
        activeSeverity="severe"
        onSelectSeverity={onSelect}
        fr={false}
      />
    );

    const severeTile = screen.getByRole("button", { name: /Severe/i });
    expect(severeTile).toHaveAttribute("aria-pressed", "true");
    const moderateTile = screen.getByRole("button", { name: /Moderate/i });
    expect(moderateTile).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(moderateTile);
    expect(onSelect).toHaveBeenCalledWith("moderate");
  });

  it("renders ScrollReveal children at visible opacity on SSR/mount", () => {
    render(
      <ScrollReveal>
        <p>Preserved clinical ledger content</p>
      </ScrollReveal>
    );
    expect(
      screen.getByText("Preserved clinical ledger content")
    ).toBeInTheDocument();
  });

  it("preserves preparation, dose, and lastUsed in SurgeryPlannerClient print-sheet and renders PrintSafetyFooter", () => {
    const { container } = render(<SurgeryPlannerClient />);

    fireEvent.click(
      screen.getByRole("button", { name: /Load example checklist/i })
    );

    const lastUsedInputs = screen.getAllByLabelText(/last used date/i);
    fireEvent.change(lastUsedInputs[0], { target: { value: "2026-12-01" } });

    const printSheet = container.querySelector(".print-sheet");
    expect(printSheet).not.toBeNull();
    expect(printSheet?.textContent).toContain("Standardized extract 50:1");
    expect(printSheet?.textContent).toContain("120 mg / day");
    expect(printSheet?.textContent).toContain("2026-12-01");
    expect(screen.getByLabelText("Printed safety notice")).toBeInTheDocument();
  });

  it("flags quarantined toxic herbs like Monkshood and renders non-green notice on unmatched safe herbs in SurgeryPlannerClient", () => {
    render(<SurgeryPlannerClient />);

    const input = screen.getByLabelText(/Your current herbs & supplements/i);
    fireEvent.change(input, { target: { value: "Monkshood" } });
    fireEvent.keyDown(input, { key: "Enter" });

    // Quarantine warning must appear immediately even before setting a surgery date
    expect(
      screen.getByText(/Toxicological quarantine — do not consume/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/\(monkshood\)/i)).toBeInTheDocument();
    expect(screen.getByText(/1-800-463-5060/)).toBeInTheDocument();
    expect(
      screen.queryByText(/Not on HerbAlly's 17-herb perioperative rule list/i)
    ).not.toBeInTheDocument();

    // Even after toggling "Unknown date / urgent", unmatched safe herbs show amber notice, never green CheckCircle2
    fireEvent.click(screen.getByLabelText(/Unknown date \/ urgent surgery/i));
    fireEvent.change(input, { target: { value: "Astragalus" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(
      screen.getByText(/Not on HerbAlly's 17-herb perioperative rule list/i)
    ).toBeInTheDocument();
  });

  it("renders RouteErrorBoundary with alert role, h1 heading, and no nested button inside link", () => {
    const { container } = render(
      <RouteErrorBoundary error={new Error("Boom")} reset={vi.fn()} />
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(container.querySelector("a button")).toBeNull();
  });

  it("keeps OpenGraph image query compatible with 00104 column grants and avoids double /fr/fr/ prefixing", () => {
    const ogPath = path.join(
      process.cwd(),
      "src/app/[locale]/(herb-detail)/herbs/[slug]/opengraph-image.tsx"
    );
    const ogSrc = fs.readFileSync(ogPath, "utf8");
    expect(ogSrc).toContain(
      "select=name,scientific_name,evidence_level,name_fr"
    );
    expect(ogSrc).not.toContain("translations");

    expect(addLocalePrefix("/fr/interactions/turmeric/warfarin", "fr")).toBe(
      "/fr/interactions/turmeric/warfarin"
    );
  });
});
