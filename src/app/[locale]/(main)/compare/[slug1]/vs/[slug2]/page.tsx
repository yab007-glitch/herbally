import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Leaf,
  XCircle,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button-variants";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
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
import { herbUnavailable, resolveHerbOr404 } from "@/lib/herbs/resolve-herb";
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

// ISR. The locale is a root param now, so on-demand generation is safe and
// comparisons outside the prerendered set still render (not 500). Three days
// matches the herb page's data cache: every revalidation is a billed ISR write
// plus a database read, and comparison data changes only when herbs are edited
// (admin edits revalidate this path on demand).
export const revalidate = 259200;

/**
 * Canonical list of popular comparisons. Exported so the sitemap derives its
 * compare URLs from the SAME source of truth as generateStaticParams.
 *
 * Extended Sep 2026 from Search Console converting queries — these /compare/
 * pages already get clicks at 5-10% CTR vs 0.4% site average:
 * st-johns-wort/vs/nettle, dulse/vs/irish-moss, milk-thistle/vs/psyllium,
 * garlic/vs/hawthorn, peppermint/vs/fennel, hops/vs/valerian, etc.
 */
export const POPULAR_COMPARISONS = [
  { slug1: "turmeric", slug2: "ginger" },
  { slug1: "ashwagandha", slug2: "rhodiola" },
  { slug1: "chamomile", slug2: "valerian" },
  { slug1: "garlic", slug2: "ginger" },
  { slug1: "echinacea", slug2: "elderberry" },
  { slug1: "ginkgo-biloba", slug2: "ginseng" },
  { slug1: "lavender", slug2: "chamomile" },
  { slug1: "turmeric", slug2: "ashwagandha" },
  { slug1: "st-johns-wort", slug2: "kava" },
  { slug1: "milk-thistle", slug2: "dandelion" },
  { slug1: "st-johns-wort", slug2: "nettle" },
  { slug1: "dulse", slug2: "irish-moss" },
  { slug1: "milk-thistle", slug2: "psyllium" },
  { slug1: "garlic", slug2: "hawthorn" },
  { slug1: "peppermint", slug2: "fennel" },
  { slug1: "hops", slug2: "valerian" },
  { slug1: "kemangi-indo", slug2: "thai-basil" },
  { slug1: "vervain", slug2: "valerian" },
  { slug1: "olive-leaf", slug2: "omega3-cardiovasc" },
  { slug1: "turmeric", slug2: "omega3-cardiovasc" },
  { slug1: "selfheal-herb", slug2: "salvia-pratensis" },
  { slug1: "kelp", slug2: "ascophyllum-nodosum" },
  { slug1: "lions-mane", slug2: "reishi" },
  { slug1: "lions-mane", slug2: "bacopa" },
  { slug1: "reishi", slug2: "cordyceps" },
  { slug1: "ashwagandha", slug2: "holy-basil" },
  { slug1: "ashwagandha", slug2: "maca" },
  { slug1: "ashwagandha", slug2: "lions-mane" },
  { slug1: "rhodiola", slug2: "ginseng" },
  { slug1: "ginseng", slug2: "american-ginseng" },
  { slug1: "ginkgo-biloba", slug2: "bacopa" },
  { slug1: "gotu-kola", slug2: "bacopa" },
  { slug1: "boswellia", slug2: "turmeric" },
  { slug1: "boswellia", slug2: "devils-claw" },
  { slug1: "curcumin", slug2: "turmeric" },
  { slug1: "passionflower", slug2: "valerian" },
  { slug1: "lemon-balm", slug2: "chamomile" },
  { slug1: "lemon-balm", slug2: "valerian" },
  { slug1: "kava", slug2: "valerian" },
  { slug1: "saffron", slug2: "st-johns-wort" },
  { slug1: "berberine", slug2: "cinnamon" },
  { slug1: "berberine", slug2: "fenugreek" },
  { slug1: "gymnema", slug2: "cinnamon" },
  { slug1: "milk-thistle", slug2: "artichoke" },
  { slug1: "schisandra", slug2: "milk-thistle" },
  { slug1: "astragalus", slug2: "echinacea" },
  { slug1: "andrographis", slug2: "echinacea" },
  { slug1: "elderberry", slug2: "astragalus" },
  { slug1: "black-cohosh", slug2: "red-clover" },
  { slug1: "slippery-elm", slug2: "marshmallow-root" },
  { slug1: "ashwagandha", slug2: "valerian" },
  { slug1: "ashwagandha", slug2: "st-johns-wort" },
  { slug1: "ashwagandha", slug2: "kava" },
  { slug1: "chamomile", slug2: "peppermint" },
  { slug1: "ginger", slug2: "peppermint" },
  { slug1: "garlic", slug2: "turmeric" },
  { slug1: "green-tea", slug2: "turmeric" },
  { slug1: "milk-thistle", slug2: "turmeric" },
  { slug1: "ginkgo-biloba", slug2: "lions-mane" },
  { slug1: "ginkgo-biloba", slug2: "ashwagandha" },
  { slug1: "rhodiola", slug2: "lions-mane" },
  { slug1: "holy-basil", slug2: "chamomile" },
  { slug1: "echinacea", slug2: "garlic" },
  { slug1: "cranberry", slug2: "dandelion" },
  { slug1: "saw-palmetto", slug2: "nettle" },
  { slug1: "licorice-root", slug2: "ginger" },
  { slug1: "feverfew", slug2: "ginger" },
  { slug1: "passionflower", slug2: "chamomile" },
  { slug1: "lemon-balm", slug2: "passionflower" },
  { slug1: "black-cohosh", slug2: "ashwagandha" },
] as const;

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

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug1, slug2 } = await params;
  // /compare/x/vs/x rendered "X vs X" as indexable content. It is not a
  // comparison, and the pair space is unbounded enough without it.
  if (slug1 === slug2) notFound();
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://herbally.app";
  const metaLocale = await getLocale();

  // Use the request locale (not hardcoded "en") so the title/description
  // show localized herb names on /fr pages.
  const [resultA, resultB] = await Promise.all([
    loadCompareHerb(slug1, metaLocale),
    loadCompareHerb(slug2, metaLocale),
  ]);

  if (!resultA.success && resultA.reason === "unavailable") {
    herbUnavailable(resultA.error);
  }
  if (!resultB.success && resultB.reason === "unavailable") {
    herbUnavailable(resultB.error);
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

  // Localized so /fr/compare/* does not ship an English title and description.
  const cmpT = await getTranslations({
    locale: metaLocale,
    namespace: "compareMeta",
  });
  const title = cmpT("title", { a: herbA.name, b: herbB.name });
  // "Ginger vs Turmeric: Difference, Benefits & Which Is Better?" is 58
  // characters, which the layout's " | HerbAlly" suffix pushes to 70. Fall back
  // to the short "<a> vs <b>" title when the long one no longer fits.
  const titleMeta = fitTitle([
    title,
    cmpT("shortTitle", { a: herbA.name, b: herbB.name }),
  ]);
  const description = truncateDescription(
    cmpT("desc", { a: herbA.name, b: herbB.name })
  );

  // Without an openGraph object this page inherited the root one, so every
  // comparison shared the homepage title and description in link previews.
  const url =
    metaLocale === "fr"
      ? `${baseUrl}/fr/compare/${slug1}/vs/${slug2}`
      : `${baseUrl}/compare/${slug1}/vs/${slug2}`;

  return {
    title: titleMeta,
    description,
    alternates: {
      canonical: url,
      languages: {
        en: `${baseUrl}/compare/${slug1}/vs/${slug2}`,
        fr: `${baseUrl}/fr/compare/${slug1}/vs/${slug2}`,
        "x-default": `${baseUrl}/compare/${slug1}/vs/${slug2}`,
      },
    },
    openGraph: {
      title,
      description,
      url,
      type: "article",
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/twitter-image"],
    },
  };
}

export default async function ComparePage({ params }: Props) {
  const { slug1, slug2 } = await params;
  if (slug1 === slug2) notFound();
  const locale = await getLocale();
  const t = await getTranslations({ locale });
  const [resultA, resultB] = await Promise.all([
    loadCompareHerb(slug1, locale),
    loadCompareHerb(slug2, locale),
  ]);

  const herbA = resolveHerbOr404(resultA);
  const herbB = resolveHerbOr404(resultB);

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://herbally.app";
  const compareUrl = `${baseUrl}${addLocalePrefix(
    `/compare/${slug1}/vs/${slug2}`,
    locale
  )}`;
  // Localized headline for the JSON-LD: an English schema name on a French page
  // is the same defect as an English <title>.
  const tCompare = await getTranslations({ locale, namespace: "compareMeta" });
  const compareTitle = tCompare("title", { a: herbA.name, b: herbB.name });
  const compareDescription = tCompare("desc", {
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

  const rawCompareFaqs = getCompareFaqItems({
    locale,
    herbA: {
      name: herbA.name,
      scientificName: herbA.scientific_name,
      traditionalUses: herbA.traditional_uses,
    },
    herbB: {
      name: herbB.name,
      scientificName: herbB.scientific_name,
      traditionalUses: herbB.traditional_uses,
    },
    allowCompareCalculator,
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
            href="/herbs"
            className={buttonVariants({
              variant: "ghost",
              size: "sm",
              className: "min-h-11",
            })}
          >
            <ArrowLeft className="size-4" />
            {t("herbDetail.backToHerbs")}
          </Link>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground">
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
        <div className="glass-card grid grid-cols-[1fr_2fr_2fr] gap-4 rounded-2xl p-4 sm:p-5">
          <div className="font-medium text-foreground">{t("compare.herb")}</div>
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
              <div className="grid grid-cols-[1fr_2fr_2fr] gap-4 border-b py-3 text-sm">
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
                    className="inline-flex min-h-10 items-center font-medium text-primary underline underline-offset-2 hover:opacity-80 sm:min-h-8"
                  >
                    {t("compare.knownInteractions", {
                      count: (herbA.drug_interactions || []).length,
                    })}
                  </Link>
                </div>
                <div className="space-y-1 text-muted-foreground">
                  <Link
                    href={`/herbs/${slug2}#interactions`}
                    className="inline-flex min-h-10 items-center font-medium text-primary underline underline-offset-2 hover:opacity-80 sm:min-h-8"
                  >
                    {t("compare.knownInteractions", {
                      count: (herbB.drug_interactions || []).length,
                    })}
                  </Link>
                </div>
              </div>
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
                className={buttonVariants({
                  variant: "outline",
                  className: "min-h-11",
                })}
              >
                {getCompareCalculatorCtaLabel(herbB.name, locale)}
              </Link>
            )}
        </div>

        {/* Visible FAQ — must mirror FAQSchema above for rich-result eligibility */}
        {compareFaqs.length > 0 && (
          <section aria-labelledby="compare-faq-heading" className="pt-4">
            <h2
              id="compare-faq-heading"
              className="mb-3 text-xl font-semibold text-foreground"
            >
              {locale === "fr"
                ? "Questions fréquentes"
                : "Frequently asked questions"}
            </h2>
            <div className="divide-y rounded-2xl border">
              {compareFaqs.map((faq) => (
                <details key={faq.question} className="px-4 py-3">
                  <summary className="cursor-pointer font-medium text-foreground">
                    {faq.question}
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}
      </div>
    </HerbsMessagesProvider>
  );
}
