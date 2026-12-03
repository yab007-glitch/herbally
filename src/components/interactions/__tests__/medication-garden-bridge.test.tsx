import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MedicationGardenBridge } from "../medication-garden-bridge";
import { STACK_SESSION_KEY, readSessionStack } from "@/lib/garden/regimen-sync";

describe("MedicationGardenBridge", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("cross-matches saved My Garden herbs client-side with clickable pair links", () => {
    window.localStorage.setItem(
      "herbally-garden",
      JSON.stringify([
        {
          id: "turmeric",
          slug: "turmeric",
          name: "Turmeric",
          scientific_name: "Curcuma longa",
          savedAt: new Date().toISOString(),
        },
      ])
    );

    render(
      <MedicationGardenBridge
        locale="en"
        drugName="Warfarin (Coumadin)"
        enDrugName="Warfarin"
        interactions={[
          {
            herbSlug: "turmeric",
            herbName: "Turmeric",
            severity: "severe",
            pairHref: "/interactions/turmeric/warfarin",
          },
          {
            herbSlug: "garlic",
            herbName: "Garlic",
            severity: "moderate",
            pairHref: "/interactions/garlic/warfarin",
          },
        ]}
      />
    );

    expect(
      screen.getByText(/1 herb in your saved Garden appear/i)
    ).toBeInTheDocument();
    const pairLink = screen.getByRole("link", {
      name: /Turmeric × Warfarin/i,
    });
    expect(pairLink).toHaveAttribute("href", "/interactions/turmeric/warfarin");
  });

  it("toggles medication in sessionStorage only and never writes localStorage", () => {
    render(
      <MedicationGardenBridge
        locale="en"
        drugName="Warfarin (Coumadin)"
        enDrugName="Warfarin"
        interactions={[]}
      />
    );

    const toggleBtn = screen.getByRole("button", {
      name: /Add to session medications/i,
    });
    fireEvent.click(toggleBtn);

    expect(readSessionStack().drugs).toEqual(["Warfarin"]);
    expect(window.localStorage.getItem(STACK_SESSION_KEY)).toBeNull();
    expect(
      screen.getByRole("button", { name: /In session medications/i })
    ).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(
      screen.getByRole("button", { name: /In session medications/i })
    );
    expect(readSessionStack().drugs).toEqual([]);
  });

  it("pre-loads Garden herbs and medication into sessionStorage on Stack Checker click", () => {
    window.localStorage.setItem(
      "herbally-garden",
      JSON.stringify([
        {
          id: "ginkgo",
          slug: "ginkgo-biloba",
          name: "Ginkgo",
          scientific_name: "Ginkgo biloba",
          savedAt: new Date().toISOString(),
        },
      ])
    );

    render(
      <MedicationGardenBridge
        locale="en"
        drugName="Warfarin"
        enDrugName="Warfarin"
        interactions={[]}
      />
    );

    fireEvent.click(
      screen.getByRole("link", { name: /Check full supplement stack/i })
    );

    const stack = readSessionStack();
    expect(stack.herbs).toContain("Ginkgo");
    expect(stack.drugs).toContain("Warfarin");
    expect(window.localStorage.getItem(STACK_SESSION_KEY)).toBeNull();
  });
});
