import { cache } from "react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Leaf,
  XCircle,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button-variants";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PrintSafetyFooter } from "@/components/shared/print-safety-footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EvidenceGrade } from "@/components/herbs/evidence-grade";
import { SafetyAlert } from "@/components/herbs/safety-alert";
import { DangerousHerbBanner } from "@/components/herbs/dangerous-herb-banner";
import { SourceAttribution } from "@/components/herbs/citations";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { FAQSchema } from "@/components/seo/faq-schema";
import { getHerbBySlug } from "@/lib/actions/herbs";
import {
  canShowDoseCalculator,
  isDangerousHerb,
} from "@/lib/data/dangerous-herbs";
import { parseProvenance, isVerified } from "@/lib/types/provenance";
import { truncateDescription } from "@/lib/seo/truncate-description";
import { fitTitle } from "@/lib/seo/fit-title";
import {
  HerbDataUnavailableError,
  herbUnavailable,
  resolveHerbOr404,
} from "@/lib/herbs/resolve-herb";
import { logger } from "@/lib/utils/logger";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { HerbsMessagesProvider } from "@/components/i18n/herbs-messages-provider";
import {
  sanitizeContraindicationList,
  stripFieldLabels,
} from "@/lib/herbs/clean-faq";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { isBucketCategory } from "@/lib/herbs/category";
import { resolvePregnancyNursingStatus } from "@/lib/herbs/canonical-safety";
import {
  getCompareCalculatorCtaLabel,
  getCompareFaqItems,
} from "@/lib/compare/compare-copy";
import { ComparePairActions } from "@/components/compare/compare-pair-actions";
import {
  findPopularComparison,
  getPopularComparisonsForHerb,
  POPULAR_COMPARISONS,
} from "@/lib/data/popular-comparisons";
import { getCompareSeoOverride } from "@/lib/compare/compare-seo";
import { canonicalizeHerbSlug } from "@/lib/herbs/canonical-slug";

export { POPULAR_COMPARISONS };

// ISR. The locale is a root param now, so on-demand generation is safe and
// comparisons outside the prerendered set still render (not 500). Three days
// matches the herb page's data cache: every revalidation is a billed ISR write
// plus a database read, and comparison data changes only when herbs are edited
// (admin edits revalidate this path on demand).
export const revalidate = 259200;

/**
 * How many comparisons to pre-render at build time.
 *
 * Zero on purpose, and the same choice herbs/[slug] and interactions/[herb]/[drug]
 * already make. A build must not depend on the production database's mood: on
 * 2026-10-30 a slow minute there tripped the fetch breaker mid-build and the
 * deploy died on /en/compare/ashwagandha/vs/rhodiola, taking every unrelated
 * change behind it down with it. These pages render on demand and cache for
 * 24 h (see `revalidate`), so the only cost is that the first visitor — or
 * the first crawl — pays the render instead of the deploy.
 */
const PRERENDER_COMPARE_LIMIT = 0;

export async function generateStaticParams() {
  return [...POPULAR_COMPARISONS].slice(0, PRERENDER_COMPARE_LIMIT);
}

type Props = { params: Promise<{ slug1: string; slug2: string }> };

const loadCompareHerb = cache(async (slug: string, locale: string) =>
  getHerbBySlug(slug, { locale, skipCookies: true })
);

function hasFrTranslation(herb: {
  name_fr?: string | null;
  translations?: unknown;
}): boolean {
  if (typeof herb.name_fr === "string" && herb.name_fr.trim().length > 0) {
    return true;
  }
  const fr = (herb.translations as Record<string, unknown> | null)?.fr;
  return Boolean(
    fr && typeof fr === "object" && Object.keys(fr as object).length > 0
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug1: rawSlug1, slug2: rawSlug2 } = await params;
  const metaLocale = await getLocale();
  const slug1 = canonicalizeHerbSlug(rawSlug1);
  const slug2 = canonicalizeHerbSlug(rawSlug2);
  // /compare/x/vs/x rendered "X vs X" as indexable content. It is not a
  // comparison, and the pair space is unbounded enough without it.
  if (!slug1 || !slug2 || slug1 === slug2) notFound();
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://herbally.app";

  const popularMatch = findPopularComparison(slug1, slug2);
  if (popularMatch.status === "reversed") {
    permanentRedirect(
      addLocalePrefix(
        `/compare/${popularMatch.pair.slug1}/vs/${popularMatch.pair.slug2}`,
        metaLocale
      )
    );
  }
  if (slug1 !== rawSlug1 || slug2 !== rawSlug2) {
    permanentRedirect(
      addLocalePrefix(`/compare/${slug1}/vs/${slug2}`, metaLocale)
    );
  }

  // Use the request locale (not hardcoded "en") so the title/description
  // show localized herb names on /fr pages.
  let resultA: Awaited<ReturnType<typeof loadCompareHerb>>;
  let resultB: Awaited<ReturnType<typeof loadCompareHerb>>;
  try {
    [resultA, resultB] = await Promise.all([
      loadCompareHerb(slug1, metaLocale),
      loadCompareHerb(slug2, metaLocale),
    ]);

    if (!resultA.success && resultA.reason === "unavailable") {
      herbUnavailable(resultA.error);
    }
    if (!resultB.success && resultB.reason === "unavailable") {
      herbUnavailable(resultB.error);
    }
  } catch (err) {
    if (err instanceof HerbDataUnavailableError) {
      logger.warn("compare.metadata_degraded", {
        slug1,
        slug2,
        locale: metaLocale,
        error: err.message,
      });
      return {
        title: {
          absolute:
            metaLocale === "fr"
              ? "Comparaison de plantes | HerbAlly"
              : "Herb Comparison | HerbAlly",
        },
        robots: { index: false, follow: false },
      };
    }
    throw err;
  }

  const herbA = resultA.success ? resultA.data : null;
  const herbB = resultB.success ? resultB.data : null;

  if (!herbA || !herbB) {
    return {
      title: {
        absolute:
          metaLocale === "fr"
            ? "Comparaison de plantes introuvable | HerbAlly"
            : "Herb Comparison Not Found | HerbAlly",
      },
      robots: { index: false },
    };
  }

  const hasDangerous = isDangerousHerb(slug1) || isDangerousHerb(slug2);
  const isCurated = popularMatch.status === "canonical";
  const bothHaveFr = hasFrTranslation(herbA) && hasFrTranslation(herbB);
  const isUntranslatedFr = metaLocale === "fr" && !bothHaveFr;

  // Localized so /fr/compare/* does not ship an English title and description.
  const cmpOverride = !hasDangerous
    ? getCompareSeoOverride(slug1, slug2, metaLocale === "fr" ? "fr" : "en")
    : null;
  const cmpT = await getTranslations({
    locale: metaLocale,
    namespace: "compareMeta",
  });
  const title = hasDangerous
    ? metaLocale === "fr"
      ? `${herbA.name} et ${herbB.name} : avis de quarantaine toxicologique`
      : `${herbA.name} vs ${herbB.name}: Toxicology Quarantine Notice`
    : (cmpOverride?.metaTitle ??
      cmpT("title", { a: herbA.name, b: herbB.name }));
  const titleMeta = fitTitle(
    hasDangerous
      ? [title, `${herbA.name} vs ${herbB.name}`]
      : cmpOverride
        ? [cmpOverride.metaTitle]
        : [title, cmpT("shortTitle", { a: herbA.name, b: herbB.name })]
  );
  const ogTitle =
    typeof titleMeta === "string"
      ? titleMeta
      : titleMeta && typeof titleMeta === "object" && "absolute" in titleMeta
        ? String(titleMeta.absolute)
        : title;
  const description = hasDangerous
    ? truncateDescription(
        metaLocale === "fr"
          ? `Avertissement de sécurité : au moins une plante de cette comparaison (${herbA.name} / ${herbB.name}) est en quarantaine toxicologique permanente et impropre à l'usage humain.`
          : `Safety quarantine notice: at least one botanical in this comparison (${herbA.name} / ${herbB.name}) is under permanent toxicology quarantine and unsafe for human use.`
      )
    : truncateDescription(
        cmpOverride?.metaDescription ??
          cmpT("desc", { a: herbA.name, b: herbB.name }),
        158
      );

  // Without an openGraph object this page inherited the root one, so every
  // comparison shared the homepage title and description in link previews.
  const url =
    metaLocale === "fr" && bothHaveFr
      ? `${baseUrl}/fr/compare/${slug1}/vs/${slug2}`
      : `${baseUrl}/compare/${slug1}/vs/${slug2}`;

  const shouldNoindex = hasDangerous || !isCurated || isUntranslatedFr;

  return {
    title: titleMeta,
    description,
    ...(shouldNoindex ? { robots: { index: false, follow: true } } : {}),
    alternates: bothHaveFr
      ? {
          canonical: url,
          languages: {
            en: `${baseUrl}/compare/${slug1}/vs/${slug2}`,
            fr: `${baseUrl}/fr/compare/${slug1}/vs/${slug2}`,
            "x-default": `${baseUrl}/compare/${slug1}/vs/${slug2}`,
          },
          types: {
            "application/rss+xml": `${baseUrl}${metaLocale === "fr" ? "/rss-fr.xml" : "/rss.xml"}`,
          },
        }
      : {
          canonical: `${baseUrl}/compare/${slug1}/vs/${slug2}`,
          languages: {
            en: `${baseUrl}/compare/${slug1}/vs/${slug2}`,
            "x-default": `${baseUrl}/compare/${slug1}/vs/${slug2}`,
          },
          types: {
            "application/rss+xml": `${baseUrl}/rss.xml`,
          },
        },
    openGraph: {
      title: ogTitle,
      description,
      url,
      type: "article",
      siteName: "HerbAlly",
      locale: metaLocale === "fr" && bothHaveFr ? "fr_CA" : "en_US",
      ...(bothHaveFr
        ? {
            alternateLocale: metaLocale === "fr" ? ["en_US"] : ["fr_CA"],
          }
        : {}),
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: ogTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: ["/twitter-image"],
    },
  };
}

export default async function ComparePage({ params }: Props) {
  const { slug1: rawSlug1, slug2: rawSlug2 } = await params;
  const locale = await getLocale();
  const slug1 = canonicalizeHerbSlug(rawSlug1);
  const slug2 = canonicalizeHerbSlug(rawSlug2);
  if (!slug1 || !slug2 || slug1 === slug2) notFound();
  const popularMatch = findPopularComparison(slug1, slug2);
  if (popularMatch.status === "reversed") {
    permanentRedirect(
      addLocalePrefix(
        `/compare/${popularMatch.pair.slug1}/vs/${popularMatch.pair.slug2}`,
        locale
      )
    );
  }
  if (slug1 !== rawSlug1 || slug2 !== rawSlug2) {
    permanentRedirect(addLocalePrefix(`/compare/${slug1}/vs/${slug2}`, locale));
  }
  const t = await getTranslations({ locale });
  const [resultA, resultB] = await Promise.all([
    loadCompareHerb(slug1, locale),
    loadCompareHerb(slug2, locale),
  ]);

  const herbA = resolveHerbOr404(resultA);
  const herbB = resolveHerbOr404(resultB);

  const cmpOverride = !(isDangerousHerb(slug1) || isDangerousHerb(slug2))
    ? getCompareSeoOverride(slug1, slug2, locale === "fr" ? "fr" : "en")
    : null;

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://herbally.app";
  const compareUrl = `${baseUrl}${addLocalePrefix(
    `/compare/${slug1}/vs/${slug2}`,
    locale
  )}`;
  // Localized headline for the JSON-LD: an English schema name on a French page
  // is the same defect as an English <title>.
  const tCompare = await getTranslations({ locale, namespace: "compareMeta" });
  const compareTitle =
    cmpOverride?.metaTitle ??
    tCompare("title", { a: herbA.name, b: herbB.name });
  const compareDescription =
    cmpOverride?.metaDescription ??
    tCompare("desc", {
      a: herbA.name,
      b: herbB.name,
    });
  const compareCrumbs = [
    {
      name: t("seo.breadcrumbHome"),
      url: `${baseUrl}${addLocalePrefix("/", locale)}`,
    },
    {
      name: locale === "fr" ? "Comparer" : "Compare",
      url: `${baseUrl}${addLocalePrefix("/compare", locale)}`,
    },
    { name: `${herbA.name} vs ${herbB.name}`, url: compareUrl },
  ];
  const provenanceA = parseProvenance(
    herbA.provenance as Record<string, unknown> | null
  );
  const provenanceB = parseProvenance(
    herbB.provenance as Record<string, unknown> | null
  );
  const herbAVerified = isVerified(provenanceA);
  const herbBVerified = isVerified(provenanceB);
  const herbADangerous = isDangerousHerb(slug1);
  const herbBDangerous = isDangerousHerb(slug2);
  const allowCompareCalculator =
    herbAVerified &&
    herbBVerified &&
    canShowDoseCalculator(slug1, herbA.dosage_adult) &&
    canShowDoseCalculator(slug2, herbB.dosage_adult);

  const resolveLocalizedUses = (herb: {
    traditional_uses?: string[] | null;
    translations?: unknown;
  }): string[] | null => {
    if (locale !== "fr") return herb.traditional_uses ?? null;
    const frTx = (herb.translations as Record<string, unknown> | null)?.fr as
      Record<string, unknown> | undefined;
    return Array.isArray(frTx?.traditional_uses)
      ? (frTx.traditional_uses as string[])
      : null;
  };

  const sharedDrugNames: string[] = [];
  if (!herbADangerous && !herbBDangerous) {
    const aDrugs = new Set<string>();
    for (const ix of herbA.drug_interactions || []) {
      const raw = (
        (ix as { display_drug_name?: string }).display_drug_name ||
        ix.drug_name ||
        ""
      ).trim();
      if (raw) aDrugs.add(raw.toLowerCase());
    }
    const seenShared = new Set<string>();
    for (const ix of herbB.drug_interactions || []) {
      const raw = (
        (ix as { display_drug_name?: string }).display_drug_name ||
        ix.drug_name ||
        ""
      ).trim();
      const key = raw.toLowerCase();
      if (raw && aDrugs.has(key) && !seenShared.has(key)) {
        seenShared.add(key);
        sharedDrugNames.push(raw);
      }
    }
  }

  const rawCompareFaqs = getCompareFaqItems({
    locale,
    herbA: {
      name: herbA.name,
      scientificName: herbA.scientific_name,
      traditionalUses: resolveLocalizedUses(herbA),
    },
    herbB: {
      name: herbB.name,
      scientificName: herbB.scientific_name,
      traditionalUses: resolveLocalizedUses(herbB),
    },
    allowCompareCalculator,
    sharedDrugs: sharedDrugNames,
  });
  const compareFaqs = herbADangerous || herbBDangerous ? [] : rawCompareFaqs;

  return (
    <HerbsMessagesProvider locale={locale}>
      <div className="space-y-8">
        <WebPageSchema
          title={compareTitle}
          description={compareDescription}
          url={compareUrl}
        />
        <BreadcrumbListSchema items={compareCrumbs} />
        {compareFaqs.length > 0 && <FAQSchema items={compareFaqs} />}
        {/* Header */}
        <div>
          <Breadcrumbs
            items={[
              { name: t("common.breadcrumbHome"), href: "/" },
              {
                name: locale === "fr" ? "Comparer" : "Compare",
                href: "/compare",
              },
              { name: `${herbA.name} vs ${herbB.name}` },
            ]}
          />
          <Link
            href="/compare"
            className={buttonVariants({
              variant: "ghost",
              size: "sm",
              className: "min-h-11",
            })}
          >
            <ArrowLeft className="size-4" />
            {locale === "fr" ? "Toutes les comparaisons" : "All comparisons"}
          </Link>
          <h1 className="mt-4 font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {t("compare.title", { name1: herbA.name, name2: herbB.name })}
          </h1>
          <p className="mt-1 text-muted-foreground">{t("compare.subtitle")}</p>
        </div>

        <ComparePairActions
          locale={locale}
          herbA={{
            id: herbA.id,
            slug: slug1,
            name: herbA.name,
            scientificName: herbA.scientific_name,
            imageUrl: herbA.image_url,
            isDangerous: herbADangerous,
          }}
          herbB={{
            id: herbB.id,
            slug: slug2,
            name: herbB.name,
            scientificName: herbB.scientific_name,
            imageUrl: herbB.image_url,
            isDangerous: herbBDangerous,
          }}
        />

        <DangerousHerbBanner
          slug={slug1}
          locale={locale === "fr" ? "fr" : "en"}
        />
        <DangerousHerbBanner
          slug={slug2}
          locale={locale === "fr" ? "fr" : "en"}
        />

        <div className="rounded-xl border border-amber-300/70 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
          <strong>
            {locale === "fr"
              ? "Non cliniquement interchangeables : "
              : "Not clinically interchangeable: "}
          </strong>
          {locale === "fr"
            ? "même pour un objectif similaire, ces plantes diffèrent par la partie utilisée, la standardisation de l'extrait, les composés actifs et les interactions médicamenteuses. Ne substituez pas une plante à une autre 1 pour 1 sans avis médical ou pharmaceutique."
            : "even where traditional goals overlap, species differ in plant part, extract standardization, active constituents, and drug-interaction profile. Do not substitute one herb for another 1-for-1 without pharmacist or clinician advice."}
        </div>

        {/* Names */}
        <div className="glass-panel-hero grid grid-cols-1 gap-4 rounded-2xl p-5 sm:grid-cols-[1fr_2fr_2fr] sm:p-6">
          <div className="hidden font-medium text-foreground sm:block">
            {t("compare.herb")}
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">{herbA.name}</h2>
            <p className="text-sm italic text-muted-foreground">
              {herbA.scientific_name}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {herbADangerous ? (
                <Badge variant="destructive">
                  {locale === "fr" ? "Quarantaine toxique" : "Toxic Quarantine"}
                </Badge>
              ) : (
                <>
                  {herbA.herb_categories?.name &&
                    !isBucketCategory(herbA.herb_categories.name) && (
                      <Badge variant="secondary">
                        {herbA.herb_categories.name}
                      </Badge>
                    )}
                  <EvidenceGrade
                    level={
                      (herbA.evidence_level as
                        "A" | "B" | "C" | "D" | "trad") || "C"
                    }
                    showLabel={false}
                  />
                </>
              )}
            </div>
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">{herbB.name}</h2>
            <p className="text-sm italic text-muted-foreground">
              {herbB.scientific_name}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {herbBDangerous ? (
                <Badge variant="destructive">
                  {locale === "fr" ? "Quarantaine toxique" : "Toxic Quarantine"}
                </Badge>
              ) : (
                <>
                  {herbB.herb_categories?.name &&
                    !isBucketCategory(herbB.herb_categories.name) && (
                      <Badge variant="secondary">
                        {herbB.herb_categories.name}
                      </Badge>
                    )}
                  <EvidenceGrade
                    level={
                      (herbB.evidence_level as
                        "A" | "B" | "C" | "D" | "trad") || "C"
                    }
                    showLabel={false}
                  />
                </>
              )}
            </div>
          </div>
        </div>

        {/* Safety Warnings — driven by the same canonical tri-state helper as /herbs/[slug] */}
        {(() => {
          const statusA = resolvePregnancyNursingStatus(
            herbA,
            herbA.provenance
          );
          const statusB = resolvePregnancyNursingStatus(
            herbB,
            herbB.provenance
          );
          const fr = locale === "fr";
          const renderVerdict = (
            verdict: "safe" | "not_recommended" | "unknown",
            kind: "pregnancy" | "nursing"
          ) => {
            if (verdict === "safe") {
              return (
                <span className="inline-flex items-start gap-1.5">
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>
                    {kind === "pregnancy"
                      ? t("compare.safeInPregnancy")
                      : t("compare.safeNursing")}
                  </span>
                </span>
              );
            }
            if (verdict === "not_recommended") {
              return (
                <span className="inline-flex items-start gap-1.5">
                  <XCircle
                    className="mt-0.5 size-4 shrink-0 text-destructive"
                    aria-hidden="true"
                  />
                  <span>
                    {kind === "pregnancy"
                      ? t("compare.notRecommendedPregnancy")
                      : t("compare.notRecommendedNursing")}
                  </span>
                </span>
              );
            }
            return (
              <span className="inline-flex items-start gap-1.5">
                <AlertTriangle
                  className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                <span>
                  {fr
                    ? kind === "pregnancy"
                      ? "Grossesse : inconnu — données insuffisantes"
                      : "Allaitement : inconnu — données insuffisantes"
                    : kind === "pregnancy"
                      ? "Pregnancy: Unknown — insufficient data"
                      : "Nursing: Unknown — insufficient data"}
                </span>
              </span>
            );
          };
          const renderRouteSplit = (
            split: { oral: boolean; topical: boolean } | null
          ) => {
            if (!split) return null;
            return (
              <p className="text-xs opacity-85">
                {fr
                  ? `Voie orale : ${split.oral ? "généralement sûr" : "non recommandé"} · Voie topique : ${split.topical ? "généralement sûr" : "non recommandé"}`
                  : `Oral: ${split.oral ? "generally safe" : "not recommended"} · Topical: ${split.topical ? "generally safe" : "not recommended"}`}
              </p>
            );
          };
          const hasAnyNotSafe =
            statusA.pregnancy !== "safe" ||
            statusB.pregnancy !== "safe" ||
            statusA.nursing !== "safe" ||
            statusB.nursing !== "safe";
          if (!hasAnyNotSafe) return null;
          const hasExplicitUnsafe =
            statusA.pregnancy === "not_recommended" ||
            statusB.pregnancy === "not_recommended" ||
            statusA.nursing === "not_recommended" ||
            statusB.nursing === "not_recommended";

          return (
            <SafetyAlert
              severity={hasExplicitUnsafe ? "critical" : "warning"}
              title={t("compare.pregnancyWarnings")}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <p className="font-medium">{herbA.name}</p>
                  <div>{renderVerdict(statusA.pregnancy, "pregnancy")}</div>
                  {renderRouteSplit(statusA.pregnancyRouteSplit)}
                  <div>{renderVerdict(statusA.nursing, "nursing")}</div>
                  {renderRouteSplit(statusA.nursingRouteSplit)}
                </div>
                <div className="space-y-1.5">
                  <p className="font-medium">{herbB.name}</p>
                  <div>{renderVerdict(statusB.pregnancy, "pregnancy")}</div>
                  {renderRouteSplit(statusB.pregnancyRouteSplit)}
                  <div>{renderVerdict(statusB.nursing, "nursing")}</div>
                  {renderRouteSplit(statusB.nursingRouteSplit)}
                </div>
              </div>
            </SafetyAlert>
          );
        })()}

        {/* Comparison Table */}
        <Card className="glass-panel-hero overflow-hidden rounded-2xl">
          <CardContent
            tabIndex={0}
            role="region"
            aria-label={
              locale === "fr"
                ? "Tableau comparatif des plantes"
                : "Herb comparison table"
            }
            className="overflow-x-auto p-4 sm:p-6 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <div className="min-w-[540px]">
              <div className="grid grid-cols-[1fr_2fr_2fr] gap-4 border-b border-border/80 pb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <div>{t("compare.herb")}</div>
                <div className="text-foreground">{herbA.name}</div>
                <div className="text-foreground">{herbB.name}</div>
              </div>
              <div className="grid grid-cols-[1fr_2fr_2fr] gap-4 border-b py-3 text-sm transition-colors hover:bg-accent/20">
                <div className="font-medium text-foreground">
                  {t("compare.description")}
                </div>
                <div className="text-muted-foreground">
                  {herbADangerous
                    ? locale === "fr"
                      ? "Bloqué — quarantaine toxicologique permanente (impropre à l'usage humain)"
                      : "Blocked — permanent toxic quarantine (not for human use)"
                    : herbA.description || "—"}
                </div>
                <div className="text-muted-foreground">
                  {herbBDangerous
                    ? locale === "fr"
                      ? "Bloqué — quarantaine toxicologique permanente (impropre à l'usage humain)"
                      : "Blocked — permanent toxic quarantine (not for human use)"
                    : herbB.description || "—"}
                </div>
              </div>
              <div className="grid grid-cols-[1fr_2fr_2fr] gap-4 border-b py-3 text-sm">
                <div className="font-medium text-foreground">
                  {t("compare.activeCompounds")}
                </div>
                <div className="text-muted-foreground">
                  {herbADangerous
                    ? locale === "fr"
                      ? "Bloqué — plante toxique / à haut risque"
                      : "Blocked — toxic / high-risk plant"
                    : herbA.active_compounds?.join(", ") || "—"}
                </div>
                <div className="text-muted-foreground">
                  {herbBDangerous
                    ? locale === "fr"
                      ? "Bloqué — plante toxique / à haut risque"
                      : "Blocked — toxic / high-risk plant"
                    : herbB.active_compounds?.join(", ") || "—"}
                </div>
              </div>
              <div className="grid grid-cols-[1fr_2fr_2fr] gap-4 border-b py-3 text-sm">
                <div className="font-medium text-foreground">
                  {t("compare.traditionalUses")}
                </div>
                <div className="text-muted-foreground">
                  {herbADangerous
                    ? locale === "fr"
                      ? "Bloqué — usage humain interdit"
                      : "Blocked — prohibited for human use"
                    : herbA.traditional_uses?.join(", ") || "—"}
                </div>
                <div className="text-muted-foreground">
                  {herbBDangerous
                    ? locale === "fr"
                      ? "Bloqué — usage humain interdit"
                      : "Blocked — prohibited for human use"
                    : herbB.traditional_uses?.join(", ") || "—"}
                </div>
              </div>
              <div className="grid grid-cols-[1fr_2fr_2fr] gap-4 border-b py-3 text-sm">
                <div className="font-medium text-foreground">
                  {t("compare.modernUses")}
                </div>
                <div className="text-muted-foreground">
                  {herbADangerous
                    ? locale === "fr"
                      ? "Bloqué — usage humain interdit"
                      : "Blocked — prohibited for human use"
                    : herbA.modern_uses?.join(", ") || "—"}
                </div>
                <div className="text-muted-foreground">
                  {herbBDangerous
                    ? locale === "fr"
                      ? "Bloqué — usage humain interdit"
                      : "Blocked — prohibited for human use"
                    : herbB.modern_uses?.join(", ") || "—"}
                </div>
              </div>
              <div className="grid grid-cols-[1fr_2fr_2fr] gap-4 border-b py-3 text-sm">
                <div className="font-medium text-foreground">
                  {t("compare.adultDosage")}
                </div>
                <div className="text-muted-foreground">
                  {herbADangerous
                    ? locale === "fr"
                      ? "Bloqué — plante toxique / à haut risque"
                      : "Blocked — toxic / high-risk plant"
                    : !herbAVerified
                      ? locale === "fr"
                        ? "Non revue — aucune dose de référence vérifiée"
                        : "Unreviewed — no verified reference dose"
                      : herbA.dosage_adult || "—"}
                </div>
                <div className="text-muted-foreground">
                  {herbBDangerous
                    ? locale === "fr"
                      ? "Bloqué — plante toxique / à haut risque"
                      : "Blocked — toxic / high-risk plant"
                    : !herbBVerified
                      ? locale === "fr"
                        ? "Non revue — aucune dose de référence vérifiée"
                        : "Unreviewed — no verified reference dose"
                      : herbB.dosage_adult || "—"}
                </div>
              </div>
              <div className="grid grid-cols-[1fr_2fr_2fr] gap-4 border-b py-3 text-sm">
                <div className="font-medium text-foreground">
                  {t("compare.contraindications")}
                </div>
                <div className="text-muted-foreground">
                  {herbADangerous
                    ? locale === "fr"
                      ? "Bloqué — plante toxique / à haut risque"
                      : "Blocked — toxic / high-risk plant"
                    : sanitizeContraindicationList(
                        herbA.contraindications,
                        locale === "fr" ? "fr" : "en"
                      )
                        ?.map(stripFieldLabels)
                        .join(", ") || "—"}
                </div>
                <div className="text-muted-foreground">
                  {herbBDangerous
                    ? locale === "fr"
                      ? "Bloqué — plante toxique / à haut risque"
                      : "Blocked — toxic / high-risk plant"
                    : sanitizeContraindicationList(
                        herbB.contraindications,
                        locale === "fr" ? "fr" : "en"
                      )
                        ?.map(stripFieldLabels)
                        .join(", ") || "—"}
                </div>
              </div>
              <div className="grid grid-cols-[1fr_2fr_2fr] gap-4 border-b py-3 text-sm">
                <div className="font-medium text-foreground">
                  {t("compare.sideEffects")}
                </div>
                <div className="text-muted-foreground">
                  {herbA.side_effects?.map(stripFieldLabels).join(", ") || "—"}
                </div>
                <div className="text-muted-foreground">
                  {herbB.side_effects?.map(stripFieldLabels).join(", ") || "—"}
                </div>
              </div>
              <div className="grid grid-cols-[1fr_2fr_2fr] gap-4 py-3 text-sm">
                <div className="font-medium text-foreground">
                  {t("compare.drugInteractions")}
                </div>
                <div className="space-y-1 text-muted-foreground">
                  <Link
                    href={`/herbs/${slug1}#interactions`}
                    className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2 hover:opacity-80 sm:min-h-8"
                  >
                    {t("compare.knownInteractions", {
                      count: (herbA.drug_interactions || []).length,
                    })}
                  </Link>
                </div>
                <div className="space-y-1 text-muted-foreground">
                  <Link
                    href={`/herbs/${slug2}#interactions`}
                    className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2 hover:opacity-80 sm:min-h-8"
                  >
                    {t("compare.knownInteractions", {
                      count: (herbB.drug_interactions || []).length,
                    })}
                  </Link>
                </div>
              </div>
              {!herbADangerous &&
                !herbBDangerous &&
                sharedDrugNames.length > 0 && (
                  <div className="mt-3 rounded-xl border border-amber-300/70 bg-amber-50/50 p-3.5 text-xs dark:border-amber-800/70 dark:bg-amber-950/25">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                      <p className="text-amber-950 dark:text-amber-100">
                        <span className="font-semibold">
                          {locale === "fr"
                            ? `Interactions médicamenteuses communes (${sharedDrugNames.length}) : `
                            : `Shared medication interactions (${sharedDrugNames.length}): `}
                        </span>
                        {sharedDrugNames.slice(0, 6).join(", ")}
                        {sharedDrugNames.length > 6
                          ? ` +${sharedDrugNames.length - 6}`
                          : ""}
                      </p>
                      <Link
                        href={`/herb-drug-interactions?herb=${encodeURIComponent(`${herbA.name},${herbB.name}`)}#stack-checker`}
                        rel="nofollow"
                        className="no-print inline-flex min-h-11 shrink-0 items-center font-semibold text-primary underline underline-offset-4 hover:opacity-80 sm:min-h-8"
                      >
                        {locale === "fr"
                          ? "Vérifier les 2 ensemble →"
                          : "Screen both together →"}
                      </Link>
                    </div>
                  </div>
                )}
            </div>
          </CardContent>
        </Card>

        {/* Honest provenance-derived source list (never claim unverified WHO/Commission E) */}
        {(() => {
          const verifiedSources = Array.from(
            new Set([
              ...provenanceA.verified_sources,
              ...provenanceB.verified_sources,
            ])
          );
          if (verifiedSources.length > 0) {
            return <SourceAttribution sources={verifiedSources} />;
          }
          return (
            <p className="rounded-lg border bg-muted/50 px-4 py-3 text-xs text-muted-foreground">
              {locale === "fr"
                ? "Sources vérifiées propres aux fiches : consultez chaque fiche individuelle pour la liste complète des citations réglementaires et PubMed."
                : "Record-specific verified sources: open each individual herb monograph above for primary regulator and PubMed citations."}
            </p>
          );
        })()}

        {/* CTA */}
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/herbs/${slug1}`}
            className={buttonVariants({ className: "min-h-11" })}
          >
            <Leaf className="size-4" />
            {t("compare.viewDetails", { name: herbA.name })}
          </Link>
          <Link
            href={`/herbs/${slug2}`}
            className={buttonVariants({
              variant: "outline",
              className: "min-h-11",
            })}
          >
            <Leaf className="size-4" />
            {t("compare.viewDetails", { name: herbB.name })}
          </Link>
          {herbAVerified &&
            canShowDoseCalculator(slug1, herbA.dosage_adult) && (
              <Link
                href={`/calculator?herb=${slug1}`}
                rel="nofollow"
                className={buttonVariants({
                  variant: "outline",
                  className: "min-h-11",
                })}
              >
                {getCompareCalculatorCtaLabel(herbA.name, locale)}
              </Link>
            )}
          {herbBVerified &&
            canShowDoseCalculator(slug2, herbB.dosage_adult) && (
              <Link
                href={`/calculator?herb=${slug2}`}
                rel="nofollow"
                className={buttonVariants({
                  variant: "outline",
                  className: "min-h-11",
                })}
              >
                {getCompareCalculatorCtaLabel(herbB.name, locale)}
              </Link>
            )}
        </div>

        {/* Cross-links to related comparisons and priority clinical hubs so
            single-pair compare URLs pass link equity back into core hubs */}
        {!herbADangerous && !herbBDangerous && (
          <section
            aria-labelledby="compare-related-hubs-heading"
            className="no-print glass-card space-y-3 rounded-xl p-4 sm:p-5"
          >
            <h2
              id="compare-related-hubs-heading"
              className="font-serif text-base font-medium text-foreground sm:text-lg"
            >
              {locale === "fr"
                ? "Comparatifs et outils cliniques associés"
                : "Related Comparisons & Clinical Hubs"}
            </h2>
            <div className="flex flex-wrap gap-2">
              {getPopularComparisonsForHerb(
                slug1,
                2,
                locale === "fr" ? "fr" : "en"
              )
                .filter(
                  (c) =>
                    !(c.slug1 === slug1 && c.slug2 === slug2) &&
                    !(c.slug1 === slug2 && c.slug2 === slug1)
                )
                .map((c) => (
                  <Link
                    key={`${c.slug1}-vs-${c.slug2}-a`}
                    href={`/compare/${c.slug1}/vs/${c.slug2}`}
                    prefetch={false}
                    className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
                  >
                    {locale === "fr"
                      ? `${herbA.name} vs ${c.partnerLabel}`
                      : `${herbA.name} vs ${c.partnerLabel}`}
                  </Link>
                ))}
              {getPopularComparisonsForHerb(
                slug2,
                2,
                locale === "fr" ? "fr" : "en"
              )
                .filter(
                  (c) =>
                    !(c.slug1 === slug1 && c.slug2 === slug2) &&
                    !(c.slug1 === slug2 && c.slug2 === slug1)
                )
                .map((c) => (
                  <Link
                    key={`${c.slug1}-vs-${c.slug2}-b`}
                    href={`/compare/${c.slug1}/vs/${c.slug2}`}
                    prefetch={false}
                    className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
                  >
                    {`${herbB.name} vs ${c.partnerLabel}`}
                  </Link>
                ))}
              <Link
                href={`/interactions/${slug1}`}
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-primary hover:bg-primary/10"
              >
                {locale === "fr"
                  ? `Interactions : ${herbA.name}`
                  : `${herbA.name} Interactions`}
              </Link>
              <Link
                href={`/interactions/${slug2}`}
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-primary hover:bg-primary/10"
              >
                {locale === "fr"
                  ? `Interactions : ${herbB.name}`
                  : `${herbB.name} Interactions`}
              </Link>
              <Link
                href="/medications"
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
              >
                {locale === "fr"
                  ? "Répertoire des médicaments"
                  : "Medications Directory"}
              </Link>
              <Link
                href="/pregnancy"
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
              >
                {locale === "fr"
                  ? "Grossesse et allaitement"
                  : "Pregnancy & Lactation"}
              </Link>
              <Link
                href="/surgery-planner"
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
              >
                {locale === "fr"
                  ? "Planificateur préopératoire"
                  : "Pre-Surgery Hold Planner"}
              </Link>
              <Link
                href="/npn-checker"
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
              >
                {locale === "fr"
                  ? "Décodeur NPN Santé Canada"
                  : "Health Canada NPN Checker"}
              </Link>
              <Link
                href="/guides"
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
              >
                {locale === "fr" ? "Guides de sécurité" : "Safety Guides"}
              </Link>
            </div>
          </section>
        )}

        {/* Visible FAQ — must mirror FAQSchema above for rich-result eligibility */}
        {compareFaqs.length > 0 && (
          <section
            aria-labelledby="compare-faq-heading"
            className="pt-4 no-print"
          >
            <h2
              id="compare-faq-heading"
              className="mb-3 text-xl font-semibold text-foreground"
            >
              {locale === "fr"
                ? "Questions fréquentes"
                : "Frequently asked questions"}
            </h2>
            <div className="herbarium-card divide-y divide-border/70">
              {compareFaqs.map((faq) => (
                <details key={faq.question} className="group px-5 py-3.5">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-medium text-foreground [&::-webkit-details-marker]:hidden">
                    <span>{faq.question}</span>
                    <ChevronDown
                      className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 group-open:text-primary"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}
        <div className="print-only">
          <PrintSafetyFooter locale={locale === "fr" ? "fr" : "en"} />
        </div>
      </div>
    </HerbsMessagesProvider>
  );
}
