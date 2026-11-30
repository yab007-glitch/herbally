import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { HerbSciencePanel } from "../herb-science-panel";
import { HerbBodyContent } from "../herb-body-content";
import { herbPageCopy } from "@/lib/i18n/herb-page-copy";
import type { HerbWithInteractions } from "@/lib/types";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/components/herbs/herb-detail-tabs", () => ({
  HerbDetailTabs: ({
    data,
  }: {
    data: { herb: { pubchem_cid?: string | null }; locale: "en" | "fr" };
  }) => (
    <HerbSciencePanel
      herb={data.herb}
      monograph={{
        slug: "turmeric",
        summary: "",
        mechanism: "",
        claims: [],
        safetyNotes: [],
        drugInteractions: [],
        pregnancyCategory: "insufficient",
        keyCitations: [],
      }}
      locale={data.locale}
    />
  ),
}));

vi.mock("@/components/herbs/gov-sourced-banner", () => ({
  GovSourcedBanner: () => <div data-testid="gov-banner" />,
}));

vi.mock("@/components/herbs/herb-safety-panel", () => ({
  HerbSafetyPanel: () => <div data-testid="safety-panel" />,
}));

function makeHerb(pubchem_cid: string | null): HerbWithInteractions {
  return {
    id: "00000000-0000-0000-0000-000000000001",
    slug: "turmeric",
    name: "Turmeric",
    name_fr: "Curcuma",
    scientific_name: "Curcuma longa",
    common_names: ["Curcuma"],
    description: "Culinary and medicinal rhizome.",
    active_compounds: ["Curcumin"],
    traditional_uses: ["Digestive comfort"],
    modern_uses: [],
    dosage_adult: "500 mg",
    dosage_forms: ["Capsule"],
    preparation_notes: null,
    contraindications: [],
    side_effects: [],
    pregnancy_safe: null,
    nursing_safe: null,
    pregnancy_safe_oral: null,
    pregnancy_safe_topical: null,
    nursing_safe_oral: null,
    nursing_safe_topical: null,
    category_id: null,
    image_url: null,
    pubchem_cid,
    is_published: true,
    evidence_level: "B",
    citations: [],
    reviewed_by: null,
    reviewer_credentials: null,
    last_reviewed: null,
    symptom_keywords: [],
    provenance: null,
    view_count: 100,
    translations: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-11-30T00:00:00Z",
    herb_categories: null,
    drug_interactions: [],
  } as unknown as HerbWithInteractions;
}

describe("PubChem CID badge & surfacing", () => {
  it("renders a verified PubChem link on tabbed manual monograph panels (HerbSciencePanel)", () => {
    render(
      <HerbBodyContent
        herb={makeHerb("969516")}
        monograph={{
          slug: "turmeric",
          summary: "",
          mechanism: "",
          claims: [],
          safetyNotes: [],
          drugInteractions: [],
          pregnancyCategory: "insufficient",
          keyCitations: [],
        }}
        isManualMonograph={true}
        regulatorName={null}
        interactions={[]}
        severityCounts={{ contraindicated: 0, severe: 0, moderate: 0, mild: 0 }}
        locale="en"
        copy={herbPageCopy("en")}
        pubmedSheet={null}
        sheet={{ content: null, translated: false }}
      />
    );

    const link = screen.getByRole("link", {
      name: /PubChem compound record CID 969516/i,
    });
    expect(link.getAttribute("href")).toBe(
      "https://pubchem.ncbi.nlm.nih.gov/compound/969516"
    );
  });

  it("renders a verified PubChem link on non-tabbed herb pages (HerbBodyContent)", () => {
    render(
      <HerbBodyContent
        herb={makeHerb("5280343")}
        monograph={null}
        isManualMonograph={false}
        regulatorName={null}
        interactions={[]}
        severityCounts={{ contraindicated: 0, severe: 0, moderate: 0, mild: 0 }}
        locale="fr"
        copy={herbPageCopy("fr")}
        pubmedSheet={null}
        sheet={{ content: null, translated: false }}
      />
    );

    const link = screen.getByRole("link", {
      name: /Fiche chimique PubChem CID 5280343/i,
    });
    expect(link.getAttribute("href")).toBe(
      "https://pubchem.ncbi.nlm.nih.gov/compound/5280343"
    );
  });

  it("suppresses non-numeric or missing PubChem CID values", () => {
    for (const badCid of [null, "", "javascript:alert(1)", "CID-969516"]) {
      const { unmount } = render(
        <HerbSciencePanel
          herb={{ active_compounds: ["Curcumin"], pubchem_cid: badCid }}
          monograph={null}
          locale="en"
        />
      );
      expect(screen.queryByRole("link", { name: /PubChem/i })).toBeNull();
      unmount();
    }
  });
});
