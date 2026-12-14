/**
 * context-fetcher — pre-fetches verified herb and interaction data from
 * our Supabase database before the AI responds. This grounds the LLM in
 * real, reviewed data rather than relying on its training set alone.
 *
 * Architecture:
 *   1. Extract herb/drug names from the user's latest message
 *   2. Look up matching herbs in our DB (full profile)
 *   3. Look up known drug interactions
 *   4. Return a structured VerifiedContext the system prompt can inject
 */
import { getAnonClient } from "@/lib/supabase/anonymous";
import type { HerbWithInteractions } from "@/lib/types";
import { localizeHerb, localizeInteraction } from "@/lib/utils/localize-herb";
import {
  isDangerousHerb,
  shouldSuppressPublicAdultDose,
} from "@/lib/data/dangerous-herbs";
import { PUBLIC_HERB_COLUMNS } from "@/lib/herbs/public-columns";
import { resolvePregnancyNursingStatus } from "@/lib/herbs/canonical-safety";
import { stripPediatricDosageSentences } from "@/lib/herbs/regulatory-evidence";
import { getLocaleFromRequest } from "@/lib/i18n/server-locale";
import { sanitizeFilterValue } from "@/lib/utils/ilike";
import { matchDrugQueryUnified } from "@/lib/interactions/drug-matching-unified";
import { SEVERITY_WEIGHT } from "@/lib/interactions/stack";
import {
  COMMON_HERB_NAMES,
  NON_HERB_WORDS,
  WEAK_SEARCH_TERMS,
  extractMedicationNames,
} from "./context/dictionaries";
import { attachRegulatorRecords } from "./context/regulator-records";
import type {
  VerifiedContext,
  VerifiedHerb,
  VerifiedInformationSheet,
  VerifiedInteraction,
  VerifiedMonograph,
  VerifiedRegulatory,
} from "./context/types";

export type {
  VerifiedContext,
  VerifiedHerb,
  VerifiedInformationSheet,
  VerifiedInteraction,
  VerifiedMonograph,
  VerifiedRegulatory,
};

/** A herbs row reduced to the fields name matching needs. */
interface HerbCandidate {
  name: string;
  scientific_name: string | null;
  slug: string | null;
  fr_name: string | null;
}

/** Does `needle` appear in `haystack` on word boundaries? */
function containsWord(haystack: string, needle: string): boolean {
  if (!needle) return false;
  let from = 0;
  for (;;) {
    const at = haystack.indexOf(needle, from);
    if (at === -1) return false;
    const before = at === 0 ? " " : haystack[at - 1];
    const afterIndex = at + needle.length;
    const after = afterIndex >= haystack.length ? " " : haystack[afterIndex];
    const isWordChar = (ch: string) =>
      /\p{L}|\p{N}/u.test(ch) || ch === "'" || ch === "’";
    if (!isWordChar(before) && !isWordChar(after)) return true;
    from = at + 1;
  }
}

/** Split a name into its distinctive lowercase words. */
function nameWords(value: string): string[] {
  return Array.from(
    new Set(
      value
        .toLowerCase()
        .split(/[^\p{L}\p{N}']+/u)
        // French elision: "l'ortie" → "ortie", "d'angélique" → "angélique".
        .map((w) => w.replace(/^(?:[ldjmnstc]|qu)['’]/u, ""))
        .filter((w) => w.length >= 3 && !NON_HERB_WORDS.has(w))
    )
  );
}

/**
 * Rank DB candidates by how well they match the message.
 *
 * A whole name present verbatim is decisive ("Sideritis scardica" scores far
 * above "Sideritis"). Otherwise a candidate must match at least half of one of
 * its own name variants, so a stray shared word ("wild", "european") cannot
 * promote an unrelated herb. Returns names, best first.
 */
function rankCandidates(
  candidates: HerbCandidate[],
  lowerMessage: string,
  messageWords: Set<string>
): string[] {
  const scored: Array<{ name: string; score: number }> = [];

  for (const candidate of candidates) {
    const variants = [
      candidate.name,
      candidate.scientific_name,
      candidate.fr_name,
    ].filter((v): v is string => Boolean(v && v.trim()));

    let best = 0;
    for (const variant of variants) {
      const normalised = variant.toLowerCase().trim();
      if (normalised.length < 3) continue;

      if (containsWord(lowerMessage, normalised)) {
        best = Math.max(best, 1000 + normalised.length * 10);
        continue;
      }

      const words = nameWords(variant);
      if (words.length === 0) continue;
      const matched = words.filter((w) => messageWords.has(w));
      const needed = words.length === 1 ? 1 : Math.ceil(words.length / 2);
      if (matched.length < needed) continue;
      if (!matched.some((w) => !WEAK_SEARCH_TERMS.has(w))) continue;

      let score = matched.reduce((sum, w) => sum + w.length * 10, 0);
      if (matched.length === words.length) score += 25;
      if (messageWords.has(words[0])) score += 15;
      best = Math.max(best, score);
    }

    if (best > 0) scored.push({ name: candidate.name, score: best });
  }

  scored.sort((a, b) => b.score - a.score || a.name.length - b.name.length);
  return scored.map((s) => s.name);
}

/**
 * Extract potential herb names from a user message.
 * Common-name matching first, then a ranked DB search for everything else.
 */
async function extractHerbNames(
  message: string,
  maxNames: number = 8,
  dbErrors?: { failed: boolean }
): Promise<string[]> {
  const lower = message.toLowerCase();
  const found = new Set<string>();
  const priority: string[] = [];

  for (const name of COMMON_HERB_NAMES) {
    if (containsWord(lower, name) && !found.has(name)) {
      found.add(name);
      priority.push(name);
      if (priority.length >= maxNames) return priority;
    }
  }

  const messageWords = new Set<string>();
  for (const token of lower.split(/[^\p{L}\p{N}']+/u)) {
    for (const w of nameWords(token)) messageWords.add(w);
  }
  const searchTerms = Array.from(messageWords)
    .sort((a, b) => b.length - a.length)
    .slice(0, 16);

  const supabase = getAnonClient();
  if (supabase && searchTerms.length > 0) {
    try {
      const conditions = searchTerms
        .map((w) => sanitizeFilterValue(w))
        .filter((s) => s.length > 0)
        .map(
          (s) =>
            `name.ilike.%${s}%,scientific_name.ilike.%${s}%,name_fr.ilike.%${s}%`
        )
        .join(",");
      if (!conditions) return priority;
      const { data, error } = await supabase
        .from("herbs_public" as never)
        .select("name, scientific_name, slug, name_fr")
        .eq("is_published", true)
        .or(conditions)
        .order("name")
        .limit(200);

      if (error) {
        if (dbErrors) dbErrors.failed = true;
      }

      const candidates = (data ?? []).map((row) => {
        const record = row as Record<string, unknown>;
        const frName = record.name_fr;
        return {
          name: String(record.name ?? ""),
          scientific_name:
            typeof record.scientific_name === "string"
              ? record.scientific_name
              : null,
          slug: typeof record.slug === "string" ? record.slug : null,
          fr_name: typeof frName === "string" ? frName : null,
        } satisfies HerbCandidate;
      });

      for (const name of rankCandidates(candidates, lower, messageWords)) {
        const key = name.toLowerCase();
        if (!found.has(key)) {
          found.add(key);
          priority.push(key);
        }
        if (priority.length >= maxNames) break;
      }
    } catch {
      if (dbErrors) dbErrors.failed = true;
    }
  }

  return priority;
}

function mapHerbRowToVerified(
  row: HerbWithInteractions & { provenance?: Record<string, unknown> },
  locale: string
): VerifiedHerb {
  const localized = localizeHerb(row, locale) as typeof row;
  const localizedInteractions = (localized.drug_interactions ?? []).map((ix) =>
    localizeInteraction(ix, locale)
  );
  const slug = (localized as { slug?: string }).slug ?? "";
  const isBlockedHerb = slug ? shouldSuppressPublicAdultDose(slug) : false;
  const isQuarantined = slug ? isDangerousHerb(slug) : false;
  const canonicalSafety = resolvePregnancyNursingStatus(
    localized,
    localized.provenance ?? null
  );
  const verdictBool = (
    v: "safe" | "not_recommended" | "unknown"
  ): boolean | null =>
    v === "safe" ? true : v === "not_recommended" ? false : null;

  const pregSafe = isQuarantined
    ? false
    : verdictBool(canonicalSafety.pregnancy);
  const nurseSafe = isQuarantined
    ? false
    : verdictBool(canonicalSafety.nursing);

  return {
    slug,
    name: localized.name,
    scientific_name: localized.scientific_name,
    description: isQuarantined
      ? "PERMANENT TOXIC BOTANICAL QUARANTINE — poisonous or potentially lethal; prohibited for human use."
      : (localized.description ?? ""),
    traditional_uses: isQuarantined ? [] : (localized.traditional_uses ?? []),
    modern_uses: isQuarantined ? [] : (localized.modern_uses ?? []),
    contraindications: localized.contraindications ?? [],
    side_effects: localized.side_effects ?? [],
    drug_interactions: localizedInteractions
      .filter((ix) => {
        const pubStatus = (ix as { publication_status?: string | null })
          .publication_status;
        return pubStatus !== "retracted_hold";
      })
      .map((ix) => {
        const pubStatus =
          (ix as { publication_status?: string | null }).publication_status ??
          "legacy_unreviewed";
        const statusTag =
          pubStatus === "published"
            ? "[published clinician-reviewed]"
            : `[${pubStatus} — confirm with pharmacist]`;
        return `${ix.drug_name} (${ix.severity}) ${statusTag}: ${ix.mechanism ?? ix.description ?? "unknown mechanism"}`;
      }),
    dosage_adult:
      isBlockedHerb || isQuarantined
        ? null
        : stripPediatricDosageSentences(localized.dosage_adult) || null,
    pregnancy_safe: pregSafe,
    nursing_safe: nurseSafe,
    pregnancy_safe_oral: isQuarantined
      ? false
      : (canonicalSafety.pregnancyRouteSplit?.oral ?? pregSafe),
    pregnancy_safe_topical: isQuarantined
      ? false
      : (canonicalSafety.pregnancyRouteSplit?.topical ?? pregSafe),
    nursing_safe_oral: isQuarantined
      ? false
      : (canonicalSafety.nursingRouteSplit?.oral ?? nurseSafe),
    nursing_safe_topical: isQuarantined
      ? false
      : (canonicalSafety.nursingRouteSplit?.topical ?? nurseSafe),
    evidence_level: isQuarantined ? null : localized.evidence_level,
    active_compounds: localized.active_compounds ?? [],
    provenance_method:
      ((localized.provenance as Record<string, unknown> | undefined)
        ?.verification_method as string | null) ?? null,
    regulatory: null,
    monographs: [],
    information_sheet: null,
    is_dangerous_quarantine: isQuarantined,
  };
}

async function lookupHerb(
  name: string,
  locale: string
): Promise<VerifiedHerb | null> {
  const supabase = getAnonClient();
  if (!supabase) return null;

  try {
    const s = sanitizeFilterValue(name);
    const slug = sanitizeFilterValue(name.toLowerCase().replace(/\s+/g, "-"));
    if (!s && !slug) return null;
    const parts: string[] = [];
    if (s) {
      parts.push(
        `name.ilike.${s}`,
        `scientific_name.ilike.${s}`,
        `name_fr.ilike.${s}`
      );
    }
    if (slug) parts.push(`slug.eq.${slug}`);
    const { data, error } = await supabase
      .from("herbs_public" as never)
      .select(
        `${PUBLIC_HERB_COLUMNS}, drug_interactions(drug_name,severity,mechanism,description,source,publication_status,translations)`
      )
      .or(parts.join(","))
      .eq("is_published", true)
      .limit(1)
      .single();

    if (error || !data) return null;

    return mapHerbRowToVerified(
      data as HerbWithInteractions & { provenance?: Record<string, unknown> },
      locale
    );
  } catch {
    return null;
  }
}

async function lookupInteractions(
  herbSlugs: string[],
  medicationNames: string[],
  dbErrors?: { failed: boolean }
): Promise<VerifiedInteraction[]> {
  const supabase = getAnonClient();
  const cleanSlugs = herbSlugs.map((s) => s.trim()).filter(Boolean);
  const cleanMeds = medicationNames
    .map((m) => m.trim())
    .filter((m) => sanitizeFilterValue(m).length > 0);
  if (!supabase || cleanMeds.length === 0) return [];

  try {
    let data: unknown[] | null = null;
    let error: unknown = null;

    if (cleanSlugs.length > 0) {
      const res = await supabase
        .from("drug_interactions")
        .select(
          "drug_name,severity,mechanism,description,source,source_url,publication_status,herbs!inner(name,slug)"
        )
        .in("herbs.slug", cleanSlugs);
      data = (res?.data as unknown[] | null) ?? null;
      error = res?.error ?? null;
    } else {
      // Medication-first lookup when the user names a drug without naming an herb
      // (e.g. "Which herbs interact with warfarin?" or "Anything unsafe with Eliquis?").
      const medTerms = Array.from(
        new Set(
          cleanMeds.flatMap((m) =>
            m
              .toLowerCase()
              .split(/[^a-z0-9]+/)
              .map((t) => sanitizeFilterValue(t))
              .filter((t) => t.length >= 3)
          )
        )
      ).slice(0, 8);
      if (medTerms.length === 0) return [];
      const conditions = medTerms
        .map((t) => `drug_name.ilike.%${t}%`)
        .join(",");
      const res = await supabase
        .from("drug_interactions")
        .select(
          "drug_name,severity,mechanism,description,source,source_url,publication_status,herbs!inner(name,slug)"
        )
        .or(conditions)
        .limit(60);
      data = (res?.data as unknown[] | null) ?? null;
      error = res?.error ?? null;
    }

    if (error) {
      if (dbErrors) dbErrors.failed = true;
    }
    if (!data) return [];

    const result: VerifiedInteraction[] = [];
    for (const ix of data) {
      const row = ix as unknown as Record<string, unknown>;
      const publicationStatus = String(
        row.publication_status ?? "legacy_unreviewed"
      );
      if (publicationStatus === "retracted_hold") {
        continue;
      }
      const drugName = String(row.drug_name ?? "");
      const herbMeta = row.herbs as Record<string, unknown> | undefined;
      const herbName = String(herbMeta?.name ?? "");
      const herbSlug =
        typeof herbMeta?.slug === "string" ? herbMeta.slug : undefined;
      const severity = String(row.severity ?? "unknown");
      const mechanism = String(row.mechanism ?? row.description ?? "Unknown");
      const evidence = String(row.source ?? "Not specified");
      const sourceUrl =
        typeof row.source_url === "string" ? row.source_url : null;
      const recommendation = String(
        row.description ?? "Consult healthcare provider"
      );

      const drugMatch = cleanMeds.some((med) =>
        matchDrugQueryUnified(med, drugName)
      );

      if (drugMatch) {
        result.push({
          herb_name: herbName,
          herb_slug: herbSlug,
          drug_name: drugName,
          severity,
          mechanism,
          evidence,
          source_url: sourceUrl,
          recommendation,
          publication_status: publicationStatus,
        });
      }
    }

    const weights = SEVERITY_WEIGHT as Record<string, number>;
    result.sort(
      (a, b) =>
        (weights[b.severity.toLowerCase()] ?? 0) -
          (weights[a.severity.toLowerCase()] ?? 0) ||
        a.herb_name.localeCompare(b.herb_name)
    );
    return result.slice(0, 15);
  } catch {
    if (dbErrors) dbErrors.failed = true;
    return [];
  }
}

/**
 * Batch-lookup multiple herbs in a single DB query instead of N individual
 * queries. Falls back to individual lookups if the batch approach fails.
 */
async function batchLookupHerbs(
  names: string[],
  locale: string,
  dbErrors?: { failed: boolean }
): Promise<VerifiedHerb[]> {
  if (names.length === 0) return [];

  const supabase = getAnonClient();
  if (supabase) {
    try {
      const conditions = names
        .map((n) => {
          const s = sanitizeFilterValue(n);
          const slug = sanitizeFilterValue(
            n.toLowerCase().replace(/\s+/g, "-")
          );
          const parts: string[] = [];
          if (s) {
            parts.push(
              `name.ilike.${s}`,
              `scientific_name.ilike.${s}`,
              `name_fr.ilike.${s}`
            );
          }
          if (slug) parts.push(`slug.eq.${slug}`);
          return parts.join(",");
        })
        .filter(Boolean)
        .join(",");

      if (!conditions) return [];

      const { data, error } = await supabase
        .from("herbs_public" as never)
        .select(
          `${PUBLIC_HERB_COLUMNS}, drug_interactions(drug_name,severity,mechanism,description,source,publication_status,translations)`
        )
        .or(conditions)
        .eq("is_published", true)
        .limit(10);

      if (error && dbErrors) {
        dbErrors.failed = true;
      }

      if (!error && data && data.length > 0) {
        return data.map((row) =>
          mapHerbRowToVerified(
            row as HerbWithInteractions & {
              provenance?: Record<string, unknown>;
            },
            locale
          )
        );
      }
    } catch {
      if (dbErrors) dbErrors.failed = true;
      // Fall through to individual lookups
    }
  }

  const results = await Promise.all(names.map((n) => lookupHerb(n, locale)));
  return results.filter((h): h is VerifiedHerb => h !== null);
}

/**
 * Fetch verified context from our database for a user query.
 * Returns structured data the system prompt can inject as ground truth.
 */
export async function fetchVerifiedContext(
  userMessage: string,
  herbContext?: string | null,
  medications?: string[],
  locale?: "en" | "fr",
  priorUserHistory?: string[]
): Promise<VerifiedContext> {
  const dbErrors = { failed: false };
  const dbConfigured = Boolean(getAnonClient());

  const mergedHerbs: string[] = [];
  const seenHerbs = new Set<string>();
  const addHerbNames = (names: string[]) => {
    for (const raw of names) {
      const clean = raw.trim();
      const key = clean.toLowerCase();
      if (!clean || seenHerbs.has(key)) continue;
      seenHerbs.add(key);
      mergedHerbs.push(clean);
      if (mergedHerbs.length >= 10) break;
    }
  };

  addHerbNames(await extractHerbNames(userMessage, 8, dbErrors));

  // Extract ALL herbs from herbContext (including multi-herb My Garden opt-ins)
  // rather than stopping after the first match.
  if (herbContext && herbContext.trim().length > 0 && mergedHerbs.length < 10) {
    addHerbNames(await extractHerbNames(herbContext, 10, dbErrors));
  }

  // Multi-turn carry-over: when the user asks a follow-up ("What about with Eliquis?")
  // or omits an herb named in the recent turns, carry forward herbs from the last 3 user turns.
  const recentHistory = (priorUserHistory ?? []).slice(-3);
  if (mergedHerbs.length === 0 && recentHistory.length > 0) {
    for (const prevTurn of [...recentHistory].reverse()) {
      addHerbNames(await extractHerbNames(prevTurn, 5, dbErrors));
      if (mergedHerbs.length >= 5) break;
    }
  }

  const medSeen = new Set<string>();
  const medNames: string[] = [];
  const addMeds = (list: string[]) => {
    for (const raw of list) {
      const clean = raw.trim();
      const key = clean.toLowerCase();
      if (!clean || medSeen.has(key)) continue;
      medSeen.add(key);
      medNames.push(clean);
    }
  };
  addMeds(extractMedicationNames(userMessage));
  addMeds(medications ?? []);
  if (recentHistory.length > 0) {
    for (const prevTurn of [...recentHistory].reverse()) {
      addMeds(extractMedicationNames(prevTurn));
    }
  }

  const resolvedLocale =
    locale ?? (await getLocaleFromRequest().catch(() => "en"));
  const herbs = await batchLookupHerbs(
    mergedHerbs.slice(0, 8),
    resolvedLocale,
    dbErrors
  );

  const interactionsPromise = lookupInteractions(
    herbs.map((h) => h.slug).filter(Boolean),
    medNames,
    dbErrors
  );
  await attachRegulatorRecords(herbs);
  const interactions = await interactionsPromise;

  const hasData = herbs.length > 0 || interactions.length > 0;
  const regulatorCount = herbs.filter(
    (h) => h.regulatory !== null || h.monographs.length > 0
  ).length;

  return {
    herbs,
    interactions,
    medicationsMentioned: medNames,
    source: hasData ? "database" : "none",
    dbConfigured,
    dbLookupFailed: dbErrors.failed,
    note: hasData
      ? `Retrieved ${herbs.length} herb ${herbs.length === 1 ? "profile" : "profiles"}, ${interactions.length} known ${interactions.length === 1 ? "interaction" : "interactions"}${
          regulatorCount > 0
            ? `, and regulator data (Health Canada licensed-product records / imported monographs) for ${regulatorCount} of them`
            : ""
        } from the HerbAlly database.`
      : "No matching herbs or interactions found in the HerbAlly database. Rely on your training data but clearly indicate uncertainty.",
  };
}
