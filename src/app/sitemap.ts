import type { MetadataRoute } from "next";

const FR_BASE = "/fr";
import { getAnonClient } from "@/lib/supabase/anonymous";
import { execSync } from "node:child_process";
import { logger } from "@/lib/utils/logger";
import { SYMPTOM_SLUGS } from "@/lib/symptoms/symptom-meta";
import { getEmptySymptomHubs } from "@/lib/symptoms/hub-coverage";
import { POPULAR_COMPARISONS } from "@/app/[locale]/(main)/compare/[slug1]/vs/[slug2]/page";
import { getInteractionPairs } from "@/lib/interactions/pairs";
import { aggregateMedications } from "@/lib/interactions/medications";
import {
  findPairUrlCollisions,
  isKnownUnresolvedPairCollision,
  selectSitemapPairEntries,
} from "@/lib/interactions/pair-url";
import { isIndexableInteractionRecord } from "@/lib/interactions/evidence";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import {
  GSC_PROTECTED_TOXIC_SLUGS,
  isHerbIndexable,
} from "@/lib/seo/indexable";
import { withTimeout } from "@/lib/utils/with-timeout";
import { publishedGuides } from "@/lib/guides/guides";

// Snapshot of last modification time for static pages.
// Using a stable date prevents misleading Google into thinking
// static content changes every hour (sitemap revalidate = 3600). A module-top
// `new Date()` was re-evaluated on every hourly revalidation, bumping
// lastModified each time — Google re-crawled wastefully (M18, audit
// 2026-06-22). This is now a fixed literal; bump it deliberately when static
// page content actually changes.
// Static marketing pages change when the repo changes, not on a fixed date. A
// hard-coded value shipped 2026-06-22 as the lastmod for the homepage, /herbs
// and every hub on every deploy for five months — a sitemap that never updates
// is one Google learns to ignore.
const FALLBACK_STATIC_MODIFIED = new Date("2026-11-22T00:00:00Z");

function staticPageModified(): Date {
  // Self-hosted Docker builds inject commit timestamp via BUILD_GIT_TIMESTAMP.
  const buildTs = process.env.BUILD_GIT_TIMESTAMP;
  if (buildTs) {
    const parsed = new Date(buildTs);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  // Vercel sets this per deployment (unix seconds).
  const fromEnv = process.env.VERCEL_GIT_COMMIT_TIMESTAMP;
  if (fromEnv) {
    const ms = Number(fromEnv) * 1000;
    if (Number.isFinite(ms) && ms > 0) return new Date(ms);
  }
  try {
    // `stdio: ignore` on stderr: a build sandbox without git must not spray
    // "not a git repository" into the build log before falling back.
    const iso = execSync("git log -1 --format=%cI", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    const parsed = new Date(iso);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  } catch {
    // No git in the build sandbox — fall through.
  }
  return FALLBACK_STATIC_MODIFIED;
}

const STATIC_PAGE_MODIFIED = staticPageModified();

// New static & legal/policy pages keep curated timestamps so unrelated code
// deploys do not falsely claim legal terms or static policy pages changed.
const SPONSORSHIP_PAGE_MODIFIED = new Date("2026-10-28T00:00:00Z");
const POLICY_PAGE_MODIFIED = new Date("2026-11-26T00:00:00Z");

/**
 * Rows per herb query. The sitemap only needs identifiers and the generated
 * French name, never the redacted prose columns: selecting those made PostgREST
 * evaluate the sanitising PL/pgSQL functions for every row and time out at its
 * statement limit, dropping whole batches. 500 finishes the library in seven
 * cheap requests.
 */
const HERB_BATCH_SIZE = 500;

type HerbSitemapRow = {
  id: string;
  slug: string;
  updated_at: string | null;
  name_fr: string | null;
};

/**
 * One herb batch, or null when the query failed.
 *
 * `error` must be handled explicitly: PostgREST answers a statement timeout with
 * `{ data: null, error: { code: "57014" } }`, and the previous code only read
 * `data`, so the failure looked exactly like "no more rows".
 */
async function fetchHerbBatch(
  supabase: NonNullable<ReturnType<typeof getAnonClient>>,
  from: number,
  size: number,
  timeoutMs: number
): Promise<HerbSitemapRow[] | null> {
  try {
    const { data, error } = await withTimeout(
      supabase
        .from("herbs_public" as never)
        .select("id, slug, updated_at, name_fr")
        .eq("is_published", true)
        .order("slug", { ascending: true })
        .range(from, from + size - 1),
      "sitemap_herbs_batch",
      timeoutMs
    );
    if (error) {
      logger.error("sitemap_herbs_query_error", {
        error: error.message,
        code: error.code,
        from,
        size,
      });
      return null;
    }
    return (data ?? []) as HerbSitemapRow[];
  } catch (error) {
    logger.error("sitemap_herbs_query_failed", {
      error: error instanceof Error ? error.message : String(error),
      from,
      size,
    });
    return null;
  }
}

/**
 * EN + FR entry for each symptom hub slug.
 *
 * Also used by the degraded path: before these were split out of `staticPages`,
 * a database failure still listed every hub because they were unconditional. If
 * the herb query dies, the caller passes all slugs back in — the sitemap should
 * never shrink itself just because Supabase was unreachable.
 */
function symptomPagesFor(
  slugs: string[],
  baseUrl: string
): MetadataRoute.Sitemap {
  return slugs.flatMap((slug) => [
    {
      url: `${baseUrl}/symptoms/${slug}`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}${FR_BASE}/symptoms/${slug}`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
  ]);
}

/**
 * Attach hreflang alternates to every entry whose other-language twin is also
 * listed.
 *
 * The page already ships <link rel="alternate" hreflang> tags, but the sitemap
 * is the one place Google treats the pairing as authoritative when it plans
 * crawling: an entry that names its twin is read as "this is a translation",
 * not as "another URL with the same body". Only pairs where both URLs are
 * actually listed get alternates — pointing at a URL the sitemap itself
 * withholds would recreate the listing/noindex mismatch this file avoids.
 */
function withLanguageAlternates(
  entries: MetadataRoute.Sitemap,
  baseUrl: string
): MetadataRoute.Sitemap {
  const listed = new Set(entries.map((entry) => entry.url));
  const frPrefix = `${baseUrl}${FR_BASE}`;
  return entries.map((entry) => {
    const isFr = entry.url === frPrefix || entry.url.startsWith(`${frPrefix}/`);
    const suffix = entry.url.slice(frPrefix.length);
    const enUrl = isFr
      ? suffix === ""
        ? baseUrl
        : `${baseUrl}${suffix}`
      : entry.url;
    const frUrl = isFr
      ? entry.url
      : entry.url === baseUrl
        ? frPrefix
        : `${frPrefix}${entry.url.slice(baseUrl.length)}`;
    if (!listed.has(enUrl) || !listed.has(frUrl)) return entry;
    return {
      ...entry,
      alternates: {
        languages: { en: enUrl, fr: frUrl, "x-default": enUrl },
      },
    };
  });
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://herbally.app";

  // Static pages — every English page has a French counterpart at /fr/*.
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}${FR_BASE}`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/herbs`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}${FR_BASE}/herbs`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/symptoms`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}${FR_BASE}/symptoms`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    // Hub for the curated herb-vs-herb comparisons. It was missing entirely while
    // the /compare/a/vs/b pages sat in this sitemap as orphans — a 404 at the
    // parent meant the cluster had no crawl entry point.
    {
      url: `${baseUrl}/compare`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}${FR_BASE}/compare`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/faq`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}${FR_BASE}/faq`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/calculator`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}${FR_BASE}/calculator`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    // Core tools and E-E-A-T policy/contact pages
    {
      url: `${baseUrl}/herbalist`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}${FR_BASE}/herbalist`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/editorial-policy`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}${FR_BASE}/editorial-policy`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/pregnancy`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}${FR_BASE}/pregnancy`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/clinical-review`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}${FR_BASE}/clinical-review`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/trust`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}${FR_BASE}/trust`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/open-data`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}${FR_BASE}/open-data`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/press`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}${FR_BASE}/press`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}${FR_BASE}/contact`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}${FR_BASE}/about`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/donate`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}${FR_BASE}/donate`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/methodology`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}${FR_BASE}/methodology`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/sponsors`,
      lastModified: SPONSORSHIP_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}${FR_BASE}/sponsors`,
      lastModified: SPONSORSHIP_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    // Guides hub: indexable. Individual guides are added below only once they
    // are published — a draft is `noindex`, so listing it here would be a lie.
    {
      url: `${baseUrl}/guides`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}${FR_BASE}/guides`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    ...publishedGuides().flatMap((guide) => [
      {
        url: `${baseUrl}/guides/${guide.slug}`,
        lastModified: new Date(`${guide.updated}T00:00:00Z`),
        changeFrequency: "monthly" as const,
        priority: 0.6,
      },
      {
        url: `${baseUrl}${FR_BASE}/guides/${guide.slug}`,
        lastModified: new Date(`${guide.updated}T00:00:00Z`),
        changeFrequency: "monthly" as const,
        priority: 0.6,
      },
    ]),
    {
      url: `${baseUrl}/herb-drug-interactions`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}${FR_BASE}/herb-drug-interactions`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/medications`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}${FR_BASE}/medications`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/surgery-planner`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}${FR_BASE}/surgery-planner`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/npn-checker`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}${FR_BASE}/npn-checker`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/widgets`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}${FR_BASE}/widgets`,
      lastModified: STATIC_PAGE_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/disclaimer`,
      lastModified: POLICY_PAGE_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}${FR_BASE}/disclaimer`,
      lastModified: POLICY_PAGE_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: POLICY_PAGE_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}${FR_BASE}/privacy`,
      lastModified: POLICY_PAGE_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: POLICY_PAGE_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}${FR_BASE}/terms`,
      lastModified: POLICY_PAGE_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  // One total database budget for the whole route. Next prerenders this file
  // with a 60s ceiling; a slow or unreachable Supabase must degrade to the
  // static list, never run past that ceiling and fail the entire build.
  // `next build` sets NEXT_PHASE, and a one-off build can afford more time
  // than an on-demand ISR revalidation. The runtime budget is deliberately
  // generous: three herb batches plus one pair query take a few seconds on a
  // healthy database, and cutting them off early would cache a sitemap with
  // every herb URL missing for an hour — a silent SEO loss that costs more
  // than a slow response. Computed per invocation, not at module scope, so
  // tests and the build phase see their own value.
  // Overridable at runtime so patience can be raised without a rebuild. The
  // previous 20s ceiling was exhausted by concurrent traffic and cached a
  // sitemap with most herb URLs missing for a full hour.
  const configuredBudgetMs = Number(process.env.SITEMAP_DB_BUDGET_MS);
  const dbBudgetMs =
    process.env.NEXT_PHASE === "phase-production-build"
      ? 40_000
      : Number.isFinite(configuredBudgetMs) && configuredBudgetMs > 0
        ? configuredBudgetMs
        : 35_000;
  const deadline = Date.now() + dbBudgetMs;
  const remainingBudgetMs = () => deadline - Date.now();
  // Degraded paths list every symptom hub: nothing here can tell which hubs are
  // empty, and losing 52 live URLs because a query timed out is worse than
  // listing a thin page. Only the healthy path filters them.
  const degradedPages = () =>
    withLanguageAlternates(
      [...staticPages, ...symptomPagesFor(SYMPTOM_SLUGS, baseUrl)],
      baseUrl
    );
  const budgetExhausted = () => {
    logger.error("sitemap_generation_error", {
      error: `sitemap database budget of ${dbBudgetMs}ms exhausted`,
    });
    return degradedPages();
  };

  try {
    const supabase = getAnonClient();

    if (!supabase) {
      logger.error("sitemap_supabase_not_configured");
      return degradedPages();
    }

    // Fetch all published herbs in batches (Supabase default limit = 1000).
    // FR URLs are only emitted when a French translation actually exists
    // (translations->'fr'). Emitting FR URLs for untranslated herbs creates
    // EN-content-on-FR-URL duplicates — Google then picks the EN URL as
    // canonical and reports "Alternative page with proper canonical tag"
    // (2,155 cases in Search Console, Sep 2026).
    //
    // 2026-11-02: a single batch that hit the database's statement timeout
    // (57014, ~5s under load) made this loop `break` on the first iteration and
    // served a *static-only* sitemap — 478 URLs instead of 5,876 — for the whole
    // hour-long cache window, with a 200 status. Ordering by `name` also forces
    // a full sort on every batch; `slug` is unique and indexed. Both fixed here,
    // plus a retry at a quarter of the batch size before giving up.
    type CandidateHerb = {
      slug: string;
      updatedAt: string | null;
      hasFr: boolean;
    };
    const candidateHerbs: CandidateHerb[] = [];
    // Overlap symptom coverage scan with herb pagination to shave latency.
    const emptyHubsPromise = getEmptySymptomHubs().catch(() => [] as string[]);

    let from = 0;
    let batchSize = HERB_BATCH_SIZE;
    while (true) {
      const herbsRemainingMs = remainingBudgetMs();
      if (herbsRemainingMs <= 0) return budgetExhausted();

      let herbsBatch: Awaited<ReturnType<typeof fetchHerbBatch>> | null = null;
      for (const size of [batchSize, Math.max(50, Math.floor(batchSize / 4))]) {
        const remaining = remainingBudgetMs();
        if (remaining <= 0) break;
        herbsBatch = await fetchHerbBatch(supabase, from, size, remaining);
        if (herbsBatch) {
          batchSize = size;
          break;
        }
        logger.error("sitemap_herbs_batch_retry", { from, size });
      }

      if (!herbsBatch) {
        // Do not pretend the sitemap is complete: keep whatever was collected
        // and let the pair/static pages through, but record the loss loudly.
        logger.error("sitemap_herbs_incomplete", {
          from,
          collected: candidateHerbs.length,
        });
        break;
      }

      if (herbsBatch.length === 0) break;

      for (const herb of herbsBatch) {
        const hasFr =
          typeof herb.name_fr === "string" && herb.name_fr.trim().length > 0;
        candidateHerbs.push({
          slug: herb.slug,
          updatedAt: herb.updated_at,
          hasFr,
        });
      }

      if (herbsBatch.length < batchSize) break;
      from += batchSize;
    }

    // Symptom hubs — every slug the route serves (SYMPTOM_SLUGS), but only
    // the ones with matching published herbs. If the herb query failed
    // outright, fail open and list them all: dropping real URLs from the
    // sitemap is worse than listing a thin one.
    // One shared column read (memoised in hub-coverage), not a per-row scan of
    // the herb batches: selecting `symptom_keywords` alongside 2,700 rows made
    // this query time out at 40s during the build.
    const emptyHubs = await emptyHubsPromise;
    if (emptyHubs.length > 0) {
      // warn, not error: an empty hub is a content gap, not a runtime failure,
      // and this runs on every hourly revalidation.
      logger.warn("sitemap_symptom_hubs_empty", { omitted: emptyHubs });
    }
    const symptomSlugs = SYMPTOM_SLUGS.filter(
      (slug) => !emptyHubs.includes(slug)
    );
    const symptomPages = symptomPagesFor(symptomSlugs, baseUrl);

    // Compare pages — pairs come from the SAME source of truth as the
    // compare route's generateStaticParams (POPULAR_COMPARISONS). Both locales.
    const comparePages: MetadataRoute.Sitemap = POPULAR_COMPARISONS.flatMap(
      ({ slug1, slug2 }) => [
        {
          url: `${baseUrl}/compare/${slug1}/vs/${slug2}`,
          lastModified: STATIC_PAGE_MODIFIED,
          changeFrequency: "monthly" as const,
          priority: 0.6,
        },
        {
          url: `${baseUrl}${FR_BASE}/compare/${slug1}/vs/${slug2}`,
          lastModified: STATIC_PAGE_MODIFIED,
          changeFrequency: "monthly" as const,
          priority: 0.6,
        },
      ]
    );

    // NOTE: /herbs?category=* and /herbs?page=* / ?q=* faceted/search URLs are
    // intentionally NOT in the sitemap. They canonicalize to /herbs (see
    // buildPageMetadata path="/herbs"), so listing them here only creates
    // "Alternative page with proper canonical tag" exclusions in Search
    // Console. Let Google discover facets via internal links, not the sitemap.

    // Herb↔drug pair pages — every curated interaction gets an indexable
    // permalink. FR URLs only when the row actually has a French translation
    // (same gating rule as herbs: EN-content-on-FR-URL duplicates get
    // canonicalized away by Google).
    const pairsRemainingMs = remainingBudgetMs();
    if (pairsRemainingMs <= 0) return budgetExhausted();

    const interactionPairs = await withTimeout(
      getInteractionPairs(),
      "sitemap_interaction_pairs",
      pairsRemainingMs
    );
    const pairCollisions = findPairUrlCollisions(interactionPairs);
    if (pairCollisions.length > 0) {
      logger.warn("sitemap_interaction_pair_collisions", {
        count: pairCollisions.length,
        paths: pairCollisions.map((c) => c.path),
      });
    }

    const herbPages: MetadataRoute.Sitemap = [];
    for (const herb of candidateHerbs) {
      if (!isHerbIndexable(herb.slug)) continue;
      const lastModified = herb.updatedAt
        ? new Date(herb.updatedAt)
        : STATIC_PAGE_MODIFIED;
      herbPages.push({
        url: `${baseUrl}/herbs/${herb.slug}`,
        lastModified,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      });
      if (herb.hasFr) {
        herbPages.push({
          url: `${baseUrl}${FR_BASE}/herbs/${herb.slug}`,
          lastModified,
          changeFrequency: "weekly" as const,
          priority: 0.7,
        });
      }
    }

    const indexablePairs = interactionPairs.filter((p) =>
      isIndexableInteractionRecord({
        publicationStatus: p.publicationStatus,
        description: p.description,
        source: p.source,
        sourceUrl: p.sourceUrl,
        hasUnresolvedCollision: isKnownUnresolvedPairCollision(
          p.herbSlug,
          p.drugSlug
        ),
      })
    );
    const pairEntries = selectSitemapPairEntries(interactionPairs);
    const pairPages: MetadataRoute.Sitemap = pairEntries.flatMap((info) => {
      const lastModified = info.updatedAt
        ? new Date(info.updatedAt)
        : STATIC_PAGE_MODIFIED;
      const entries: MetadataRoute.Sitemap = [
        {
          url: `${baseUrl}${info.path}`,
          lastModified,
          changeFrequency: "monthly" as const,
          priority: 0.8,
        },
      ];
      if (info.hasFr) {
        entries.push({
          url: `${baseUrl}${FR_BASE}${info.path}`,
          lastModified,
          changeFrequency: "monthly" as const,
          priority: 0.8,
        });
      }
      return entries;
    });

    const medicationPages: MetadataRoute.Sitemap = Array.from(
      aggregateMedications(indexablePairs).values()
    ).flatMap((med) => {
      const lastModified = med.updatedAt
        ? new Date(med.updatedAt)
        : STATIC_PAGE_MODIFIED;
      const entries: MetadataRoute.Sitemap = [
        {
          url: `${baseUrl}/medications/${med.drugSlug}`,
          lastModified,
          changeFrequency: "monthly" as const,
          priority: 0.8,
        },
      ];
      if (med.hasFr) {
        entries.push({
          url: `${baseUrl}${FR_BASE}/medications/${med.drugSlug}`,
          lastModified,
          changeFrequency: "monthly" as const,
          priority: 0.8,
        });
      }
      return entries;
    });

    const interactionHerbMap = new Map<
      string,
      { hasFr: boolean; updatedAt: string | null }
    >();
    for (const pair of indexablePairs) {
      if (
        isDangerousHerb(pair.herbSlug) &&
        !GSC_PROTECTED_TOXIC_SLUGS.has(pair.herbSlug)
      ) {
        continue;
      }
      const prev = interactionHerbMap.get(pair.herbSlug);
      const updated =
        pair.updatedAt && (!prev?.updatedAt || pair.updatedAt > prev.updatedAt)
          ? pair.updatedAt
          : (prev?.updatedAt ?? null);
      interactionHerbMap.set(pair.herbSlug, {
        hasFr: (prev?.hasFr ?? false) || pair.hasFr,
        updatedAt: updated,
      });
    }
    const herbInteractionHubPages: MetadataRoute.Sitemap = Array.from(
      interactionHerbMap.entries()
    ).flatMap(([slug, info]) => {
      const lastModified = info.updatedAt
        ? new Date(info.updatedAt)
        : STATIC_PAGE_MODIFIED;
      const entries: MetadataRoute.Sitemap = [
        {
          url: `${baseUrl}/interactions/${slug}`,
          lastModified,
          changeFrequency: "monthly" as const,
          priority: 0.75,
        },
      ];
      if (info.hasFr) {
        entries.push({
          url: `${baseUrl}${FR_BASE}/interactions/${slug}`,
          lastModified,
          changeFrequency: "monthly" as const,
          priority: 0.75,
        });
      }
      return entries;
    });

    return withLanguageAlternates(
      [
        ...staticPages,
        ...symptomPages,
        ...comparePages,
        ...pairPages,
        ...medicationPages,
        ...herbInteractionHubPages,
        ...herbPages,
      ],
      baseUrl
    );
  } catch (error) {
    logger.error("sitemap_generation_error", {
      error: error instanceof Error ? error.message : String(error),
    });
    return degradedPages();
  }
}

// Revalidate every 6 hours (/api/revalidate-herb also invalidates /sitemap.xml on edits)
export const revalidate = 21600;
