import { parseProvenance, isVerified } from "@/lib/types/provenance";

export type DoseUnit = "mg" | "ml" | "g" | "drops";

export interface DosePrefillData {
  slug?: string;
  herbName: string;
  adultDose: string;
  doseUnit: DoseUnit;
  dosageAdultRaw: string | null;
  dosageRange: {
    low: number;
    high: number;
    unit: DoseUnit;
  } | null;
  dosageForms: string[];
  verified: boolean;
}

/**
 * Parse a monograph adult dose string cleanly without collapsing ranges to a midpoint.
 */
export function parseDosage(dosageStr: string | null): {
  dose: number | null;
  low: number | null;
  high: number | null;
  unit: DoseUnit;
} {
  if (!dosageStr) return { dose: null, low: null, high: null, unit: "mg" };
  const match = dosageStr.match(
    /(\d+(?:\.\d+)?)\s*(?:[-–]\s*(\d+(?:\.\d+)?)\s*)?(mg|ml|g|drops)/i
  );
  if (!match) return { dose: null, low: null, high: null, unit: "mg" };
  const low = parseFloat(match[1]);
  const high = match[2] ? parseFloat(match[2]) : null;
  if (/\d\s*[-–]\s*\d+\s*[-–]\s*\d/.test(dosageStr)) {
    return { dose: null, low: null, high: null, unit: "mg" };
  }
  return {
    dose: high === null ? low : null,
    low,
    high,
    unit: match[3].toLowerCase() as DoseUnit,
  };
}

export function buildDosePrefillFromHerb(herb: {
  slug: string;
  name: string;
  dosage_adult: string | null;
  dosage_forms?: string[] | null;
  provenance?: unknown;
}): DosePrefillData {
  const verified = isVerified(
    parseProvenance((herb.provenance ?? null) as Record<string, unknown> | null)
  );
  const parsed = parseDosage(herb.dosage_adult);
  return {
    slug: herb.slug,
    herbName: herb.name,
    adultDose: verified && parsed.dose ? String(parsed.dose) : "",
    doseUnit: parsed.unit,
    dosageAdultRaw: herb.dosage_adult,
    dosageRange:
      verified && parsed.low !== null && parsed.high !== null
        ? { low: parsed.low, high: parsed.high, unit: parsed.unit }
        : null,
    dosageForms: herb.dosage_forms || [],
    verified,
  };
}
