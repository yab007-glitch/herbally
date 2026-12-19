import {
  getInteractionPairs,
  type InteractionPair,
  type InteractionSeverity,
} from "./pairs";
import { drugSlug } from "./pair-url";
import { SEVERITY_WEIGHT } from "./stack";

export interface MedicationSampleHerb {
  slug: string;
  name: string;
  severity: InteractionSeverity;
}

export interface MedicationSummary {
  drugSlug: string;
  drugName: string;
  enDrugName: string;
  totalInteractions: number;
  publishedCount: number;
  clinicianApprovedCount: number;
  legacyCount: number;
  highestSeverity: InteractionSeverity;
  countsBySeverity: Record<InteractionSeverity, number>;
  sampleHerbs: MedicationSampleHerb[];
  hasFr: boolean;
  updatedAt: string | null;
}

export interface MedicationDetail extends MedicationSummary {
  interactions: InteractionPair[];
}

function emptySeverityCounts(): Record<InteractionSeverity, number> {
  return {
    contraindicated: 0,
    severe: 0,
    moderate: 0,
    mild: 0,
  };
}

/**
 * Group flat herb-drug interaction pairs into reverse-lookup medication records
 * keyed by `drugSlug`. Pure and deterministic so it can be unit-tested offline.
 */
export function aggregateMedications(
  pairs: ReadonlyArray<InteractionPair>
): Map<string, MedicationDetail> {
  const grouped = new Map<string, InteractionPair[]>();
  for (const pair of pairs) {
    if (!pair.drugSlug) continue;
    if (pair.publicationStatus === "retracted_hold") continue;
    const list = grouped.get(pair.drugSlug);
    if (list) {
      list.push(pair);
    } else {
      grouped.set(pair.drugSlug, [pair]);
    }
  }

  const result = new Map<string, MedicationDetail>();

  for (const [slug, group] of grouped) {
    // Sort interactions by severity (most critical first), then alphabetically by herb name.
    const sorted = [...group].sort((a, b) => {
      const sevDiff =
        (SEVERITY_WEIGHT[b.severity] ?? 0) - (SEVERITY_WEIGHT[a.severity] ?? 0);
      if (sevDiff !== 0) return sevDiff;
      return a.herbName.localeCompare(b.herbName);
    });

    const counts = emptySeverityCounts();
    let publishedCount = 0;
    let clinicianApprovedCount = 0;
    let legacyCount = 0;
    let highestSeverity: InteractionSeverity = "mild";
    let highestWeight = 0;
    let hasFr = false;
    let latestUpdatedAt: string | null = null;

    // Pick the most frequent display name (breaking ties toward richer parenthetical label).
    const displayVotes = new Map<string, number>();
    const enVotes = new Map<string, number>();

    const seenHerbs = new Set<string>();
    const sampleHerbs: MedicationSampleHerb[] = [];

    for (const pair of sorted) {
      counts[pair.severity] = (counts[pair.severity] ?? 0) + 1;
      if (pair.publicationStatus === "published") {
        publishedCount += 1;
      } else {
        legacyCount += 1;
      }
      if (pair.clinicalActionStatus === "clinician_approved") {
        clinicianApprovedCount += 1;
      }
      const weight = SEVERITY_WEIGHT[pair.severity] ?? 0;
      if (weight > highestWeight) {
        highestWeight = weight;
        highestSeverity = pair.severity;
      }
      if (pair.hasFr) {
        hasFr = true;
      }
      if (
        pair.updatedAt &&
        (!latestUpdatedAt || pair.updatedAt > latestUpdatedAt)
      ) {
        latestUpdatedAt = pair.updatedAt;
      }

      const displayName = pair.localizedDrugName || pair.drugName;
      displayVotes.set(displayName, (displayVotes.get(displayName) ?? 0) + 1);
      enVotes.set(pair.drugName, (enVotes.get(pair.drugName) ?? 0) + 1);

      if (!seenHerbs.has(pair.herbSlug) && sampleHerbs.length < 5) {
        seenHerbs.add(pair.herbSlug);
        sampleHerbs.push({
          slug: pair.herbSlug,
          name: pair.herbName,
          severity: pair.severity,
        });
      }
    }

    const pickWinner = (votes: Map<string, number>, fallback: string) => {
      let best = fallback;
      let bestScore = -1;
      for (const [name, count] of votes) {
        // Prefer more votes; tie-break toward parenthetical brand/class labels.
        const hasParen = name.includes("(") ? 1 : 0;
        const score = count * 10 + hasParen;
        if (score > bestScore) {
          bestScore = score;
          best = name;
        }
      }
      return best;
    };

    const enDrugName = pickWinner(enVotes, sorted[0].drugName);
    const rawDrugName = pickWinner(
      displayVotes,
      sorted[0].localizedDrugName || enDrugName
    );
    const drugName =
      slug === "thiazide-and-loop-diuretics" &&
      rawDrugName === "Diurétiques hypokaliémiants"
        ? "Diurétiques thiazidiques et de l'anse"
        : rawDrugName;

    result.set(slug, {
      drugSlug: slug,
      drugName,
      enDrugName,
      totalInteractions: sorted.length,
      publishedCount,
      clinicianApprovedCount,
      legacyCount,
      highestSeverity,
      countsBySeverity: counts,
      sampleHerbs,
      hasFr,
      updatedAt: latestUpdatedAt,
      interactions: sorted,
    });
  }

  return result;
}

/**
 * List all medications/drug classes with recorded herb interactions,
 * ordered by interaction count (descending), severity, and alphabetical name.
 */
export async function getMedicationSummaries(
  locale: string = "en"
): Promise<MedicationSummary[]> {
  const pairs = await getInteractionPairs(locale);
  const bySlug = aggregateMedications(pairs);
  return Array.from(bySlug.values())
    .map(({ interactions: _ignored, ...summary }) => summary)
    .sort((a, b) => {
      if (b.totalInteractions !== a.totalInteractions) {
        return b.totalInteractions - a.totalInteractions;
      }
      const sevDiff =
        (SEVERITY_WEIGHT[b.highestSeverity] ?? 0) -
        (SEVERITY_WEIGHT[a.highestSeverity] ?? 0);
      if (sevDiff !== 0) return sevDiff;
      return a.drugName.localeCompare(b.drugName);
    });
}

/**
 * Reverse-lookup detail for one medication slug, including every interacting
 * herb grouped/sorted by severity.
 */
export async function getMedicationBySlug(
  drugSlugParam: string,
  locale: string = "en"
): Promise<MedicationDetail | null> {
  const pairs = await getInteractionPairs(locale);
  const matching = pairs.filter((pair) => pair.drugSlug === drugSlugParam);
  if (matching.length === 0) return null;
  const map = aggregateMedications(matching);
  return map.get(drugSlugParam) ?? null;
}

function tryDecodeSegment(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function normalizeDrugLookupKey(value: string): string {
  return value
    .replace(/œ/gi, "oe")
    .replace(/æ/gi, "ae")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function baseBeforeParens(value: string): string {
  const idx = value.indexOf("(");
  return idx >= 0 ? value.slice(0, idx).trim() : value.trim();
}

function insideParens(value: string): string | null {
  const match = value.match(/\(([^)]+)\)/);
  return match ? match[1].trim() : null;
}

/**
 * Fallback French/localized generic names -> canonical EN slug candidates
 * (verified against the active corpus before redirecting).
 */
const FR_DRUG_SLUG_FALLBACKS: Readonly<Record<string, readonly string[]>> = {
  digoxine: ["digoxin"],
  ciclosporine: ["cyclosporine"],
  warfarine: ["warfarin"],
  metformine: ["metformin"],
  insuline: ["insulin"],
  aspirine: ["aspirin"],
  statines: ["prescription-statins", "atorvastatin"],
  statins: ["prescription-statins", "atorvastatin"],
  statin: ["prescription-statins", "atorvastatin"],
  antidepresseurs: ["antidepressants", "ssris-snris-and-maois"],
  isrs: ["ssris-snris-and-maois", "antidepressants"],
  ssris: ["ssris-snris-and-maois", "antidepressants"],
  ssri: ["ssris-snris-and-maois", "antidepressants"],
  snris: ["ssris-snris-and-maois", "antidepressants"],
  maois: ["ssris-snris-and-maois", "antidepressants"],
  "glp 1": ["antidiabetic-medications", "diabetes-medications", "metformin"],
  glp1: ["antidiabetic-medications", "diabetes-medications", "metformin"],
  ozempic: ["antidiabetic-medications", "diabetes-medications", "metformin"],
  wegovy: ["antidiabetic-medications", "diabetes-medications", "metformin"],
  semaglutide: [
    "antidiabetic-medications",
    "diabetes-medications",
    "metformin",
  ],
  mounjaro: ["antidiabetic-medications", "diabetes-medications", "metformin"],
  tirzepatide: [
    "antidiabetic-medications",
    "diabetes-medications",
    "metformin",
  ],
  "blood thinners": ["warfarin", "anticoagulants"],
  doacs: ["apixaban", "rivaroxaban", "dabigatran", "edoxaban"],
  aod: ["apixaban", "rivaroxaban", "dabigatran", "anticoagulants"],
  eliquis: ["apixaban"],
  xarelto: ["rivaroxaban"],
  pradaxa: ["dabigatran"],
  coumadin: ["warfarin"],
  plavix: ["clopidogrel"],
  synthroid: ["levothyroxine", "thyroid-medications"],
  levothyroxine: ["levothyroxine", "thyroid-medications"],
  lipitor: ["atorvastatin", "prescription-statins"],
  crestor: ["rosuvastatin", "prescription-statins"],
  zocor: ["simvastatin", "prescription-statins"],
  zoloft: ["sertraline"],
  prozac: ["fluoxetine"],
  celexa: ["citalopram"],
  glucophage: ["metformin"],
  prilosec: ["omeprazole"],
  antihypertenseurs: ["antihypertensives", "antihypertensive-drugs"],
  "hormonotherapie substitutive": [
    "hormone-replacement-therapy",
    "estrogens",
    "oral-contraceptives",
  ],
  "diuretiques hypokaliemiants": [
    "thiazide-and-loop-diuretics",
    "potassium-depleting-diuretics",
    "diuretics",
  ],
  "diuretiques thiazidiques et de lanse": [
    "thiazide-and-loop-diuretics",
    "diuretics",
  ],
  diuretiques: ["diuretics", "thiazide-and-loop-diuretics"],
  "sedatifs et barbituriques": ["sedatives-and-barbiturates", "sedatives"],
  sedatifs: ["sedatives", "cns-depressants"],
  anticoagulants: ["anticoagulants", "warfarin"],
  antiplaquettaires: ["antiplatelet-drugs", "antiplatelets"],
  immunosuppresseurs: ["immunosuppressants"],
  "medicaments hepatotoxiques": ["hepatotoxic-drugs"],
  "medicaments antidiabetiques": ["antidiabetic-drugs", "diabetes-medications"],
  tylenol: ["acetaminophen", "acetaminophen-and-hepatotoxic-drugs"],
  acetaminophene: ["acetaminophen", "acetaminophen-and-hepatotoxic-drugs"],
  paracetamol: ["acetaminophen", "acetaminophen-and-hepatotoxic-drugs"],
  advil: ["ibuprofen", "ibuprofen-and-nsaids"],
  motrin: ["ibuprofen", "ibuprofen-and-nsaids"],
  ibuprofene: ["ibuprofen", "ibuprofen-and-nsaids"],
  ains: ["nsaids", "ibuprofen-and-nsaids", "antiplatelets-and-nsaids"],
  "anti inflammatoires": [
    "nsaids",
    "ibuprofen-and-nsaids",
    "antiplatelets-and-nsaids",
  ],
  xanax: ["alprazolam", "sedatives-and-benzodiazepines"],
  ativan: ["lorazepam", "sedatives-and-benzodiazepines"],
  lanoxin: ["digoxin"],
  lasix: ["furosemide", "diuretics"],
  prednisone: ["prednisone", "corticosteroids"],
  cortisone: ["corticosteroids", "prednisone"],
  corticoides: ["corticosteroids", "prednisone"],
  corticosteroides: ["corticosteroids", "prednisone"],
  somniferes: [
    "sedatives-and-cns-depressants",
    "sedatives-and-benzodiazepines",
  ],
  benzodiazepines: [
    "sedatives-and-benzodiazepines",
    "sedatives-and-cns-depressants",
  ],
  pilule: ["oral-contraceptives", "estrogen-therapy-and-oral-contraceptives"],
  "pilule contraceptive": [
    "oral-contraceptives",
    "estrogen-therapy-and-oral-contraceptives",
  ],
  "contraceptifs oraux": [
    "oral-contraceptives",
    "estrogen-therapy-and-oral-contraceptives",
  ],
  anticonvulsivants: ["anticonvulsants"],
  antiepileptiques: ["anticonvulsants"],
  "acide valproique": ["valproic-acid"],
  chimiotherapie: ["chemotherapy"],
  chimio: ["chemotherapy"],
  tacrolimus: ["tacrolimus"],
  phenytoine: ["phenytoin"],
  carbamazepine: ["carbamazepine"],
  losartan: ["losartan"],
  lisinopril: ["lisinopril"],
  methotrexate: ["methotrexate"],
};

/**
 * Resolve a non-canonical medication/pair drug URL segment (French drug name,
 * URL-encoded spaces, parenthetical brand/class label, or mixed case) to an
 * existing canonical `drugSlug` in `pairs`. Returns `null` if the input is
 * already canonical or no match exists.
 */
export function resolveCanonicalDrugSlugFromPairs(
  rawDrugParam: string,
  pairs: ReadonlyArray<InteractionPair>
): string | null {
  if (!rawDrugParam || pairs.length === 0) return null;

  const activePairs = pairs.filter(
    (p) => p.publicationStatus !== "retracted_hold" && Boolean(p.drugSlug)
  );
  if (activePairs.length === 0) return null;

  const validSlugs = new Set(activePairs.map((p) => p.drugSlug));
  if (validSlugs.has(rawDrugParam)) return null;

  const decoded = tryDecodeSegment(rawDrugParam).trim();
  if (!decoded) return null;

  // 1. Direct slugification of generic portion (e.g. "metformin (glucophage)" -> "metformin",
  //    "hepatotoxic drugs" -> "hepatotoxic-drugs", "Warfarin" -> "warfarin").
  const directSlug = drugSlug(decoded);
  if (directSlug && validSlugs.has(directSlug)) return directSlug;

  // 2. Parenthetical phrase slugification (e.g. "diuretics (thiazide and loop diuretics)"
  //    -> "thiazide-and-loop-diuretics" when "diuretics" is not a slug on that herb).
  const parenContent = insideParens(decoded);
  if (parenContent) {
    const parenSlug = drugSlug(parenContent);
    if (parenSlug && validSlugs.has(parenSlug)) return parenSlug;
  }

  // 3. Full slugification including parenthetical words.
  const fullSlug = normalizeDrugLookupKey(decoded).replace(/\s+/g, "-");
  if (fullSlug && validSlugs.has(fullSlug)) return fullSlug;

  // 4. Match normalized full or base name against both EN `drugName` and localized `localizedDrugName`.
  const normalizedFull = normalizeDrugLookupKey(decoded);
  const normalizedBase = normalizeDrugLookupKey(baseBeforeParens(decoded));

  for (const pair of activePairs) {
    const candidates = [pair.drugName, pair.localizedDrugName].filter(
      (v): v is string => typeof v === "string" && v.trim().length > 0
    );
    for (const candidate of candidates) {
      if (normalizeDrugLookupKey(candidate) === normalizedFull) {
        return pair.drugSlug;
      }
    }
  }

  for (const pair of activePairs) {
    const candidates = [pair.drugName, pair.localizedDrugName].filter(
      (v): v is string => typeof v === "string" && v.trim().length > 0
    );
    for (const candidate of candidates) {
      if (
        normalizeDrugLookupKey(baseBeforeParens(candidate)) === normalizedBase
      ) {
        return pair.drugSlug;
      }
    }
  }

  // 5. Fallback curated French generic aliases (verified against `validSlugs`).
  const aliasCandidates =
    FR_DRUG_SLUG_FALLBACKS[normalizedFull] ??
    FR_DRUG_SLUG_FALLBACKS[normalizedBase];
  if (aliasCandidates) {
    for (const candidateSlug of aliasCandidates) {
      if (validSlugs.has(candidateSlug)) return candidateSlug;
    }
  }

  return null;
}

/**
 * Resolve a non-canonical `/medications/[drug]` segment across EN + FR pair data.
 */
export async function resolveMedicationRedirectSlug(
  rawDrugParam: string,
  locale: string = "en"
): Promise<string | null> {
  // Always inspect FR pairs too so `/medications/digoxine` (without `/fr`) still
  // resolves cleanly to `/medications/digoxin`.
  const primaryPairs = await getInteractionPairs(locale);
  const direct = resolveCanonicalDrugSlugFromPairs(rawDrugParam, primaryPairs);
  if (direct) return direct;
  if (locale !== "fr") {
    const frPairs = await getInteractionPairs("fr");
    return resolveCanonicalDrugSlugFromPairs(rawDrugParam, frPairs);
  }
  return null;
}

/**
 * Return sibling medications sharing the most overlapping interacting herbs
 * with `target`, giving `/medications/[drug]` meaningful same-class cross-links.
 */
export async function getRelatedMedications(
  target: MedicationDetail,
  locale: string = "en",
  limit: number = 6
): Promise<MedicationSummary[]> {
  const pairs = await getInteractionPairs(locale);
  const bySlug = aggregateMedications(pairs);
  const targetHerbs = new Set(target.interactions.map((i) => i.herbSlug));
  if (targetHerbs.size === 0) return [];

  const scored: Array<{ summary: MedicationSummary; overlap: number }> = [];
  for (const [slug, detail] of bySlug) {
    if (slug === target.drugSlug) continue;
    let overlap = 0;
    for (const ix of detail.interactions) {
      if (targetHerbs.has(ix.herbSlug)) overlap += 1;
    }
    if (overlap === 0) continue;
    const { interactions: _ignored, ...summary } = detail;
    scored.push({ summary, overlap });
  }

  scored.sort((a, b) => {
    if (b.overlap !== a.overlap) return b.overlap - a.overlap;
    return b.summary.totalInteractions - a.summary.totalInteractions;
  });

  return scored.slice(0, limit).map((s) => s.summary);
}
