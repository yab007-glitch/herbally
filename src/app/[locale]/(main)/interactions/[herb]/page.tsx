import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import {
  StaticCalculatorIcon,
  StaticInfoIcon,
  StaticLeafIcon,
} from "@/components/shared/static-icons";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { siteUrl } from "@/lib/seo/site-url";
import { buildEditorPersonSchema } from "@/lib/seo/editor-person";
import { fitTitle } from "@/lib/seo/fit-title";
import { truncateDescription } from "@/lib/seo/truncate-description";
import { CopyInteractionSummaryButton } from "@/components/interactions/copy-interaction-summary-button";
import {
  HerbInteractionsRadarHub,
  type InteractionHubPairItem,
} from "@/components/interactions/interaction-radar-bridge";
import { ToolsMessagesProvider } from "@/components/i18n/tools-messages-provider";
import { UserInteractionAlert } from "@/components/herbs/user-interaction-alert";
import { PrintPageButton } from "@/components/shared/print-page-button";
import { PrintSafetyFooter } from "@/components/shared/print-safety-footer";
import { getHerbBySlug } from "@/lib/actions/herbs";
import {
  HerbDataUnavailableError,
  resolveHerbOr404,
} from "@/lib/herbs/resolve-herb";
import { logger } from "@/lib/utils/logger";
import {
  getHerbPairs,
  type InteractionPair,
  type InteractionSeverity,
} from "@/lib/interactions/pairs";
import {
  InteractionDataUnavailableError,
  isStubSupabase,
} from "@/lib/interactions/errors";
import {
  isKnownUnresolvedPairCollision,
  pairPath,
} from "@/lib/interactions/pair-url";
import { findCollisionsForHerb } from "@/lib/interactions/drug-matching-unified";
import {
  getCollisionWarningBanner,
  getInteractionStatusBadge,
  isIndexableInteractionRecord,
  summarizeInteractionPublicationStatus,
} from "@/lib/interactions/evidence";
import { getInteractionHubSeoOverride } from "@/lib/interactions/interaction-hub-seo";
import { SEVERITY_WEIGHT } from "@/lib/interactions/stack";
import { formatCitationLabel } from "@/lib/interactions/format-display";
import { getPopularComparisonsForHerb } from "@/lib/data/popular-comparisons";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { JsonLd } from "@/components/seo/json-ld";
import { buttonVariants } from "@/components/ui/button-variants";
import {
  canShowDoseCalculator,
  isDangerousHerb,
} from "@/lib/data/dangerous-herbs";
import { GSC_PROTECTED_TOXIC_SLUGS } from "@/lib/seo/indexable";
import { FaqSectionWithSchema } from "@/components/seo/faq-accordion";
import { DangerousHerbBanner } from "@/components/herbs/dangerous-herb-banner";

export const revalidate = 86400;
export const dynamicParams = true;

export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ herb: string }> };

const loadHerbAndPairs = cache(async (herbSlug: string, locale: string) => {
  const [herbResult, rawPairs] = await Promise.all([
    getHerbBySlug(herbSlug, { locale, skipCookies: true }),
    getHerbPairs(herbSlug, locale).catch((err) => {
      if (err instanceof InteractionDataUnavailableError && isStubSupabase()) {
        return [] as InteractionPair[];
      }
      throw err;
    }),
  ]);
  const pairs = rawPairs.filter(
    (p) => p.publicationStatus !== "retracted_hold"
  );
  return { herbResult, pairs };
});

function severityLabel(severity: InteractionSeverity, fr: boolean): string {
  if (fr) {
    switch (severity) {
      case "contraindicated":
        return "Contre-indiqué";
      case "severe":
        return "Grave";
      case "moderate":
        return "Modéré";
      default:
        return "Léger";
    }
  }
  return severity.charAt(0).toUpperCase() + severity.slice(1);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { herb: herbSlug } = await params;
  const locale = await getLocale();
  const fr = locale === "fr";
  let herbResult: Awaited<ReturnType<typeof loadHerbAndPairs>>["herbResult"];
  let pairs: InteractionPair[];
  let herb: ReturnType<typeof resolveHerbOr404>;
  try {
    ({ herbResult, pairs } = await loadHerbAndPairs(herbSlug, locale));
    herb = resolveHerbOr404(herbResult);
  } catch (err) {
    if (
      err instanceof InteractionDataUnavailableError ||
      err instanceof HerbDataUnavailableError
    ) {
      logger.warn("interactions.herb_hub_metadata_degraded", {
        herbSlug,
        locale,
        error: err.message,
      });
      return {
        title: {
          absolute: fr
            ? "Interactions médicamenteuses | HerbAlly"
            : "Herb Drug Interactions | HerbAlly",
        },
        robots: { index: false, follow: false },
      };
    }
    throw err;
  }

  const baseUrl = siteUrl();
  const path = `/interactions/${herb.slug}`;
  const frRecord = (
    herb.translations as { fr?: { description?: string } } | null
  )?.fr;
  const hasFr = Boolean(frRecord?.description || pairs.some((p) => p.hasFr));
  const hubOverride = getInteractionHubSeoOverride(herb.slug, fr ? "fr" : "en");
  const medCountLabel = fr
    ? `${pairs.length} médicament${pairs.length > 1 ? "s" : ""}`
    : `${pairs.length} ${pairs.length === 1 ? "Medication" : "Medications"}`;
  const topDrugNames = pairs
    .slice(0, 3)
    .map((p) => p.drugName)
    .filter(Boolean)
    .join(", ");

  const title = fitTitle(
    hubOverride
      ? [hubOverride.metaTitle]
      : fr
        ? [
            `${herb.name} : interactions médicamenteuses (${pairs.length})`,
            `${herb.name} et médicaments : interactions`,
          ]
        : [
            `${herb.name} Drug Interactions (${medCountLabel})`,
            `${herb.name} Drug & Medication Interactions`,
          ]
  );

  const description = truncateDescription(
    hubOverride
      ? hubOverride.metaDescription
      : fr
        ? pairs.length > 0
          ? `${pairs.length} médicament${pairs.length > 1 ? "s" : ""} avec interaction documentée pour ${herb.name} (${herb.scientific_name}${topDrugNames ? `, dont ${topDrugNames}` : ""}) : gravité et sources.`
          : `Consultez les données actuelles d'interactions médicamenteuses pour ${herb.name} (${herb.scientific_name}) et vérifiez votre combinaison.`
        : pairs.length > 0
          ? `${pairs.length} prescription medication${pairs.length === 1 ? "" : "s"} documented to interact with ${herb.name} (${herb.scientific_name}${topDrugNames ? `, incl. ${topDrugNames}` : ""}). Citations.`
          : `Check drug interaction status for ${herb.name} (${herb.scientific_name}) and screen combinations against medications.`,
    158
  );

  const canonicalUrl =
    hasFr && fr ? `${baseUrl}/fr${path}` : `${baseUrl}${path}`;
  const ogTitle =
    typeof title === "string"
      ? title
      : title && "absolute" in title
        ? title.absolute
        : `${herb.name} Interactions`;

  const hasIndexable =
    (!isDangerousHerb(herb.slug) || GSC_PROTECTED_TOXIC_SLUGS.has(herb.slug)) &&
    pairs.some((p) =>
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

  return {
    title,
    description,
    ...(!hasIndexable || (fr && !hasFr)
      ? { robots: { index: false, follow: true } }
      : {}),
    alternates: hasFr
      ? {
          canonical: canonicalUrl,
          languages: {
            en: `${baseUrl}${path}`,
            fr: `${baseUrl}/fr${path}`,
            "x-default": `${baseUrl}${path}`,
          },
        }
      : {
          canonical: `${baseUrl}${path}`,
          languages: {
            en: `${baseUrl}${path}`,
            "x-default": `${baseUrl}${path}`,
          },
        },
    openGraph: {
      title: ogTitle,
      description,
      url: canonicalUrl,
      type: "article",
      images: [
        {
          url: `${baseUrl}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: fr
            ? `Interactions médicamenteuses : ${herb.name}`
            : `${herb.name} drug interactions`,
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

export default async function HerbInteractionsHubPage({ params }: Props) {
  const { herb: herbSlug } = await params;
  const locale = await getLocale();
  const fr = locale === "fr";
  const tCommon = await getTranslations({ locale, namespace: "common" });

  const { herbResult, pairs } = await loadHerbAndPairs(herbSlug, locale);
  const herb = resolveHerbOr404(herbResult);

  const sortedPairs: InteractionPair[] = [...pairs]
    .filter((p) => p.publicationStatus !== "retracted_hold")
    .sort((a, b) => {
      const sevDiff =
        (SEVERITY_WEIGHT[b.severity] ?? 0) - (SEVERITY_WEIGHT[a.severity] ?? 0);
      if (sevDiff !== 0) return sevDiff;
      return (a.localizedDrugName || a.drugName).localeCompare(
        b.localizedDrugName || b.drugName
      );
    });

  const baseUrl = siteUrl();
  const pageUrl = `${baseUrl}${fr ? "/fr" : ""}/interactions/${herb.slug}`;
  const title = fr
    ? `${herb.name} : interactions médicamenteuses`
    : `${herb.name} Drug Interactions`;
  const description = fr
    ? `${sortedPairs.length} interaction${sortedPairs.length > 1 ? "s" : ""} documentée${sortedPairs.length > 1 ? "s" : ""} entre ${herb.name} et les médicaments.`
    : `${sortedPairs.length} documented drug interaction${sortedPairs.length === 1 ? "" : "s"} for ${herb.name}.`;

  const allClinicianApproved =
    sortedPairs.length > 0 &&
    sortedPairs.every((p) => p.clinicalActionStatus === "clinician_approved");

  const hubPairs: InteractionHubPairItem[] = sortedPairs.map((pair) => {
    const pub = getInteractionStatusBadge(
      pair.publicationStatus,
      fr ? "fr" : "en"
    );
    return {
      id: pair.id,
      drugName: pair.drugName,
      localizedDrugName: pair.localizedDrugName ?? null,
      drugSlug: pair.drugSlug,
      severity: pair.severity,
      evidenceLevel: pair.evidenceLevel,
      description: pair.description,
      mechanism: pair.mechanism,
      sourceUrl: pair.sourceUrl,
      citationLabel: pair.sourceUrl
        ? formatCitationLabel(pair.source, pair.sourceUrl, fr ? "fr" : "en")
        : pair.source
          ? formatCitationLabel(pair.source, null, fr ? "fr" : "en")
          : fr
            ? "Pharmacologie clinique répertoriée"
            : "Recorded clinical pharmacology",
      statusBadgeLabel: pub.label,
      statusBadgeToneClass: pub.toneClass,
      pairHref: addLocalePrefix(pairPath(pair.herbSlug, pair.drugName), locale),
      drugHref: addLocalePrefix(`/medications/${pair.drugSlug}`, locale),
    };
  });

  const summaryText = fr
    ? [
        `HerbAlly — Interactions médicamenteuses pour ${herb.name} (${herb.scientific_name})`,
        `${sortedPairs.length} interaction${sortedPairs.length > 1 ? "s" : ""} documentée${sortedPairs.length > 1 ? "s" : ""}`,
        ...sortedPairs
          .slice(0, 12)
          .map(
            (p) =>
              `• ${p.localizedDrugName || p.drugName} (${severityLabel(p.severity, true)}): ${p.description}`
          ),
        `URL : ${pageUrl}`,
        "Note : Référence éducative uniquement — confirmez avec votre pharmacien.",
      ].join("\n")
    : [
        `HerbAlly — Drug Interactions for ${herb.name} (${herb.scientific_name})`,
        `${sortedPairs.length} documented interaction${sortedPairs.length === 1 ? "" : "s"}`,
        ...sortedPairs
          .slice(0, 12)
          .map(
            (p) =>
              `• ${p.drugName} (${severityLabel(p.severity, false)}): ${p.description}`
          ),
        `URL: ${pageUrl}`,
        "Note: Educational reference only — confirm with your pharmacist.",
      ].join("\n");

  const isProtectedToxic = isDangerousHerb(herb.slug);
  const topDrugNames = sortedPairs
    .slice(0, 4)
    .map((p) => (fr && p.localizedDrugName) || p.drugName)
    .filter(Boolean);
  const topSeverityLabels = sortedPairs
    .slice(0, 2)
    .map(
      (p) =>
        `${(fr && p.localizedDrugName) || p.drugName} (${severityLabel(p.severity, fr)})`
    );

  const hubFaqs = isProtectedToxic
    ? []
    : fr
      ? [
          {
            question: `Quels médicaments peuvent interagir avec ${herb.name} ?`,
            answer:
              sortedPairs.length > 0
                ? `${sortedPairs.length} médicament${sortedPairs.length > 1 ? "s" : ""} ou classe${sortedPairs.length > 1 ? "s" : ""} thérapeutique${sortedPairs.length > 1 ? "s" : ""} figurent dans notre tableau pour ${herb.name} (${herb.scientific_name}), dont ${topDrugNames.join(", ")}. Chaque fiche précise le mécanisme, le niveau de preuve et la source primaire.`
                : `Aucune interaction structurée n'est encore enregistrée pour ${herb.name} dans notre table actuelle. L'absence de fiche ne démontre pas l'innocuité — vérifiez vos combinaisons avec un pharmacien.`,
          },
          {
            question: `Quelle différence entre usage alimentaire et supplément concentré de ${herb.name} ?`,
            answer: `Les extraits concentrés, teintures ou gélules apportent des doses beaucoup plus élevées de composés actifs (alcaloïdes, polyphénols ou modulateurs CYP/P-gp) qu'un usage culinaire courant. Apportez la liste complète de vos produits (avec numéro NPN le cas échéant) à votre pharmacien.`,
          },
          ...(topSeverityLabels.length > 0
            ? [
                {
                  question: `Quels signaux prioritaires surveiller avec ${herb.name} ?`,
                  answer: `Les signaux les plus élevés répertoriés concernent ${topSeverityLabels.join(" et ")}. Vérifiez votre dossier complet dans notre outil multi-plantes et faites valider tout changement par un pharmacien ou médecin (0 / 655 paires signées par un clinicien externe à ce jour).`,
                },
              ]
            : []),
        ]
      : [
          {
            question: `Which medications can interact with ${herb.name}?`,
            answer:
              sortedPairs.length > 0
                ? `Our curated dataset lists ${sortedPairs.length} medication${sortedPairs.length === 1 ? "" : "s"} or drug classes with documented interactions for ${herb.name} (${herb.scientific_name}), including ${topDrugNames.join(", ")}. Open any pair below for mechanism summaries, evidence grading, and primary citations.`
                : `No curated drug interaction pair is recorded yet for ${herb.name}. Absence of a listed row does not prove safety — confirm all herbal products with a licensed pharmacist.`,
          },
          {
            question: `Do concentrated ${herb.name} extracts carry higher interaction risk than culinary amounts?`,
            answer: `Often yes: standardized capsules, extracts, and tinctures deliver substantially higher constituent levels affecting drug-metabolizing enzymes (CYP450, P-gp) or pharmacodynamic pathways than culinary food amounts. Always share your exact product label (and Health Canada NPN if applicable) with your pharmacist.`,
          },
          ...(topSeverityLabels.length > 0
            ? [
                {
                  question: `What should I review with a pharmacist before combining ${herb.name} with prescriptions?`,
                  answer: `Highest-priority signals currently flagged include ${topSeverityLabels.join(" and ")}. Screen all current supplements together with our multi-herb stack checker and verify with a licensed pharmacist or prescriber (our open ledger transparently tracks 0 / 655 clinician-signed pairs to date).`,
                },
              ]
            : []),
        ];

  return (
    <ToolsMessagesProvider locale={locale}>
      <div className="space-y-8">
        <WebPageSchema
          type={allClinicianApproved ? "MedicalWebPage" : "WebPage"}
          title={title}
          description={description}
          url={pageUrl}
          editor={buildEditorPersonSchema(fr ? "fr" : "en")}
        />
        <BreadcrumbListSchema
          items={[
            {
              name: tCommon("breadcrumbHome"),
              url: `${baseUrl}${addLocalePrefix("/", locale)}`,
            },
            {
              name: fr
                ? "Interactions plante-médicament"
                : "Herb–Drug Interactions",
              url: `${baseUrl}${addLocalePrefix("/herb-drug-interactions", locale)}`,
            },
            {
              name: herb.name,
              url: `${baseUrl}${addLocalePrefix(`/interactions/${herb.slug}`, locale)}`,
            },
          ]}
        />
        {sortedPairs.length > 0 && (
          <JsonLd
            id="herb-interactions-itemlist-schema"
            data={{
              "@context": "https://schema.org",
              "@type": "ItemList",
              name: title,
              url: pageUrl,
              numberOfItems: sortedPairs.length,
              itemListElement: sortedPairs.slice(0, 50).map((pair, idx) => ({
                "@type": "ListItem",
                position: idx + 1,
                name: `${herb.name} + ${
                  (fr && pair.localizedDrugName) || pair.drugName
                }`,
                url: `${baseUrl}${addLocalePrefix(`/interactions/${herb.slug}/${pair.drugSlug}`, locale)}`,
              })),
            }}
          />
        )}

        <Breadcrumbs
          items={[
            { name: tCommon("breadcrumbHome"), href: "/" },
            {
              name: fr
                ? "Interactions plante-médicament"
                : "Herb–Drug Interactions",
              href: "/herb-drug-interactions",
            },
            { name: herb.name },
          ]}
        />

        <header className="space-y-3">
          <div className="inline-flex items-center gap-2">
            <StaticLeafIcon className="size-4 text-primary" />
            <span className="eyebrow">
              {fr ? "Synthèse d'interactions" : "Herb Interaction Hub"}
            </span>
          </div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {title}
          </h1>
          <p className="text-sm italic text-muted-foreground">
            {herb.scientific_name}
          </p>
          <p className="max-w-2xl text-base text-muted-foreground">
            {sortedPairs.length > 0
              ? fr
                ? `${sortedPairs.length} médicament${sortedPairs.length > 1 ? "s" : ""} ou classe${sortedPairs.length > 1 ? "s" : ""} thérapeutique${sortedPairs.length > 1 ? "s" : ""} sont répertorié${sortedPairs.length > 1 ? "s" : ""} avec ${herb.name}.`
                : `${sortedPairs.length} medication${sortedPairs.length === 1 ? " is" : "s and drug classes are"} documented to interact with ${herb.name}.`
              : fr
                ? `Aucune interaction médicament-plante structurée n'est encore enregistrée dans notre table pour ${herb.name}. L'absence de fiche ne garantit pas l'innocuité — vérifiez avec votre pharmacien.`
                : `No curated drug interaction pair is recorded yet for ${herb.name} in our table. Absence of a curated record does not prove safety — confirm with your pharmacist.`}
          </p>
          <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <StaticInfoIcon className="size-3.5 text-amber-600 dark:text-amber-400" />
            <span>
              {
                summarizeInteractionPublicationStatus(
                  sortedPairs,
                  fr ? "fr" : "en"
                ).banner
              }
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            {fr
              ? "Curation éditoriale et vérification des citations par Yasser Bheekun, T.M. (OPTMQ · SCSLM) — sans validation clinique d'un pharmacien ou médecin. "
              : "Editorial curation and citation checks by Yasser Bheekun, MLT (OPTMQ · CSMLS) — not a licensed pharmacist or physician clinical sign-off. "}
            <Link
              href={addLocalePrefix("/editorial-policy", locale)}
              className="underline underline-offset-2 hover:text-foreground"
            >
              {fr ? "Politique éditoriale" : "Editorial policy"}
            </Link>
          </p>
          <div className="no-print flex flex-wrap items-center gap-2 pt-1">
            <CopyInteractionSummaryButton
              locale={fr ? "fr" : "en"}
              summaryText={summaryText}
            />
            <PrintPageButton locale={fr ? "fr" : "en"} />
          </div>
        </header>

        <UserInteractionAlert herbSlug={herb.slug} herbName={herb.name} />

        {isDangerousHerb(herb.slug) && (
          <DangerousHerbBanner slug={herb.slug} locale={fr ? "fr" : "en"} />
        )}

        {(() => {
          const herbCollisions = findCollisionsForHerb(herb.slug);
          if (herbCollisions.length === 0) return null;
          return (
            <div
              role="alert"
              className="glass-callout rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
            >
              {getCollisionWarningBanner(
                fr ? "fr" : "en",
                herbCollisions.map((c) => c.path)
              )}
            </div>
          );
        })()}

        <HerbInteractionsRadarHub
          locale={fr ? "fr" : "en"}
          herbId={herb.id}
          herbSlug={herb.slug}
          herbName={herb.name}
          herbScientificName={herb.scientific_name}
          pairs={hubPairs}
        />

        <div className="no-print flex flex-wrap gap-3">
          <Link
            href={addLocalePrefix(`/herbs/${herb.slug}`, locale)}
            prefetch={false}
            className={buttonVariants({
              className:
                "h-auto min-h-11 max-w-full whitespace-normal py-2 text-left leading-snug",
            })}
          >
            <StaticLeafIcon className="mr-1.5 size-4 shrink-0" />
            {fr
              ? `Fiche complète de ${herb.name}`
              : `Full ${herb.name} monograph`}
          </Link>
          <Link
            href={addLocalePrefix(
              `/herb-drug-interactions?herb=${encodeURIComponent(herb.name)}#stack-checker`,
              locale
            )}
            prefetch={false}
            rel="nofollow"
            className={buttonVariants({
              variant: "outline",
              className:
                "h-auto min-h-11 max-w-full whitespace-normal py-2 text-left leading-snug",
            })}
          >
            {fr ? "Tester plusieurs médicaments" : "Check Multi-Drug Stack"}
          </Link>
          <Link
            href={addLocalePrefix("/medications", locale)}
            prefetch={false}
            className={buttonVariants({
              variant: "outline",
              className:
                "h-auto min-h-11 max-w-full whitespace-normal py-2 text-left leading-snug",
            })}
          >
            {fr ? "Répertoire des médicaments" : "Medications Directory"}
          </Link>
          {canShowDoseCalculator(herb.slug, herb.dosage_adult) && (
            <Link
              href={addLocalePrefix(`/calculator?herb=${herb.slug}`, locale)}
              prefetch={false}
              rel="nofollow"
              className={buttonVariants({
                variant: "ghost",
                className:
                  "h-auto min-h-11 max-w-full whitespace-normal py-2 text-left leading-snug",
              })}
            >
              <StaticCalculatorIcon className="mr-1.5 size-4 shrink-0" />
              {fr ? "Référence posologique adulte" : "Adult Dose Reference"}
            </Link>
          )}
        </div>

        {!isDangerousHerb(herb.slug) && (
          <section
            aria-labelledby="herb-hub-crosslinks-heading"
            className="no-print glass-card space-y-3 rounded-xl p-4 sm:p-5"
          >
            <h2
              id="herb-hub-crosslinks-heading"
              className="font-serif text-base font-medium text-foreground sm:text-lg"
            >
              {fr
                ? "Comparatifs et outils cliniques connexes"
                : "Related Comparisons & Clinical Tools"}
            </h2>
            <div className="flex flex-wrap gap-2">
              {getPopularComparisonsForHerb(herb.slug, 3, fr ? "fr" : "en").map(
                (c) => (
                  <Link
                    key={`${c.slug1}-vs-${c.slug2}`}
                    href={addLocalePrefix(
                      `/compare/${c.slug1}/vs/${c.slug2}`,
                      locale
                    )}
                    prefetch={false}
                    className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
                  >
                    {`${herb.name} vs ${c.partnerLabel}`}
                  </Link>
                )
              )}
              <Link
                href={addLocalePrefix("/pregnancy", locale)}
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
              >
                {fr ? "Vérificateur grossesse" : "Pregnancy & Nursing Checker"}
              </Link>
              <Link
                href={addLocalePrefix("/npn-checker", locale)}
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
              >
                {fr ? "Vérificateur NPN" : "Health Canada NPN Checker"}
              </Link>
              <Link
                href={addLocalePrefix("/surgery-planner", locale)}
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
              >
                {fr
                  ? "Planificateur préopératoire"
                  : "Pre-Surgery Hold Planner"}
              </Link>
              <Link
                href={addLocalePrefix("/guides", locale)}
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
              >
                {fr ? "Guides de sécurité" : "Safety Guides"}
              </Link>
              <Link
                href={addLocalePrefix("/compare", locale)}
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
              >
                {fr ? "Tous les comparatifs" : "Compare Herbs"}
              </Link>
              {[
                {
                  href: "/medications/warfarin",
                  en: "Warfarin Hub",
                  fr: "Hub Warfarine",
                },
                {
                  href: "/medications/ssris-snris-and-maois",
                  en: "SSRIs / SNRIs Hub",
                  fr: "Hub ISRS / IRSN",
                },
                {
                  href: "/medications/prescription-statins",
                  en: "Statins Hub",
                  fr: "Hub Statines",
                },
                {
                  href: "/medications/antidiabetic-medications",
                  en: "Diabetes Meds Hub",
                  fr: "Hub Antidiabétiques",
                },
                {
                  href: "/medications/levothyroxine-and-thyroid-medications",
                  en: "Thyroid / Levothyroxine Hub",
                  fr: "Hub Thyroïde / Lévothyroxine",
                },
                {
                  href: "/medications/lithium",
                  en: "Lithium Hub",
                  fr: "Hub Lithium",
                },
              ].map((hub) => (
                <Link
                  key={hub.href}
                  href={addLocalePrefix(hub.href, locale)}
                  prefetch={false}
                  className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
                >
                  {fr ? hub.fr : hub.en}
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="print-only">
          <PrintSafetyFooter locale={fr ? "fr" : "en"} />
        </div>

        <FaqSectionWithSchema
          items={hubFaqs}
          locale={fr ? "fr" : "en"}
          headingId="herb-interaction-hub-faq"
        />
      </div>
    </ToolsMessagesProvider>
  );
}
