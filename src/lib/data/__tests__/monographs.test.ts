import { describe, it, expect } from "vitest";
import {
  monographs,
  getMonograph,
  localizeStaticMonograph,
  type Monograph,
} from "../monographs";
import { stripPediatricDosageSentences } from "@/lib/herbs/regulatory-evidence";

describe("monographs", () => {
  describe("getMonograph", () => {
    it("returns a monograph for a known slug", () => {
      const turmeric = getMonograph("turmeric");
      expect(turmeric).not.toBeNull();
      expect(turmeric?.slug).toBe("turmeric");
      expect(turmeric?.summary).toBeTruthy();
      expect(turmeric?.mechanism).toBeTruthy();
    });

    it("returns null for an unknown slug", () => {
      expect(getMonograph("nonexistent-herb-12345")).toBeNull();
    });

    it("returns null for an empty slug", () => {
      expect(getMonograph("")).toBeNull();
    });
  });

  describe("monographs data integrity", () => {
    const slugs = Object.keys(monographs);

    it("has monographs for expected herbs", () => {
      expect(slugs.length).toBeGreaterThanOrEqual(7);
      expect(slugs).toContain("turmeric");
      expect(slugs).toContain("ginger");
      expect(slugs).toContain("ashwagandha");
      expect(slugs).toContain("garlic");
      expect(slugs).toContain("ginkgo");
    });

    it("each monograph has required fields", () => {
      for (const slug of slugs) {
        const m = monographs[slug] as Monograph;
        expect(m.slug).toBe(slug);
        expect(typeof m.summary).toBe("string");
        expect(m.summary.length).toBeGreaterThan(20);
        expect(typeof m.mechanism).toBe("string");
        expect(m.mechanism.length).toBeGreaterThan(10);
        expect(Array.isArray(m.claims)).toBe(true);
        expect(m.claims.length).toBeGreaterThan(0);
        expect(Array.isArray(m.safetyNotes)).toBe(true);
        expect(Array.isArray(m.drugInteractions)).toBe(true);
        expect(["safe", "caution", "unsafe", "insufficient"]).toContain(
          m.pregnancyCategory
        );
        expect(Array.isArray(m.keyCitations)).toBe(true);
      }
    });

    it("each claim has valid evidence level", () => {
      const validEvidence = ["A", "B", "C", "D", "trad"];
      for (const slug of slugs) {
        const m = monographs[slug] as Monograph;
        for (const claim of m.claims) {
          expect(validEvidence).toContain(claim.evidence);
          expect(typeof claim.claim).toBe("string");
          expect(claim.claim.length).toBeGreaterThan(3);
        }
      }
    });

    it("each drug interaction has valid severity", () => {
      const validSeverity = ["mild", "moderate", "severe", "contraindicated"];
      for (const slug of slugs) {
        const m = monographs[slug] as Monograph;
        for (const ix of m.drugInteractions) {
          expect(validSeverity).toContain(ix.severity);
          expect(typeof ix.drug).toBe("string");
          expect(typeof ix.detail).toBe("string");
        }
      }
    });

    it("each citation has source and title", () => {
      for (const slug of slugs) {
        const m = monographs[slug] as Monograph;
        for (const cite of m.keyCitations) {
          expect(typeof cite.source).toBe("string");
          expect(typeof cite.title).toBe("string");
          expect(cite.source.length).toBeGreaterThan(0);
          expect(cite.title.length).toBeGreaterThan(0);
        }
      }
    });
  });

  describe("Chamomile and Cranberry adult-only clinical scoping (EN & FR)", () => {
    const PEDIATRIC_PROSE_RE =
      /\b(children|child|infants?|colic in infants|suitable for all ages|all ages|under age 12|pediatric|paediatric|enfants?|nourrissons?|bébés?|pédiatrique|tous les âges|moins de 12|moins de 18)\b/i;

    it("contains no affirmative pediatric indication or suitability claims in EN or FR summary, mechanism, claims, or safetyNotes", () => {
      for (const slug of ["chamomile", "cranberry"] as const) {
        const en = monographs[slug] as Monograph;
        const fr = localizeStaticMonograph(slug, en, "fr").monograph;

        for (const [locale, m] of [
          ["en", en],
          ["fr", fr],
        ] as const) {
          expect(m.summary, `${slug}.${locale} summary`).not.toMatch(
            PEDIATRIC_PROSE_RE
          );
          expect(m.mechanism, `${slug}.${locale} mechanism`).not.toMatch(
            PEDIATRIC_PROSE_RE
          );
          expect(
            stripPediatricDosageSentences(m.summary),
            `${slug}.${locale} summary should remain intact after sanitization`
          ).toBe(m.summary);
          expect(
            stripPediatricDosageSentences(m.mechanism),
            `${slug}.${locale} mechanism should remain intact after sanitization`
          ).toBe(m.mechanism);

          for (const c of m.claims) {
            expect(c.claim, `${slug}.${locale} claim`).not.toMatch(
              PEDIATRIC_PROSE_RE
            );
            if (c.note) {
              expect(c.note, `${slug}.${locale} claim.note`).not.toMatch(
                PEDIATRIC_PROSE_RE
              );
            }
          }

          for (const note of m.safetyNotes) {
            expect(note, `${slug}.${locale} safetyNote`).not.toMatch(
              PEDIATRIC_PROSE_RE
            );
            expect(
              stripPediatricDosageSentences(note),
              `${slug}.${locale} safetyNote should retain all clauses after sanitization`
            ).toBe(note.replace(/\s*;\s*/g, "; "));
          }
        }
      }
    });

    it("removes infant colic from Chamomile (EN & FR) while preserving adult clinical claims, mechanism, and safety warnings", () => {
      const en = monographs.chamomile as Monograph;
      const fr = localizeStaticMonograph("chamomile", en, "fr").monograph;

      expect(en.claims).toHaveLength(4);
      expect(fr.claims).toHaveLength(4);
      expect(en.claims.map((c) => c.claim)).toEqual([
        "Generalized anxiety",
        "Sleep quality improvement",
        "Oral mucositis",
        "GI spasm",
      ]);
      expect(fr.claims.map((c) => c.claim)).toEqual([
        "Anxiété généralisée",
        "Amélioration de la qualité du sommeil",
        "Mucite buccale",
        "Spasmes gastro-intestinaux",
      ]);

      expect(en.summary).toContain("in adults (18+)");
      expect(fr.summary).toContain("chez l'adulte (18 ans et plus)");
      expect(en.mechanism).toContain("Apigenin");
      expect(fr.mechanism).toContain("apigénine");
      expect(en.safetyNotes.join(" ")).toContain("Asteraceae");
      expect(en.safetyNotes.join(" ")).toContain("adult use only (18+)");
      expect(fr.safetyNotes.join(" ")).toContain("Astéracées");
      expect(fr.safetyNotes.join(" ")).toContain(
        "usage adulte uniquement (18 ans et plus)"
      );
    });

    it("scopes Cranberry Cochrane evidence and 36mg PACs daily reference explicitly to adults (EN & FR) without altering the figure", () => {
      const en = monographs.cranberry as Monograph;
      const fr = localizeStaticMonograph("cranberry", en, "fr").monograph;

      expect(en.summary).toContain(
        "healthy adult women and susceptible adults following interventions"
      );
      expect(en.summary).toContain("Cranberry does NOT treat active UTIs.");
      expect(en.mechanism).toContain("minimum 36mg PACs daily in adults");
      expect(en.safetyNotes).toContain(
        "Requires minimum 36mg PACs daily in adults for recurrent-UTI prophylaxis"
      );
      expect(en.safetyNotes.join(" ")).toContain("kidney stones");
      expect(en.safetyNotes.join(" ")).toContain("adults (18+)");

      expect(fr.summary).toContain(
        "femmes adultes en bonne santé et certains adultes exposés après une intervention"
      );
      expect(fr.mechanism).toContain("36 mg de PAC par jour chez l'adulte");
      expect(fr.safetyNotes).toContain(
        "Un apport minimal de 36 mg de PAC par jour chez l'adulte est requis pour la prévention des récidives d'IU"
      );
      expect(fr.safetyNotes.join(" ")).toContain("calculs rénaux");
      expect(fr.safetyNotes.join(" ")).toContain("adulte (18 ans et plus)");
    });
  });
});
