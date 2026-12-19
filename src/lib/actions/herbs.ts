"use server";

import { unstable_cache } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAnonClient } from "@/lib/supabase/anonymous";
import { DIRECTORY_CARD_SELECT } from "@/lib/data/herbs-directory";
import { logger } from "@/lib/utils/logger";
import { getLocaleFromRequest } from "@/lib/i18n/server-locale";
import {
  localizeHerb,
  localizeInteraction,
  localizeCategoryName,
  redactPublicHerbFields,
} from "@/lib/utils/localize-herb";
import { expandQueryToKeywords } from "@/lib/data/synonym-map";
import { DANGEROUS_HERB_SLUGS } from "@/lib/data/dangerous-herb-slugs";
import { PUBLIC_HERB_COLUMNS } from "@/lib/herbs/public-columns";
import { sanitizeFilterValue } from "@/lib/utils/ilike";
import { buildHerbTextOrFilter } from "@/lib/search/normalize-query";
import { rankHerbSearchResults } from "@/lib/search/herb-search-union";
import type {
  ActionResponse,
  Herb,
  HerbWithCategory,
  HerbWithInteractions,
  HerbCategory,
} from "@/lib/types";

/**
 * Resolve the locale for a data read.
 *
 * Callers rendering a page pass the locale explicitly (read from the
 * `[locale]` root param). Server actions invoked from Client Components
 * cannot read root params, so they fall back to the `x-locale` header that
 * the proxy sets from the URL.
 */
async function resolveLocale(locale?: string): Promise<string> {
  return locale ?? getLocaleFromRequest();
}

const ITEMS_PER_PAGE = 20;
const MAX_QUERY_LENGTH = 200;

/** True while Next prerenders the route table at build time. */
const IS_PRODUCTION_BUILD = process.env.NEXT_PHASE === "phase-production-build";

/**
 * How many times a build-time herb lookup may retry a database failure.
 * Runtime lookups only retry transient timeout/connection errors with bounded backoff.
 */
const BUILD_LOOKUP_ATTEMPTS = 3;

const TRANSIENT_DB_ERROR_RE =
  /timeout|canceling statement|connection|reset|econnreset|fetch failed|abort/i;

const RUNTIME_RETRY_DELAYS_MS = [250, 600] as const;

export async function getHerbs(
  params: {
    query?: string;
    category?: string;
    pregnancySafe?: boolean;
    pregnancy?: "avoid" | "caution" | "verified";
    nursingSafe?: boolean;
    evidence?: "clinical";
    review?:
      | "source_checked"
      | "clinically_reviewed"
      | "needs_review"
      | "ai_generated";
    page?: number;
    sort?: "name" | "evidence";
  },
  locale?: string
): Promise<ActionResponse<{ herbs: HerbWithCategory[]; total: number }>> {
  try {
    const supabase = getAnonClient() ?? (await createClient());
    // Clamp defensively: a negative/NaN page produces a negative PostgREST
    // range (from=-40), which errors and surfaces as "no results, no pages".
    const rawPage = params.page ?? 1;
    const page =
      Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const from = (page - 1) * ITEMS_PER_PAGE;
    const to = from + ITEMS_PER_PAGE - 1;

    // `estimated` avoids a full COUNT(*) on every paginated request. The list
    // page only needs a page count, and exact counts were a measurable share of
    // DB time on the Nano instance.
    let query = supabase
      .from("herbs_public" as never)
      .select(DIRECTORY_CARD_SELECT, {
        count: "estimated",
      })
      .eq("is_published", true)
      .range(from, to);

    // Search path (union): keyword matches and name/description matches are
    // combined, de-duplicated, and ranked with exact name matches first
    // (see src/lib/search/herb-search-union.ts). Previously this was
    // keyword-first: any keyword match hid the name fallback entirely, so
    // an exact herb name could vanish from the list. Pagination is applied
    // to the ranked id list, so an exact match is always on page 1.
    const trimmedQuery = params.query?.trim().slice(0, MAX_QUERY_LENGTH);
    if (trimmedQuery) {
      // Resolve the category first so both match queries honour it, the
      // same way the main query below does.
      let categoryId: string | null = null;
      if (params.category) {
        const { data: cat } = await supabase
          .from("herb_categories")
          .select("id")
          .eq("slug", params.category)
          .single();
        if (cat) categoryId = cat.id;
      }
      const buildMatchQuery = (select: string) => {
        let qb = supabase
          .from("herbs_public" as never)
          .select(select)
          .eq("is_published", true);
        if (categoryId) qb = qb.eq("category_id", categoryId);
        if (params.pregnancySafe) qb = qb.eq("pregnancy_safe", true);
        if (params.nursingSafe) qb = qb.eq("nursing_safe", true);
        if (params.evidence === "clinical") {
          qb = qb.in("evidence_level", ["A", "B", "C"]);
        }
        if (params.review === "source_checked") {
          qb = qb.in("provenance->>verification_status", [
            "verified",
            "single_source",
          ]);
        } else if (params.review === "clinically_reviewed") {
          qb = qb
            .eq("provenance->>review_status", "human_reviewed")
            .eq("provenance->>review_role", "clinical");
        } else if (params.review === "needs_review") {
          qb = qb.eq("provenance->>review_status", "needs_re_review");
        } else if (params.review === "ai_generated") {
          qb = qb.eq("provenance->>review_status", "ai_generated");
        }
        return qb;
      };
      const expandedKeywords = expandQueryToKeywords(trimmedQuery);
      const keywordQuery = buildMatchQuery("id, name, evidence_level, name_fr")
        .overlaps("symptom_keywords", expandedKeywords)
        .limit(500);
      const nameConditions = buildHerbTextOrFilter(trimmedQuery, {
        includeDescription: false,
      });
      const nameQuery = nameConditions
        ? buildMatchQuery("id, name, name_fr").or(nameConditions).limit(500)
        : Promise.resolve({ data: [], error: null });
      const [keywordRes, nameRes] = await Promise.all([
        keywordQuery,
        nameQuery,
      ]);
      if (keywordRes.error && nameRes.error) {
        logger.error("herbs_get_herbs_search_failed", {
          error: keywordRes.error.message,
        });
        return {
          success: false,
          error: "Failed to fetch herbs",
        };
      }
      if (keywordRes.error) {
        logger.error("herbs_get_herbs_keyword_failed", {
          error: keywordRes.error.message,
        });
      }
      if (nameRes.error) {
        logger.error("herbs_get_herbs_name_failed", {
          error: nameRes.error.message,
        });
      }
      // Supabase string selects type `data` as GenericStringError, so cast
      // the rows to their known shapes before mapping (the queries above
      // select exactly these columns).
      const keywordRows =
        (keywordRes.data as Array<{
          id: string;
          name: string;
          evidence_level: string | null;
          name_fr?: string | null;
          translations?: unknown;
        }> | null) || [];
      const nameRows =
        (nameRes.data as Array<{
          id: string;
          name: string;
          name_fr?: string | null;
          translations?: unknown;
        }> | null) || [];
      const rankedIds = rankHerbSearchResults({
        query: trimmedQuery,
        keywordMatches: keywordRows.map((h) => ({
          id: h.id,
          name: h.name,
          evidence_level: h.evidence_level,
          name_fr: h.name_fr,
          translations: h.translations,
        })),
        nameMatches: nameRows.map((h) => ({
          id: h.id,
          name: h.name,
          name_fr: h.name_fr,
          translations: h.translations,
        })),
        sort: params.sort === "evidence" ? "evidence" : "name",
      });
      const pageIds = rankedIds.slice(from, to + 1);
      let pageRows: Array<Record<string, unknown>> = [];
      if (pageIds.length > 0) {
        const { data, error } = await supabase
          .from("herbs_public" as never)
          .select(DIRECTORY_CARD_SELECT)
          .eq("is_published", true)
          .in("id", pageIds);
        if (error) {
          logger.error("herbs_get_herbs_failed", {
            error:
              error instanceof Error ? error.message : JSON.stringify(error),
          });
          return { success: false, error: "Failed to fetch herbs" };
        }
        const rows =
          (data as Array<Record<string, unknown> & { id: string }> | null) ||
          [];
        const byId = new Map(rows.map((h) => [h.id, h]));
        pageRows = pageIds
          .map((id) => byId.get(id))
          .filter((h): h is Record<string, unknown> & { id: string } =>
            Boolean(h)
          );
      }
      const resolvedLocale = await resolveLocale(locale);
      const localizedHerbs = pageRows.map((h) =>
        redactPublicHerbFields(
          localizeHerb(h as HerbWithCategory, resolvedLocale)
        )
      );
      return {
        success: true,
        data: {
          herbs: localizedHerbs as HerbWithCategory[],
          total: rankedIds.length,
        },
      };
    }

    // When keyword matches are found we order by evidence level (A→B→C→D→trad)
    // instead of name, so the strongest-evidence herbs surface first. The flag
    // is applied AFTER filters below (Supabase accumulates all modifiers into
    // one query, so call order doesn't affect the final SQL).
    let orderByEvidence = false;

    if (params.category) {
      const { data: cat } = await supabase
        .from("herb_categories")
        .select("id")
        .eq("slug", params.category)
        .single();
      if (cat) {
        query = query.eq("category_id", cat.id);
      }
    }

    if (params.pregnancySafe) {
      query = query.eq("pregnancy_safe", true);
    }

    if (params.pregnancy === "avoid") {
      query = query.eq("pregnancy_safe", false);
    } else if (params.pregnancy === "caution") {
      query = query.is("pregnancy_safe", null);
    } else if (params.pregnancy === "verified") {
      query = query
        .eq("pregnancy_safe", true)
        .eq("provenance->>review_status", "human_reviewed");
    }

    if (params.nursingSafe) {
      query = query.eq("nursing_safe", true);
    }

    if (params.evidence === "clinical") {
      query = query.in("evidence_level", ["A", "B", "C"]);
    }

    if (params.review === "source_checked") {
      query = query.in("provenance->>verification_status", [
        "verified",
        "single_source",
      ]);
    } else if (params.review === "clinically_reviewed") {
      query = query
        .eq("provenance->>review_status", "human_reviewed")
        .eq("provenance->>review_role", "clinical");
    } else if (params.review === "needs_review") {
      query = query.eq("provenance->>review_status", "needs_re_review");
    } else if (params.review === "ai_generated") {
      query = query.eq("provenance->>review_status", "ai_generated");
    }

    // Explicit sort (Phase 3) overrides the implicit keyword behaviour:
    // "evidence" always orders strongest-evidence first, "name" always
    // orders A-Z even when the query matched symptom keywords.
    if (params.sort === "evidence") orderByEvidence = true;
    if (params.sort === "name") orderByEvidence = false;

    // Apply ordering now that all filters are known. evidence_level asc gives
    // A,B,C,D,trad (uppercase before lowercase) — the desired evidence rank.
    query = query.order(orderByEvidence ? "evidence_level" : "name", {
      ascending: true,
    });

    const { data, count, error } = await query;

    if (error) {
      // Bots/stale bookmarks requesting past the end of the result set trigger
      // PostgREST PGRST103 ("Requested range not satisfiable"); HerbsPage
      // redirects those cleanly to page 1 without logging a false error.
      if ((error as { code?: string }).code === "PGRST103") {
        return {
          success: false,
          error: error.message || "Requested range not satisfiable",
        };
      }
      logger.error("herbs_get_herbs_failed", {
        error: error instanceof Error ? error.message : JSON.stringify(error),
      });
      return { success: false, error: "Failed to fetch herbs" };
    }

    const resolvedLocale = await resolveLocale(locale);
    const localizedHerbs = (data || []).map((h) =>
      redactPublicHerbFields(
        localizeHerb(h as HerbWithCategory, resolvedLocale)
      )
    );
    return {
      success: true,
      data: {
        herbs: localizedHerbs as HerbWithCategory[],
        total: count || 0,
      },
    };
  } catch (error) {
    logger.error("herbs.getHerbs_failed", { error: String(error) });
    return { success: false, error: "Failed to fetch herbs" };
  }
}

export async function getHerbBySlug(
  slug: string,
  opts?: { locale?: string; skipCookies?: boolean }
): Promise<ActionResponse<HerbWithInteractions>> {
  try {
    const supabase = opts?.skipCookies ? getAnonClient() : await createClient();

    if (!supabase) {
      return {
        success: false,
        error: "Supabase client not configured",
        reason: "unavailable",
      };
    }

    // At build time a single slow minute on the database used to fail the
    // whole deploy. At runtime only transient timeout/connection failures retry
    // with bounded backoff ([250, 600] ms); non-transient errors fail fast.
    const maxAttempts = IS_PRODUCTION_BUILD
      ? BUILD_LOOKUP_ATTEMPTS
      : 1 + RUNTIME_RETRY_DELAYS_MS.length;

    for (let attempt = 1; ; attempt++) {
      let data: unknown = null;
      let error: { code?: string; message?: string } | null = null;
      try {
        const res = await supabase
          .from("herbs_public" as never)
          .select(
            `${PUBLIC_HERB_COLUMNS}, herb_categories(*), drug_interactions(*)`
          )
          .eq("slug", slug)
          .eq("is_published", true)
          .single();
        data = res.data;
        error = res.error;
      } catch (attemptErr) {
        const errMsg =
          attemptErr instanceof Error ? attemptErr.message : String(attemptErr);
        const canRetryCaught =
          attempt < maxAttempts &&
          (IS_PRODUCTION_BUILD || TRANSIENT_DB_ERROR_RE.test(errMsg));
        if (canRetryCaught) {
          logger.warn("herbs_get_herb_by_slug_retry", {
            slug,
            attempt,
            error: errMsg,
          });
          const delayMs = IS_PRODUCTION_BUILD
            ? 1_000 * attempt
            : RUNTIME_RETRY_DELAYS_MS[attempt - 1];
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          continue;
        }
        throw attemptErr;
      }

      if (error) {
        // PGRST116 (0 rows) means the slug simply doesn't exist (or isn't
        // published). That's an expected "not found" -> the caller renders a
        // 404 via notFound(). Only log genuine server/DB errors, not misses,
        // so build-time prerendering of a stale slug doesn't spam error logs.
        const code = error.code;
        const msg = error.message ?? "";
        const isNotFound =
          code === "PGRST116" || /0 rows|contains 0 rows/i.test(msg);

        const canRetryError =
          !isNotFound &&
          attempt < maxAttempts &&
          (IS_PRODUCTION_BUILD || TRANSIENT_DB_ERROR_RE.test(msg));

        if (canRetryError) {
          logger.warn("herbs_get_herb_by_slug_retry", {
            slug,
            attempt,
            error: msg,
          });
          const delayMs = IS_PRODUCTION_BUILD
            ? 1_000 * attempt
            : RUNTIME_RETRY_DELAYS_MS[attempt - 1];
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          continue;
        }

        if (!isNotFound) {
          logger.error("herbs_get_herb_by_slug_failed", {
            error:
              error instanceof Error ? error.message : JSON.stringify(error),
          });
        }
        return {
          success: false,
          error: isNotFound ? "Herb not found" : "Failed to fetch herb",
          reason: isNotFound ? "not_found" : "unavailable",
        };
      }

      const locale =
        opts?.locale ?? (opts?.skipCookies ? "en" : await resolveLocale());
      const herb = redactPublicHerbFields(
        localizeHerb(data as HerbWithInteractions, locale)
      );
      const interactions = (herb.drug_interactions || []).map((ix) =>
        localizeInteraction(ix, locale)
      );
      return {
        success: true,
        data: {
          ...herb,
          drug_interactions: interactions,
        } as HerbWithInteractions,
      };
    }
  } catch (error) {
    logger.error("herbs.getHerbBySlug_failed", { error: String(error) });
    return {
      success: false,
      error: "Failed to fetch herb",
      reason: "unavailable",
    };
  }
}

export async function getHerbCategories(locale?: string) {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("herb_categories")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) {
      logger.error("herbs_get_categories_failed", {
        error: error instanceof Error ? error.message : JSON.stringify(error),
      });
      return { success: false, error: "Failed to fetch categories" };
    }

    const resolvedLocale = await resolveLocale(locale);
    const localized = (data || []).map((cat) => ({
      ...cat,
      name: localizeCategoryName(
        cat as HerbCategory & { name_fr?: string | null },
        resolvedLocale
      ),
    }));
    return { success: true, data: localized };
  } catch (error) {
    logger.error("herbs.getHerbCategories_failed", { error: String(error) });
    return { success: false, error: "Failed to fetch categories" };
  }
}

/**
 * Deterministic "herb of the day" — picks a stable herb for the current UTC
 * date so every visitor sees the same pick on a given day and it rotates daily.
 * Index = day-of-year modulo the published-herb count, fetched at a fixed
 * `.order("name")` offset so the index is stable. Replaces the old client-side
 * localStorage approach where the banner was never populated and never showed.
 */
async function fetchDailyHerbForDate(
  utcDateKey: string,
  resolvedLocale: string
): Promise<ActionResponse<{ slug: string; name: string; benefit: string }>> {
  const supabase = getAnonClient() ?? (await createClient());
  const blockedSlugsList = `(${Array.from(DANGEROUS_HERB_SLUGS)
    .map((s) => `"${s}"`)
    .join(",")})`;

  const { count, error: countError } = await supabase
    .from("herbs_public" as never)
    .select("id", { count: "exact", head: true })
    .eq("is_published", true)
    .not("slug", "in", blockedSlugsList);

  if (countError) {
    logger.error("herbs_get_daily_herb_count_failed", {
      error:
        countError instanceof Error
          ? countError.message
          : JSON.stringify(countError),
    });
    throw new Error("Failed to count daily herbs");
  }

  if (!count || count === 0) {
    throw new Error("No herbs available");
  }

  const parsedDate = new Date(`${utcDateKey}T00:00:00Z`);
  const startOfYear = Date.UTC(parsedDate.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor(
    (Date.UTC(
      parsedDate.getUTCFullYear(),
      parsedDate.getUTCMonth(),
      parsedDate.getUTCDate()
    ) -
      startOfYear) /
      86_400_000
  );
  const index = dayOfYear % count;

  const dailySelect =
    resolvedLocale === "fr"
      ? "slug, name, description, traditional_uses, translations"
      : "slug, name, description, traditional_uses";
  const { data, error } = await supabase
    .from("herbs_public" as never)
    .select(dailySelect)
    .eq("is_published", true)
    .not("slug", "in", blockedSlugsList)
    .order("name", { ascending: true })
    .range(index, index)
    .limit(1)
    .maybeSingle();

  if (error || !data) {
    logger.error("herbs_get_daily_herb_failed", {
      error: error instanceof Error ? error.message : JSON.stringify(error),
    });
    throw new Error("Failed to fetch daily herb");
  }

  const localized = localizeHerb(data as Herb, resolvedLocale);
  const uses = localized.traditional_uses ?? [];
  const benefit =
    uses[0] ||
    (localized.description
      ? localized.description
          .replace(/([.!?])\s/g, "$1\u0000")
          .split("\u0000")[0]
      : localized.name);

  return {
    success: true,
    data: {
      slug: localized.slug,
      name: localized.name,
      benefit: benefit.slice(0, 120),
    },
  };
}

const getCachedDailyHerb = unstable_cache(
  async (utcDateKey: string, resolvedLocale: string) =>
    fetchDailyHerbForDate(utcDateKey, resolvedLocale),
  ["daily-herb-v3"],
  { revalidate: 86400, tags: ["daily-herb", "herbs-directory"] }
);

export async function getDailyHerb(
  locale?: string
): Promise<ActionResponse<{ slug: string; name: string; benefit: string }>> {
  try {
    const resolvedLocale = locale ?? "en";
    const utcDateKey = new Date().toISOString().slice(0, 10);
    try {
      return await getCachedDailyHerb(utcDateKey, resolvedLocale);
    } catch {
      return await fetchDailyHerbForDate(utcDateKey, resolvedLocale);
    }
  } catch (error) {
    logger.error("herbs.getDailyHerb_failed", { error: String(error) });
    return { success: false, error: "Failed to fetch daily herb" };
  }
}

/**
 * Get herb counts for multiple symptoms in a single batched query.
 * Avoids N+1 by combining all symptom searches into one ILIKE query.
 */
export async function getSymptomCounts(
  symptoms: string[]
): Promise<ActionResponse<Record<string, number>>> {
  try {
    const supabase = await createClient();
    const counts: Record<string, number> = {};

    // L7 (audit 2026-06-22): bound the input so a caller can't force a huge
    // OR filter or unbounded string values. Cap the symptom count and each
    // term's length; use sanitizeFilterValue so filter delimiters in a term
    // can't inject an arbitrary `.or()` clause.
    const MAX_SYMPTOMS = 40;
    const MAX_SYMPTOM_LEN = 80;
    const bounded = symptoms
      .filter((s) => typeof s === "string" && s.trim().length > 0)
      .map((s) => s.trim().slice(0, MAX_SYMPTOM_LEN))
      .slice(0, MAX_SYMPTOMS);

    if (bounded.length === 0) {
      return { success: true, data: {} };
    }

    // Build a single OR condition for all symptoms, skipping terms that sanitize empty
    const conditionParts = bounded
      .map((s) => sanitizeFilterValue(s))
      .filter((safe) => safe.length > 0)
      .map((safe) => `name.ilike.%${safe}%,description.ilike.%${safe}%`);

    if (conditionParts.length === 0) {
      return { success: true, data: {} };
    }
    const conditions = conditionParts.join(",");

    const { data, error } = await supabase
      .from("herbs_public" as never)
      .select("name, description")
      .eq("is_published", true)
      .or(conditions)
      .limit(1000);

    if (error) {
      logger.error("herbs_get_symptom_counts_failed", {
        error: error instanceof Error ? error.message : JSON.stringify(error),
      });
      return { success: false, error: "Failed to fetch symptom counts" };
    }

    // Count matches per symptom from the single result set
    const rows =
      (data as Array<{
        name: string | null;
        description: string | null;
      }> | null) ?? [];
    for (const symptom of bounded) {
      const lower = symptom.toLowerCase();
      counts[symptom] = rows.filter(
        (h) =>
          h.name?.toLowerCase().includes(lower) ||
          h.description?.toLowerCase().includes(lower)
      ).length;
    }

    return { success: true, data: counts };
  } catch (error) {
    logger.error("herbs.getSymptomCounts_failed", { error: String(error) });
    return { success: false, error: "Failed to fetch symptom counts" };
  }
}

export async function searchHerbs(
  term: string
): Promise<ActionResponse<Herb[]>> {
  try {
    const supabase = await createClient();
    const safeTerm = term.trim().slice(0, MAX_QUERY_LENGTH);

    const expandedKeywords = expandQueryToKeywords(safeTerm);
    const { data: keywordResults } = await supabase
      .from("herbs_public" as never)
      .select("id, name, slug, scientific_name, evidence_level, translations")
      .eq("is_published", true)
      .overlaps("symptom_keywords", expandedKeywords)
      .limit(10);

    const locale = await resolveLocale();
    if (keywordResults && keywordResults.length > 0) {
      const evidenceOrder: Record<string, number> = {
        A: 0,
        B: 1,
        C: 2,
        D: 3,
        trad: 4,
      };
      const sorted = keywordResults.sort(
        (
          a: { evidence_level: string | null },
          b: { evidence_level: string | null }
        ) => {
          const ea = evidenceOrder[a.evidence_level || "C"] ?? 2;
          const eb = evidenceOrder[b.evidence_level || "C"] ?? 2;
          return ea - eb;
        }
      );
      // Localize keyword hits too — previously this branch returned raw rows
      // and skipped localizeHerb, so FR users saw English names in results.
      return {
        success: true,
        data: sorted.map((h) => localizeHerb(h as Herb, locale)) as Herb[],
      };
    }

    const textOrFilter = buildHerbTextOrFilter(safeTerm);
    if (!textOrFilter) {
      return { success: true, data: [] };
    }

    const { data, error } = await supabase
      .from("herbs_public" as never)
      .select("id, name, slug, scientific_name, translations")
      .eq("is_published", true)
      .or(textOrFilter)
      .limit(10);

    if (error) {
      logger.error("herbs_search_failed", {
        error: error instanceof Error ? error.message : JSON.stringify(error),
      });
      return { success: false, error: "Failed to search herbs" };
    }

    return {
      success: true,
      data: (data || []).map((h) => localizeHerb(h as Herb, locale)) as Herb[],
    };
  } catch (error) {
    logger.error("herbs.searchHerbs_failed", { error: String(error) });
    return { success: false, error: "Failed to search herbs" };
  }
}
