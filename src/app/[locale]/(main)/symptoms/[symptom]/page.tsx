import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import {
  StaticShieldIcon,
  StaticStethoscopeIcon,
} from "@/components/shared/static-icons";
import type { EvidenceLevel } from "@/components/herbs/evidence-grade";
import { SafetyAlert } from "@/components/herbs/safety-alert";
import {
  SymptomHerbsList,
  type SymptomHerbCardItem,
} from "@/components/symptoms/symptom-herbs-list";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { addLocalePrefix } from "@/lib/i18n/routing";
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
import { POPULAR_COMPARISONS } from "@/lib/data/popular-comparisons";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { siteUrl } from "@/lib/seo/site-url";
import { JsonLd } from "@/components/seo/json-ld";
import { PrintPageButton } from "@/components/shared/print-page-button";
import { PrintSafetyFooter } from "@/components/shared/print-safety-footer";
import { FaqSectionWithSchema } from "@/components/seo/faq-accordion";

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
  description?: string | null;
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
                "slug, name, scientific_name, evidence_level, pregnancy_safe, nursing_safe, traditional_uses, modern_uses, description, translations"
              )
          : supabase
              .from("herbs_public" as never)
              .select(
                "slug, name, scientific_name, evidence_level, pregnancy_safe, nursing_safe, traditional_uses, modern_uses, description"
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
      types: {
        "application/rss+xml": `${baseUrl}${metaLocale === "fr" ? "/rss-fr.xml" : "/rss.xml"}`,
      },
    },
    openGraph: {
      title,
      description,
      url:
        metaLocale === "fr"
          ? `${baseUrl}/fr/symptoms/${symptom}`
          : `${baseUrl}/symptoms/${symptom}`,
      siteName: "HerbAlly",
      locale: metaLocale === "fr" ? "fr_CA" : "en_US",
      alternateLocale: metaLocale === "fr" ? ["en_US"] : ["fr_CA"],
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

  const cardItems: SymptomHerbCardItem[] = herbs.map((herb) => {
    const rawLevel = herb.evidence_level || "C";
    const evidenceLevel: EvidenceLevel =
      rawLevel === "A" ||
      rawLevel === "B" ||
      rawLevel === "C" ||
      rawLevel === "D" ||
      rawLevel === "trad"
        ? rawLevel
        : "C";
    const primaryUses = herb.traditional_uses?.length
      ? herb.traditional_uses
      : herb.modern_uses?.length
        ? herb.modern_uses
        : [];
    const rawUses = primaryUses.slice(0, 3);
    const fallbackSummary =
      rawUses.length === 0 && herb.description?.trim()
        ? [herb.description.trim().split(/(?<=[.!?])\s+/)[0]]
        : [];
    return {
      slug: herb.slug,
      name: herb.name,
      scientific_name: herb.scientific_name,
      evidenceLevel,
      evidenceLabel: t(`evidence.${evidenceLevel}.label`),
      matchReason: t("symptomsPage.matchReasonSymptom", {
        symptoms: symptomMatchKeyword(symptom, locale),
      }),
      alsoListedAs:
        herb.aliases && herb.aliases.length > 0
          ? t("symptomsPage.alsoListedAs", { names: herb.aliases.join(", ") })
          : null,
      showPregnancyRisk:
        herb.pregnancy_safe === false || herb.nursing_safe === false,
      shortUses: rawUses.filter((u) => u.length <= 42),
      longUses: [...rawUses.filter((u) => u.length > 42), ...fallbackSummary],
      href: addLocalePrefix(`/herbs/${herb.slug}`, locale),
      compareHref: addLocalePrefix(
        `/compare?herb=${herb.slug}&name=${encodeURIComponent(herb.name)}`,
        locale
      ),
    };
  });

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
          inLanguage: locale === "fr" ? "fr" : "en",
          isPartOf: { "@id": `${siteUrl()}/#website` },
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
                "@type": "WebPage",
                name: herb.name,
                alternateName: herb.scientific_name,
                url: `${siteUrl()}${herbPathPrefix}${herb.slug}`,
              },
            })),
          },
        }}
      />
      <div>
        <Breadcrumbs
          items={[
            { name: t("common.breadcrumbHome"), href: "/" },
            { name: t("symptomsPage.title"), href: "/symptoms" },
            { name: pageTitle },
          ]}
        />
        <h1 className="mt-4 font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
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
      {cardItems.length > 0 ? (
        <div className="space-y-4">
          <h2 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <StaticStethoscopeIcon className="size-4" />
            <span>
              {t("symptomsDetail.herbCount", { count: cardItems.length })}
            </span>
          </h2>
          <SymptomHerbsList
            locale={locale === "fr" ? "fr" : "en"}
            evidencePrefix={t("evidence.prefix")}
            pregnancyRiskLabel={t("herbBadges.pregnancyRisk")}
            viewDetailsLabel={t("symptomsPage.viewDetails")}
            items={cardItems}
          />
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
      {(() => {
        const safeHerbs = (herbs ?? []).filter((h) => !isDangerousHerb(h.slug));
        if (safeHerbs.length < 2) return null;

        const safeBySlug = new Map(safeHerbs.map((h) => [h.slug, h]));
        const curatedMatch = POPULAR_COMPARISONS.find(
          (pair) => safeBySlug.has(pair.slug1) && safeBySlug.has(pair.slug2)
        );
        const firstHerb = curatedMatch
          ? safeBySlug.get(curatedMatch.slug1)!
          : safeHerbs[0];
        const secondHerb = curatedMatch
          ? safeBySlug.get(curatedMatch.slug2)!
          : safeHerbs[1];
        const isCurated = Boolean(curatedMatch);

        return (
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
                  `/compare/${firstHerb.slug}/vs/${secondHerb.slug}`,
                  locale
                )}
                prefetch={false}
                rel={isCurated ? undefined : "nofollow"}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <StaticShieldIcon className="size-4" />
                {firstHerb.name} vs {secondHerb.name}
              </Link>
            </div>
          </div>
        );
      })()}

      {/* Clinical Hubs Cross-Links */}
      <section
        aria-labelledby="symptom-clinical-hubs-heading"
        className="no-print glass-card mt-8 space-y-3 rounded-2xl p-5"
      >
        <h2
          id="symptom-clinical-hubs-heading"
          className="font-serif text-lg font-medium text-foreground"
        >
          {locale === "fr"
            ? "Vérifier les interactions et risques cliniques"
            : "Check Interactions & Clinical Safety Tools"}
        </h2>
        <div className="flex flex-wrap gap-2">
          {[
            {
              href: "/medications",
              en: "Medications Directory",
              fr: "Répertoire des médicaments",
            },
            {
              href: "/pregnancy",
              en: "Pregnancy & Lactation Checker",
              fr: "Vérificateur grossesse et allaitement",
            },
            {
              href: "/surgery-planner",
              en: "Pre-Surgery Hold Planner",
              fr: "Planificateur préopératoire",
            },
            {
              href: "/npn-checker",
              en: "Health Canada NPN Checker",
              fr: "Vérificateur NPN Santé Canada",
            },
            {
              href: "/compare",
              en: "Compare Herbs Side by Side",
              fr: "Comparateur de plantes",
            },
            {
              href: "/herb-drug-interactions",
              en: "Interaction & Stack Checker",
              fr: "Vérificateur d’interactions",
            },
            {
              href: "/guides",
              en: "Safety Guides",
              fr: "Guides de sécurité",
            },
          ].map((hub) => (
            <Link
              key={hub.href}
              href={addLocalePrefix(hub.href, locale)}
              prefetch={false}
              className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
            >
              {locale === "fr" ? hub.fr : hub.en}
            </Link>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <div className="no-print mt-8 flex flex-wrap items-center justify-center gap-3 text-center">
        <PrintPageButton locale={locale === "fr" ? "fr" : "en"} />
        <Link
          href={addLocalePrefix(
            `/herbalist?q=${encodeURIComponent(pageTitle)}`,
            locale
          )}
          prefetch={false}
          rel="nofollow"
          className="glass-pill inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2 text-sm font-medium text-foreground hover:bg-muted"
        >
          <StaticStethoscopeIcon className="size-4" />
          {t("symptomsDetail.askHerbalist")}
        </Link>
      </div>
      <div className="print-only mt-8">
        <PrintSafetyFooter locale={locale === "fr" ? "fr" : "en"} />
      </div>
      <FaqSectionWithSchema
        items={[
          {
            question:
              locale === "fr"
                ? `Comment choisir et vérifier une plante pour « ${pageTitle} » sans danger ?`
                : `How should I safely evaluate herbs listed for ${pageTitle}?`,
            answer:
              locale === "fr"
                ? `Cette page rassemble ${cardItems.length} fiches publiées citant « ${pageTitle} », en indiquant pour chacune le grade de preuve et les signaux de grossesse. Vérifiez toujours vos médicaments dans notre outil multi-interactions (/fr/herb-drug-interactions) avant toute prise.`
                : `This hub indexes ${cardItems.length} published monographs associated with ${pageTitle}, displaying each herb's evidence badge and pregnancy status. Always screen all botanicals against your prescriptions in the Multi-Drug Interaction Checker.`,
          },
          {
            question:
              locale === "fr"
                ? "Pourquoi certaines plantes célèbres n'apparaissent-elles pas comme recommandations pédiatriques ?"
                : "Why are quarantined or pediatric dosing protocols excluded here?",
            answer:
              locale === "fr"
                ? "HerbAlly exclut automatiquement les plantes toxiques en quarantaine (116 espèces) et réserve ses repères posologiques strictement aux adultes (18+)."
                : "HerbAlly automatically excludes its 116 permanently quarantined toxic botanicals from symptom suggestions and restricts reference dosing guidance strictly to adults aged 18+.",
          },
          {
            question:
              locale === "fr"
                ? "Puis-je vérifier un produit vendu au Canada avec son numéro NPN ?"
                : "Can I verify a store-bought supplement NPN listed under this symptom?",
            answer:
              locale === "fr"
                ? "Oui. Utilisez le décodeur NPN Santé Canada (/fr/npn-checker) pour vérifier si le produit est homologué et réellement commercialisé et tester chacun de ses ingrédients médicinaux."
                : "Yes. Enter its 8-digit code in the Health Canada NPN Checker (/npn-checker) to confirm Licensed vs. Marketed status and screen every listed medicinal ingredient.",
          },
        ]}
        locale={locale === "fr" ? "fr" : "en"}
        headingId={`symptom-${symptom}-faq`}
        className="mt-8"
      />
    </div>
  );
}
