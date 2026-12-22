import { buildPageMetadata } from "@/lib/i18n/metadata";
import { Suspense } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Badge } from "@/components/ui/badge";
import { HerbCard } from "@/components/herbs/herb-card";
import { HerbPagination } from "@/components/herbs/herb-pagination";
import {
  buildHerbListUrl,
  type HerbPregnancyFilter,
  type HerbReviewFilter,
} from "@/lib/search/herb-list-url";
import { SmartSearch } from "@/components/herbs/smart-search";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { EmptyState } from "@/components/shared/empty-state";
import { DailyHerbBanner } from "@/components/herbs/daily-herb-banner";
import { ChipLegend } from "@/components/herbs/chip-legend";
import { RecentlyViewed } from "@/components/herbs/recently-viewed";
import { JsonLd } from "@/components/seo/json-ld";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { getHerbs } from "@/lib/actions/herbs";
import { getCachedPublishedHerbCount } from "@/lib/data/herb-count";
import {
  compactHerbForDirectory,
  getCachedDefaultHerbsPage,
  getCachedFilteredHerbsPage,
  getCachedHerbCategories,
  MAX_CACHED_DIRECTORY_PAGE,
} from "@/lib/data/herbs-directory";
import type { Metadata } from "next";
import { siteUrl } from "@/lib/seo/site-url";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { HerbsMessagesProvider } from "@/components/i18n/herbs-messages-provider";
import { BotanicalSpecimenStage } from "@/components/graphics/botanical-specimen-stage";
import { redirect } from "next/navigation";

export const generateMetadata = async ({
  searchParams,
}: {
  searchParams?: Promise<{
    q?: string;
    category?: string;
    page?: string;
    sort?: string;
    evidence?: string;
    review?: string;
    pregnancy?: string;
  }>;
}): Promise<Metadata> => {
  const base = await buildPageMetadata({
    titleKey: "herbsDatabase",
    descKey: "herbsDatabaseDesc",
    path: "/herbs",
  });
  // Filtered and searched views are the same page with different results. Google
  // reported 6 of them as soft 404s (empty result sets) and crawled the templated
  // ?q={search_term_string} URL from our own structured data. They stay usable and
  // crawlable, but they are not pages of their own.
  const params = (await searchParams) ?? {};
  const filtered = Boolean(
    params.q ||
    params.category ||
    params.sort ||
    params.evidence ||
    params.review ||
    params.pregnancy ||
    params.page
  );
  if (!filtered) return base;
  return {
    ...base,
    // Keep `base`'s canonical and hreflang. buildPageMetadata already resolved
    // them for the current locale. The old override hardcoded
    // `${siteUrl()}/herbs`, so a French filtered listing claimed the *English*
    // page as its canonical and dropped its entire languages block — a
    // cross-locale signal, not merely a duplicate.
    robots: { index: false, follow: true },
  };
};

export default async function HerbsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    page?: string;
    sort?: string;
    evidence?: string;
    review?: string;
    pregnancy?: string;
  }>;
}) {
  const params = await searchParams;
  const query = params.q || "";
  const category = params.category || "";
  const evidence = params.evidence === "clinical" ? "clinical" : undefined;
  const VALID_REVIEWS: ReadonlyArray<HerbReviewFilter> = [
    "source_checked",
    "clinically_reviewed",
    "needs_review",
    "ai_generated",
  ];
  const VALID_PREGNANCY: ReadonlyArray<HerbPregnancyFilter> = [
    "avoid",
    "caution",
    "verified",
  ];
  const review: HerbReviewFilter | undefined = VALID_REVIEWS.includes(
    params.review as HerbReviewFilter
  )
    ? (params.review as HerbReviewFilter)
    : undefined;
  const pregnancy: HerbPregnancyFilter | undefined = VALID_PREGNANCY.includes(
    params.pregnancy as HerbPregnancyFilter
  )
    ? (params.pregnancy as HerbPregnancyFilter)
    : undefined;
  // Sort: only "evidence" is a non-default value. Anything else (including
  // an explicit ?sort=name, which the canonical URL drops) redirects below.
  const sort = params.sort === "evidence" ? "evidence" : "name";
  // Sanitize ?page=: non-integers, negatives, and 0 collapse to 1. Anything
  // non-canonical (including ?page=1, which duplicates the base URL) is
  // redirected below so junk/stale pagination URLs never render or index.
  const parsedPage =
    params.page === undefined ? 1 : Math.floor(Number(params.page));
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const locale = await getLocale();
  const prefix = locale === "fr" ? "/fr" : "";
  const t = await getTranslations({ locale });
  const isDefaultPage1 =
    !query && !category && !evidence && !review && !pregnancy && page === 1;
  const isUnfiltered =
    !query && !category && !evidence && !review && !pregnancy;
  const buildCanonical = (opts: {
    dropPage?: boolean;
    dropCategory?: boolean;
    dropSort?: boolean;
    dropEvidence?: boolean;
    dropReview?: boolean;
    dropPregnancy?: boolean;
  }) => {
    return buildHerbListUrl({
      q: query || undefined,
      category: category && !opts.dropCategory ? category : undefined,
      sort: sort === "evidence" && !opts.dropSort ? sort : undefined,
      evidence: evidence && !opts.dropEvidence ? evidence : undefined,
      review: review && !opts.dropReview ? review : undefined,
      pregnancy: pregnancy && !opts.dropPregnancy ? pregnancy : undefined,
      page: !opts.dropPage ? page : undefined,
      anchor: null,
    });
  };

  const loadCategories = () =>
    getCachedHerbCategories(locale)
      .then((data) => ({ success: true as const, data }))
      .catch((err) => ({
        success: false as const,
        error:
          err instanceof Error ? err.message : "Failed to fetch categories",
      }));

  // When a non-search request specifies ?category=, resolve the cached
  // category list first so invalid slugs redirect immediately without
  // hitting Postgres or polluting the filtered directory cache.
  let categoriesResult: Awaited<ReturnType<typeof loadCategories>>;
  let matchedCategoryId = "";
  if (category && !query) {
    categoriesResult = await loadCategories();
    if (categoriesResult.success) {
      const matched = categoriesResult.data.find(
        (c: { slug: string; id: string }) => c.slug === category
      );
      if (!matched) {
        redirect(
          addLocalePrefix(
            buildCanonical({ dropPage: true, dropCategory: true }),
            locale
          )
        );
      }
      matchedCategoryId = matched.id;
    }
  } else {
    categoriesResult = { success: false, error: "" };
  }

  const canUseFilteredCache =
    !query &&
    !isDefaultPage1 &&
    page <= MAX_CACHED_DIRECTORY_PAGE &&
    (!category || Boolean(matchedCategoryId));

  const [herbsResult, resolvedCategoriesResult, exactCount] = await Promise.all(
    [
      isDefaultPage1
        ? getCachedDefaultHerbsPage(locale, sort)
            .then((data) => ({ success: true as const, data }))
            .catch((err) => ({
              success: false as const,
              error:
                err instanceof Error ? err.message : "Failed to fetch herbs",
            }))
        : canUseFilteredCache
          ? getCachedFilteredHerbsPage(
              locale,
              page,
              matchedCategoryId,
              sort,
              evidence ?? "",
              review ?? "",
              pregnancy ?? ""
            )
              .then((data) => ({ success: true as const, data }))
              .catch((err) => ({
                success: false as const,
                error:
                  err instanceof Error ? err.message : "Failed to fetch herbs",
              }))
          : getHerbs(
              { query, category, evidence, review, pregnancy, page, sort },
              locale
            ),
      category && !query ? Promise.resolve(categoriesResult) : loadCategories(),
      isUnfiltered && !isDefaultPage1 && !canUseFilteredCache
        ? getCachedPublishedHerbCount()
        : Promise.resolve(null),
    ]
  );

  categoriesResult = resolvedCategoriesResult;
  const categories = categoriesResult.success ? categoriesResult.data! : [];

  // Unknown ?category= previously rendered the UNFILTERED list with no hint
  // (looked like the filter was broken). Redirect to the canonical URL
  // instead — but only when we actually loaded the category list, so a
  // failed categories fetch can't cause a redirect loop.
  if (
    category &&
    categoriesResult.success &&
    !categories.some((c: { slug: string }) => c.slug === category)
  ) {
    redirect(
      addLocalePrefix(
        buildCanonical({ dropPage: true, dropCategory: true }),
        locale
      )
    );
  }

  const rawHerbs = herbsResult.success ? herbsResult.data!.herbs : [];
  const herbs = rawHerbs.map((h) =>
    "translations" in h ? compactHerbForDirectory(h) : h
  );
  const total =
    isUnfiltered && exactCount !== null
      ? exactCount
      : herbsResult.success
        ? herbsResult.data!.total
        : 0;
  const totalPages = Math.ceil(total / 20);

  // If the listing query itself failed on a paginated URL (e.g. PostgREST
  // "range not satisfiable" for ?page=999999 collapses total to 0, which
  // would otherwise skip the out-of-range check below), fall back to the
  // canonical first page instead of a dead empty state.
  if (!herbsResult.success && page > 1) {
    redirect(addLocalePrefix(buildCanonical({ dropPage: true }), locale));
  }

  // Out-of-range or non-canonical ?page= (?page=0, ?page=1, ?page=999999)
  // previously rendered "No herbs found" with no pagination — a dead end for
  // stale bookmarks. Redirect to the canonical URL instead.
  const pageParam = params.page;
  const pageIsCanonical =
    (pageParam === undefined && page === 1) || pageParam === String(page);
  const sortParam = params.sort;
  const sortIsCanonical = sortParam === undefined || sortParam === "evidence";
  const evidenceParam = params.evidence;
  const evidenceIsCanonical =
    evidenceParam === undefined || evidenceParam === "clinical";
  const reviewParam = params.review;
  const reviewIsCanonical =
    reviewParam === undefined ||
    VALID_REVIEWS.includes(reviewParam as HerbReviewFilter);
  const pregnancyParam = params.pregnancy;
  const pregnancyIsCanonical =
    pregnancyParam === undefined ||
    VALID_PREGNANCY.includes(pregnancyParam as HerbPregnancyFilter);
  if (
    !pageIsCanonical ||
    !sortIsCanonical ||
    !evidenceIsCanonical ||
    !reviewIsCanonical ||
    !pregnancyIsCanonical ||
    (totalPages > 0 && page > totalPages)
  ) {
    redirect(
      addLocalePrefix(
        buildCanonical({
          dropPage: totalPages > 0 && page > totalPages ? true : page === 1,
          dropSort: !sortIsCanonical,
          dropEvidence: !evidenceIsCanonical,
          dropReview: !reviewIsCanonical,
          dropPregnancy: !pregnancyIsCanonical,
        }),
        locale
      )
    );
  }

  const activeCategoryName = categories.find(
    (c: { slug: string; name: string }) => c.slug === category
  )?.name;
  const topCategories = categories.slice(0, 8);
  const extraCategories = categories.slice(8);
  const activeExtraCategory = extraCategories.find(
    (c: { slug: string; name: string }) => c.slug === category
  );

  return (
    <HerbsMessagesProvider locale={locale}>
      <div>
        <WebPageSchema
          type="CollectionPage"
          title={t("herbs.title")}
          description={t("herbs.subtitle")}
          url={`${siteUrl()}${prefix}/herbs`}
          inLanguage={locale === "fr" ? "fr" : "en"}
        />
        <BreadcrumbListSchema
          items={[
            {
              name: t("common.breadcrumbHome"),
              url: `${siteUrl()}${prefix || "/"}`,
            },
            {
              name: t("herbs.title"),
              url: `${siteUrl()}${prefix}/herbs`,
            },
          ]}
        />
        <JsonLd
          id="herbs-structured-data"
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            itemListElement: herbs.map((herb, index) => ({
              "@type": "ListItem",
              position: index + 1,
              item: {
                "@type": "WebPage",
                name: herb.name,
                alternateName: herb.scientific_name,
                ...(herb.description?.trim()
                  ? { description: herb.description }
                  : {}),
                url: `${siteUrl()}${prefix}/herbs/${herb.slug || ""}`,
              },
            })),
          }}
        />

        <Breadcrumbs
          items={[
            { name: t("common.breadcrumbHome"), href: "/" },
            { name: t("herbs.title") },
          ]}
        />

        {/* Header */}
        <header className="mb-7 space-y-2">
          <p className="eyebrow">
            {locale === "fr" ? "Herbier & monographies" : "Botanical herbarium"}
          </p>
          <h1 className="text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {t("herbs.title")}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("herbs.subtitle")}
          </p>
        </header>

        {!query && !category && !evidence && !review && (
          <BotanicalSpecimenStage
            src="/media/hero-herbs-botanicals.webp"
            alt={
              locale === "fr"
                ? "Spécimens botaniques frais sur ardoise : fleur d'Echinacea purpurea, feuille veloutée de Salvia officinalis et feuilles de Mentha piperita"
                : "Close-up botanical specimens on natural slate showing Echinacea purpurea blossom, velvety Salvia officinalis sage leaf, and Mentha piperita peppermint leaves"
            }
            caption="Fig. II — Echinacea purpurea, Salvia officinalis & Mentha × piperita"
            width={1200}
            height={520}
            sizes="(max-width: 768px) 100vw, 1024px"
            aspectClassName="aspect-[21/9] sm:aspect-[24/7]"
            loading="eager"
            className="mb-6"
          />
        )}

        {/* Search. SmartSearch reads `useSearchParams()`, which needs an ancestor
          Suspense boundary during prerendering. The boundary used to come from
          the (main) loading.tsx; that file is gone so unknown slugs can return a
          real 404 instead of a 200 soft 404 (a streamed shell cannot change
          status). Keep the requirement satisfied locally. */}
        <div className="mb-6">
          <Suspense
            fallback={
              <div
                aria-hidden="true"
                className="herbarium-card h-[76px] animate-pulse"
              />
            }
          >
            <SmartSearch
              defaultValue={query}
              category={category}
              sort={sort}
              evidence={evidence}
              review={review}
            />
          </Suspense>
        </div>

        {/* Recently viewed */}
        {!query && !category && !evidence && !review && <RecentlyViewed />}

        {/* Daily Herb */}
        {!query && !category && !evidence && !review && (
          <div className="mb-6">
            <DailyHerbBanner />
          </div>
        )}

        {/* Categories & filters grouped inside a calm frosted glass toolbar */}
        <div className="glass-card mb-6 space-y-3 p-4">
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Link
                href={buildHerbListUrl({
                  q: query || undefined,
                  sort: sort === "evidence" ? sort : undefined,
                  evidence,
                  review,
                  anchor: null,
                })}
                aria-current={!category ? "true" : undefined}
                className="inline-flex min-h-11 items-center"
              >
                <Badge
                  variant={!category ? "default" : "outline"}
                  className={
                    !category
                      ? "min-h-10 cursor-pointer px-3.5"
                      : "glass-pill min-h-10 cursor-pointer px-3.5 hover:border-primary/50"
                  }
                >
                  {t("herbs.all")}
                </Badge>
              </Link>
              {topCategories.map((cat: { slug: string; name: string }) => (
                <Link
                  key={cat.slug}
                  href={buildHerbListUrl({
                    q: query || undefined,
                    category: cat.slug,
                    sort: sort === "evidence" ? sort : undefined,
                    evidence,
                    review,
                    anchor: null,
                  })}
                  rel="nofollow"
                  aria-current={category === cat.slug ? "true" : undefined}
                  className="inline-flex min-h-11 items-center"
                >
                  <Badge
                    variant={category === cat.slug ? "default" : "outline"}
                    className={
                      category === cat.slug
                        ? "min-h-10 cursor-pointer px-3.5"
                        : "glass-pill min-h-10 cursor-pointer px-3.5 hover:border-primary/50"
                    }
                  >
                    {cat.name}
                  </Badge>
                </Link>
              ))}
              {activeExtraCategory && (
                <Link
                  key={activeExtraCategory.slug}
                  href={buildHerbListUrl({
                    q: query || undefined,
                    category: activeExtraCategory.slug,
                    sort: sort === "evidence" ? sort : undefined,
                    evidence,
                    review,
                    anchor: null,
                  })}
                  rel="nofollow"
                  aria-current="true"
                  className="inline-flex min-h-11 items-center"
                >
                  <Badge
                    variant="default"
                    className="min-h-10 cursor-pointer px-3.5"
                  >
                    {activeExtraCategory.name}
                  </Badge>
                </Link>
              )}
            </div>

            {extraCategories.length > 0 && (
              <details className="group">
                <summary className="glass-pill inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
                  <span>
                    {locale === "fr"
                      ? `Afficher toutes les catégories (+${extraCategories.length})`
                      : `Show all categories (+${extraCategories.length})`}
                  </span>
                </summary>
                <div className="mt-2 flex flex-wrap gap-2">
                  {extraCategories.map(
                    (cat: { slug: string; name: string }) => (
                      <Link
                        key={cat.slug}
                        href={buildHerbListUrl({
                          q: query || undefined,
                          category: cat.slug,
                          sort: sort === "evidence" ? sort : undefined,
                          evidence,
                          review,
                          anchor: null,
                        })}
                        rel="nofollow"
                        aria-current={
                          category === cat.slug ? "true" : undefined
                        }
                        className="inline-flex min-h-11 items-center"
                      >
                        <Badge
                          variant={
                            category === cat.slug ? "default" : "outline"
                          }
                          className={
                            category === cat.slug
                              ? "min-h-10 cursor-pointer px-3.5"
                              : "glass-pill min-h-10 cursor-pointer px-3.5 hover:border-primary/50"
                          }
                        >
                          {cat.name}
                        </Badge>
                      </Link>
                    )
                  )}
                </div>
              </details>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("herbs.sortLabel")}:
            </span>
            <Link
              href={buildHerbListUrl({
                q: query || undefined,
                category: category || undefined,
                evidence,
                review,
                anchor: null,
              })}
              aria-current={sort === "name" ? "true" : undefined}
              className="inline-flex min-h-11 items-center"
            >
              <Badge
                variant={sort === "name" ? "default" : "outline"}
                className={
                  sort === "name"
                    ? "min-h-10 cursor-pointer px-3"
                    : "glass-pill min-h-10 cursor-pointer px-3 hover:border-primary/50"
                }
              >
                {t("herbs.sortName")}
              </Badge>
            </Link>
            <Link
              href={buildHerbListUrl({
                q: query || undefined,
                category: category || undefined,
                sort: "evidence",
                evidence,
                review,
                anchor: null,
              })}
              rel="nofollow"
              aria-current={sort === "evidence" ? "true" : undefined}
              className="inline-flex min-h-11 items-center"
            >
              <Badge
                variant={sort === "evidence" ? "default" : "outline"}
                className={
                  sort === "evidence"
                    ? "min-h-10 cursor-pointer px-3"
                    : "glass-pill min-h-10 cursor-pointer px-3 hover:border-primary/50"
                }
              >
                {t("herbs.sortEvidence")}
              </Badge>
            </Link>
            <span
              aria-hidden="true"
              className="hidden h-5 w-px bg-border/70 sm:inline-block"
            />
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {locale === "fr" ? "Filtre :" : "Filter:"}
            </span>
            <Link
              href={buildHerbListUrl({
                q: query || undefined,
                category: category || undefined,
                sort: sort === "evidence" ? sort : undefined,
                evidence: evidence === "clinical" ? undefined : "clinical",
                review,
                anchor: null,
              })}
              rel="nofollow"
              aria-current={evidence === "clinical" ? "true" : undefined}
              className="inline-flex min-h-11 items-center"
            >
              <Badge
                variant={evidence === "clinical" ? "default" : "outline"}
                className={
                  evidence === "clinical"
                    ? "min-h-10 cursor-pointer px-3"
                    : "glass-pill min-h-10 cursor-pointer px-3 hover:border-primary/50"
                }
              >
                {locale === "fr"
                  ? "Preuves cliniques (A–C)"
                  : "Clinical evidence (A–C)"}
              </Badge>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {locale === "fr" ? "Révision :" : "Review:"}
            </span>
            {(
              [
                {
                  key: "source_checked",
                  en: "Source-checked",
                  fr: "Sources vérifiées",
                },
                {
                  key: "clinically_reviewed",
                  en: "Clinician-signed",
                  fr: "Révisé par clinicien",
                },
                {
                  key: "needs_review",
                  en: "Needs re-review",
                  fr: "À réviser",
                },
                {
                  key: "ai_generated",
                  en: "AI-generated draft",
                  fr: "Ébauche IA",
                },
              ] as const
            ).map((item) => (
              <Link
                key={item.key}
                href={buildHerbListUrl({
                  q: query || undefined,
                  category: category || undefined,
                  sort: sort === "evidence" ? sort : undefined,
                  evidence,
                  review: review === item.key ? undefined : item.key,
                  pregnancy,
                  anchor: null,
                })}
                rel="nofollow"
                aria-current={review === item.key ? "true" : undefined}
                className="inline-flex min-h-11 items-center"
              >
                <Badge
                  variant={review === item.key ? "default" : "outline"}
                  className={
                    review === item.key
                      ? "min-h-10 cursor-pointer px-3"
                      : "glass-pill min-h-10 cursor-pointer px-3 hover:border-primary/50"
                  }
                >
                  {locale === "fr" ? item.fr : item.en}
                </Badge>
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {locale === "fr" ? "Grossesse :" : "Pregnancy:"}
            </span>
            {(
              [
                {
                  key: "avoid",
                  en: "Avoid / caution",
                  fr: "À éviter / prudence",
                },
                {
                  key: "caution",
                  en: "Insufficient data",
                  fr: "Données insuffisantes",
                },
              ] as const
            ).map((item) => (
              <Link
                key={item.key}
                href={buildHerbListUrl({
                  q: query || undefined,
                  category: category || undefined,
                  sort: sort === "evidence" ? sort : undefined,
                  evidence,
                  review,
                  pregnancy: pregnancy === item.key ? undefined : item.key,
                  anchor: null,
                })}
                rel="nofollow"
                aria-current={pregnancy === item.key ? "true" : undefined}
                className="inline-flex min-h-11 items-center"
              >
                <Badge
                  variant={pregnancy === item.key ? "default" : "outline"}
                  className={
                    pregnancy === item.key
                      ? "min-h-10 cursor-pointer px-3"
                      : "glass-pill min-h-10 cursor-pointer px-3 hover:border-primary/50"
                  }
                >
                  {locale === "fr" ? item.fr : item.en}
                </Badge>
              </Link>
            ))}
            <Link
              href="/pregnancy"
              className="ml-auto inline-flex min-h-11 items-center text-xs font-medium text-primary underline underline-offset-2 hover:text-primary/80"
            >
              {locale === "fr"
                ? "Ouvrir le vérificateur grossesse →"
                : "Open Pregnancy & Lactation Checker →"}
            </Link>
          </div>
        </div>

        {/* Results info — the total is the count for the current
          search+category+sort combination, not the whole database. */}
        {(query ||
          category ||
          evidence ||
          review ||
          pregnancy ||
          sort === "evidence") && (
          <div className="glass-card mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5">
            {herbs.length > 0 && (
              <p className="text-sm text-muted-foreground">
                {query
                  ? t("herbs.resultsFound", { count: total, query })
                  : activeCategoryName
                    ? t("herbs.resultsInCategory", {
                        count: total,
                        category: activeCategoryName,
                      })
                    : t("herbs.results", { count: total })}
              </p>
            )}
            <Link
              href="/herbs"
              className="glass-pill inline-flex min-h-10 items-center rounded-full px-3.5 text-xs font-medium text-primary hover:underline"
            >
              {t("herbs.clearAll")}
            </Link>
          </div>
        )}

        {/* A failed listing query must never look like "no results": show
          the failure explicitly instead of the empty state. (Page > 1
          failures already redirect to page 1 above.) */}
        {!herbsResult.success && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground"
          >
            {t("herbs.loadError")}
          </div>
        )}

        {/* Legend — the cards show bare chips ("A", "trad", "AI-Generated");
          this is the one place that explains them. */}
        <div className="mb-4">
          <ChipLegend />
        </div>

        {/* Grid — semantic list rendered server-side, id is the pagination scroll target. */}
        <section
          id="herb-results"
          aria-label={t("herbs.title")}
          className="scroll-mt-24"
        >
          {herbs.length > 0 ? (
            <>
              <p className="mb-3 text-xs text-muted-foreground tabular-nums">
                {(() => {
                  const numFmt = new Intl.NumberFormat(
                    locale === "fr" ? "fr-CA" : "en-US"
                  );
                  const start = numFmt.format((page - 1) * 20 + 1);
                  const end = numFmt.format((page - 1) * 20 + herbs.length);
                  const totalFmt = numFmt.format(total);
                  return locale === "fr"
                    ? `Affichage ${start}–${end} sur ${totalFmt} plantes`
                    : `Showing ${start}–${end} of ${totalFmt} medicinal herbs`;
                })()}
              </p>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {herbs.map((herb) => {
                  const { description: _schemaDesc, ...cardHerb } = herb;
                  return (
                    <li key={herb.id} className="min-w-0">
                      <HerbCard herb={cardHerb} />
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <EmptyState
              variant="search"
              title={
                query
                  ? t("herbs.noHerbsQuery", { query })
                  : t("herbs.noResults")
              }
              description={t("herbs.trySearching")}
              action={{ label: t("herbs.browseAll"), href: "/herbs" }}
            />
          )}
        </section>

        {/* Pagination */}
        {totalPages > 1 && (
          <HerbPagination
            page={page}
            totalPages={totalPages}
            query={query}
            category={category}
            sort={sort}
            evidence={evidence}
            review={review}
            pregnancy={pregnancy}
          />
        )}
      </div>
    </HerbsMessagesProvider>
  );
}
