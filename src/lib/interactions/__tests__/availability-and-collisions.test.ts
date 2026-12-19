import { describe, it, expect, vi, beforeEach } from "vitest";

const getAnonClientMock = vi.fn();

vi.mock("@/lib/supabase/anonymous", () => ({
  getAnonClient: () => getAnonClientMock(),
}));

import { resolveHerb } from "../resolve-herb";
import {
  getHerbPairs,
  getInteractionPair,
  getInteractionPairs,
} from "../pairs";
import { findPairUrlCollisions } from "../pair-url";
import { matchInteractionPairDetailed } from "../check";
import {
  InteractionDataUnavailableError,
  InteractionUrlCollisionError,
} from "../errors";

function mockHerbQueryClient(handlers: {
  onResolve?: (callIndex: number) => { data: unknown; error: unknown };
  onPairs?: () => { data: unknown; error: unknown };
}) {
  let resolveCall = 0;
  return {
    from: (table: string) => {
      const state: { table: string } = { table };
      const chain = {
        select: () => chain,
        eq: () => chain,
        or: () => chain,
        order: () => chain,
        limit: () => chain,
        abortSignal: () => chain,
        then: (
          resolve: (v: { data: unknown; error: unknown }) => unknown,
          reject?: (e: unknown) => unknown
        ) => {
          try {
            if (state.table === "herbs" || state.table === "herbs_public") {
              resolveCall += 1;
              return Promise.resolve(
                handlers.onResolve
                  ? handlers.onResolve(resolveCall)
                  : { data: [], error: null }
              ).then(resolve, reject);
            }
            return Promise.resolve(
              handlers.onPairs ? handlers.onPairs() : { data: [], error: null }
            ).then(resolve, reject);
          } catch (err) {
            return Promise.reject(err).catch(reject);
          }
        },
      };
      return chain;
    },
  };
}

describe("interaction DB availability guarantees", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("resolveHerb throws InteractionDataUnavailableError when Supabase client is null", async () => {
    getAnonClientMock.mockReturnValue(null);
    await expect(resolveHerb("turmeric")).rejects.toBeInstanceOf(
      InteractionDataUnavailableError
    );
  });

  it("resolveHerb throws InteractionDataUnavailableError when any herb query errors (partial failure)", async () => {
    // Previously `resolveHerb` only threw/returned null when ALL 3 queries errored,
    // and even then returned `null` instead of throwing.
    getAnonClientMock.mockReturnValue(
      mockHerbQueryClient({
        onResolve: (idx) =>
          idx === 1
            ? { data: null, error: { message: "statement timeout" } }
            : { data: [], error: null },
      })
    );
    await expect(resolveHerb("turmeric")).rejects.toBeInstanceOf(
      InteractionDataUnavailableError
    );
  });

  it("resolveHerb returns null cleanly when all queries succeed with 0 rows", async () => {
    getAnonClientMock.mockReturnValue(
      mockHerbQueryClient({
        onResolve: () => ({ data: [], error: null }),
      })
    );
    await expect(resolveHerb("nonexistent-herb-xyz")).resolves.toBeNull();
  });

  it("getHerbPairs throws InteractionDataUnavailableError when DB errors instead of returning []", async () => {
    getAnonClientMock.mockReturnValue(
      mockHerbQueryClient({
        onPairs: () => ({ data: null, error: { message: "connection reset" } }),
      })
    );
    await expect(getHerbPairs("turmeric")).rejects.toBeInstanceOf(
      InteractionDataUnavailableError
    );
  });

  it("getHerbPairs throws InteractionDataUnavailableError when Supabase client is null", async () => {
    getAnonClientMock.mockReturnValue(null);
    await expect(getHerbPairs("turmeric")).rejects.toBeInstanceOf(
      InteractionDataUnavailableError
    );
  });

  it("getInteractionPairs projects EN and FR from the shared raw snapshot and degrades cleanly on DB error", async () => {
    const rawRow = {
      id: "row-turmeric-warfarin",
      drug_name: "Warfarin",
      severity: "severe",
      description: "Increased bleeding risk",
      mechanism: "Antiplatelet effect",
      evidence_level: "B",
      source: "PubMed",
      source_url: "https://pubmed.ncbi.nlm.nih.gov/34062109/",
      evidence_note: null,
      updated_at: "2026-11-28T00:00:00Z",
      translations: {
        fr: {
          drug_name: "Warfarine",
          description: "Risque accru de saignement",
          mechanism: "Effet antiplaquettaire",
        },
      },
      publication_status: "published",
      herbs: {
        slug: "turmeric",
        name: "Turmeric",
        scientific_name: "Curcuma longa",
        is_published: true,
        name_fr: "Curcuma",
      },
    };
    getAnonClientMock.mockReturnValue(
      mockHerbQueryClient({
        onPairs: () => ({ data: [rawRow], error: null }),
      })
    );

    const enPairs = await getInteractionPairs("en");
    const frPairs = await getInteractionPairs("fr");
    expect(enPairs).toHaveLength(1);
    expect(enPairs[0]).toMatchObject({
      herbName: "Turmeric",
      drugName: "Warfarin",
      localizedDrugName: "Warfarin",
      description: "Increased bleeding risk",
      hasFr: true,
    });
    expect(frPairs).toHaveLength(1);
    expect(frPairs[0]).toMatchObject({
      herbName: "Curcuma",
      drugName: "Warfarin",
      localizedDrugName: "Warfarine",
      description: "Risque accru de saignement",
      mechanism: "Effet antiplaquettaire",
      hasFr: true,
    });

    // DB failure degrades gracefully to [] instead of throwing
    getAnonClientMock.mockReturnValue(
      mockHerbQueryClient({
        onPairs: () => ({
          data: null,
          error: { message: "statement timeout" },
        }),
      })
    );
    await expect(getInteractionPairs("en")).resolves.toEqual([]);
  });

  it("getInteractionPair throws InteractionDataUnavailableError on DB error instead of returning null", async () => {
    getAnonClientMock.mockReturnValue(
      mockHerbQueryClient({
        onPairs: () => ({ data: null, error: { message: "timeout" } }),
      })
    );
    await expect(
      getInteractionPair("turmeric", "warfarin")
    ).rejects.toBeInstanceOf(InteractionDataUnavailableError);
  });

  it("getInteractionPair recovers cleanly on a single transient statement timeout (HERBALLY-1E)", async () => {
    let calls = 0;
    getAnonClientMock.mockReturnValue(
      mockHerbQueryClient({
        onPairs: () => {
          calls += 1;
          if (calls === 1) {
            return {
              data: null,
              error: {
                message: "canceling statement due to statement timeout",
              },
            };
          }
          return {
            data: [
              {
                id: "row-1",
                drug_name: "Rivaroxaban",
                severity: "severe",
                description: "Reduced exposure",
                mechanism: "CYP3A4 induction",
                evidence_level: "well-documented",
                source: "PubMed",
                source_url: "https://pubmed.ncbi.nlm.nih.gov/32478963/",
                evidence_note: null,
                updated_at: "2026-11-28T00:00:00Z",
                translations: null,
                herbs: {
                  slug: "st-johns-wort",
                  name: "St. John's Wort",
                  scientific_name: "Hypericum perforatum",
                  is_published: true,
                },
              },
            ],
            error: null,
          };
        },
      })
    );

    const pair = await getInteractionPair("st-johns-wort", "rivaroxaban");
    expect(pair).not.toBeNull();
    expect(pair?.drugSlug).toBe("rivaroxaban");
    expect(calls).toBe(2);
  });

  it("getInteractionPair recovers cleanly after two consecutive transient timeouts", async () => {
    let calls = 0;
    getAnonClientMock.mockReturnValue(
      mockHerbQueryClient({
        onPairs: () => {
          calls += 1;
          if (calls <= 2) {
            return {
              data: null,
              error: {
                message: "canceling statement due to statement timeout",
              },
            };
          }
          return {
            data: [
              {
                id: "row-2",
                drug_name: "Warfarin",
                severity: "severe",
                description: "Increased bleeding risk",
                mechanism: "CYP2C9 inhibition",
                evidence_level: "well-documented",
                source: "PubMed",
                source_url: "https://pubmed.ncbi.nlm.nih.gov/32478963/",
                evidence_note: null,
                updated_at: "2026-12-10T00:00:00Z",
                translations: null,
                herbs: {
                  slug: "ginkgo",
                  name: "Ginkgo",
                  scientific_name: "Ginkgo biloba",
                  is_published: true,
                },
              },
            ],
            error: null,
          };
        },
      })
    );

    const pair = await getInteractionPair("ginkgo", "warfarin");
    expect(pair).not.toBeNull();
    expect(pair?.drugSlug).toBe("warfarin");
    expect(calls).toBe(3);
  });

  it("getInteractionPair throws InteractionDataUnavailableError after exhausting all timeout retries", async () => {
    let calls = 0;
    getAnonClientMock.mockReturnValue(
      mockHerbQueryClient({
        onPairs: () => {
          calls += 1;
          return {
            data: null,
            error: {
              message: "canceling statement due to statement timeout",
            },
          };
        },
      })
    );

    await expect(
      getInteractionPair("ginkgo", "warfarin")
    ).rejects.toBeInstanceOf(InteractionDataUnavailableError);
    expect(calls).toBe(3);
  });

  it("getInteractionPair localizes evidenceNote from translations.fr when locale is fr", async () => {
    getAnonClientMock.mockReturnValue(
      mockHerbQueryClient({
        onPairs: () => ({
          data: [
            {
              id: "row-fr-note",
              drug_name: "Immunosuppressants (Cyclosporine, Tacrolimus)",
              severity: "severe",
              description: "English description",
              mechanism: "English mechanism",
              evidence_level: "theoretical",
              source: "MSK About Herbs / PubMed (PMID 33372366)",
              source_url:
                "https://www.mskcc.org/cancer-care/integrative-medicine/herbs/andrographis",
              evidence_note: "English evidence note.",
              updated_at: "2026-12-18T00:00:00Z",
              translations: {
                fr: {
                  drug_name: "Immunosuppresseurs (ciclosporine, tacrolimus)",
                  description: "Description française.",
                  mechanism: "Mécanisme français.",
                  evidence_note: "Note de preuve traduite en français.",
                },
              },
              herbs: {
                slug: "andrographis",
                name: "Andrographis",
                name_fr: "Andrographis",
                scientific_name: "Andrographis paniculata",
                is_published: true,
              },
            },
          ],
          error: null,
        }),
      })
    );

    const frPair = await getInteractionPair(
      "andrographis",
      "immunosuppressants",
      "fr"
    );
    expect(frPair?.evidenceNote).toBe("Note de preuve traduite en français.");

    const enPair = await getInteractionPair(
      "andrographis",
      "immunosuppressants",
      "en"
    );
    expect(enPair?.evidenceNote).toBe("English evidence note.");
  });
});

describe("interaction URL collision detection and fail-safe resolution", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getInteractionPair throws InteractionUrlCollisionError with all colliding rows instead of silently picking one", async () => {
    const collidingRows = [
      {
        id: "row-mod",
        drug_name: "Anticonvulsants",
        severity: "moderate",
        description: "Moderate description",
        mechanism: null,
        evidence_level: "moderate-evidence",
        source: "Source A",
        source_url: null,
        evidence_note: null,
        updated_at: "2026-11-20T00:00:00Z",
        translations: null,
        herbs: {
          slug: "sage",
          name: "Sage",
          scientific_name: "Salvia officinalis",
          is_published: true,
          translations: null,
        },
      },
      {
        id: "row-sev",
        drug_name: "Anticonvulsants (Phenytoin, Valproate, Carbamazepine)",
        severity: "severe",
        description: "Severe description",
        mechanism: null,
        evidence_level: "well-documented",
        source: "Source B",
        source_url: null,
        evidence_note: null,
        updated_at: "2026-11-20T00:00:00Z",
        translations: null,
        herbs: {
          slug: "sage",
          name: "Sage",
          scientific_name: "Salvia officinalis",
          is_published: true,
          translations: null,
        },
      },
    ];

    getAnonClientMock.mockReturnValue(
      mockHerbQueryClient({
        onPairs: () => ({ data: collidingRows, error: null }),
      })
    );

    await expect(
      getInteractionPair("sage", "anticonvulsants")
    ).rejects.toBeInstanceOf(InteractionUrlCollisionError);

    try {
      await getInteractionPair("sage", "anticonvulsants");
    } catch (err) {
      expect(err).toBeInstanceOf(InteractionUrlCollisionError);
      const col = err as InteractionUrlCollisionError;
      expect(col.pairs).toHaveLength(2);
      expect(col.pairs.map((p) => p.severity)).toEqual(["moderate", "severe"]);
    }
  });

  it("findPairUrlCollisions flags colliding pair paths and severity conflicts", () => {
    const collisions = findPairUrlCollisions([
      {
        id: "1",
        herbSlug: "sage",
        drugName: "Anticonvulsants",
        severity: "moderate",
      },
      {
        id: "2",
        herbSlug: "sage",
        drugName: "Anticonvulsants (Phenytoin, Valproate, Carbamazepine)",
        severity: "severe",
      },
      {
        id: "3",
        herbSlug: "turmeric",
        drugName: "Warfarin (Coumadin)",
        severity: "severe",
      },
    ]);

    expect(collisions).toHaveLength(1);
    expect(collisions[0].path).toBe("/interactions/sage/anticonvulsants");
    expect(collisions[0].hasSeverityConflict).toBe(true);
    expect(collisions[0].rows).toHaveLength(2);
  });

  it("matchInteractionPairDetailed returns all colliding rows for exact slug, token, and French alias matches instead of picking the first row", () => {
    const pairs = [
      {
        id: "row-mod",
        herbSlug: "sage",
        drugName: "Anticonvulsants",
        drugSlug: "anticonvulsants",
        severity: "moderate",
      },
      {
        id: "row-sev",
        herbSlug: "sage",
        drugName: "Anticonvulsants (Phenytoin, Valproate, Carbamazepine)",
        drugSlug: "anticonvulsants",
        severity: "severe",
      },
    ];

    for (const query of [
      "anticonvulsants",
      "Anticonvulsants",
      "anticonvulsivants",
    ]) {
      const outcome = matchInteractionPairDetailed(query, pairs);
      expect(outcome.kind).toBe("collision");
      if (outcome.kind === "collision") {
        expect(outcome.drugSlug).toBe("anticonvulsants");
        expect(outcome.pairs).toHaveLength(2);
        expect(outcome.pairs.map((p) => p.severity)).toEqual([
          "moderate",
          "severe",
        ]);
      }
    }
  });
});
