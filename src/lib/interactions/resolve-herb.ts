import { getAnonClient } from "@/lib/supabase/anonymous";
import { InteractionDataUnavailableError } from "@/lib/interactions/errors";
import { rankHerbMatches } from "@/lib/interactions/rank-herb-match";
import {
  buildHerbNameAnchorFilter,
  buildHerbPreciseNameFilter,
  buildHerbTextOrFilter,
} from "@/lib/search/normalize-query";

export interface HerbCandidate {
  slug: string;
  name: string;
  scientific_name: string;
  frName?: string | null;
}

function mapCandidates(rows: Record<string, unknown>[]): HerbCandidate[] {
  const seen = new Set<string>();
  const candidates: HerbCandidate[] = [];
  for (const row of rows) {
    const slug = String(row.slug ?? "");
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    const rawFr = row.name_fr;
    candidates.push({
      slug,
      name: String(row.name ?? ""),
      scientific_name: String(row.scientific_name ?? ""),
      frName:
        typeof rawFr === "string" && rawFr.trim().length > 0
          ? rawFr.trim()
          : null,
    });
  }
  return candidates;
}

/**
 * Resolve a free-text herb name (English, scientific, or French) to a
 * published herb row without inventing matches.
 *
 * Short-circuits on the precise name/slug/scientific/FR match first (1 DB query
 * for ~95% of real inputs) and only runs the broader anchor/text fallback
 * queries when no precise candidate matches.
 *
 * Throws `InteractionDataUnavailableError` if the database client is missing
 * or any lookup query fails — callers must never misreport a DB failure as
 * "herb not found".
 */
export async function resolveHerb(term: string): Promise<HerbCandidate | null> {
  const supabase = getAnonClient();
  if (!supabase) {
    throw new InteractionDataUnavailableError("Supabase client unavailable");
  }

  const preciseFilter = buildHerbPreciseNameFilter(term, { maxTokens: 5 });
  const anchorFilter = buildHerbNameAnchorFilter(term, { maxTokens: 5 });
  const broadFilter = buildHerbTextOrFilter(term, {
    includeDescription: false,
    maxTokens: 5,
    minTokenLength: 3,
  });
  if (!preciseFilter && !anchorFilter && !broadFilter) return null;

  const columns = "slug,name,scientific_name,name_fr";
  const empty = Promise.resolve({ data: [], error: null });

  if (preciseFilter) {
    let preciseResponse: {
      data: Record<string, unknown>[] | null;
      error: unknown;
    };
    try {
      preciseResponse = await supabase
        .from("herbs_public" as never)
        .select(columns)
        .eq("is_published", true)
        .or(preciseFilter)
        .limit(20);
    } catch (err) {
      throw new InteractionDataUnavailableError(
        err instanceof Error ? err.message : "Herb resolution query failed"
      );
    }
    if (preciseResponse.error) {
      throw new InteractionDataUnavailableError(
        "Herb resolution query returned an error"
      );
    }
    const preciseCandidates = mapCandidates(preciseResponse.data ?? []);
    if (preciseCandidates.length > 0) {
      const winner = rankHerbMatches(preciseCandidates, term);
      if (winner) return winner;
    }
  }

  let anchorResponse: {
    data: Record<string, unknown>[] | null;
    error: unknown;
  };
  let broadResponse: { data: Record<string, unknown>[] | null; error: unknown };
  try {
    [anchorResponse, broadResponse] = await Promise.all([
      anchorFilter
        ? supabase
            .from("herbs_public" as never)
            .select(columns)
            .eq("is_published", true)
            .or(anchorFilter)
            .limit(30)
        : empty,
      broadFilter
        ? supabase
            .from("herbs_public" as never)
            .select(columns)
            .eq("is_published", true)
            .or(broadFilter)
            .limit(30)
        : empty,
    ]);
  } catch (err) {
    throw new InteractionDataUnavailableError(
      err instanceof Error ? err.message : "Herb resolution query failed"
    );
  }

  if (anchorResponse.error || broadResponse.error) {
    throw new InteractionDataUnavailableError(
      "Herb resolution query returned an error"
    );
  }

  const rows = [...(anchorResponse.data ?? []), ...(broadResponse.data ?? [])];
  if (rows.length === 0) return null;

  return rankHerbMatches(mapCandidates(rows), term) ?? null;
}
