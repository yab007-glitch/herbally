import { describe, expect, it } from "vitest";
import {
  ADVANCED_DRUG_CLASS_GUIDES,
  FOUNDATIONAL_SAFETY_GUIDES,
} from "../advanced-safety-guides";
import {
  DRUG_CLASS_SAFETY_GUIDES,
  LIVER_DETOX_SAFETY_GUIDES,
} from "../clinical-safety-guides";
import { CONDITION_GUIDES } from "../condition-guides";
import { GUIDES, selectSiblingGuides } from "../guides";
import { HERB_SAFETY_GUIDES } from "../herb-safety-guides";
import { SAFETY_GUIDES } from "../safety-guides";

describe("selectSiblingGuides", () => {
  it("excludes the current guide and any already-linked related guide hrefs", () => {
    const current = GUIDES[0];
    const relatedHrefs = new Set(current.related.map((l) => l.href));
    const siblings = selectSiblingGuides(current.slug, relatedHrefs, 3);

    expect(siblings).toHaveLength(3);
    expect(siblings.some((g) => g.slug === current.slug)).toBe(false);
    for (const sibling of siblings) {
      expect(relatedHrefs.has(`/guides/${sibling.slug}`)).toBe(false);
    }
  });

  it("rotates deterministically across guides instead of repeating the same first 3 guides everywhere", () => {
    const sets = GUIDES.map((g) =>
      selectSiblingGuides(g.slug, new Set(), 3)
        .map((s) => s.slug)
        .join(",")
    );
    const uniqueSets = new Set(sets);
    // Across all guides, sibling lists must vary broadly instead of collapsing to 1-2 static triples.
    expect(uniqueSets.size).toBeGreaterThanOrEqual(
      Math.floor(GUIDES.length * 0.7)
    );

    // Deterministic across repeated calls for the same slug.
    const first = selectSiblingGuides(GUIDES[3].slug, new Set(), 3).map(
      (s) => s.slug
    );
    const second = selectSiblingGuides(GUIDES[3].slug, new Set(), 3).map(
      (s) => s.slug
    );
    expect(first).toEqual(second);
  });

  it("prioritizes same-category peers before falling back to other categories", () => {
    const firstCondition = CONDITION_GUIDES[0];
    const siblings = selectSiblingGuides(firstCondition.slug, new Set(), 3);
    expect(siblings).toHaveLength(3);

    const conditionSlugs = new Set(
      [...CONDITION_GUIDES, ...LIVER_DETOX_SAFETY_GUIDES].map((g) => g.slug)
    );
    for (const s of siblings) {
      expect(conditionSlugs.has(s.slug)).toBe(true);
    }

    const safetySlugs = new Set(
      [...SAFETY_GUIDES, ...FOUNDATIONAL_SAFETY_GUIDES].map((g) => g.slug)
    );
    const safetySiblings = selectSiblingGuides(
      FOUNDATIONAL_SAFETY_GUIDES[0].slug,
      new Set(),
      3
    );
    expect(safetySiblings).toHaveLength(3);
    for (const s of safetySiblings) {
      expect(safetySlugs.has(s.slug)).toBe(true);
    }

    const herbSlugs = new Set(
      [
        ...HERB_SAFETY_GUIDES,
        ...DRUG_CLASS_SAFETY_GUIDES,
        ...ADVANCED_DRUG_CLASS_GUIDES,
      ].map((g) => g.slug)
    );
    const advancedSiblings = selectSiblingGuides(
      ADVANCED_DRUG_CLASS_GUIDES[0].slug,
      new Set(),
      3
    );
    expect(advancedSiblings).toHaveLength(3);
    for (const s of advancedSiblings) {
      expect(herbSlugs.has(s.slug)).toBe(true);
    }
  });
});
