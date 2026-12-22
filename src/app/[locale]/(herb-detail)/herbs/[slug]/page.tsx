import type { Metadata } from "next";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { unstable_cache } from "next/cache";
import { isUsablePubmedSheet } from "@/lib/pubmed/usable";
import { resolveSheetContent } from "@/lib/i18n/sheet-content";
import type { SheetContent } from "@/components/herbs/pubmed-monograph-sheet";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button-variants";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PrintSafetyFooter } from "@/components/shared/print-safety-footer";
import { ShareButtons } from "@/components/shared/share-buttons";
import { HerbSchema } from "@/components/seo/herb-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { HerbFAQSchema } from "@/components/seo/herb-faq-schema";
import { buildHerbFallbackFaqs } from "@/lib/seo/herb-faq-fallback";
import { HerbFaqSection } from "@/components/herbs/herb-faq-section";
import { AuthorByline } from "@/components/herbs/author-byline";
import { HerbPhoto } from "@/components/herbs/herb-photo";
import { HerbJumpNav } from "@/components/herbs/herb-jump-nav";
import { HerbRegulatorExcerpts } from "@/components/herbs/herb-regulator-excerpts";
import { HerbBodyContent } from "@/components/herbs/herb-body-content";
import { HerbRelatedSection } from "@/components/herbs/herb-related-grid";
import { NewsletterSignup } from "@/components/marketing/newsletter-signup";
import { ReportIssueModal } from "@/components/governance/report-issue-modal";
import {
  getAlphabeticalNeighbours,
  getSymptomPeers,
} from "@/lib/data/internal-links";
import { CitationsList, SourceAttribution } from "@/components/herbs/citations";
import { generateMonograph } from "@/lib/data/generate-monograph";
import { siteUrl } from "@/lib/seo/site-url";
import { truncateDescription } from "@/lib/seo/truncate-description";
import { isHerbIndexable } from "@/lib/seo/indexable";
import { fitTitle } from "@/lib/seo/fit-title";
import { hasDistinctCommonName } from "@/lib/seo/herb-naming";
import { addLocalePrefix } from "@/lib/i18n/routing";
import {
  getMonograph,
  hasManualMonograph,
  localizeStaticMonograph,
  type Monograph,
} from "@/lib/data/monographs";
import { getHerbSeoOverride } from "@/lib/herbs/herb-seo-overrides";
import { parseProvenance, getReviewState } from "@/lib/types/provenance";
import {
  HerbDataUnavailableError,
  herbUnavailable,
  resolveHerbOr404,
} from "@/lib/herbs/resolve-herb";
import {
  localizeHerb,
  localizeInteraction,
  redactPublicHerbFields,
} from "@/lib/utils/localize-herb";
import type { HerbWithInteractions } from "@/lib/types";
import { getAnonClient } from "@/lib/supabase/anonymous";
import { logger } from "@/lib/utils/logger";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { HerbsMessagesProvider } from "@/components/i18n/herbs-messages-provider";
import { type Locale } from "@/lib/i18n/config";
import { herbPageCopy } from "@/lib/i18n/herb-page-copy";
import { localizeSourceName } from "@/lib/i18n/localize-source";
import {
  HERB_PAGE_TTL,
  PRERENDER_HERB_LIMIT,
  computeLatestModified,
  formatCitations,
  getEvidenceLevel,
  loadFaqsCached,
  loadHerb,
  loadHerbPageBundle,
  loadMonographCached,
  loadPubmedSheetCached,
  loadRegulatoryEvidence,
  loadRelatedHerbs,
  loadSourcesCached,
  type CitationData,
} from "@/lib/herbs/herb-page-data";
import { HerbHeroV2 } from "@/components/herbs/herb-hero-v2";
import {
  sanitizeContraindicationList,
  sanitizePreSurgeryProse,
} from "@/lib/herbs/clean-faq";
import { DangerousHerbBanner } from "@/components/herbs/dangerous-herb-banner";
import { ToxicBotanicalQuarantineCard } from "@/components/herbs/toxic-botanical-quarantine-card";
import { ToxicQuarantineShell } from "@/components/herbs/toxic-quarantine-shell";
import { MainPageShell } from "@/components/layout/main-page-shell";
import { ClinicianReviewDisclosure } from "@/components/review/clinician-review-disclosure";
import { Badge } from "@/components/ui/badge";
import { HerbNarrative } from "@/components/herbs/herb-narrative";
import { InteractionsTable } from "@/components/herbs/interactions-table";
import { HERB_PHOTOS } from "@/lib/herbs/photo-credits";
import { AdSlot } from "@/components/ads/ad-slot";
import { AdCmp } from "@/components/ads/ad-cmp";
import { CmpBootstrap } from "@/components/ads/cmp-bootstrap";
import { UserInteractionAlert } from "@/components/herbs/user-interaction-alert";
import { ViewTracker } from "@/components/herbs/view-tracker";
import { GovSources } from "@/components/herbs/gov-sources";
import { RegulatoryEvidenceSection } from "@/components/herbs/regulatory-evidence";
import { compactRegulatoryEvidence } from "@/lib/herbs/regulatory-evidence";
import { HerbSources, partitionSources } from "@/components/herbs/herb-sources";
import { resolvePublicReviewerFromDb } from "@/lib/data/reviewers";
import {
  canShowDoseCalculator,
  isDangerousHerb,
} from "@/lib/data/dangerous-herbs";
import { matchGuidesForHerb } from "@/lib/guides/match-herb-guides";
import { getPopularComparisonsForHerb } from "@/lib/data/popular-comparisons";
import {
  symptomMeta,
  SYMPTOM_SLUGS,
  symptomQueryKeywords,
} from "@/lib/symptoms/symptom-meta";

// ISR: locale comes from [locale] param and no page-level code reads a request API.
export const revalidate = 604800;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  if (PRERENDER_HERB_LIMIT === 0) return [];

  const supabase = getAnonClient();
  if (!supabase) {
    logger.warn("generateStaticParams: Supabase not available at build time");
    return [];
  }

  const { data: herbs, error } = await supabase
    .from("herb_popularity")
    .select("slug")
    .order("views", { ascending: false })
    .limit(PRERENDER_HERB_LIMIT);

  if (error) {
    logger.error("generateStaticParams: herb_popularity unavailable", {
      error: error.message,
    });
  }

  return (herbs ?? []).map((h) => ({ slug: h.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const metaLocale = await getLocale();
  const bundle = await loadHerbPageBundle(slug);

  let herb: HerbWithInteractions;
  if (bundle?.herb) {
    herb = localizeHerb(
      bundle.herb as unknown as HerbWithInteractions,
      metaLocale
    );
  } else {
    try {
      const getHerbMetaCached = unstable_cache(
        async (herbSlug: string, locale: Locale) => {
          return loadHerb(herbSlug, locale);
        },
        ["herb-v10-" + slug],
        { revalidate: HERB_PAGE_TTL, tags: ["herb-" + slug] }
      );

      const result = await getHerbMetaCached(slug, metaLocale as Locale);
      if (!result.success || !result.data) {
        if (!result.success && result.reason === "unavailable") {
          herbUnavailable(result.error);
        }
        return {
          title: {
            absolute:
              metaLocale === "fr"
                ? "Plante introuvable | HerbAlly"
                : "Herb Not Found | HerbAlly",
          },
          robots: { index: false },
        };
      }
      herb = result.data;
    } catch (err) {
      if (err instanceof HerbDataUnavailableError) {
        logger.warn("herbs.detail_metadata_degraded", {
          slug,
          locale: metaLocale,
          error: err.message,
        });
        return {
          title: {
            absolute:
              metaLocale === "fr"
                ? "Fiche plante | HerbAlly"
                : "Herb Profile | HerbAlly",
          },
          robots: { index: false, follow: false },
        };
      }
      throw err;
    }
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://herbally.app";
  const frRecord = (herb.translations as Record<string, unknown> | null)?.fr;
  const hasFr =
    !!frRecord &&
    typeof frRecord === "object" &&
    Object.keys(frRecord).length > 0;
  const isDangerous = isDangerousHerb(slug);
  const keywords = isDangerous
    ? [
        herb.name,
        herb.scientific_name,
        ...(herb.common_names || []),
        ...(metaLocale === "fr"
          ? [
              "plante toxique",
              "toxicologie botanique",
              "quarantaine toxicologique",
            ]
          : [
              "poisonous plant",
              "botanical toxicology",
              "toxicology quarantine",
            ]),
      ].filter(Boolean)
    : [
        herb.name,
        herb.scientific_name,
        ...(herb.common_names || []),
        ...(herb.traditional_uses || []).slice(0, 5),
        ...(herb.active_compounds || []).slice(0, 5),
        ...(metaLocale === "fr"
          ? ["plante médicinale", "remède naturel", "phytothérapie"]
          : ["medicinal herb", "herbal remedy", "natural medicine"]),
      ].filter(Boolean);

  const herbT = await getTranslations({
    locale: metaLocale,
    namespace: "herbMeta",
  });
  const commonNames = (herb.common_names || []).slice(0, 3).join(", ");
  const scientific = herb.scientific_name;
  const distinctCommon = hasDistinctCommonName(herb);
  const seoLocale = metaLocale === "fr" ? "fr" : "en";
  const seoOverride = getHerbSeoOverride(herb.slug, seoLocale);
  const title = seoOverride
    ? seoOverride.metaTitle
    : isDangerous
      ? metaLocale === "fr"
        ? distinctCommon
          ? `${herb.name} (${scientific}) — Plante toxique en quarantaine`
          : `${scientific} : plante toxique en quarantaine`
        : distinctCommon
          ? `${herb.name} (${scientific}) — Toxic Plant Quarantine`
          : `${scientific}: Poisonous Plant Quarantine & Toxicity`
      : distinctCommon
        ? herbT("title", { name: herb.name, scientific })
        : herbT("titleBinomial", { scientific });
  const titleMeta = seoOverride
    ? fitTitle([seoOverride.metaTitle])
    : fitTitle(
        isDangerous
          ? metaLocale === "fr"
            ? distinctCommon
              ? [title, `${herb.name} — Plante toxique`, herb.name]
              : [title, `${scientific} — Plante toxique`, scientific]
            : distinctCommon
              ? [title, `${herb.name} — Poisonous Botanical`, herb.name]
              : [title, `${scientific} — Poisonous Botanical`, scientific]
          : distinctCommon
            ? [
                title,
                herbT("titleShort", { name: herb.name, scientific }),
                `${herb.name} (${scientific})`,
                herb.name,
              ]
            : [title, herbT("titleBinomialShort", { scientific }), scientific]
      );

  const description = seoOverride
    ? truncateDescription(seoOverride.metaDescription, 158)
    : isDangerous
      ? truncateDescription(
          metaLocale === "fr"
            ? `${herb.name}${distinctCommon ? ` (${scientific})` : ""} est une plante toxique en quarantaine permanente — usage humain interdit. En cas d'exposition : Centre antipoison (Canada) 1-844-764-7669, (É.-U.) 1-800-222-1222, Urgence 911.`
            : `${herb.name}${distinctCommon ? ` (${scientific})` : ""} is a permanently quarantined poisonous botanical — not for human use. If exposed: Poison Control (US) 1-800-222-1222, (Canada) 1-844-764-7669, Emergency 911.`,
          148
        )
      : commonNames
        ? truncateDescription(
            herbT("descWithNames", {
              name: herb.name,
              common: commonNames,
            }),
            148
          )
        : herb.description
          ? truncateDescription(herb.description, 148)
          : truncateDescription(
              herbT("descFallback", {
                name: herb.name,
                scientific: herb.scientific_name,
              }),
              148
            );

  const canonicalUrl =
    hasFr && metaLocale === "fr"
      ? `${baseUrl}/fr/herbs/${slug}`
      : `${baseUrl}/herbs/${slug}`;
  const isUntranslatedFrFallback = metaLocale === "fr" && !hasFr;
  const shouldNoindex = isUntranslatedFrFallback || !isHerbIndexable(slug);
  const ogTitle =
    typeof titleMeta === "string"
      ? titleMeta
      : titleMeta && typeof titleMeta === "object" && "absolute" in titleMeta
        ? String(titleMeta.absolute)
        : title;
  const ogImageUrl = `${baseUrl}${metaLocale === "fr" && hasFr ? "/fr" : ""}/herbs/${slug}/og-image`;

  return {
    title: titleMeta,
    description,
    keywords,
    alternates: hasFr
      ? {
          canonical: canonicalUrl,
          languages: {
            en: `${baseUrl}/herbs/${slug}`,
            fr: `${baseUrl}/fr/herbs/${slug}`,
            "x-default": `${baseUrl}/herbs/${slug}`,
          },
          types: {
            "application/rss+xml": `${baseUrl}${metaLocale === "fr" ? "/rss-fr.xml" : "/rss.xml"}`,
          },
        }
      : {
          canonical: canonicalUrl,
          languages: {
            en: `${baseUrl}/herbs/${slug}`,
            "x-default": `${baseUrl}/herbs/${slug}`,
          },
          types: {
            "application/rss+xml": `${baseUrl}/rss.xml`,
          },
        },
    openGraph: {
      title: ogTitle,
      description,
      url: canonicalUrl,
      type: "article",
      siteName: "HerbAlly",
      locale: metaLocale === "fr" && hasFr ? "fr_CA" : "en_US",
      ...(hasFr
        ? {
            alternateLocale: metaLocale === "fr" ? ["en_US"] : ["fr_CA"],
          }
        : {}),
      images: [
        {
          url: ogImageUrl,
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
      images: [ogImageUrl],
    },
    robots: shouldNoindex
      ? { index: false, follow: true }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        },
  };
}

export default async function HerbDetailPage({ params }: Props) {
  const { slug } = await params;
  const pageLocale = await getLocale();
  const bundle = await loadHerbPageBundle(slug);

  let herb: HerbWithInteractions;
  if (
    bundle?.herb &&
    Array.isArray((bundle.herb as Record<string, unknown>).drug_interactions)
  ) {
    const localized = redactPublicHerbFields(
      localizeHerb(bundle.herb as unknown as HerbWithInteractions, pageLocale)
    );
    herb = {
      ...localized,
      drug_interactions: (localized.drug_interactions || []).map((ix) =>
        localizeInteraction(ix, pageLocale)
      ),
    };
  } else {
    const getHerbCached = unstable_cache(
      async (herbSlug: string, locale: Locale) => loadHerb(herbSlug, locale),
      ["herb-v10-" + slug],
      { revalidate: HERB_PAGE_TTL, tags: ["herb-" + slug] }
    );
    herb = resolveHerbOr404(await getHerbCached(slug, pageLocale as Locale));
  }

  // Normalize legacy unilateral directive pre-surgery contraindications
  // (e.g., "Pre-surgery (stop 2 weeks before)") into prescriber-directed
  // peri-operative guidance across schema, FAQ, narrative, and safety panels.
  if (
    Array.isArray(herb.contraindications) &&
    herb.contraindications.length > 0
  ) {
    herb = {
      ...herb,
      contraindications: sanitizeContraindicationList(
        herb.contraindications,
        pageLocale === "fr" ? "fr" : "en"
      ),
    };
  }

  const locale = pageLocale;
  const copyLocale = locale === "fr" ? "fr" : "en";
  const isDangerous = isDangerousHerb(slug);
  const latestModified = computeLatestModified(
    herb.updated_at,
    herb.last_reviewed
  );
  const herbPageUrl = `${siteUrl()}${addLocalePrefix(`/herbs/${slug}`, locale)}`;

  if (isDangerous) {
    const t = await getTranslations({ locale });
    const herbCrumbs = [
      {
        name: t("seo.breadcrumbHome"),
        url: `${siteUrl()}${addLocalePrefix("/", locale)}`,
      },
      {
        name: t("nav.herbs"),
        url: `${siteUrl()}${addLocalePrefix("/herbs", locale)}`,
      },
      { name: herb.name, url: herbPageUrl },
    ];
    const toxicCitationUrls = [
      `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(
        `${herb.scientific_name} toxicity`
      )}`,
      `https://pubchem.ncbi.nlm.nih.gov/#query=${encodeURIComponent(
        herb.scientific_name
      )}`,
    ];

    return (
      <ToxicQuarantineShell slug={slug} locale={copyLocale}>
        <BreadcrumbListSchema items={herbCrumbs} />
        <HerbSchema
          herb={herb}
          url={herbPageUrl}
          dateModified={latestModified ?? undefined}
          isDangerous={true}
          isClinicallyReviewed={false}
          resolvedReviewer={null}
          citationUrls={toxicCitationUrls}
        />
        <DangerousHerbBanner slug={slug} locale={copyLocale} />
        <section
          aria-labelledby="toxic-quarantine-title"
          className="space-y-4 rounded-2xl border border-destructive/40 bg-card p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="destructive"
              className="h-auto max-w-full whitespace-normal text-left text-xs"
            >
              {copyLocale === "fr"
                ? "Plante toxique / à haut risque"
                : "Toxic / High-Risk Plant"}
            </Badge>
            <Badge
              variant="destructive"
              className="h-auto max-w-full whitespace-normal text-left text-xs"
            >
              {copyLocale === "fr"
                ? "Quarantaine botanique toxique permanente · Impropre à l'usage humain"
                : "Permanent Toxic Botanical Quarantine · Not for Human Use"}
            </Badge>
          </div>
          <div>
            <h1
              id="toxic-quarantine-title"
              className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
            >
              {herb.name}
            </h1>
            {(herb.scientific_name ?? "").trim().toLowerCase() !==
              (herb.name ?? "").trim().toLowerCase() && (
              <p className="mt-1 text-sm italic text-muted-foreground">
                {herb.scientific_name}
              </p>
            )}
          </div>
          <div
            aria-labelledby="toxic-quarantine-summary-heading"
            className="space-y-2 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-left"
          >
            <h2
              id="toxic-quarantine-summary-heading"
              className="eyebrow text-destructive"
            >
              {copyLocale === "fr"
                ? "Résumé de quarantaine toxicologique"
                : "Toxicology Quarantine Summary"}
            </h2>
            <p className="text-sm font-medium text-foreground">
              {copyLocale === "fr"
                ? "Usage humain : strictement interdit — plante toxique ou potentiellement mortelle."
                : "Human use: strictly prohibited — poisonous or potentially lethal botanical."}
            </p>
            <p className="text-xs font-medium text-destructive">
              {copyLocale === "fr"
                ? "En cas d'exposition : Centre antipoison (Canada) 1-844-764-7669 · Centre antipoison (É.-U.) 1-800-222-1222 · Urgence 911."
                : "If exposed: Poison Control (US) 1-800-222-1222 · Poison Control (Canada) 1-844-764-7669 · Emergency 911."}
            </p>
          </div>
        </section>
        <ToxicBotanicalQuarantineCard
          slug={slug}
          scientificName={herb.scientific_name}
          contraindications={herb.contraindications}
          sideEffects={herb.side_effects}
          locale={copyLocale}
        />
      </ToxicQuarantineShell>
    );
  }

  const [
    sources,
    dbMonograph,
    pubmedSheet,
    preGeneratedFaqs,
    regulatoryEvidence,
  ] = await Promise.all([
    loadSourcesCached(slug),
    loadMonographCached(slug),
    loadPubmedSheetCached(slug),
    loadFaqsCached(slug, pageLocale),
    loadRegulatoryEvidence(slug),
  ]);

  const provenance = parseProvenance(
    herb.provenance as Record<string, unknown> | null
  );
  const verifiedSources: string[] = (() => {
    const raw = herb.provenance as {
      verified_sources?: unknown;
      sources?: unknown;
    } | null;
    const pick = (v: unknown): string[] =>
      Array.isArray(v)
        ? v.filter((x): x is string => typeof x === "string")
        : [];
    const list = pick(raw?.verified_sources);
    return list.length ? list : pick(raw?.sources);
  })();
  const isNotManuallyVerified =
    provenance.verification_method === "unverified" ||
    provenance.verification_method === "ai_summarized";

  const codeMonograph = getMonograph(slug);
  const isManualMonograph =
    hasManualMonograph(slug) ||
    (dbMonograph?.status === "published" &&
      (dbMonograph.generation_method === "manual" ||
        Boolean(dbMonograph.reviewed_by)));

  let monograph: Monograph | null = null;
  let monographIsEnglishFallback = false;
  if (dbMonograph && (Boolean(dbMonograph.reviewed_by) || !codeMonograph)) {
    const dbSafetyNotes = dbMonograph.safety_notes as Monograph["safetyNotes"];
    const builtMonograph: Monograph = {
      slug,
      summary: (dbMonograph.summary as string) ?? "",
      mechanism: (dbMonograph.mechanism as string) ?? "",
      claims: dbMonograph.claims as Monograph["claims"],
      safetyNotes:
        Array.isArray(dbSafetyNotes) && dbSafetyNotes.length > 0
          ? dbSafetyNotes
          : (codeMonograph?.safetyNotes ?? []),
      drugInteractions:
        dbMonograph.drug_interactions as Monograph["drugInteractions"],
      pregnancyCategory:
        dbMonograph.pregnancy_category as Monograph["pregnancyCategory"],
      keyCitations: dbMonograph.key_citations as Monograph["keyCitations"],
    };

    if (isNotManuallyVerified && builtMonograph.mechanism) {
      builtMonograph.mechanism =
        copyLocale === "fr"
          ? `Les cibles moléculaires et les voies pharmacocinétiques par lesquelles les composés actifs de ${herb.name} exercent leurs effets rapportés n'ont pas encore été vérifiées dans la littérature primaire pour cette fiche. Cette monographie a été générée par IA et n'a pas encore fait l'objet d'une révision par rapport aux sources de référence. Consultez PubMed ou un professionnel qualifié pour les données mécanistiques.`
          : `The specific molecular targets and pharmacokinetic pathways by which the active compounds of ${herb.name} exert their reported effects have not been verified against primary literature for this entry. This monograph was generated by AI and has not yet been reviewed against authoritative sources. Consult PubMed or a qualified pharmacognosist for evidence-based mechanism data.`;
    }
    if (isNotManuallyVerified && builtMonograph.summary) {
      if (
        !/not been verified/i.test(builtMonograph.summary) &&
        !/AI-generated/i.test(builtMonograph.summary) &&
        !/généré par IA/i.test(builtMonograph.summary)
      ) {
        builtMonograph.summary =
          copyLocale === "fr"
            ? `${builtMonograph.summary} (Ce résumé a été généré par IA et n'a pas encore été vérifié par rapport aux sources primaires.)`
            : `${builtMonograph.summary} (This summary was AI-generated and has not been verified against primary sources.)`;
      }
    }

    const localizedMonograph = localizeStaticMonograph(
      slug,
      builtMonograph,
      copyLocale
    );
    monograph = localizedMonograph.monograph;
    monographIsEnglishFallback = localizedMonograph.isEnglishFallback;
  }

  if (!monograph) {
    if (codeMonograph) {
      const localizedMonograph = localizeStaticMonograph(
        slug,
        codeMonograph,
        copyLocale
      );
      monograph = localizedMonograph.monograph;
      monographIsEnglishFallback = localizedMonograph.isEnglishFallback;
    } else {
      monograph = generateMonograph(
        {
          ...herb,
          citations: herb.citations as unknown[] | null | undefined,
        },
        copyLocale
      );
      monographIsEnglishFallback = false;
    }
  }

  const interactions = (
    (herb.drug_interactions ||
      []) as import("@/components/herbs/interactions-table").Interaction[]
  ).filter((i) => i.publication_status !== "retracted_hold");

  const severityCounts = {
    contraindicated: interactions.filter(
      (i) => i.severity === "contraindicated"
    ).length,
    severe: interactions.filter((i) => i.severity === "severe").length,
    moderate: interactions.filter((i) => i.severity === "moderate").length,
    mild: interactions.filter((i) => i.severity === "mild").length,
  };

  const evidenceLevel = getEvidenceLevel(herb.evidence_level);
  const copy = herbPageCopy(copyLocale);
  const sheet = resolveSheetContent(
    pubmedSheet?.content as unknown as SheetContent | undefined,
    locale
  );

  const [t, tFaq, tHerbMeta] = await Promise.all([
    getTranslations({ locale }),
    getTranslations({ locale, namespace: "herbFaq" }),
    getTranslations({ locale, namespace: "herbMeta" }),
  ]);

  const herbMetaTitle = hasDistinctCommonName(herb)
    ? tHerbMeta("title", {
        name: herb.name,
        scientific: herb.scientific_name,
      })
    : tHerbMeta("titleBinomial", { scientific: herb.scientific_name });
  const herbCrumbs = [
    {
      name: t("seo.breadcrumbHome"),
      url: `${siteUrl()}${addLocalePrefix("/", locale)}`,
    },
    {
      name: t("nav.herbs"),
      url: `${siteUrl()}${addLocalePrefix("/herbs", locale)}`,
    },
    { name: herb.name, url: herbPageUrl },
  ];

  const showCalculator = canShowDoseCalculator(slug, herb.dosage_adult);
  const reviewState = getReviewState(provenance);
  const reviewInvalidated =
    reviewState?.kind === "needs_re_review" ||
    reviewState?.kind === "ai_generated" ||
    reviewState?.kind === "not_reviewed";
  const relatedSlugsList = (
    (herb as { related_slugs?: string[] | null }).related_slugs ?? []
  ).filter(Boolean);
  const [resolvedReviewer, relatedHerbs, [{ prev, next }, symptomPeers]] =
    await Promise.all([
      resolvePublicReviewerFromDb(herb.reviewed_by),
      loadRelatedHerbs(slug, herb.category_id ?? null, relatedSlugsList).catch(
        () =>
          [] as Array<{
            name: string;
            name_fr?: string | null;
            slug: string;
            scientific_name: string;
          }>
      ),
      bundle?.neighbours && Array.isArray(bundle.symptom_peers)
        ? Promise.resolve([bundle.neighbours, bundle.symptom_peers] as const)
        : Promise.all([
            getAlphabeticalNeighbours(herb.name, slug),
            getSymptomPeers(
              slug,
              (herb.symptom_keywords as string[] | null) ?? null
            ),
          ]),
    ]);
  const clinicalReviewer = resolvedReviewer;
  const hasClinicalReviewer = clinicalReviewer?.role === "clinical";
  const isClinicallyReviewed =
    !reviewInvalidated &&
    hasClinicalReviewer &&
    (reviewState?.kind === "human_reviewed" ||
      isManualMonograph ||
      (pubmedSheet?.status === "reviewed" && isUsablePubmedSheet(pubmedSheet)));

  const localizedSafetyNotes =
    copyLocale === "fr"
      ? !monographIsEnglishFallback &&
        monograph?.safetyNotes &&
        monograph.safetyNotes.length > 0
        ? monograph.safetyNotes.join(". ")
        : herb.side_effects && herb.side_effects.length > 0
          ? herb.side_effects.join(". ")
          : !dbMonograph && !hasManualMonograph(slug)
            ? (monograph?.safetyNotes?.join(". ") ?? "")
            : herb.contraindications && herb.contraindications.length > 0
              ? herb.contraindications.slice(0, 3).join(". ")
              : ""
      : monograph?.safetyNotes?.join(". ") ||
        herb.side_effects?.join(". ") ||
        "";

  const fallbackFaqs = buildHerbFallbackFaqs(
    {
      herbName: herb.name,
      scientificName: herb.scientific_name,
      uses: [...(herb.traditional_uses || []), ...(herb.modern_uses || [])],
      safetyNotes: localizedSafetyNotes,
      pregnancyCategory: monograph?.pregnancyCategory || "insufficient",
      drugInteractions: interactions.length,
      commonNames: herb.common_names || [],
      isDangerous,
      showCalculator,
    },
    (key, params) => tFaq(key as never, params as never)
  );

  const citations = formatCitations(
    herb.citations as unknown as CitationData[] | null
  );
  const registeredReviewer = resolvedReviewer;
  const lastReviewed =
    registeredReviewer && herb.last_reviewed
      ? new Date(herb.last_reviewed).toLocaleDateString(
          copyLocale === "fr" ? "fr-CA" : "en-US",
          {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          }
        )
      : undefined;
  const rawRegulatorName =
    (
      (herb.provenance as { sources?: unknown[] } | null)?.sources?.find(
        (src) =>
          typeof src === "object" &&
          src !== null &&
          (src as { type?: string }).type === "regulator"
      ) as { name?: string } | undefined
    )?.name ?? null;
  const regulatorName = rawRegulatorName
    ? localizeSourceName(rawRegulatorName, copyLocale)
    : null;
  const reviewedBy = registeredReviewer?.name;
  const reviewerCredentials =
    copyLocale === "fr"
      ? (registeredReviewer?.credentialsFr ?? registeredReviewer?.credentials)
      : registeredReviewer?.credentials;
  const rawLastVerified =
    typeof (herb.provenance as { last_verified_at?: unknown } | null)
      ?.last_verified_at === "string"
      ? ((herb.provenance as { last_verified_at?: string }).last_verified_at ??
        null)
      : null;
  const provenanceLastVerified =
    rawLastVerified &&
    rawLastVerified.startsWith("2026-06-23") &&
    reviewState?.kind !== "human_reviewed"
      ? null
      : rawLastVerified;
  const sourcesLastChecked = computeLatestModified(
    provenanceLastVerified,
    regulatoryEvidence?.retrieved_at ?? herb.updated_at ?? null
  );
  const relatedGuides = matchGuidesForHerb({
    slug,
    interactions,
    sources,
    pregnancySafe: herb.pregnancy_safe,
    pregnancySafeOral: herb.pregnancy_safe_oral,
    nursingSafe: herb.nursing_safe,
    symptomKeywords: herb.symptom_keywords,
    hasRegulatory: Boolean(regulatoryEvidence),
  });

  const imageMeta = (
    herb.provenance as {
      image?: {
        credit?: string;
        source?: string;
        publisher?: string;
        licence?: string;
        licence_url?: string;
        licenceUrl?: string;
      };
    } | null
  )?.image;

  // Keep RSC Flight payloads compact by passing only the fields read by
  // client boundaries instead of full DB rows/blobs.
  const heroHerb = {
    id: herb.id,
    slug,
    name: herb.name,
    scientific_name: herb.scientific_name,
    image_url: herb.image_url,
    pregnancy_safe: herb.pregnancy_safe,
    nursing_safe: herb.nursing_safe,
    pregnancy_safe_oral: herb.pregnancy_safe_oral,
    pregnancy_safe_topical: herb.pregnancy_safe_topical,
    nursing_safe_oral: herb.nursing_safe_oral,
    nursing_safe_topical: herb.nursing_safe_topical,
    herb_categories:
      !isDangerous && herb.herb_categories?.name
        ? { name: herb.herb_categories.name }
        : null,
    evidence_level: evidenceLevel,
    contraindications: herb.contraindications ?? null,
  };
  const compactProvenance: Record<string, unknown> = {
    verification_method: provenance.verification_method,
    verification_status: provenance.verification_status,
    verified_source_count: provenance.verified_source_count,
    verified_sources: provenance.verified_sources,
    verified_by: provenance.verified_by,
    review_status: provenance.review_status,
    reviewed_by_name: provenance.reviewed_by_name,
    reviewed_on: provenance.reviewed_on,
    review_role: provenance.review_role ?? null,
    bulk_editorial_import: provenance.bulk_editorial_import ?? null,
  };
  const tableInteractions = interactions.map((ix) => ({
    id: ix.id,
    drug_name: ix.drug_name,
    display_drug_name: (ix as { display_drug_name?: string }).display_drug_name,
    severity: ix.severity,
    description: ix.description,
    source_url: ix.source_url ?? null,
    publication_status:
      (ix as { publication_status?: string | null }).publication_status ?? null,
  }));
  const glanceInteractions = interactions.map((i) => ({
    drug_name: i.drug_name,
    display_drug_name: (i as { display_drug_name?: string }).display_drug_name,
    severity: i.severity,
    publication_status:
      (i as { publication_status?: string | null }).publication_status ?? null,
  }));
  const sanitizedPreGeneratedFaqs = preGeneratedFaqs.map((f) => ({
    ...f,
    answer: sanitizePreSurgeryProse(f.answer, copyLocale),
  }));
  const resolvedFaqs =
    !isDangerous && sanitizedPreGeneratedFaqs.length > 0
      ? sanitizedPreGeneratedFaqs.map((f) => ({
          question: f.question,
          answer: f.answer,
        }))
      : fallbackFaqs;
  const compactRegulatory = regulatoryEvidence
    ? compactRegulatoryEvidence(regulatoryEvidence, copyLocale)
    : null;
  const compactRelatedGuides = relatedGuides.map((guide) => {
    const gCopy = copyLocale === "fr" ? guide.fr : guide.en;
    return {
      slug: guide.slug,
      title: gCopy.title,
      metaDescription: gCopy.metaDescription,
    };
  });
  const popularComparisons = isDangerous
    ? []
    : getPopularComparisonsForHerb(slug, 4, copyLocale);

  const herbKeywordSet = new Set(
    ((herb.symptom_keywords as string[] | null) ?? [])
      .filter((k): k is string => typeof k === "string")
      .map((k) => k.trim().toLowerCase())
  );
  const studiedSymptomHubs =
    !isDangerous && herbKeywordSet.size > 0
      ? SYMPTOM_SLUGS.filter((symSlug) =>
          symptomQueryKeywords(symSlug).some((kw) =>
            herbKeywordSet.has(kw.toLowerCase())
          )
        )
          .slice(0, 6)
          .map((symSlug) => ({
            slug: symSlug,
            label:
              t(`symptomMeta.${symSlug}.title`) ||
              symptomMeta[symSlug]?.title ||
              symSlug,
          }))
      : [];

  return (
    <MainPageShell>
      <HerbsMessagesProvider locale={copyLocale}>
        <div className="space-y-8">
          <ViewTracker slug={slug} />
          <BreadcrumbListSchema items={herbCrumbs} />
          <HerbSchema
            herb={herb}
            url={herbPageUrl}
            dateModified={latestModified ?? undefined}
            isDangerous={isDangerous}
            isClinicallyReviewed={isClinicallyReviewed}
            resolvedReviewer={resolvedReviewer}
            citationUrls={Array.from(
              new Set([
                ...sources
                  .map((s) => s.url)
                  .filter((u): u is string => Boolean(u)),
                ...citations
                  .map(
                    (c) =>
                      c.url ||
                      (c.pmid
                        ? `https://pubmed.ncbi.nlm.nih.gov/${c.pmid}/`
                        : null)
                  )
                  .filter((u): u is string => Boolean(u)),
              ])
            )}
          />
          {!isDangerous && (
            <HerbFAQSchema
              herbName={herb.name}
              scientificName={herb.scientific_name}
              uses={[
                ...(herb.traditional_uses || []),
                ...(herb.modern_uses || []),
              ]}
              safetyNotes={localizedSafetyNotes}
              pregnancyCategory={monograph?.pregnancyCategory || "insufficient"}
              drugInteractions={interactions.length}
              isDangerous={isDangerous}
              showCalculator={showCalculator}
              preGeneratedFaqs={
                sanitizedPreGeneratedFaqs.length > 0
                  ? sanitizedPreGeneratedFaqs
                  : undefined
              }
              fallbackFaqs={fallbackFaqs}
            />
          )}

          <div className="no-print flex flex-wrap items-center justify-between gap-2 [&>nav]:mb-0">
            <Breadcrumbs
              items={[
                { name: t("common.breadcrumbHome"), href: "/" },
                { name: t("nav.herbs"), href: "/herbs" },
                { name: herb.name },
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
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t("herbDetail.backToHerbs")}
            </Link>
          </div>

          {!isDangerous && (
            <p className="text-xs text-muted-foreground italic">
              {t("herbDetail.medicalDisclaimerText")}
            </p>
          )}

          <DangerousHerbBanner slug={slug} locale={copyLocale} />
          {!isDangerous && (
            <UserInteractionAlert herbSlug={slug} herbName={herb.name} />
          )}
          <HerbHeroV2
            herb={heroHerb}
            provenance={isDangerous ? null : compactProvenance}
            pubmedSheetStatus={
              !isDangerous && pubmedSheet && isUsablePubmedSheet(pubmedSheet)
                ? pubmedSheet.status
                : null
            }
            isManualMonograph={isManualMonograph}
            showCalculator={showCalculator}
            interactions={glanceInteractions}
            safetyHref="#interactions"
          />

          {!isDangerous && (
            <p className="-mt-4 text-sm text-muted-foreground">
              <Link
                href="/methodology"
                className="inline-flex min-h-11 items-center py-2 underline-offset-4 hover:text-foreground hover:underline"
              >
                {copy.evidenceLabelsLink}
              </Link>
            </p>
          )}

          <div className="glass-card px-4 py-1.5">
            <AuthorByline
              locale={copyLocale}
              lastReviewed={isClinicallyReviewed ? latestModified : null}
              lastUpdated={herb.updated_at ?? null}
              isReviewed={isClinicallyReviewed}
              isManualMonograph={isManualMonograph}
              sourceCount={
                partitionSources(verifiedSources).referenceSources.length
              }
              reviewerName={reviewedBy}
              reviewerCredentials={reviewerCredentials}
              herbSlug={slug}
              isDangerous={isDangerous}
            />
          </div>

          <HerbJumpNav
            locale={copyLocale}
            hasInteractions={interactions.length > 0}
            isDangerous={isDangerous}
          />

          {(Boolean(herb.image_url) || Boolean(HERB_PHOTOS[slug])) && (
            <HerbPhoto
              slug={slug}
              name={herb.name}
              locale={copyLocale}
              className="mt-2"
              imageUrl={herb.image_url}
              credit={imageMeta?.credit}
              creditUrl={imageMeta?.source}
              publisher={imageMeta?.publisher}
              licence={imageMeta?.licence}
              licenceUrl={imageMeta?.licence_url ?? imageMeta?.licenceUrl}
            />
          )}

          <div id="overview" className="scroll-mt-28 space-y-8">
            {!isDangerous && !isManualMonograph && herb.description?.trim() ? (
              <p className="measure prose-body leading-relaxed text-foreground">
                {herb.description}
              </p>
            ) : null}
          </div>

          {tableInteractions.length > 0 ? (
            <section id="interactions" className="scroll-mt-28">
              <InteractionsTable
                interactions={tableInteractions}
                herbSlug={slug}
              />
            </section>
          ) : (
            !isDangerous && (
              <section
                id="interactions"
                className="no-print scroll-mt-28 herbarium-card border-amber-300/60 bg-amber-50/40 p-4 sm:p-5 dark:border-amber-800/60 dark:bg-amber-950/20"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <h2 className="text-base font-semibold text-foreground">
                      {copyLocale === "fr"
                        ? "Absence d'interaction répertoriée ≠ sécurité garantie"
                        : "No recorded interaction ≠ guaranteed safe"}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {copyLocale === "fr"
                        ? `Aucune interaction médicamenteuse n'est encore enregistrée dans notre base pour ${herb.name}. Vérifiez toujours vos médicaments et vos produits NPN avec un pharmacien.`
                        : `No drug interactions are currently logged in our database for ${herb.name}. Always screen your full prescription stack and product NPN with a pharmacist.`}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Link
                      href={`/herb-drug-interactions?herb=${slug}`}
                      rel="nofollow"
                      className={buttonVariants({
                        size: "sm",
                        className: "min-h-11",
                      })}
                    >
                      {copyLocale === "fr"
                        ? "Vérifier mes médicaments"
                        : "Screen Medications"}
                    </Link>
                    <Link
                      href="/npn-checker"
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "min-h-11",
                      })}
                    >
                      {copyLocale === "fr" ? "Décodeur NPN" : "NPN Decoder"}
                    </Link>
                  </div>
                </div>
              </section>
            )
          )}

          {!isDangerous && (
            <HerbSources
              sources={verifiedSources}
              lastChecked={sourcesLastChecked}
              label={copy.sources.label}
              checkedLabel={copy.sources.checkedLabel}
              countLabel={copy.sources.count}
              taxonomyLabel={copy.sources.taxonomyLabel}
              historicalLabel={copy.sources.historicalLabel}
              note={copy.sources.note}
              locale={copyLocale}
            />
          )}

          <HerbRegulatorExcerpts
            herbName={herb.name}
            sources={sources}
            copy={copy}
            filter="modern"
            isDangerous={isDangerous}
            locale={copyLocale}
          />

          <div id="dosage-safety" className="scroll-mt-28 space-y-8">
            <HerbNarrative
              herb={herb}
              interactionCount={interactions.length}
              locale={copyLocale}
              isDangerous={isDangerous}
            />

            <HerbBodyContent
              herb={herb}
              compactProvenance={compactProvenance}
              monograph={monograph}
              monographIsEnglishFallback={monographIsEnglishFallback}
              isManualMonograph={isManualMonograph}
              isClinicallyReviewed={isClinicallyReviewed}
              showCalculator={showCalculator}
              lastReviewed={lastReviewed}
              reviewedBy={reviewedBy}
              regulatorName={regulatorName}
              interactions={interactions}
              severityCounts={severityCounts}
              locale={copyLocale}
              copy={copy}
              pubmedSheet={pubmedSheet}
              sheet={sheet}
            />
          </div>

          <CmpBootstrap />
          <AdCmp />
          {!isDangerous && (
            <AdSlot
              slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_HERB}
              format="auto"
              className="my-8 min-h-[100px] no-print"
            />
          )}

          <section id="sources" className="cv-auto scroll-mt-28 pt-4">
            <h2 className="mb-3 flex items-center gap-2 text-xl font-semibold text-foreground">
              {t("herbDetail.sourcesAndCitations")}
            </h2>
            <CitationsList citations={citations} />
          </section>

          {isClinicallyReviewed && (
            <SourceAttribution
              reviewedBy={reviewedBy}
              reviewerCredentials={reviewerCredentials}
              lastReviewed={lastReviewed}
            />
          )}

          {!isDangerous && (
            <>
              <RegulatoryEvidenceSection
                evidence={compactRegulatory?.evidence ?? null}
                isHomeopathic={compactRegulatory?.isHomeopathic}
                locale={copyLocale}
                isDangerous={isDangerous}
                className="cv-auto mt-4"
              />

              <GovSources
                slug={slug}
                displayName={herb.name}
                monographSources={sources}
              />
            </>
          )}

          {!isDangerous && <HerbFaqSection faqs={resolvedFaqs} />}

          {!isDangerous && !isClinicallyReviewed && (
            <ClinicianReviewDisclosure
              locale={copyLocale}
              targetType="herb"
              herbSlug={slug}
              recordTitle={herb.name}
              showBanner
            />
          )}

          <HerbRegulatorExcerpts
            herbName={herb.name}
            sources={sources}
            copy={copy}
            filter="historical"
            isDangerous={isDangerous}
            locale={copyLocale}
          />

          {showCalculator && (
            <section
              aria-label={t("herbDetail.calculatorCtaTitle", {
                name: herb.name,
              })}
              className="no-print herbarium-card p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-foreground">
                    {t("herbDetail.calculatorCtaTitle", { name: herb.name })}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {t("herbDetail.calculatorCtaBody")}
                  </p>
                </div>
                <Link
                  href={`/calculator?herb=${slug}`}
                  rel="nofollow"
                  className={buttonVariants({
                    variant: "outline",
                    className: "min-h-11",
                  })}
                >
                  {t("herbDetail.calculateDose")}
                </Link>
              </div>
            </section>
          )}

          {!isDangerous && !isManualMonograph && (
            <PrintSafetyFooter locale={copyLocale} />
          )}

          <ShareButtons
            title={`${herbMetaTitle} - HerbAlly`}
            url={herbPageUrl}
            className="pt-4 no-print"
          />

          {!isDangerous && (
            <>
              <HerbRelatedSection
                locale={copyLocale}
                herbSlug={slug}
                herbName={herb.name}
                interactions={glanceInteractions.slice(0, 6)}
                prev={prev}
                next={next}
                symptomPeers={symptomPeers}
                symptomHubs={studiedSymptomHubs}
                relatedHerbs={relatedHerbs}
                relatedHeading={t("herbDetail.relatedHerbs")}
                relatedGuides={compactRelatedGuides}
                popularComparisons={popularComparisons}
              />

              <div className="no-print">
                <NewsletterSignup locale={copyLocale} />
              </div>

              <div className="no-print">
                <ReportIssueModal
                  locale={copyLocale}
                  surfaceUrl={`/herbs/${slug}`}
                  contextLabel={herb.name}
                />
              </div>
            </>
          )}
        </div>
      </HerbsMessagesProvider>
    </MainPageShell>
  );
}
