import { unstable_cache } from "next/cache";
import { getAnonClient } from "@/lib/supabase/anonymous";
import {
  symptomMeta,
  symptomQueryKeywords,
  SYMPTOM_SLUGS,
} from "./symptom-meta";

/**
 * Which symptom hubs have at least one published herb behind them.
 *
 * Four hubs (bloodPressure, hormonal, prostate, diabetes) match nothing, so
 * their whole body is "No herbs found for this condition yet" — the shape
 * Google files as a soft 404. Both the sitemap and each hub's `robots` tag need
 * that answer, and asking per page cost the build 60-second timeouts: reading
 * the row count inside `generateMetadata` added a second Supabase round-trip per
 * hub, which saturated the connection pool during static generation and took
 * every symptom prerender down with it (deploy 9sPshC6T, 2026-11-02).
 *
 * Cached across requests via Next.js `unstable_cache` for 24 hours under tag
 * `symptom-coverage` (replacing the old 10-minute in-memory scan that re-read
 * every herb row 144x/day), with an in-memory promise memo for concurrent calls
 * and non-request test/build contexts. Callers fail **open**: unknown means
 * "assume populated", because hiding a real page is worse than indexing a thin
 * one — and DB/timeout errors throw inside `unstable_cache` so failures are
 * never cached for 24 hours.
 */

const COVERAGE_TIMEOUT_MS = 8_000;
const PAGE_SIZE = 1000;
const COVERAGE_REVALIDATE_SECONDS = 86_400; // 24 hours
const COVERAGE_TTL_MS = COVERAGE_REVALIDATE_SECONDS * 1_000;

class SymptomCoverageUnavailableError extends Error {
  constructor(message = "Symptom coverage query failed or timed out") {
    super(message);
    this.name = "SymptomCoverageUnavailableError";
  }
}

let coverage: { at: number; promise: Promise<Set<string> | null> } | null =
  null;

async function load(): Promise<Set<string> | null> {
  const supabase = getAnonClient();
  if (!supabase) return null;

  const keywords = new Set<string>();
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("herbs_public" as never)
      .select("symptom_keywords")
      .eq("is_published", true)
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) return null;
    const rows = (data ?? []) as Array<{ symptom_keywords: string[] | null }>;
    if (rows.length === 0) break;
    for (const row of rows) {
      for (const keyword of row.symptom_keywords ?? []) keywords.add(keyword);
    }
    if (rows.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return keywords;
}

function loadBounded(): Promise<Set<string> | null> {
  return Promise.race([
    load(),
    new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), COVERAGE_TIMEOUT_MS)
    ),
  ]).catch(() => null);
}

function loadMemoisedInMemory(): Promise<Set<string> | null> {
  const now = Date.now();
  if (!coverage || now - coverage.at >= COVERAGE_TTL_MS) {
    coverage = {
      at: now,
      promise: loadBounded(),
    };
  }
  return coverage.promise;
}

async function fetchPopulatedKeywordListStrict(): Promise<string[]> {
  const known = await loadBounded();
  if (!known) {
    throw new SymptomCoverageUnavailableError();
  }
  return Array.from(known);
}

const getCachedPopulatedKeywordList = unstable_cache(
  async () => fetchPopulatedKeywordListStrict(),
  ["symptom-populated-keywords-v1"],
  { revalidate: COVERAGE_REVALIDATE_SECONDS, tags: ["symptom-coverage"] }
);

function computeEmptySymptomHubs(known: Set<string>): string[] {
  const empty = SYMPTOM_SLUGS.filter(
    (slug) => !symptomQueryKeywords(slug).some((keyword) => known.has(keyword))
  );
  // Only report the ones that actually exist in the keyword map, so a typo in
  // the metadata cannot silently drop a hub that has content.
  return empty.filter((slug) => symptomMeta[slug]);
}

const getCachedEmptySymptomHubs = unstable_cache(
  async (): Promise<string[]> => {
    const list = await getCachedPopulatedKeywordList();
    return computeEmptySymptomHubs(new Set(list));
  },
  ["symptom-empty-hubs-v1"],
  { revalidate: COVERAGE_REVALIDATE_SECONDS, tags: ["symptom-coverage"] }
);

/** Every `symptom_keywords` value currently used by a published herb. */
export async function getPopulatedSymptomKeywords(): Promise<Set<string> | null> {
  try {
    const list = await getCachedPopulatedKeywordList();
    return new Set(list);
  } catch (error) {
    if (error instanceof SymptomCoverageUnavailableError) {
      return null;
    }
    return loadMemoisedInMemory();
  }
}

/**
 * True when this hub has herbs, or when coverage could not be determined.
 * Only a definite "no published herb carries this keyword" returns false.
 */
export async function isSymptomHubPopulated(slug: string): Promise<boolean> {
  const meta = symptomMeta[slug];
  if (!meta) return false;
  const known = await getPopulatedSymptomKeywords();
  if (!known) return true;
  // A hub is populated when any of the stored keywords it matches exists.
  return symptomQueryKeywords(slug).some((keyword) => known.has(keyword));
}

/** Hub slugs to omit from the sitemap. Empty when coverage failed. */
export async function getEmptySymptomHubs(): Promise<string[]> {
  try {
    return await getCachedEmptySymptomHubs();
  } catch (error) {
    if (error instanceof SymptomCoverageUnavailableError) {
      return [];
    }
    const known = await loadMemoisedInMemory();
    if (!known) return [];
    return computeEmptySymptomHubs(known);
  }
}

/** Test seam: forget the memoised set. */
export function resetSymptomCoverageCache(): void {
  coverage = null;
}
