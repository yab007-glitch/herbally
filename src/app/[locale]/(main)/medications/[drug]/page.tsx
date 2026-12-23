import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import Link from "next/link";
import {
  StaticAlertOctagonIcon,
  StaticAlertTriangleIcon,
  StaticArrowLeftIcon,
  StaticArrowRightIcon,
  StaticInfoIcon,
  StaticPillIcon,
} from "@/components/shared/static-icons";
import { MedicationGardenBridge } from "@/components/interactions/medication-garden-bridge";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { siteUrl } from "@/lib/seo/site-url";
import { fitTitle } from "@/lib/seo/fit-title";
import { truncateDescription } from "@/lib/seo/truncate-description";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { buildEditorPersonSchema } from "@/lib/seo/editor-person";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { FAQSchema } from "@/components/seo/faq-schema";
import { buttonVariants } from "@/components/ui/button-variants";
import {
  getMedicationBySlug,
  getRelatedMedications,
  resolveMedicationRedirectSlug,
} from "@/lib/interactions/medications";
import { matchGuidesForMedication } from "@/lib/guides/match-herb-guides";
import { JsonLd } from "@/components/seo/json-ld";
import { NewsletterSignup } from "@/components/marketing/newsletter-signup";
import { findCollisionsForDrug } from "@/lib/interactions/drug-matching-unified";
import { getMedicationHubGuidance } from "@/lib/interactions/medication-hub-content";
import { getMedicationSeoOverride } from "@/lib/interactions/medication-seo";
import {
  getCollisionWarningBanner,
  isIndexableInteractionRecord,
  summarizeInteractionPublicationStatus,
} from "@/lib/interactions/evidence";
import { countEvidenceBuckets } from "@/lib/interactions/preparation-context";
import type {
  InteractionPair,
  InteractionSeverity,
} from "@/lib/interactions/pairs";
import {
  isKnownUnresolvedPairCollision,
  pairPath,
} from "@/lib/interactions/pair-url";
import { cn } from "@/lib/utils";
import { ClinicianReviewDisclosure } from "@/components/review/clinician-review-disclosure";
import { PrintPageButton } from "@/components/shared/print-page-button";
import { PrintSafetyFooter } from "@/components/shared/print-safety-footer";
import { ReportIssueModal } from "@/components/governance/report-issue-modal";
import { MedicationInteractionList } from "@/components/interactions/medication-interaction-list";

export const revalidate = 86400;
export const dynamicParams = true;

export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ drug: string }> };

const loadMedication = cache((slug: string, locale: string) =>
  getMedicationBySlug(slug, locale)
);

const SEVERITY_ORDER: InteractionSeverity[] = [
  "contraindicated",
  "severe",
  "moderate",
  "mild",
];

const SEVERITY_BADGE_STYLE: Record<InteractionSeverity, string> = {
  contraindicated:
    "border-red-300 bg-red-200 text-red-900 dark:border-red-700 dark:bg-red-900/50 dark:text-red-200",
  severe:
    "border-red-200 bg-red-100 text-red-800 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300",
  moderate:
    "border-orange-200 bg-orange-100 text-orange-800 dark:border-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  mild: "border-yellow-200 bg-yellow-100 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
};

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

function SeverityIcon({ severity }: { severity: InteractionSeverity }) {
  const cls = "size-4 shrink-0";
  if (severity === "contraindicated") {
    return <StaticAlertOctagonIcon className={cls} />;
  }
  if (severity === "severe") return <StaticAlertTriangleIcon className={cls} />;
  return <StaticInfoIcon className={cls} />;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { drug } = await params;
  const locale = await getLocale();
  const fr = locale === "fr";
  const med = await loadMedication(drug, locale);

  if (!med) {
    const redirectedSlug = await resolveMedicationRedirectSlug(drug, locale);
    if (redirectedSlug && redirectedSlug !== drug) {
      permanentRedirect(
        addLocalePrefix(`/medications/${redirectedSlug}`, locale)
      );
    }
    return {
      title: {
        absolute: fr
          ? "Médicament Non Trouvé | HerbAlly"
          : "Medication Not Found | HerbAlly",
      },
      robots: { index: false, follow: false },
    };
  }

  const baseUrl = siteUrl();
  const path = `/medications/${med.drugSlug}`;
  const seoOverride = getMedicationSeoOverride(med.drugSlug, fr ? "fr" : "en");
  const title = seoOverride
    ? fitTitle([seoOverride.metaTitle])
    : fitTitle(
        fr
          ? [
              `${med.drugName} et plantes médicinales : ${med.totalInteractions} interactions`,
              `${med.drugName} : interactions avec les plantes`,
              `${med.drugName} — Plantes à éviter`,
            ]
          : [
              `${med.drugName}: ${med.totalInteractions} Herb & Supplement Interactions`,
              `${med.drugName} Herb & Supplement Interactions`,
              `${med.drugName} — Herbs to Avoid`,
            ]
      );

  const herbPreview = med.sampleHerbs
    .slice(0, 3)
    .map((h) => h.name)
    .join(", ");

  const description = seoOverride
    ? seoOverride.metaDescription
    : truncateDescription(
        fr
          ? `${med.totalInteractions} plante${med.totalInteractions > 1 ? "s" : ""} interagissant avec ${med.drugName} (${herbPreview}). Gravité, mécanisme et sources citées.`
          : `${med.totalInteractions} herb${med.totalInteractions === 1 ? "" : "s"} and supplement${med.totalInteractions === 1 ? "" : "s"} with recorded interaction signals for ${med.drugName} (including ${herbPreview}). Severity, mechanisms & citations.`,
        155
      );

  const canonicalUrl =
    med.hasFr && fr ? `${baseUrl}/fr${path}` : `${baseUrl}${path}`;
  const ogTitle =
    typeof title === "string"
      ? title
      : title && "absolute" in title
        ? title.absolute
        : med.drugName;

  const hasIndexable = med.interactions.some((p) =>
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
    ...(!hasIndexable || (fr && !med.hasFr)
      ? { robots: { index: false, follow: true } }
      : {}),
    alternates: med.hasFr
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
            ? `Interactions plantes–${med.drugName}`
            : `${med.drugName} herb interactions`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: [`${baseUrl}/twitter-image`],
    },
  };
}

export default async function MedicationDetailPage({ params }: Props) {
  const { drug } = await params;
  const locale = await getLocale();
  const fr = locale === "fr";
  const tCommon = await getTranslations({ locale, namespace: "common" });
  const med = await loadMedication(drug, locale);

  if (!med) {
    const redirectedSlug = await resolveMedicationRedirectSlug(drug, locale);
    if (redirectedSlug && redirectedSlug !== drug) {
      permanentRedirect(
        addLocalePrefix(`/medications/${redirectedSlug}`, locale)
      );
    }
    notFound();
  }

  const relatedMedications = await getRelatedMedications(med, locale, 6);
  const relatedGuides = matchGuidesForMedication(med.enDrugName);

  const baseUrl = siteUrl();
  const path = `${fr && med.hasFr ? "/fr" : ""}/medications/${med.drugSlug}`;
  const pageUrl = `${baseUrl}${path}`;

  const grouped = new Map<InteractionSeverity, InteractionPair[]>();
  for (const sev of SEVERITY_ORDER) {
    const items = med.interactions.filter(
      (i) => i.severity === sev && i.publicationStatus !== "retracted_hold"
    );
    if (items.length > 0) grouped.set(sev, items);
  }

  const herbListText = med.sampleHerbs
    .slice(0, 5)
    .map((h) => h.name)
    .join(", ");

  const faqs = [
    {
      question: fr
        ? `Quelles plantes interagissent avec ${med.drugName} ?`
        : `Which herbs interact with ${med.drugName}?`,
      answer: fr
        ? `${med.totalInteractions} plantes sont documentées dans HerbAlly pour interagir avec ${med.drugName}, notamment ${herbListText}. Le niveau de risque le plus élevé enregistré est « ${severityLabel(med.highestSeverity, true)} ».`
        : `${med.totalInteractions} herb${med.totalInteractions === 1 ? " is" : "s are"} documented in HerbAlly to interact with ${med.drugName}, including ${herbListText}. The highest recorded risk tier is ${severityLabel(med.highestSeverity, false)}.`,
    },
    {
      question: fr
        ? `Puis-je prendre une tisane ou un complément si je prends ${med.drugName} ?`
        : `Should I avoid herbal supplements while taking ${med.drugName}?`,
      answer: fr
        ? "Certaines plantes peuvent modifier l'efficacité ou la toxicité du médicament (métabolisme CYP450, absorption ou effets additifs). Vérifiez chaque plante individuellement et demandez confirmation à votre pharmacien."
        : "Some herbs alter drug levels or add pharmacological side effects (such as bleeding, sedation, or CYP450 changes). Always screen each botanical ingredient and confirm with your pharmacist before starting or stopping supplements.",
    },
  ];

  const visiblePairs = Array.from(grouped.values()).flat();
  const unreviewedCount = visiblePairs.filter(
    (p) => p.clinicalActionStatus !== "clinician_approved"
  ).length;
  const evidenceBuckets = countEvidenceBuckets(visiblePairs);
  const pageTitle = fr
    ? `${med.drugName} : interactions avec les plantes médicinales`
    : `${med.drugName} Herb & Supplement Interactions`;
  const pageDescription = fr
    ? `${med.totalInteractions} signaux d'interaction enregistrés entre des plantes médicinales et ${med.drugName}, classés par gravité potentielle, niveau de preuve et statut de révision.`
    : `${med.totalInteractions} recorded herb–${med.drugName} interaction signals, organized by potential severity, evidence certainty, and clinical review status.`;

  const clinicalGuidance = getMedicationHubGuidance(med.drugSlug);

  return (
    <div className="space-y-8">
      <WebPageSchema
        type={
          unreviewedCount === 0 && visiblePairs.length > 0
            ? "MedicalWebPage"
            : "WebPage"
        }
        title={pageTitle}
        description={pageDescription}
        url={pageUrl}
        inLanguage={fr ? "fr" : "en"}
        dateModified={med.updatedAt ?? undefined}
        editor={buildEditorPersonSchema(fr ? "fr" : "en")}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: pageTitle,
          url: pageUrl,
          numberOfItems: visiblePairs.length,
          itemListElement: visiblePairs.slice(0, 30).map((pair, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: `${pair.herbName} + ${med.drugName}`,
            url: `${baseUrl}${addLocalePrefix(pairPath(pair.herbSlug, pair.drugName), locale)}`,
          })),
        }}
      />
      <BreadcrumbListSchema
        items={[
          {
            name: tCommon("breadcrumbHome"),
            url: addLocalePrefix("/", locale),
          },
          {
            name: fr
              ? "Interactions plante-médicament"
              : "Herb–Drug Interactions",
            url: addLocalePrefix("/herb-drug-interactions", locale),
          },
          {
            name: fr ? "Médicaments" : "Medications",
            url: addLocalePrefix("/medications", locale),
          },
          {
            name: med.drugName,
            url: addLocalePrefix(`/medications/${med.drugSlug}`, locale),
          },
        ]}
      />
      <FAQSchema items={faqs} />

      <Breadcrumbs
        items={[
          { name: tCommon("breadcrumbHome"), href: "/" },
          {
            name: fr
              ? "Interactions plante-médicament"
              : "Herb–Drug Interactions",
            href: "/herb-drug-interactions",
          },
          {
            name: fr ? "Médicaments" : "Medications",
            href: "/medications",
          },
          { name: med.drugName },
        ]}
      />

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-primary">
            <StaticPillIcon className="size-4" />
            <span>{fr ? "Fiche médicament" : "Medication Reverse Lookup"}</span>
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
              SEVERITY_BADGE_STYLE[med.highestSeverity]
            )}
          >
            <SeverityIcon severity={med.highestSeverity} />
            {fr ? "Risque maximal : " : "Highest risk: "}
            {severityLabel(med.highestSeverity, fr)}
          </span>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {pageTitle}
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          {fr
            ? `${med.totalInteractions} signaux d'interaction plante–${med.drugName} enregistrés (incluant des données cliniques, des rapports de cas et des signaux mécanistiques). Sélectionnez une fiche ci-dessous pour consulter les détails.`
            : `${med.totalInteractions} recorded ${med.drugName}–herb interaction signals (spanning human studies, case reports, and pharmacological/theoretical mechanisms). Select any record for full evidence details and review status.`}
        </p>
        <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <StaticInfoIcon className="size-3.5 text-amber-600 dark:text-amber-400" />
          <span>
            {
              summarizeInteractionPublicationStatus(
                Array.from(grouped.values()).flat(),
                fr ? "fr" : "en"
              ).banner
            }
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          {fr
            ? `Ces ${med.totalInteractions} fiches représentent les interactions actuellement répertoriées dans HerbAlly — l'absence d'une plante sur cette page ne prouve jamais son innocuité avec ${med.drugName}.`
            : `These ${med.totalInteractions} entries represent interactions currently documented in HerbAlly — absence of an herb here never proves it is safe with ${med.drugName}.`}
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
        <MedicationGardenBridge
          locale={locale}
          drugName={med.drugName}
          enDrugName={med.enDrugName}
          interactions={visiblePairs.map((pair) => ({
            herbSlug: pair.herbSlug,
            herbName: pair.herbName,
            severity: pair.severity,
            pairHref: addLocalePrefix(
              pairPath(pair.herbSlug, pair.drugName),
              locale
            ),
          }))}
          printSlot={<PrintPageButton locale={fr ? "fr" : "en"} />}
        />
      </header>

      {(() => {
        const drugCollisions = findCollisionsForDrug(med.drugSlug);
        if (drugCollisions.length === 0) return null;

        return (
          <div
            role="alert"
            className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
          >
            {getCollisionWarningBanner(
              fr ? "fr" : "en",
              drugCollisions.map((c) => c.path)
            )}
          </div>
        );
      })()}

      <div className="glass-card rounded-xl px-4 py-3 text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">
          {fr
            ? "Répartition par certitude des preuves : "
            : "Evidence certainty breakdown: "}
        </span>
        {fr
          ? `${evidenceBuckets.human_clinical} bien documentées · ${evidenceBuckets.limited_or_case} limitées / cas · ${evidenceBuckets.preclinical_or_theoretical} mécanistiques / théoriques`
          : `${evidenceBuckets.human_clinical} human clinical / well-documented · ${evidenceBuckets.limited_or_case} limited clinical or case reports · ${evidenceBuckets.preclinical_or_theoretical} pharmacological / theoretical`}
        {evidenceBuckets.unclassified > 0
          ? fr
            ? ` · ${evidenceBuckets.unclassified} non classées`
            : ` · ${evidenceBuckets.unclassified} unclassified`
          : ""}
      </div>

      {clinicalGuidance && (
        <section
          aria-labelledby="hub-clinical-context"
          className="herbarium-card space-y-3 rounded-2xl p-5"
        >
          {(() => {
            const copy = fr ? clinicalGuidance.fr : clinicalGuidance.en;
            return (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2
                    id="hub-clinical-context"
                    className="text-base font-semibold text-foreground"
                  >
                    {copy.title}
                  </h2>
                  <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-900 dark:text-amber-200">
                    {fr
                      ? "Outil éducatif · 0 validation clinique signée"
                      : "Educational reference · 0 clinician sign-offs"}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {copy.mechanismOverview}
                </p>
                <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
                  <div className="space-y-1.5 rounded-xl border border-border/70 bg-background/60 p-3.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                      {fr ? "Signaux à surveiller" : "What to monitor"}
                    </h3>
                    <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
                      {copy.whatToMonitor.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-1.5 rounded-xl border border-border/70 bg-background/60 p-3.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                      {fr
                        ? "Questions pour votre pharmacien"
                        : "Questions for your pharmacist"}
                    </h3>
                    <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
                      {copy.pharmacistQuestions.map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-muted-foreground">
                  <span className="font-medium text-foreground">
                    {fr ? "Sources primaires :" : "Primary sources:"}
                  </span>
                  {clinicalGuidance.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="underline underline-offset-2 hover:text-foreground"
                    >
                      {src.label}
                    </a>
                  ))}
                </div>
              </>
            );
          })()}
        </section>
      )}

      <MedicationInteractionList
        countsBySeverity={med.countsBySeverity}
        totalInteractions={med.totalInteractions}
        groups={Array.from(grouped.entries()).map(([sev, items]) => ({
          severity: sev,
          items: items.map((pair) => ({
            id: pair.id,
            herbSlug: pair.herbSlug,
            herbName: pair.herbName,
            herbScientificName: pair.herbScientificName,
            severity: pair.severity,
            publicationStatus: pair.publicationStatus,
            evidenceLevel: pair.evidenceLevel,
            description: pair.description,
            mechanism: pair.mechanism,
            source: pair.source,
            sourceUrl: pair.sourceUrl,
            herbHref: addLocalePrefix(`/herbs/${pair.herbSlug}`, locale),
            pairHref: addLocalePrefix(
              pairPath(pair.herbSlug, pair.drugName),
              locale
            ),
          })),
        }))}
        drugName={med.drugName}
        fr={fr}
      />

      <section className="no-print herbarium-card flex flex-col justify-between gap-4 border-primary/25 bg-primary/5 p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            {fr
              ? `Vous prenez ${med.drugName} avec plusieurs plantes ?`
              : `Taking ${med.drugName} with multiple supplements?`}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {fr
              ? "Saisissez toute votre liste dans le vérificateur multi-interactions pour repérer les risques cumulés."
              : "Check your complete list of herbs and prescriptions together for overlapping bleeding, sedation, or CYP450 effects."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={addLocalePrefix(
              `/herb-drug-interactions?drug=${encodeURIComponent(med.drugName)}#stack-checker`,
              locale
            )}
            prefetch={false}
            rel="nofollow"
            className={buttonVariants({ className: "min-h-11" })}
          >
            {fr ? "Vérificateur multiple" : "Check Full Stack"}
            <StaticArrowRightIcon className="ml-1 size-4" />
          </Link>
          <Link
            href={addLocalePrefix("/medications", locale)}
            prefetch={false}
            className={buttonVariants({
              variant: "outline",
              className: "min-h-11",
            })}
          >
            <StaticArrowLeftIcon className="mr-1 size-4" />
            {fr ? "Tous les médicaments" : "All Medications"}
          </Link>
        </div>
      </section>

      <section className="no-print grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link
          href={addLocalePrefix("/npn-checker", locale)}
          prefetch={false}
          className="herbarium-card glass-card-interactive block p-4"
        >
          <p className="text-sm font-semibold text-foreground">
            {fr
              ? "Décodeur de NPN / DIN-HM Santé Canada"
              : "Health Canada NPN & DIN-HM Decoder"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {fr
              ? "Entrez un numéro NPN à 8 chiffres pour vérifier chaque ingrédient médicinal avec votre traitement."
              : "Enter an 8-digit supplement NPN to screen every licensed botanical ingredient against your prescriptions."}
          </p>
        </Link>
        <Link
          href={addLocalePrefix("/surgery-planner", locale)}
          prefetch={false}
          className="herbarium-card glass-card-interactive block p-4"
        >
          <p className="text-sm font-semibold text-foreground">
            {fr
              ? "Planificateur préopératoire de suppléments"
              : "Pre-Surgery Supplement Checklist"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {fr
              ? "Préparez une liste imprimable de vos suppléments pour votre équipe d'anesthésie et de chirurgie."
              : "Generate a printable perioperative supplement list to review with your anesthesia and surgical team."}
          </p>
        </Link>
      </section>

      {relatedGuides.length > 0 && (
        <section className="no-print space-y-3">
          <h2 className="text-xl font-semibold text-foreground">
            {fr ? "Guides de sécurité associés" : "Related safety guides"}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {relatedGuides.map((guide) => {
              const copy = fr ? guide.fr : guide.en;

              return (
                <Link
                  key={guide.slug}
                  href={addLocalePrefix(`/guides/${guide.slug}`, locale)}
                  prefetch={false}
                  className="herbarium-card glass-card-interactive group block p-4"
                >
                  <h3 className="text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                    {copy.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {copy.metaDescription}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {relatedMedications.length > 0 && (
        <section className="no-print space-y-3">
          <h2 className="text-xl font-semibold text-foreground">
            {fr
              ? "Médicaments aux interactions similaires"
              : "Related medications with overlapping herb interactions"}
          </h2>
          <div className="flex flex-wrap gap-2">
            {relatedMedications.map((rel) => (
              <Link
                key={rel.drugSlug}
                href={addLocalePrefix(`/medications/${rel.drugSlug}`, locale)}
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                <span>{rel.drugName}</span>
                <span className="text-muted-foreground">
                  ({rel.totalInteractions})
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section
        aria-labelledby="med-clinical-hubs-heading"
        className="no-print glass-card space-y-3 rounded-xl p-4 sm:p-5"
      >
        <h2
          id="med-clinical-hubs-heading"
          className="font-serif text-base font-medium text-foreground sm:text-lg"
        >
          {fr
            ? "Outils de vérification et répertoires connexes"
            : "Related Verification Tools & Directories"}
        </h2>
        <div className="flex flex-wrap gap-2">
          <Link
            href={addLocalePrefix("/herb-drug-interactions", locale)}
            prefetch={false}
            className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
          >
            {fr ? "Vérificateur multi-médicaments" : "Multi-Drug Stack Checker"}
          </Link>
          <Link
            href={addLocalePrefix("/pregnancy", locale)}
            prefetch={false}
            className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
          >
            {fr
              ? "Vérificateur grossesse et allaitement"
              : "Pregnancy & Lactation Checker"}
          </Link>
          <Link
            href={addLocalePrefix("/surgery-planner", locale)}
            prefetch={false}
            className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
          >
            {fr ? "Liste préopératoire" : "Pre-Surgery Hold Planner"}
          </Link>
          <Link
            href={addLocalePrefix("/npn-checker", locale)}
            prefetch={false}
            className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
          >
            {fr ? "Décodeur NPN Santé Canada" : "Health Canada NPN Decoder"}
          </Link>
          <Link
            href={addLocalePrefix("/guides", locale)}
            prefetch={false}
            className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
          >
            {fr ? "Tous les guides de sécurité" : "All Safety Guides"}
          </Link>
          <Link
            href={addLocalePrefix("/medications", locale)}
            prefetch={false}
            className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:text-primary"
          >
            {fr ? "Répertoire des médicaments" : "All Medications Directory"}
          </Link>
        </div>
      </section>

      <NewsletterSignup locale={fr ? "fr" : "en"} />

      <div className="no-print flex flex-wrap items-center gap-3">
        <ReportIssueModal
          locale={fr ? "fr" : "en"}
          surfaceUrl={addLocalePrefix(`/medications/${med.drugSlug}`, locale)}
          contextLabel={med.drugName}
        />
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">
          {fr ? "Questions fréquentes" : "Frequently asked questions"}
        </h2>
        <div className="space-y-3">
          {faqs.map((f) => (
            <details
              key={f.question}
              className="rounded-lg border bg-background p-4"
            >
              <summary className="flex min-h-11 cursor-pointer items-center font-medium text-foreground">
                {f.question}
              </summary>
              <p className="mt-3 text-sm text-muted-foreground">{f.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <p className="text-xs text-muted-foreground">
        {fr
          ? "Informations éducatives uniquement — pas un avis médical. Confirmez toujours toute prise ou interruption avec votre médecin ou votre pharmacien."
          : "Educational information only — not medical advice. Always verify with a healthcare professional or pharmacist before combining or stopping any medication."}
      </p>

      <PrintSafetyFooter locale={fr ? "fr" : "en"} />

      <ClinicianReviewDisclosure
        locale={fr ? "fr" : "en"}
        targetType="medication"
        drugName={med.drugName}
        recordTitle={med.drugName}
        unreviewedCount={unreviewedCount}
        showBanner={unreviewedCount > 0}
        showDirectLink
      />
    </div>
  );
}
