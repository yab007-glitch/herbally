import { describe, expect, it, vi, afterEach } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";

const anonClientMock = vi.hoisted(() => ({
  getAnonClient: vi.fn(),
}));

vi.mock("@/lib/supabase/anonymous", () => ({
  getAnonClient: anonClientMock.getAnonClient,
}));

import { resolveHerb } from "@/lib/interactions/resolve-herb";
import { getHerbsPairsBatch } from "@/lib/interactions/pairs";
import { generateMonograph } from "@/lib/data/generate-monograph";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

describe("Wave C — DB performance, CSS pruning, route resilience & FR parity", () => {
  afterEach(() => {
    vi.clearAllMocks();
    document.documentElement.lang = "en";
  });

  it("short-circuits resolveHerb on exact precise match (1 DB query, name_fr column)", async () => {
    const selectCalls: string[] = [];
    const limitMock = vi.fn().mockResolvedValue({
      data: [
        {
          slug: "turmeric",
          name: "Turmeric",
          scientific_name: "Curcuma longa",
          name_fr: "Curcuma",
        },
      ],
      error: null,
    });
    const orMock = vi.fn(() => ({ limit: limitMock }));
    const eqMock = vi.fn(() => ({ or: orMock }));
    const selectMock = vi.fn((cols: string) => {
      selectCalls.push(cols);
      return { eq: eqMock };
    });
    const fromMock = vi.fn(() => ({ select: selectMock }));
    anonClientMock.getAnonClient.mockReturnValue({ from: fromMock });

    const result = await resolveHerb("turmeric");

    expect(result).toEqual({
      slug: "turmeric",
      name: "Turmeric",
      scientific_name: "Curcuma longa",
      frName: "Curcuma",
    });
    expect(fromMock).toHaveBeenCalledTimes(1);
    expect(selectCalls).toEqual(["slug,name,scientific_name,name_fr"]);
  });

  it("fetches multi-herb pairs in a single batched DB query via getHerbsPairsBatch", async () => {
    const abortSignalMock = vi.fn().mockResolvedValue({
      data: [
        {
          id: "ix-1",
          drug_name: "Warfarin",
          severity: "severe",
          description: "Increased bleeding risk",
          mechanism: "CYP2C9 inhibition",
          evidence_level: "B",
          source: "NIH",
          source_url: "https://example.org/1",
          updated_at: "2026-01-01T00:00:00Z",
          translations: {
            fr: {
              drug_name: "Warfarine",
              description: "Risque de saignement accru",
              mechanism: "Inhibition CYP2C9",
            },
          },
          herbs: {
            slug: "turmeric",
            name: "Turmeric",
            scientific_name: "Curcuma longa",
            name_fr: "Curcuma",
          },
        },
        {
          id: "ix-2",
          drug_name: "Aspirin",
          severity: "moderate",
          description: "Additive antiplatelet activity",
          mechanism: "Platelet inhibition",
          evidence_level: "B",
          source: "NIH",
          source_url: "https://example.org/2",
          updated_at: "2026-01-01T00:00:00Z",
          translations: null,
          herbs: {
            slug: "ginger",
            name: "Ginger",
            scientific_name: "Zingiber officinale",
            name_fr: "Gingembre",
          },
        },
      ],
      error: null,
    });
    const limitMock = vi.fn(() => ({ abortSignal: abortSignalMock }));
    const order2Mock = vi.fn(() => ({ limit: limitMock }));
    const order1Mock = vi.fn(() => ({ order: order2Mock }));
    const eqMock = vi.fn(() => ({ order: order1Mock }));
    const inMock = vi.fn(() => ({ eq: eqMock }));
    const selectMock = vi.fn(() => ({ in: inMock }));
    const fromMock = vi.fn(() => ({ select: selectMock }));
    anonClientMock.getAnonClient.mockReturnValue({ from: fromMock });

    const grouped = await getHerbsPairsBatch(
      ["turmeric", "ginger", "turmeric"],
      "fr"
    );

    expect(fromMock).toHaveBeenCalledTimes(1);
    expect(inMock).toHaveBeenCalledWith("herbs.slug", ["turmeric", "ginger"]);
    expect(grouped.get("turmeric")).toHaveLength(1);
    expect(grouped.get("turmeric")?.[0]?.herbName).toBe("Curcuma");
    expect(grouped.get("turmeric")?.[0]?.localizedDrugName).toBe("Warfarine");
    expect(grouped.get("ginger")).toHaveLength(1);
    expect(grouped.get("ginger")?.[0]?.herbName).toBe("Gingembre");
  });

  it("localizes auto-generated monograph safetyNotes, summary, and mechanism for FR", () => {
    const mono = generateMonograph(
      {
        slug: "unlisted-demo-herb-fr",
        name: "Mélisse de démonstration",
        scientific_name: "Melissa demo",
        description: "Plante aromatique traditionnelle.",
        traditional_uses: ["Digestion"],
        modern_uses: [],
        active_compounds: ["acide rosmarinique"],
        evidence_level: "trad",
        contraindications: ["Hypothyroïdie"],
        side_effects: ["Légère somnolence"],
        dosage_adult: "300 mg par jour",
        pregnancy_safe: false,
        nursing_safe: false,
        drug_interactions: [],
      },
      "fr"
    );

    expect(mono).not.toBeNull();
    expect(mono?.summary).toContain("Cette plante est");
    expect(mono?.mechanism).toContain("contient acide rosmarinique");
    expect(mono?.safetyNotes.join(" ")).toContain(
      "Éviter l'utilisation pendant la grossesse"
    );
    expect(mono?.safetyNotes.join(" ")).toContain(
      "Éviter l'utilisation pendant l'allaitement"
    );
    expect(mono?.safetyNotes.join(" ")).toContain(
      "Contre-indiqué en cas de : Hypothyroïdie."
    );
    expect(mono?.safetyNotes.join(" ")).not.toContain("Avoid use during");
    expect(mono?.safetyNotes.join(" ")).not.toContain("Contraindicated in");
  });

  it("announces localized Fermer close labels on Dialog and Sheet when document lang is fr", () => {
    document.documentElement.lang = "fr";
    const { unmount } = render(
      <Dialog open={true}>
        <DialogContent>
          <DialogTitle>Titre</DialogTitle>
        </DialogContent>
      </Dialog>
    );
    expect(screen.getByText("Fermer")).toBeInTheDocument();
    unmount();

    render(
      <Sheet open={true}>
        <SheetContent>
          <SheetTitle>Panneau</SheetTitle>
        </SheetContent>
      </Sheet>
    );
    expect(screen.getByText("Fermer")).toBeInTheDocument();
  });

  it("keeps Tailwind @source exclusions, single reduced-motion block, and removed dead files", () => {
    const root = process.cwd();
    const css = readFileSync(join(root, "src/app/globals.css"), "utf8");
    expect(css).toContain('@source not "../**/__tests__";');
    expect(css).toContain('@source not "../lib/i18n/dictionaries";');
    expect(css).not.toContain(".paper-surface");
    const reducedMotionCount = (
      css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)/g) ?? []
    ).length;
    expect(reducedMotionCount).toBe(1);

    expect(
      existsSync(join(root, "src/components/shared/floating-herbs.tsx"))
    ).toBe(false);
    expect(
      existsSync(join(root, "src/components/shared/animated-counter.tsx"))
    ).toBe(false);
    expect(existsSync(join(root, "src/app/[locale]/(auth)/error.tsx"))).toBe(
      true
    );
    expect(existsSync(join(root, "src/app/[locale]/embed/error.tsx"))).toBe(
      true
    );
  });
});
