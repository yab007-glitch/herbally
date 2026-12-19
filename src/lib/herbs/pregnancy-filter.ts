import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import {
  resolvePregnancyNursingStatus,
  type SafetyVerdict,
} from "@/lib/herbs/canonical-safety";

export type PregnancyBucket =
  "toxic_quarantine" | "avoid" | "insufficient_data" | "verified_caution_noted";

export interface PregnancyCheckerItem {
  slug: string;
  name: string;
  scientificName: string;
  pregnancyBucket: PregnancyBucket;
  nursingBucket: PregnancyBucket;
  isDangerous: boolean;
}

export function classifyBotanicalPregnancyStatus(row: {
  slug: string;
  name: string;
  name_fr?: string | null;
  scientific_name?: string | null;
  pregnancy_safe?: boolean | null;
  nursing_safe?: boolean | null;
  pregnancy_safe_oral?: boolean | null;
  pregnancy_safe_topical?: boolean | null;
  nursing_safe_oral?: boolean | null;
  nursing_safe_topical?: boolean | null;
  provenance?: unknown;
}): PregnancyCheckerItem {
  const dangerous = isDangerousHerb(row.slug);
  const resolved = resolvePregnancyNursingStatus(
    {
      slug: row.slug,
      pregnancy_safe: row.pregnancy_safe ?? null,
      nursing_safe: row.nursing_safe ?? null,
      pregnancy_safe_oral: row.pregnancy_safe_oral ?? null,
      pregnancy_safe_topical: row.pregnancy_safe_topical ?? null,
      nursing_safe_oral: row.nursing_safe_oral ?? null,
      nursing_safe_topical: row.nursing_safe_topical ?? null,
    },
    row.provenance ?? null
  );

  const toBucket = (verdict: SafetyVerdict): PregnancyBucket => {
    if (dangerous || resolved.isDangerous) return "toxic_quarantine";
    if (verdict === "not_recommended") return "avoid";
    if (verdict === "safe") return "verified_caution_noted";
    return "insufficient_data";
  };

  return {
    slug: row.slug,
    name: row.name,
    scientificName: row.scientific_name ?? "",
    pregnancyBucket: toBucket(resolved.pregnancy),
    nursingBucket: toBucket(resolved.nursing),
    isDangerous: dangerous || resolved.isDangerous,
  };
}
