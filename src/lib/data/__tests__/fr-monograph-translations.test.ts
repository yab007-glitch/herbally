import { describe, expect, it } from "vitest";
import { monographsPart1 } from "../monographs/part1";
import { monographsPart2 } from "../monographs/part2";
import { FR_MONOGRAPH_TRANSLATIONS } from "../monographs/fr-translations";
import { localizeStaticMonograph } from "../monographs/localize";
import { monographs } from "../monographs";
import { stripPediatricDosageSentences } from "@/lib/herbs/regulatory-evidence";

const ALL_STATIC_MONOGRAPHS = {
  ...monographsPart1,
  ...monographsPart2,
};

const ALL_STATIC_SLUGS = Object.keys(ALL_STATIC_MONOGRAPHS);

const PEDIATRIC_TERM_PATTERN =
  /\b(enfant|enfants|nourrisson|nourrissons|bébé|bébés|bebe|bebes|pédiatrique|pediatrique|mineur|mineurs|adolescent|adolescents|moins de 12|moins de 18|child|children|infant|infants|colic in infants|suitable for all ages|all ages|pediatric|paediatric|under age 12|tous les âges)\b/i;

describe("FR_MONOGRAPH_TRANSLATIONS", () => {
  it("covers 100% of all 21 static flagship monographs from part1 and part2", () => {
    expect(ALL_STATIC_SLUGS).toHaveLength(21);
    const frSlugs = Object.keys(FR_MONOGRAPH_TRANSLATIONS);
    expect(frSlugs.sort()).toEqual([...ALL_STATIC_SLUGS].sort());
  });

  it("provides complete, non-empty French prose with exact claims and evidence parity", () => {
    for (const slug of ALL_STATIC_SLUGS) {
      const en = ALL_STATIC_MONOGRAPHS[slug];
      const fr = FR_MONOGRAPH_TRANSLATIONS[slug];

      expect(fr, `Missing FR translation for ${slug}`).toBeDefined();
      expect(fr.summary.trim().length, `${slug} summary`).toBeGreaterThan(30);
      expect(fr.mechanism.trim().length, `${slug} mechanism`).toBeGreaterThan(
        20
      );
      expect(fr.summary, `${slug} summary should not equal EN`).not.toBe(
        en.summary
      );
      expect(fr.mechanism, `${slug} mechanism should not equal EN`).not.toBe(
        en.mechanism
      );

      expect(fr.claims, `${slug} claims length parity`).toHaveLength(
        en.claims.length
      );
      en.claims.forEach((enClaim, idx) => {
        const frClaim = fr.claims[idx];
        expect(
          frClaim?.claim.trim().length,
          `${slug} claim[${idx}]`
        ).toBeGreaterThan(2);
        expect(frClaim?.evidence, `${slug} claim[${idx}] evidence parity`).toBe(
          enClaim.evidence
        );
        if (enClaim.note) {
          expect(
            frClaim?.note?.trim().length,
            `${slug} claim[${idx}] note`
          ).toBeGreaterThan(2);
        }
      });

      expect(fr.safetyNotes, `${slug} safetyNotes length`).toHaveLength(
        en.safetyNotes.length
      );
      fr.safetyNotes.forEach((note, idx) => {
        expect(
          note.trim().length,
          `${slug} safetyNotes[${idx}]`
        ).toBeGreaterThan(5);
        // Every translated safety note must survive pediatric-dosage stripping intact
        expect(
          stripPediatricDosageSentences(note).trim().length,
          `${slug} safetyNotes[${idx}] should remain visible after sanitization`
        ).toBeGreaterThan(5);
      });
    }
  });

  it("keeps Chamomile and Cranberry strictly adult-only in both EN and FR with zero pediatric indication or suitability phrases", () => {
    for (const slug of ["chamomile", "cranberry"] as const) {
      const en = ALL_STATIC_MONOGRAPHS[slug];
      const fr = FR_MONOGRAPH_TRANSLATIONS[slug];
      expect(en).toBeDefined();
      expect(fr).toBeDefined();

      for (const variant of [
        { label: `${slug} (en)`, data: en },
        { label: `${slug} (fr)`, data: fr },
      ]) {
        expect(variant.data.summary, `${variant.label} summary`).not.toMatch(
          PEDIATRIC_TERM_PATTERN
        );
        expect(
          variant.data.mechanism,
          `${variant.label} mechanism`
        ).not.toMatch(PEDIATRIC_TERM_PATTERN);
        for (const claim of variant.data.claims) {
          expect(claim.claim, `${variant.label} claim`).not.toMatch(
            PEDIATRIC_TERM_PATTERN
          );
          if (claim.note) {
            expect(claim.note, `${variant.label} claim note`).not.toMatch(
              PEDIATRIC_TERM_PATTERN
            );
          }
        }
        for (const note of variant.data.safetyNotes) {
          expect(note, `${variant.label} safetyNote`).not.toMatch(
            PEDIATRIC_TERM_PATTERN
          );
          expect(
            stripPediatricDosageSentences(note),
            `${variant.label} safetyNote should retain all clauses after sanitization`
          ).toBe(note.replace(/\s*;\s*/g, "; "));
        }
      }
    }
  });
});

describe("localizeStaticMonograph", () => {
  it("returns native French monograph with isEnglishFallback=false for translated flagship slugs", () => {
    const enTurmeric = monographs.turmeric;
    const result = localizeStaticMonograph("turmeric", enTurmeric, "fr");

    expect(result.isEnglishFallback).toBe(false);
    expect(result.monograph.slug).toBe("turmeric");
    expect(result.monograph.summary).toBe(
      FR_MONOGRAPH_TRANSLATIONS.turmeric.summary
    );
    expect(result.monograph.mechanism).toBe(
      FR_MONOGRAPH_TRANSLATIONS.turmeric.mechanism
    );
    expect(result.monograph.claims).toEqual(
      FR_MONOGRAPH_TRANSLATIONS.turmeric.claims
    );
    expect(result.monograph.safetyNotes).toEqual(
      FR_MONOGRAPH_TRANSLATIONS.turmeric.safetyNotes
    );
    // Preserves non-translated metadata fields from original monograph
    expect(result.monograph.pregnancyCategory).toBe(
      enTurmeric.pregnancyCategory
    );
    expect(result.monograph.keyCitations).toEqual(enTurmeric.keyCitations);
  });

  it("returns original English monograph with isEnglishFallback=true on /fr when no FR translation exists", () => {
    const untranslated = {
      ...monographs.turmeric,
      slug: "untranslated-db-monograph",
    };
    const result = localizeStaticMonograph(
      "untranslated-db-monograph",
      untranslated,
      "fr"
    );

    expect(result.isEnglishFallback).toBe(true);
    expect(result.monograph).toBe(untranslated);
  });

  it("returns original English monograph with isEnglishFallback=false on /en", () => {
    const enTurmeric = monographs.turmeric;
    const result = localizeStaticMonograph("turmeric", enTurmeric, "en");

    expect(result.isEnglishFallback).toBe(false);
    expect(result.monograph).toBe(enTurmeric);
  });
});
