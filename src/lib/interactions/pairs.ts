import { unstable_cache } from "next/cache";
import { getAnonClient } from "@/lib/supabase/anonymous";
import { logger } from "@/lib/utils/logger";
import {
  InteractionDataUnavailableError,
  InteractionUrlCollisionError,
} from "./errors";
import { drugSlug, EDITORIAL_PAIR_CANONICAL_DRUG } from "./pair-url";
import type {
  EvidenceConsistency,
  EvidenceTier,
  ExtrapolationScope,
} from "./evidence";

export type InteractionSeverity =
  "mild" | "moderate" | "severe" | "contraindicated";

export interface InteractionPair {
  id: string;
  herbSlug: string;
  herbName: string;
  herbScientificName: string;
  drugName: string;
  /** Localized display name when `locale !== "en"`, falling back to `drugName`. */
  localizedDrugName?: string;
  drugSlug: string;
  severity: InteractionSeverity;
  description: string;
  mechanism: string | null;
  evidenceLevel: string | null;
  source: string | null;
  sourceUrl: string | null;
  /** What the cited paper actually reported, when it qualifies the severity. */
  evidenceNote: string | null;
  updatedAt: string;
  /** French translation present (complete clinical FR parity), for sitemap gating. */
  hasFr: boolean;
  /** Governance fields from 00101 (with safe legacy fallbacks pre-migration). */
  publicationStatus?: string;
  verifiedAt?: string | null;
  clinicalActionStatus?: string;
  evidenceTier?: EvidenceTier;
  extrapolationScope?: ExtrapolationScope;
  evidenceConsistency?: EvidenceConsistency;
  pairSpecificClinicalAction?: string | null;
  clinicalReviewerId?: string | null;
}

interface PairRow {
  id: string;
  drug_name: string;
  severity: InteractionSeverity;
  description: string;
  mechanism: string | null;
  evidence_level: string | null;
  source: string | null;
  source_url: string | null;
  evidence_note?: string | null;
  updated_at: string;
  translations: Record<string, unknown> | null;
  publication_status?: string | null;
  verified_at?: string | null;
  clinical_action_status?: string | null;
  evidence_tier?: string | null;
  extrapolation_scope?: string | null;
  evidence_consistency?: string | null;
  pair_specific_clinical_action?: string | null;
  clinical_reviewer_id?: string | null;
  herbs: {
    slug: string;
    name: string;
    scientific_name: string;
    name_fr?: string | null;
    translations?: Record<string, unknown> | null;
  } | null;
}

interface InteractionFr {
  drug_name?: string;
  description?: string;
  mechanism?: string;
  evidence_note?: string;
}

interface HerbFr {
  name?: string;
}

function frOf(
  translations: Record<string, unknown> | null | undefined
): Record<string, unknown> | null {
  if (!translations || typeof translations !== "object") return null;
  const fr = translations.fr;
  return fr && typeof fr === "object" ? (fr as Record<string, unknown>) : null;
}

/**
 * French clinical parity gate for sitemap/SEO indexing: requires translated
 * `drug_name` and `description`, and (when an English `mechanism` exists) a
 * non-empty French `mechanism`.
 */
export function hasCompleteInteractionFrParity(row: {
  mechanism?: string | null;
  translations?: Record<string, unknown> | null;
}): boolean {
  const frIx = frOf(row.translations) as InteractionFr | null;
  if (!frIx) return false;
  if (typeof frIx.drug_name !== "string" || !frIx.drug_name.trim()) {
    return false;
  }
  if (typeof frIx.description !== "string" || !frIx.description.trim()) {
    return false;
  }
  if (typeof row.mechanism === "string" && row.mechanism.trim().length > 0) {
    if (typeof frIx.mechanism !== "string" || !frIx.mechanism.trim()) {
      return false;
    }
  }
  return true;
}

function toPair(row: PairRow, locale: string = "en"): InteractionPair | null {
  if (!row.herbs?.slug) return null;
  const t = row.translations;
  // Drug slugs ALWAYS derive from the English generic name so EN and FR
  // share one canonical URL (verified collision-free on the EN corpus).
  const drugSlugValue = drugSlug(row.drug_name);
  let herbName = row.herbs.name;
  let localizedDrugName = row.drug_name;
  let description = row.description;
  let mechanism = row.mechanism;
  let evidenceNote = row.evidence_note ?? null;
  if (locale === "fr") {
    const frIx = frOf(t) as InteractionFr | null;
    if (frIx?.drug_name) localizedDrugName = frIx.drug_name;
    if (frIx?.description) description = frIx.description;
    if (frIx?.mechanism !== undefined && frIx.mechanism !== null)
      mechanism = frIx.mechanism;
    if (frIx?.evidence_note) evidenceNote = frIx.evidence_note;
    const frHerb = frOf(row.herbs.translations) as HerbFr | null;
    if (row.herbs.name_fr) herbName = row.herbs.name_fr;
    else if (frHerb?.name) herbName = frHerb.name;
  }
  const hasFr = hasCompleteInteractionFrParity(row);
  return {
    id: row.id,
    herbSlug: row.herbs.slug,
    herbName,
    herbScientificName: row.herbs.scientific_name,
    drugName: row.drug_name,
    localizedDrugName,
    drugSlug: drugSlugValue,
    severity: row.severity,
    description,
    mechanism,
    evidenceLevel: row.evidence_level,
    source: row.source,
    sourceUrl: row.source_url,
    evidenceNote,
    updatedAt: row.updated_at,
    hasFr,
    publicationStatus: row.publication_status ?? "legacy_unreviewed",
    verifiedAt: row.verified_at ?? null,
    clinicalActionStatus: row.clinical_action_status ?? "unreviewed_blocked",
    evidenceTier: (row.evidence_tier as EvidenceTier | null) ?? "unknown",
    extrapolationScope:
      (row.extrapolation_scope as ExtrapolationScope | null) ?? "unverified",
    evidenceConsistency:
      (row.evidence_consistency as EvidenceConsistency | null) ?? "unassessed",
    pairSpecificClinicalAction: row.pair_specific_clinical_action ?? null,
    clinicalReviewerId: row.clinical_reviewer_id ?? null,
  };
}

const PAIR_SELECT =
  "id,drug_name,severity,description,mechanism,evidence_level,source,source_url,evidence_note,updated_at,translations,herbs!inner(slug,name,scientific_name,is_published,translations)";

const PAIR_SELECT_PUBLIC =
  "id,drug_name,severity,description,mechanism,evidence_level,source,source_url,evidence_note,updated_at,translations,herbs!inner(slug,name,scientific_name,is_published,name_fr)";

const PAIR_SELECT_GOVERNED =
  "id,drug_name,severity,description,mechanism,evidence_level,source,source_url,evidence_note,updated_at,translations,publication_status,verified_at,clinical_action_status,evidence_tier,extrapolation_scope,evidence_consistency,pair_specific_clinical_action,clinical_reviewer_id,herbs!inner(slug,name,scientific_name,is_published,name_fr)";

function isMissingSchemaColumnError(
  error: {
    code?: string;
    message?: string;
  } | null
): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /does not exist|schema cache/i.test(error.message ?? "")
  );
}

const TRANSIENT_DB_ERROR_RE =
  /timeout|canceling statement|connection|reset|econnreset|fetch failed|abort/i;

const PAIR_QUERY_RETRY_DELAYS_MS = [250, 600] as const;

async function runWithGovernanceFallback(
  runQuery: (selectClause: string) => Promise<{
    data: unknown;
    error: { code?: string; message?: string } | null;
  }>
) {
  const exec = async () => {
    const primary = await runQuery(PAIR_SELECT_GOVERNED);
    if (primary.error && isMissingSchemaColumnError(primary.error)) {
      const publicOnly = await runQuery(PAIR_SELECT_PUBLIC);
      if (publicOnly.error && isMissingSchemaColumnError(publicOnly.error)) {
        return await runQuery(PAIR_SELECT);
      }
      return publicOnly;
    }
    return primary;
  };

  for (let attempt = 0; ; attempt++) {
    try {
      const res = await exec();
      if (
        res.error &&
        TRANSIENT_DB_ERROR_RE.test(res.error.message ?? "") &&
        attempt < PAIR_QUERY_RETRY_DELAYS_MS.length
      ) {
        await new Promise((resolve) =>
          setTimeout(resolve, PAIR_QUERY_RETRY_DELAYS_MS[attempt])
        );
        continue;
      }
      return res;
    } catch (err) {
      if (
        TRANSIENT_DB_ERROR_RE.test(String(err)) &&
        attempt < PAIR_QUERY_RETRY_DELAYS_MS.length
      ) {
        await new Promise((resolve) =>
          setTimeout(resolve, PAIR_QUERY_RETRY_DELAYS_MS[attempt])
        );
        continue;
      }
      throw err;
    }
  }
}

// Static generation must never hang the whole build on a slow database —
// abort stalled queries and degrade to []/null (pages render on demand,
// sitemap emits static entries). 15s is generous for indexed lookups.
const QUERY_TIMEOUT_MS = 15_000;

function querySignal(): AbortSignal {
  return AbortSignal.timeout(QUERY_TIMEOUT_MS);
}

async function fetchInteractionPairRowsStrict(): Promise<PairRow[]> {
  const supabase = getAnonClient();
  if (!supabase) {
    throw new InteractionDataUnavailableError("Supabase client unavailable");
  }
  const { data, error } = await runWithGovernanceFallback((selectClause) =>
    Promise.resolve(
      supabase
        .from("drug_interactions")
        .select(selectClause)
        .eq("herbs.is_published", true)
        .order("drug_name", { ascending: true })
        .order("id", { ascending: true })
        .limit(5000)
        .abortSignal(querySignal())
    )
  );
  if (error || !data) {
    if (error) {
      logger.error("interactions_get_pairs_failed", {
        error: error.message,
      });
    }
    throw new InteractionDataUnavailableError(
      error?.message ?? "Failed to load interaction pairs"
    );
  }
  return data as unknown as PairRow[];
}

// Cache ONE locale-neutral raw snapshot for 24h and project EN/FR in memory
// (cuts 2x duplicate locale fetches + 24x/day hourly refresh down to 1x/day).
// Errors throw so unstable_cache never poisons the 24h entry with [].
const getCachedInteractionPairRows = unstable_cache(
  async () => fetchInteractionPairRowsStrict(),
  ["interaction-pairs-raw-v3"],
  { revalidate: 86400, tags: ["interaction-pairs"] }
);

/**
 * All curated herb↔drug pairs (published herbs only). Single source of truth
 * for the pair route's generateStaticParams and the sitemap.
 */
export async function getInteractionPairs(
  locale: string = "en"
): Promise<InteractionPair[]> {
  let rows: PairRow[];
  try {
    rows = await getCachedInteractionPairRows();
  } catch (error) {
    if (error instanceof InteractionDataUnavailableError) {
      return [];
    }
    try {
      rows = await fetchInteractionPairRowsStrict();
    } catch (fallbackError) {
      if (!(fallbackError instanceof InteractionDataUnavailableError)) {
        logger.error("interactions.getPairs_failed", {
          error: String(fallbackError),
        });
      }
      return [];
    }
  }
  const pairs: InteractionPair[] = [];
  for (const row of rows) {
    const pair = toPair(row, locale);
    if (pair) pairs.push(pair);
  }
  return pairs;
}

/**
 * One pair by URL slugs. Drug lookup matches the slugified generic name
 * (see drugSlug) against the herb's rows. Pass the page locale for
 * translated content; URL slugs always resolve on English names.
 *
 * Throws `InteractionDataUnavailableError` when the database cannot be read,
 * and `InteractionUrlCollisionError` when multiple rows share the same
 * `(herbSlug, drugSlug)` without an explicit editorial override.
 */
export async function getInteractionPair(
  herbSlug: string,
  drug: string,
  locale: string = "en"
): Promise<InteractionPair | null> {
  const rows = await loadHerbPairRows(herbSlug);

  const matches: InteractionPair[] = [];
  for (const row of rows) {
    const pair = toPair(row, locale);
    if (pair && pair.drugSlug === drug) matches.push(pair);
  }

  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0];

  const editorialDrug = EDITORIAL_PAIR_CANONICAL_DRUG[`${herbSlug}/${drug}`];
  if (editorialDrug) {
    const chosen = matches.find((m) => m.drugName === editorialDrug);
    if (chosen) return chosen;
  }

  logger.error("interactions_pair_url_collision", {
    herbSlug,
    drugSlug: drug,
    rowIds: matches.map((m) => m.id),
    drugNames: matches.map((m) => m.drugName),
    severities: matches.map((m) => m.severity),
  });
  throw new InteractionUrlCollisionError(herbSlug, drug, matches);
}

async function fetchHerbPairRowsStrict(herbSlug: string): Promise<PairRow[]> {
  const supabase = getAnonClient();
  if (!supabase) {
    throw new InteractionDataUnavailableError("Supabase client unavailable");
  }
  try {
    const { data, error } = await runWithGovernanceFallback((selectClause) =>
      Promise.resolve(
        supabase
          .from("drug_interactions")
          .select(selectClause)
          .eq("herbs.slug", herbSlug)
          .eq("herbs.is_published", true)
          .order("drug_name", { ascending: true })
          .order("id", { ascending: true })
          .limit(100)
          .abortSignal(querySignal())
      )
    );
    if (error || !data) {
      logger.error("interactions.getHerbPairs_query_error", {
        herbSlug,
        error: error?.message ?? "No data returned",
      });
      throw new InteractionDataUnavailableError(
        error?.message ?? "Failed to load herb interaction pairs"
      );
    }
    return data as unknown as PairRow[];
  } catch (error) {
    if (error instanceof InteractionDataUnavailableError) throw error;
    logger.error("interactions.getHerbPairs_failed", {
      herbSlug,
      error: String(error),
    });
    throw new InteractionDataUnavailableError(
      error instanceof Error
        ? error.message
        : "Failed to load herb interaction pairs"
    );
  }
}

// Locale-neutral per-herb cache (6h): EN & FR lookups share one entry, and
// DB errors throw InteractionDataUnavailableError so unstable_cache never
// caches [] on an outage.
const RELATED_PAIRS_TTL_MS = 15 * 60 * 1000;
const RELATED_PAIRS_MAX_ENTRIES = 500;
const relatedPairsMemoryCache = new Map<
  string,
  {
    expiresAt: number;
    value: { sameHerb: InteractionPair[]; sameDrug: InteractionPair[] };
  }
>();

const getCachedHerbPairRows = unstable_cache(
  async (herbSlug: string) => fetchHerbPairRowsStrict(herbSlug),
  ["herb-interaction-pairs-raw-v2"],
  { revalidate: 86400, tags: ["interaction-pairs"] }
);

async function loadHerbPairRows(herbSlug: string): Promise<PairRow[]> {
  try {
    return await getCachedHerbPairRows(herbSlug);
  } catch (error) {
    if (error instanceof InteractionDataUnavailableError) {
      throw error;
    }
    return await fetchHerbPairRowsStrict(herbSlug);
  }
}

/**
 * All curated pairs for one herb, for the homepage checker.
 * The checker matches the user's free-text medication against these
 * rows (see lib/interactions/check.ts) instead of jumping straight
 * to the AI chat, so a known pair is answered from the database first.
 *
 * Throws `InteractionDataUnavailableError` when the database cannot be read.
 */
export async function getHerbPairs(
  herbSlug: string,
  locale: string = "en"
): Promise<InteractionPair[]> {
  const rows = await loadHerbPairRows(herbSlug);
  const pairs: InteractionPair[] = [];
  for (const row of rows) {
    const pair = toPair(row, locale);
    if (pair) pairs.push(pair);
  }
  return pairs;
}

/**
 * Batch-load curated interaction pairs for multiple herb slugs in a single DB
 * query (eliminates N+1 round trips in `POST /api/interactions/check-stack`).
 */
export async function getHerbsPairsBatch(
  herbSlugs: ReadonlyArray<string>,
  locale: string = "en"
): Promise<Map<string, InteractionPair[]>> {
  const uniqueSlugs = Array.from(
    new Set(herbSlugs.map((s) => s.trim()).filter(Boolean))
  );
  const bySlug = new Map<string, InteractionPair[]>();
  for (const s of uniqueSlugs) bySlug.set(s, []);
  if (uniqueSlugs.length === 0) return bySlug;

  const supabase = getAnonClient();
  if (!supabase) {
    throw new InteractionDataUnavailableError("Supabase client unavailable");
  }
  try {
    const { data, error } = await runWithGovernanceFallback((selectClause) =>
      Promise.resolve(
        supabase
          .from("drug_interactions")
          .select(selectClause)
          .in("herbs.slug", uniqueSlugs)
          .eq("herbs.is_published", true)
          .order("drug_name", { ascending: true })
          .order("id", { ascending: true })
          .limit(Math.min(1000, uniqueSlugs.length * 100))
          .abortSignal(querySignal())
      )
    );
    if (error || !data) {
      logger.error("interactions.getHerbsPairsBatch_query_error", {
        count: uniqueSlugs.length,
        error: error?.message ?? "No data returned",
      });
      throw new InteractionDataUnavailableError(
        error?.message ?? "Failed to load batch herb interaction pairs"
      );
    }
    for (const row of data as unknown as PairRow[]) {
      const pair = toPair(row, locale);
      if (!pair) continue;
      const list = bySlug.get(pair.herbSlug);
      if (list) list.push(pair);
      else bySlug.set(pair.herbSlug, [pair]);
    }
    return bySlug;
  } catch (error) {
    if (error instanceof InteractionDataUnavailableError) throw error;
    logger.error("interactions.getHerbsPairsBatch_failed", {
      count: uniqueSlugs.length,
      error: String(error),
    });
    throw new InteractionDataUnavailableError(
      error instanceof Error
        ? error.message
        : "Failed to load batch herb interaction pairs"
    );
  }
}

/**
 * Related pairs for cross-linking: other drugs for the same herb, and other
 * herbs for the same drug (matched on slugified generic name).
 */
export async function getRelatedPairs(
  pair: InteractionPair,
  locale: string = "en"
): Promise<{
  sameHerb: InteractionPair[];
  sameDrug: InteractionPair[];
}> {
  const cacheKey = `${locale}:${pair.id}:${pair.herbSlug}:${pair.drugSlug}`;
  const now = Date.now();
  const cached = relatedPairsMemoryCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }
  const supabase = getAnonClient();
  if (!supabase) return { sameHerb: [], sameDrug: [] };
  try {
    const drugPrefix = pair.drugName.split(" (")[0].trim();
    const [{ data: herbRows }, { data: drugRows }] = await Promise.all([
      runWithGovernanceFallback((selectClause) =>
        Promise.resolve(
          supabase
            .from("drug_interactions")
            .select(selectClause)
            .eq("herbs.slug", pair.herbSlug)
            .eq("herbs.is_published", true)
            .neq("id", pair.id)
            .limit(20)
            .abortSignal(querySignal())
        )
      ),
      runWithGovernanceFallback((selectClause) =>
        Promise.resolve(
          supabase
            .from("drug_interactions")
            .select(selectClause)
            .eq("herbs.is_published", true)
            .ilike("drug_name", `${drugPrefix}%`)
            .neq("id", pair.id)
            .limit(50)
            .abortSignal(querySignal())
        )
      ),
    ]);
    const sameHerb: InteractionPair[] = [];
    for (const row of (herbRows ?? []) as unknown as PairRow[]) {
      const p = toPair(row, locale);
      if (p) sameHerb.push(p);
    }
    // Same drug = same slugified generic name, different herb.
    const sameDrug: InteractionPair[] = [];
    for (const row of (drugRows ?? []) as unknown as PairRow[]) {
      const p = toPair(row, locale);
      if (p && p.drugSlug === pair.drugSlug && p.herbSlug !== pair.herbSlug)
        sameDrug.push(p);
    }
    const result = {
      sameHerb: sameHerb.slice(0, 8),
      sameDrug: sameDrug.slice(0, 8),
    };
    if (relatedPairsMemoryCache.size >= RELATED_PAIRS_MAX_ENTRIES) {
      const firstKey = relatedPairsMemoryCache.keys().next().value;
      if (firstKey !== undefined) {
        relatedPairsMemoryCache.delete(firstKey);
      }
    }
    relatedPairsMemoryCache.set(cacheKey, {
      expiresAt: now + RELATED_PAIRS_TTL_MS,
      value: result,
    });
    return result;
  } catch (error) {
    logger.error("interactions.getRelated_failed", {
      id: pair.id,
      error: String(error),
    });
    return { sameHerb: [], sameDrug: [] };
  }
}
