import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HerbSchema } from "../herb-schema";

/**
 * Regression tests for HERBALLY-9 / -A / -7.
 *
 * herb-schema.tsx called `.join()` on fields that `translations` (an
 * unvalidated jsonb column) can supply as bare strings. A string passes the
 * `.length > 0` guard but has no `.join`, so the component threw during render
 * and Next.js silently dropped the entire JSON-LD block from those pages.
 */
const baseHerb = {
  name: "Mentha longifolia",
  scientific_name: "Mentha longifolia",
  slug: "mentha-longifolia",
  description: "A mint species.",
  active_compounds: ["pulegone"],
  traditional_uses: ["digestive support"],
  contraindications: ["pregnancy (high doses)"],
  side_effects: ["GI upset"],
  pregnancy_safe: false,
  nursing_safe: true,
  dosage_adult: "1-2g",
  dosage_child: null,
  herb_categories: { name: "Mints" },
  reviewed_by: null,
  reviewer_credentials: null,
  last_reviewed: null,
  updated_at: null,
  created_at: "2026-01-01T00:00:00.000Z",
  evidence_level: "C",
};

function renderSchema(herb: Record<string, unknown>): string {
  return renderToStaticMarkup(
    HerbSchema({
      herb: herb as unknown as Parameters<typeof HerbSchema>[0]["herb"],
    }) as React.ReactElement
  );
}

function extractJson(markup: string): Record<string, unknown> {
  const match = markup.match(/>([\s\S]*)</);
  return JSON.parse(match![1].replace(/\\u003c/g, "<"));
}

describe("HerbSchema", () => {
  it("renders a MedicalWebPage with Substance mainEntity (never Product/DietarySupplement) for a well-formed herb", () => {
    const json = extractJson(renderSchema(baseHerb));
    expect(json["@type"]).toBe("MedicalWebPage");
    expect(json.name).toBe("Mentha longifolia");
    expect(json.keywords).toBe("Mints");
    const mainEntity = json.mainEntity as Record<string, unknown>;
    expect(mainEntity["@type"]).toBe("Substance");
    expect(mainEntity.safetyConsideration).toBeUndefined();
    expect(mainEntity.recommendedIntake).toBeUndefined();
    expect((json.about as Record<string, unknown>).category).toBeUndefined();
  });

  it("does not throw when array fields arrive as bare strings", () => {
    // The exact malformed shape found in the database.
    const malformed = {
      ...baseHerb,
      traditional_uses: "Rét digestifs, Fièvre",
      contraindications: "Grossesse en fortes doses - pulegone",
      side_effects: "Effets secondaires limités",
      active_compounds: "pulegone",
    };
    expect(() => renderSchema(malformed)).not.toThrow();
  });

  it("still emits the joined values when given bare strings", () => {
    const malformed = {
      ...baseHerb,
      contraindications: "Grossesse en fortes doses - pulegone",
    };
    const json = extractJson(renderSchema(malformed));
    const mainEntity = json.mainEntity as Record<string, unknown>;
    expect(mainEntity["@type"]).toBe("Substance");
    expect(mainEntity.safetyConsideration).toBeUndefined();
    expect(String(mainEntity.description)).toContain(
      "Grossesse en fortes doses - pulegone"
    );
  });

  it("omits fields entirely when the value is empty or unusable", () => {
    const empty = {
      ...baseHerb,
      contraindications: "",
      side_effects: null,
      traditional_uses: 42,
      dosage_adult: null,
      pregnancy_safe: null,
      nursing_safe: null,
    };
    const json = extractJson(renderSchema(empty));
    const mainEntity = json.mainEntity as Record<string, unknown>;
    expect(mainEntity.safetyConsideration).toBeUndefined();
    expect(mainEntity.recommendedIntake).toBeUndefined();
    expect(mainEntity.medicalUse).toBeUndefined();
    expect(mainEntity.description).toBeUndefined();
  });

  it("filters non-string entries out of arrays", () => {
    const mixed = {
      ...baseHerb,
      contraindications: ["pregnancy", 123, null, "liver disease"],
    };
    const json = extractJson(renderSchema(mixed));
    const mainEntity = json.mainEntity as Record<string, unknown>;
    expect(String(mainEntity.description)).toContain(
      "pregnancy; liver disease"
    );
  });

  it("uses the caller's localized url instead of the English path", () => {
    // French pages used to declare https://herbally.app/herbs/<slug> inside
    // their own MedicalWebPage node while serving /fr/herbs/<slug>.
    const frUrl = "https://herbally.app/fr/herbs/mentha-longifolia";
    const markup = renderToStaticMarkup(
      HerbSchema({
        herb: baseHerb as unknown as Parameters<typeof HerbSchema>[0]["herb"],
        url: frUrl,
      }) as React.ReactElement
    );
    expect(extractJson(markup).url).toBe(frUrl);
  });

  it("omits generic 'Not Common' / 'Pas courant' bucket categories", () => {
    for (const bucket of ["Not Common", "Pas courant"]) {
      const json = extractJson(
        renderSchema({ ...baseHerb, herb_categories: { name: bucket } })
      );
      expect(json.keywords).toBeUndefined();
      expect((json.about as Record<string, unknown>).category).toBeUndefined();
    }
  });
});

describe("HerbSchema reviewer attribution", () => {
  it("attributes a registered, consented editor under author (never as clinical reviewedBy)", () => {
    const json = extractJson(
      renderSchema({
        ...baseHerb,
        reviewed_by: "yasser-bheekun",
        last_reviewed: "2026-11-18T00:00:00Z",
      })
    );
    const author = json.author as
      { name?: string; jobTitle?: string; "@type"?: string } | undefined;
    expect(author?.name).toBe("Yasser Bheekun");
    expect(author?.jobTitle).toContain("Medical Laboratory Technologist");
    expect(author?.["@type"]).toBe("Person");
    expect(json.reviewedBy).toBeUndefined();
  });

  it("never exposes unconsented reviewers (dawn-wong) even if referenced by display name", () => {
    const json = extractJson(
      renderSchema({ ...baseHerb, reviewed_by: "Dr. Dawn Wong" })
    );
    expect(json.reviewedBy).toBeUndefined();
  });

  it("omits reviewedBy when no clinically verified reviewer is on record (even for editorial team strings)", () => {
    const json = extractJson(
      renderSchema({ ...baseHerb, reviewed_by: "HerbAlly Editorial Team" })
    );
    expect(json.reviewedBy).toBeUndefined();
    const author = json.author as
      { name?: string; "@type"?: string } | undefined;
    expect(author?.name).toBeDefined();
  });

  it("omits dosage, pediatricDose, medicalUse, MedicalSubstance, and pregnancy/nursing fields when isDangerous is true", () => {
    const json = extractJson(
      renderToStaticMarkup(
        <HerbSchema
          herb={{
            ...baseHerb,
            slug: "atropa-belladonna-herb",
            dosage_adult: "100 mg daily",
            dosage_child: "10 mg daily",
            traditional_uses: ["Antispasmodic"],
            modern_uses: ["Topical analgesic"],
            pregnancy_safe: true,
            nursing_safe: true,
          }}
          url="https://herbally.app/herbs/atropa-belladonna-herb"
          isDangerous={true}
        />
      )
    );

    expect(json.dosage).toBeUndefined();
    expect(json.pediatricDose).toBeUndefined();
    expect(json.medicalUse).toBeUndefined();
    expect(json.safetyConsideration).toBeUndefined();
    const mainEntity = json.mainEntity as Record<string, unknown>;
    expect(mainEntity["@type"]).toBe("Thing");
    expect(mainEntity.recommendedIntake).toBeUndefined();
    expect(mainEntity.safetyConsideration).toBeUndefined();
    const serialized = JSON.stringify(json);
    expect(serialized).not.toContain("pregnancySafety");
    expect(serialized).not.toContain("breastfeedingSafety");
    expect(String(json.description)).toContain("GI upset");
  });

  it("omits pediatricDose even when dosage_child is present on a non-dangerous herb", () => {
    const json = extractJson(
      renderToStaticMarkup(
        <HerbSchema
          herb={{
            ...baseHerb,
            dosage_adult: "500 mg daily",
            dosage_child: "100 mg daily",
          }}
          url="https://herbally.app/herbs/test-herb"
        />
      )
    );

    const mainEntity = json.mainEntity as {
      "@type"?: string;
      description?: string;
      recommendedIntake?: unknown;
    };
    expect(mainEntity["@type"]).toBe("Substance");
    expect(mainEntity.recommendedIntake).toBeUndefined();
    expect(mainEntity.description).toContain("500 mg daily");
    expect(mainEntity.description).not.toContain("100 mg daily");
    expect(json.pediatricDose).toBeUndefined();
  });

  it("omits reviewedBy and does not override dateModified with last_reviewed when isClinicallyReviewed is false", () => {
    const json = extractJson(
      renderToStaticMarkup(
        <HerbSchema
          herb={{
            ...baseHerb,
            reviewed_by: "yasser-bheekun",
            last_reviewed: "2026-06-23",
          }}
          url="https://herbally.app/herbs/test-herb"
          dateModified="2026-11-22"
          isClinicallyReviewed={false}
        />
      )
    );

    expect(json.reviewedBy).toBeUndefined();
    expect(json.dateModified).toBe("2026-11-22");
  });

  it("omits reviewedBy even when reviewer has role=editorial instead of clinical", () => {
    const json = extractJson(
      renderToStaticMarkup(
        <HerbSchema
          herb={{
            ...baseHerb,
            reviewed_by: "yasser-bheekun",
          }}
          url="https://herbally.app/herbs/test-herb"
          isClinicallyReviewed={true}
        />
      )
    );
    expect(json.reviewedBy).toBeUndefined();
  });

  it("emits clinical reviewedBy when resolvedReviewer from DB registry is consented and licence-verified", () => {
    const props = {
      herb: {
        ...baseHerb,
        reviewed_by: "db-clinician-1",
        last_reviewed: "2026-11-20T00:00:00Z",
      },
      url: "https://herbally.app/herbs/test-herb",
      isClinicallyReviewed: true,
      resolvedReviewer: {
        id: "db-clinician-1",
        name: "Dr. Samira Patel",
        credentials: "MD, FRCPC",
        role: "clinical",
        consentRecorded: true,
        publicAttributionAllowed: true,
        licenceNumberVerified: true,
        licenceJurisdiction: "CPSO Ontario",
      },
    } as Parameters<typeof HerbSchema>[0];

    const json = extractJson(renderToStaticMarkup(<HerbSchema {...props} />));
    const reviewedBy = json.reviewedBy as
      { name?: string; jobTitle?: string } | undefined;
    expect(reviewedBy?.name).toBe("Dr. Samira Patel");
    expect(reviewedBy?.jobTitle).toContain("CPSO Ontario");
  });

  it("strips pediatric dosing sentences from schema description while keeping adult doses", () => {
    const json = extractJson(
      renderToStaticMarkup(
        <HerbSchema
          herb={{
            ...baseHerb,
            slug: "senna-leaf",
            dosage_adult:
              "Adults: 15-30 mg daily. Children 2-12 years: 7.5 mg daily.",
          }}
          url="https://herbally.app/herbs/senna-leaf"
        />
      )
    );
    const mainEntity = json.mainEntity as {
      description?: string;
    };
    expect(mainEntity.description).toContain("15-30 mg daily");
    expect(mainEntity.description).not.toContain("7.5 mg");
  });

  it("downgrades JSON-LD @type to WebPage and omits clinical review metadata when unreviewed", () => {
    const json = extractJson(
      renderToStaticMarkup(
        <HerbSchema
          herb={{
            ...baseHerb,
            reviewed_by: null,
            last_reviewed: null,
          }}
          isClinicallyReviewed={false}
          url="https://herbally.app/herbs/turmeric"
        />
      )
    );
    expect(json["@type"]).toBe("WebPage");
    expect(json.reviewedBy).toBeUndefined();
    expect(json.dateModified).toBeUndefined();
  });
});
