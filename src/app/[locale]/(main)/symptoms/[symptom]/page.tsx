import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import {
  StaticAlertTriangleIcon,
  StaticArrowRightIcon,
  StaticShieldIcon,
  StaticStethoscopeIcon,
} from "@/components/shared/static-icons";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EvidenceGradeBadgeStatic } from "@/components/herbs/evidence-grade-badge-static";
import type { EvidenceLevel } from "@/components/herbs/evidence-grade";
import { SafetyAlert } from "@/components/herbs/safety-alert";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";
import { notFound } from "next/navigation";
import { getAnonClient } from "@/lib/supabase/anonymous";
import {
  dedupeSymptomResults,
  localizeSymptomHerb,
} from "@/lib/search/symptom-results";
import {
  SYMPTOM_SLUGS,
  symptomMatchKeyword,
  symptomMeta,
  symptomQueryKeywords,
} from "@/lib/symptoms/symptom-meta";
import { isSymptomHubPopulated } from "@/lib/symptoms/hub-coverage";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { siteUrl } from "@/lib/seo/site-url";
import { JsonLd } from "@/components/seo/json-ld";

// ISR. The locale is a root param, so static generation no longer throws; the
// slug set is finite (SYMPTOM_SLUGS), and unknown slugs still render notFound.
// Three days: symptom hubs change only when their herbs change, and admin
// edits revalidate this path on demand.
export const revalidate = 259200;

type Props = { params: Promise<{ symptom: string }> };

type SymptomHerb = {
  slug: string;
  name: string;
  scientific_name: string;
  evidence_level: string | null;
  pregnancy_safe: boolean | null;
  nursing_safe: boolean | null;
  traditional_uses: string[] | null;
  modern_uses: string[] | null;
  aliases?: string[];
  translations?: unknown;
};

/**
 * One query per request, shared by generateMetadata and the page body.
 *
 * generateMetadata needs the row count to decide the robots tag, and the body
 * needs the rows; `cache` keeps both from hitting Supabase twice. Four hubs
 * (bloodPressure, hormonal, prostate, diabetes) currently match zero published
 * herbs — they rendered "no herbs yet" while sitting in the sitemap, which is
 * the soft-404 shape Google files under "crawled - currently not indexed".
 */
const QUERY_TIMEOUT_MS = 8_000;

/** Reject instead of hanging when the database stops answering. */
function withTimeout<T>(query: PromiseLike<T>, ms: number): Promise<T> {
  return Promise.race([
    Promise.resolve(query),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`query timed out after ${ms}ms`)), ms)
    ),
  ]);
}

const loadSymptomHerbs = cache(
  async (symptom: string, locale: string): Promise<SymptomHerb[]> => {
    const meta = symptomMeta[symptom];
    const supabase = getAnonClient();
    if (!meta || !supabase) return [];
    try {
      // Bounded: an unresponsive database must not hang a prerender until
      // Next's 60s page budget kills the build. 2026-11-02 a wedged PostgREST
      // failed the whole production deploy this way.
      const baseQuery =
        locale === "fr"
          ? supabase
              .from("herbs_public" as never)
              .select(
                "slug, name, scientific_name, evidence_level, pregnancy_safe, nursing_safe, traditional_uses, modern_uses, translations"
              )
          : supabase
              .from("herbs_public" as never)
              .select(
                "slug, name, scientific_name, evidence_level, pregnancy_safe, nursing_safe, traditional_uses, modern_uses"
              );
      const { data } = await withTimeout(
        baseQuery
          .eq("is_published", true)
          .overlaps("symptom_keywords", symptomQueryKeywords(symptom))
          .order("evidence_level", { ascending: true })
          .limit(20),
        QUERY_TIMEOUT_MS
      );
      // Translate before de-duplicating: de-dup is by scientific name, the
      // first row wins, and merged alias names must already be localized so
      // they do not stay English on French pages. The match itself is
      // unchanged — this page's query already requires the keyword overlap.
      return dedupeSymptomResults(
        (data || []).map((herb) => localizeSymptomHerb(herb, locale))
      );
    } catch {
      // Fall through to the empty state rather than failing the page.
      return [];
    }
  }
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { symptom } = await params;
  const meta = symptomMeta[symptom];
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://herbally.app";
  const metaLocale = await getLocale();
  if (!meta) {
    return {
      title: {
        absolute:
          metaLocale === "fr"
            ? "Symptôme introuvable | HerbAlly"
            : "Not Found | HerbAlly",
      },
      robots: { index: false },
    };
  }
  // Localize title/description from the dictionary when translations exist;
  // fall back to the English symptomMeta copy (desc is empty in en.json, so
  // the || fallback yields the English description there too).
  const t = await getTranslations({ locale: metaLocale });
  const title = t(`symptomMeta.${symptom}.title`) || meta.title;
  const description = t(`symptomMeta.${symptom}.desc`) || meta.description;
  // Deliberately NOT the herb query: running it here doubled the Supabase
  // round-trips per hub during static generation, the pool saturated, and every
  // symptom prerender blew the 60s page budget (failed prod deploy, 2026-11-02).
  // Coverage is one memoised column read shared by the whole process.
  const populated = await isSymptomHubPopulated(symptom);
  return {
    title,
    description,
    keywords: meta.keywords,
    // An empty hub is not a page worth indexing; it stays crawlable and
    // linked so it starts ranking the moment data lands.
    ...(populated ? {} : { robots: { index: false, follow: true } }),
    alternates: {
      canonical:
        metaLocale === "fr"
          ? `${baseUrl}/fr/symptoms/${symptom}`
          : `${baseUrl}/symptoms/${symptom}`,
      languages: {
        en: `${baseUrl}/symptoms/${symptom}`,
        fr: `${baseUrl}/fr/symptoms/${symptom}`,
        "x-default": `${baseUrl}/symptoms/${symptom}`,
      },
    },
    openGraph: {
      title,
      description,
      url:
        metaLocale === "fr"
          ? `${baseUrl}/fr/symptoms/${symptom}`
          : `${baseUrl}/symptoms/${symptom}`,
      // A child openGraph object replaces the root one wholesale, so the
      // inherited 1200×630 card has to be restated here or the page ships
      // twitter:card=summary_large_image with no image.
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    // Same inheritance problem on the Twitter side: without this block the
    // card carried the homepage title and description.
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/twitter-image"],
    },
  };
}

export async function generateStaticParams() {
  return SYMPTOM_SLUGS.map((symptom) => ({ symptom }));
}

export default async function SymptomDetailPage({ params }: Props) {
  const { symptom } = await params;
  const meta = symptomMeta[symptom];

  const locale = await getLocale();
  const t = await getTranslations({ locale });
  if (!meta) {
    notFound();
  }

  const herbs = (await loadSymptomHerbs(symptom, locale)).filter(
    (h) => !isDangerousHerb(h.slug)
  );

  const pageTitle =
    locale === "fr"
      ? t(`symptomMeta.${symptom}.title`) || meta.title
      : meta.title;
  const pageDescription =
    locale === "fr"
      ? t(`symptomMeta.${symptom}.desc`) || meta.description
      : meta.description;

  // JSON-LD must describe the page that actually rendered: a /fr page that
  // declares English URLs competes with its own EN twin instead of pairing
  // with it through hreflang.
  const prefix = locale === "fr" ? "/fr" : "";
  const symptomPath = `${prefix}/symptoms/${symptom}`;
  const herbPathPrefix = `${prefix}/herbs/`;

  return (
    <div className="space-y-8">
      <BreadcrumbListSchema
        items={[
          { name: t("common.home"), url: locale === "fr" ? "/fr" : "/" },
          {
            name: t("symptomsPage.title"),
            url: locale === "fr" ? "/fr/symptoms" : "/symptoms",
          },
          { name: pageTitle, url: symptomPath },
        ]}
      />
      <JsonLd
        id={`symptom-${symptom}-structured-data`}
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: pageTitle,
          description: pageDescription,
          url: `${siteUrl()}${symptomPath}`,
          mainEntity: {
            "@type": "ItemList",
            name: pageTitle,
            itemListElement: herbs.map((herb, idx) => ({
              "@type": "ListItem",
              position: idx + 1,
              item: {
                "@type": "DietarySupplement",
                name: herb.name,
                alternateName: herb.scientific_name,
                url: `${siteUrl()}${herbPathPrefix}${herb.slug}`,
              },
            })),
          },
        }}
      />
      <div>
        <Link
          href={addLocalePrefix("/symptoms", locale)}
          prefetch={false}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors"
        >
          ← {t("symptomsPage.allSymptoms")}
        </Link>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-foreground">
          {pageTitle}
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">{pageDescription}</p>
      </div>

      {/* Medical Disclaimer */}
      <SafetyAlert
        severity="info"
        title={t("symptomsDetail.medicalDisclaimer")}
      >
        {t("symptomsDetail.medicalDisclaimerText")}
      </SafetyAlert>

      {/* Herb Results */}
      {herbs && herbs.length > 0 ? (
        <div className="space-y-4">
          <h2 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <StaticStethoscopeIcon className="size-4" />
            <span>
              {t("symptomsDetail.herbCount", { count: herbs.length })}
            </span>
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {herbs.map((herb, idx) => {
              const rawLevel = herb.evidence_level || "C";
              const level: EvidenceLevel =
                rawLevel === "A" ||
                rawLevel === "B" ||
                rawLevel === "C" ||
                rawLevel === "D" ||
                rawLevel === "trad"
                  ? rawLevel
                  : "C";

              return (
                <Link
                  key={herb.slug}
                  href={addLocalePrefix(`/herbs/${herb.slug}`, locale)}
                  prefetch={false}
                  className={cn("group min-w-0", idx >= 4 && "cv-auto")}
                >
                  <Card className="herbarium-card glass-card-interactive h-full">
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-serif text-base font-medium text-foreground group-hover:text-primary transition-colors">
                            {herb.name}
                          </h3>
                          <p className="text-sm italic text-muted-foreground">
                            {herb.scientific_name}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {t("symptomsPage.matchReasonSymptom", {
                              symptoms: symptomMatchKeyword(symptom, locale),
                            })}
                          </p>
                          {herb.aliases && herb.aliases.length > 0 && (
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {t("symptomsPage.alsoListedAs", {
                                names: herb.aliases.join(", "),
                              })}
                            </p>
                          )}
                        </div>
                        <EvidenceGradeBadgeStatic
                          level={level}
                          prefix={t("evidence.prefix")}
                          label={t(`evidence.${level}.label`)}
                        />
                      </div>
                      {(() => {
                        const rawUses = (
                          herb.traditional_uses ||
                          herb.modern_uses ||
                          []
                        ).slice(0, 3);
                        const shortUses = rawUses.filter((u) => u.length <= 42);
                        const longUses = rawUses.filter((u) => u.length > 42);
                        const showRisk =
                          herb.pregnancy_safe === false ||
                          herb.nursing_safe === false;
                        return (
                          <>
                            {(showRisk || shortUses.length > 0) && (
                              <div className="mt-2.5 flex flex-wrap gap-1.5">
                                {showRisk && (
                                  <Badge
                                    variant="destructive"
                                    className="gap-1 text-xs"
                                  >
                                    <StaticAlertTriangleIcon className="size-3 shrink-0" />
                                    {t("herbBadges.pregnancyRisk")}
                                  </Badge>
                                )}
                                {shortUses.map((use: string) => (
                                  <Badge
                                    key={use}
                                    variant="outline"
                                    className="text-xs"
                                  >
                                    {use}
                                  </Badge>
                                ))}
                              </div>
                            )}
                            {longUses.length > 0 && (
                              <ul className="mt-2.5 space-y-1 text-xs leading-relaxed text-muted-foreground">
                                {longUses.map((use: string) => (
                                  <li
                                    key={use}
                                    className="flex items-start gap-2"
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/70"
                                    />
                                    <span className="line-clamp-2">{use}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </>
                        );
                      })()}
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary">
                        {t("symptomsPage.viewDetails")}{" "}
                        <StaticArrowRightIcon className="size-3" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            {t("symptomsDetail.noHerbsYet")}
          </p>
          <Link
            href={addLocalePrefix("/herbs", locale)}
            prefetch={false}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            {t("herbs.browseAll")}
          </Link>
        </div>
      )}

      {/* Compare CTA */}
      {herbs && herbs.length >= 2 && (
        <div className="glass-panel-hero mt-8 rounded-2xl p-6 text-center">
          <h2 className="text-xl font-bold text-foreground">
            {t("symptomsDetail.compareThese")}
          </h2>
          <p className="mt-2 text-muted-foreground">
            {t("symptomsDetail.compareDesc")}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link
              href={addLocalePrefix(
                `/compare/${herbs[0].slug}/vs/${herbs[1].slug}`,
                locale
              )}
              prefetch={false}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <StaticShieldIcon className="size-4" />
              {herbs[0].name} vs {herbs[1].name}
            </Link>
          </div>
        </div>
      )}

      {/* Bottom CTA */}
      <div className="mt-8 text-center">
        <Link
          href={addLocalePrefix(
            `/herbalist?q=${encodeURIComponent(pageTitle)}`,
            locale
          )}
          prefetch={false}
          className="glass-pill inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2 text-sm font-medium text-foreground hover:bg-muted"
        >
          <StaticStethoscopeIcon className="size-4" />
          {t("symptomsDetail.askHerbalist")}
        </Link>
      </div>
    </div>
  );
}
