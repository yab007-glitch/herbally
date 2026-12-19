/**
 * Guides hub content (SEO brief, Workstream F).
 *
 * Published guides are source-compiled educational references grounded in
 * primary regulatory and clinical monographs (Health Canada, NIH NCCIH, NIH
 * LiverTox, EMA HMPC, PubMed) and editorially reviewed by Yasser Bheekun, MLT.
 *
 * Content rule: these are evidence overviews, not recommendations. They explain
 * how to read the site and what the limits of the evidence are. They do not tell
 * anyone to take anything, and they do not prescribe a dose.
 */

export type { Guide, GuideCopy, GuideSection, GuideStatus } from "./types";
import type { Guide } from "./types";
import { SAFETY_GUIDES } from "./safety-guides";
import { CONDITION_GUIDES } from "./condition-guides";
import { HERB_SAFETY_GUIDES } from "./herb-safety-guides";
import {
  DRUG_CLASS_SAFETY_GUIDES,
  LIVER_DETOX_SAFETY_GUIDES,
} from "./clinical-safety-guides";
import {
  ADVANCED_DRUG_CLASS_GUIDES,
  FOUNDATIONAL_SAFETY_GUIDES,
} from "./advanced-safety-guides";
import { QUEBEC_CANADA_SAFETY_GUIDES } from "./quebec-canada-guides";

export const GUIDES: Guide[] = [
  ...SAFETY_GUIDES,
  ...FOUNDATIONAL_SAFETY_GUIDES,
  ...CONDITION_GUIDES,
  ...LIVER_DETOX_SAFETY_GUIDES,
  ...HERB_SAFETY_GUIDES,
  ...DRUG_CLASS_SAFETY_GUIDES,
  ...ADVANCED_DRUG_CLASS_GUIDES,
  ...QUEBEC_CANADA_SAFETY_GUIDES,
];

export function listGuides(): Guide[] {
  return GUIDES;
}

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}

/** Only published guides may be indexed and listed in the sitemap. */
export function publishedGuides(): Guide[] {
  return GUIDES.filter((g) => g.status === "published");
}

const GUIDE_GROUPS: ReadonlyArray<ReadonlySet<string>> = [
  new Set(
    [
      ...SAFETY_GUIDES,
      ...FOUNDATIONAL_SAFETY_GUIDES,
      ...QUEBEC_CANADA_SAFETY_GUIDES.filter(
        (g) =>
          g.slug === "quebec-npn-and-pharmacist-consultations" ||
          g.slug === "polypharmacy-seniors-herbs-and-deprescribing-quebec"
      ),
    ].map((g) => g.slug)
  ),
  new Set(
    [
      ...CONDITION_GUIDES,
      ...LIVER_DETOX_SAFETY_GUIDES,
      ...QUEBEC_CANADA_SAFETY_GUIDES.filter(
        (g) =>
          g.slug === "menopause-herbs-black-cohosh-and-red-clover" ||
          g.slug === "migraine-herbs-feverfew-and-butterbur"
      ),
    ].map((g) => g.slug)
  ),
  new Set(
    [
      ...HERB_SAFETY_GUIDES,
      ...DRUG_CLASS_SAFETY_GUIDES,
      ...ADVANCED_DRUG_CLASS_GUIDES,
      ...QUEBEC_CANADA_SAFETY_GUIDES.filter(
        (g) => g.slug === "concentrated-green-tea-egcg-and-iron-liver-safety"
      ),
    ].map((g) => g.slug)
  ),
];

function stableSlugHash(slug: string): number {
  let hash = 2166136261;
  for (let i = 0; i < slug.length; i += 1) {
    hash ^= slug.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function rotateArray<T>(items: readonly T[], offset: number): T[] {
  if (items.length <= 1) return [...items];
  const shift = ((offset % items.length) + items.length) % items.length;
  return [...items.slice(shift), ...items.slice(0, shift)];
}

/**
 * Deterministically rotate sibling guides by `currentSlug` — preferring
 * same-category peers first, then cross-category peers — so "More guides"
 * distributes internal links across the full guide library instead of
 * repeating the same 3 slugs on every page.
 */
export function selectSiblingGuides(
  currentSlug: string,
  relatedHrefs: ReadonlySet<string>,
  limit = 3
): Guide[] {
  const candidates = publishedGuides().filter(
    (g) => g.slug !== currentSlug && !relatedHrefs.has(`/guides/${g.slug}`)
  );
  if (candidates.length <= limit) return candidates;

  const groupIndex = GUIDE_GROUPS.findIndex((set) => set.has(currentSlug));
  const sameCategory =
    groupIndex >= 0
      ? candidates.filter((g) => GUIDE_GROUPS[groupIndex].has(g.slug))
      : [];
  const otherCategories =
    groupIndex >= 0
      ? candidates.filter((g) => !GUIDE_GROUPS[groupIndex].has(g.slug))
      : candidates;

  const seed = stableSlugHash(currentSlug);
  const rotatedPeers = rotateArray(sameCategory, seed);
  const rotatedOthers = rotateArray(otherCategories, seed);
  return [...rotatedPeers, ...rotatedOthers].slice(0, limit);
}
