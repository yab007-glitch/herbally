import type { Metadata } from "next";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  Calculator,
  ChevronDown,
  Info,
  Leaf,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button-variants";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { buildEditorPersonSchema } from "@/lib/seo/editor-person";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { FAQSchema } from "@/components/seo/faq-schema";
import { ReportIssueModal } from "@/components/governance/report-issue-modal";
import {
  getHerbPairs,
  getInteractionPair,
  getInteractionPairs,
  getRelatedPairs,
  type InteractionPair,
} from "@/lib/interactions/pairs";
import { resolveCanonicalDrugSlugFromPairs } from "@/lib/interactions/medications";
import {
  InteractionDataUnavailableError,
  InteractionUrlCollisionError,
  isStubSupabase,
} from "@/lib/interactions/errors";
import {
  isKnownUnresolvedPairCollision,
  pairPath,
} from "@/lib/interactions/pair-url";
import { siteUrl } from "@/lib/seo/site-url";
import { pairTitleMeta } from "@/lib/seo/pair-title";
import { truncateDescription } from "@/lib/seo/truncate-description";
import { getLocale } from "@/lib/i18n/page-locale";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { getTranslations } from "next-intl/server";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { cn } from "@/lib/utils";
import {
  isCalculatorBlockedSlug,
  isDangerousHerb,
} from "@/lib/data/dangerous-herbs";
import { DangerousHerbBanner } from "@/components/herbs/dangerous-herb-banner";
import {
  classifyInteractionEvidence,
  getClinicalActionDisplay,
  getEvidenceTaxonomyExplainer,
  isIndexableInteractionRecord,
} from "@/lib/interactions/evidence";
import {
  getInteractionPreparationContext,
  sanitizeContradictoryEvidenceNote,
} from "@/lib/interactions/preparation-context";
import { classifyMedicationScope } from "@/lib/interactions/medication-scope";
import { formatCitationLabel } from "@/lib/interactions/format-display";
import { ClinicianSignOffBanner } from "@/components/review/clinician-signoff-banner";
import { CopyInteractionSummaryButton } from "@/components/interactions/copy-interaction-summary-button";
import { InteractionPairRadarBridge } from "@/components/interactions/interaction-radar-bridge";
import { InteractionPathwayDiagram } from "@/components/graphics/interaction-pathway-diagram";
import { PrintPageButton } from "@/components/shared/print-page-button";
import { PrintSafetyFooter } from "@/components/shared/print-safety-footer";
import { logger } from "@/lib/utils/logger";

// ISR, same reasoning as herbs/[slug]: the locale is a root param now, so
// on-demand static generation no longer throws. Pairs outside the prerendered
// set are generated on demand and cached. Three days: interaction data changes
// only through imports, and each revalidation costs an ISR write plus DB reads.
export const revalidate = 259200;

type Props = { params: Promise<{ herb: string; drug: string }> };

/**
 * How many pair pages to pre-render at build time.
 *
 * Zero, deliberately: this is the most expensive route to generate
 * (getInteractionPair plus getRelatedPairs), and the build shares the
 * production database. Pairs are
 * generated on demand and cached instead. Indexability never depended on
 * prerendering — the sitemap lists every curated pair.
 */
const PRERENDER_PAIR_LIMIT = 0;

/**
 * Request-scoped memo around the pair fetch. generateMetadata and the page
 * component both call it with the same arguments, and neither call is cached,
 * so every render queried the database twice for the same row. React's cache
 * dedupes them within one render pass — which is every render here, since this
 * route is never served from a prerender.
 */
type PairLookupOutcome =
  | { kind: "ok"; pair: InteractionPair }
  | { kind: "not_found" }
  | { kind: "collision"; pairs: InteractionPair[] }
  | { kind: "unavailable"; error: InteractionDataUnavailableError };

const loadPair = cache(
  async (
    herb: string,
    drug: string,
    locale: string
  ): Promise<PairLookupOutcome> => {
    try {
      const pair = await getInteractionPair(herb, drug, locale);
      return pair ? { kind: "ok", pair } : { kind: "not_found" };
    } catch (err) {
      if (err instanceof InteractionUrlCollisionError) {
        return { kind: "collision", pairs: err.pairs };
      }
      if (err instanceof InteractionDataUnavailableError) {
        if (isStubSupabase()) return { kind: "not_found" };
        return { kind: "unavailable", error: err };
      }
      throw err;
    }
  }
);

/**
 * No prerendering for now — see PRERENDER_PAIR_LIMIT. Every URL renders on
 * demand (dynamicParams defaults to true).
 */
export async function generateStaticParams() {
  if (PRERENDER_PAIR_LIMIT === 0) return [];

  const pairs = await getInteractionPairs();
  return pairs
    .slice(0, PRERENDER_PAIR_LIMIT)
    .map((p) => ({ herb: p.herbSlug, drug: p.drugSlug }));
}

const SEVERITY_ORDER = [
  "contraindicated",
  "severe",
  "moderate",
  "mild",
] as const;

const SEVERITY_STYLE: Record<string, string> = {
  mild: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800",
  moderate:
    "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300 border-orange-200 dark:border-orange-800",
  severe:
    "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 border-red-200 dark:border-red-800",
  contraindicated:
    "bg-red-200 text-red-900 dark:bg-red-900/50 dark:text-red-200 border-red-300 dark:border-red-700",
};

function verdictCopy(
  severity: InteractionPair["severity"],
  herb: string,
  drug: string,
  fr: boolean,
  isClinicianApproved: boolean,
  isDangerous = false
): { headline: string; action: string } {
  if (isDangerous) {
    if (fr) {
      return {
        headline: `Ne pas utiliser ${herb} — plante toxique (ni seul, ni avec ${drug})`,
        action: `${herb} est une plante toxique en quarantaine sans dose humaine sûre. Ne la consommez jamais et ne l'associez pas à ${drug}. En cas d'exposition, appelez le centre antipoison ou le 911.`,
      };
    }
    return {
      headline: `Do not use ${herb} — poisonous botanical (alone or with ${drug})`,
      action: `${herb} is a quarantined toxic plant with no safe human dose. Never use it or combine it with ${drug}. If exposed, contact Poison Control or emergency services immediately.`,
    };
  }
  if (!isClinicianApproved) {
    if (fr) {
      switch (severity) {
        case "contraindicated":
          return {
            headline: `${herb} + ${drug} : signal de contre-indication potentielle (dossier hérité non révisé)`,
            action: `Signal hérité classé contre-indiqué sans approbation d'un clinicien. Évitez cette association par prudence et vérifiez avec un médecin ou pharmacien.`,
          };
        case "severe":
          return {
            headline: `${herb} + ${drug} : signal de risque élevé potentiel (dossier hérité non révisé)`,
            action: `Signal hérité classé élevé sans approbation d'un clinicien. Parlez-en à votre médecin ou pharmacien avant toute association.`,
          };
        case "moderate":
          return {
            headline: `${herb} + ${drug} : interaction modérée potentielle (dossier hérité non révisé)`,
            action: `Signal hérité de prudence : demandez conseil à votre médecin ou pharmacien avant de combiner.`,
          };
        default:
          return {
            headline: `${herb} + ${drug} : interaction faible potentielle (dossier hérité non révisé)`,
            action: `Signal hérité de risque faible, mais signalez tout symptôme inhabituel à un professionnel de santé.`,
          };
      }
    }
    switch (severity) {
      case "contraindicated":
        return {
          headline: `${herb} + ${drug}: potential contraindication signal (unreviewed legacy record)`,
          action: `Legacy classification flagged as potentially contraindicated without licensed clinical sign-off. Avoid combining and confirm with a prescriber or pharmacist.`,
        };
      case "severe":
        return {
          headline: `${herb} + ${drug}: potential high-risk signal (unreviewed legacy record)`,
          action: `Legacy classification flagged as high risk without licensed clinical sign-off. Consult your prescriber or pharmacist before combining.`,
        };
      case "moderate":
        return {
          headline: `${herb} + ${drug}: potential moderate interaction (unreviewed legacy record)`,
          action: `Legacy record suggests caution — confirm with your prescriber or pharmacist before combining.`,
        };
      default:
        return {
          headline: `${herb} + ${drug}: potential mild interaction (unreviewed legacy record)`,
          action: `Legacy record notes low risk at usual doses, though clinical validation is still pending.`,
        };
    }
  }
  if (fr) {
    switch (severity) {
      case "contraindicated":
        return {
          headline: `N'associez pas ${herb} et ${drug}`,
          action: `L'association ${herb} + ${drug} est contre-indiquée : le risque l'emporte sur tout bénéfice potentiel.`,
        };
      case "severe":
        return {
          headline: `${herb} + ${drug} : risque élevé`,
          action: `Évitez cette association sauf avis contraire explicite de votre médecin, avec suivi adapté.`,
        };
      case "moderate":
        return {
          headline: `${herb} + ${drug} : prudence requise`,
          action: `Possible sous surveillance : parlez-en à votre médecin ou pharmacien avant de combiner.`,
        };
      default:
        return {
          headline: `${herb} + ${drug} : risque faible`,
          action: `Risque faible aux doses habituelles, mais signalez tout symptôme inhabituel à un professionnel de santé.`,
        };
    }
  }
  switch (severity) {
    case "contraindicated":
      return {
        headline: `Do not combine ${herb} with ${drug}`,
        action: `The combination ${herb} + ${drug} is contraindicated: risk outweighs any potential benefit.`,
      };
    case "severe":
      return {
        headline: `${herb} + ${drug}: high risk`,
        action: `Avoid this combination unless your prescriber explicitly approves it with appropriate monitoring.`,
      };
    case "moderate":
      return {
        headline: `${herb} + ${drug}: use caution`,
        action: `May be possible under supervision — talk to your prescriber or pharmacist before combining.`,
      };
    default:
      return {
        headline: `${herb} + ${drug}: low risk`,
        action: `Low risk at usual doses, but report any unusual symptoms to a healthcare professional.`,
      };
  }
}

/**
 * Evidence levels are stored as English enums (`well-documented`,
 * `moderate-evidence`, `limited-evidence`) straight from the curation sheet.
 * Rendering them raw leaked English onto every French page — the badge read
 * "Grave · well-documented" under a French headline. Map them to reader-facing
 * labels per locale, and fall back to the stored value for any level added
 * later so a new enum cannot crash the page.
 */
const EVIDENCE_LABELS_FR: Record<string, string> = {
  "well-documented": "preuves solides",
  "moderate-evidence": "preuves modérées",
  "limited-evidence": "preuves limitées",
  theoretical: "théorique",
};

const EVIDENCE_LABELS_EN: Record<string, string> = {
  "well-documented": "well-documented",
  "moderate-evidence": "moderate evidence",
  "limited-evidence": "limited evidence",
  theoretical: "theoretical",
};

function evidenceLabel(level: string, fr: boolean): string {
  const table = fr ? EVIDENCE_LABELS_FR : EVIDENCE_LABELS_EN;
  return table[level] ?? level.replace(/-/g, " ");
}

function severityExplainer(
  fr: boolean,
  unreviewed: boolean,
  isDangerous = false
): string {
  const toxicNote = isDangerous
    ? fr
      ? " Important : cette plante est elle-même toxique et en quarantaine ; même une interaction classée légère ou modérée n'implique jamais que la plante est sûre à quelque dose que ce soit."
      : " Important: this plant itself is a quarantined poisonous botanical; even a mild or moderate interaction tier never means the herb is safe at any dose."
    : "";
  if (unreviewed) {
    return (
      (fr
        ? "Ces niveaux indiquent des signaux potentiels issus de fiches héritées non encore validées par un clinicien agréé : contre-indiqué ou grave signalent une prudence maximale et motivent une vérification prioritaire avec votre pharmacien ; modéré ou léger appellent un suivi adapté."
        : "On unreviewed legacy records, these tiers represent potential pharmacological signals awaiting licensed clinical review: contraindicated or severe flags serve as conservative prompts to consult your pharmacist before combining, while moderate and mild flags note lower-acuity monitoring cues.") +
      toxicNote
    );
  }
  return (
    (fr
      ? "Contre-indiqué et grave signifient que l'association est à éviter ; modéré, qu'elle reste possible sous surveillance ; léger, que le risque est faible aux doses habituelles. Ce niveau décrit la gravité du risque si les deux sont pris ensemble, pas la probabilité de le ressentir."
      : "Contraindicated and severe mean the pair should be avoided; moderate means it can be used with monitoring; mild means low risk at usual doses. The grade describes how bad the outcome could be, not how likely you are to experience it.") +
    toxicNote
  );
}

function evidenceExplainer(fr: boolean): string {
  return getEvidenceTaxonomyExplainer(fr ? "fr" : "en");
}

function severityLabel(
  severity: InteractionPair["severity"],
  fr: boolean
): string {
  if (fr) {
    return severity === "contraindicated"
      ? "Contre-indiqué"
      : severity === "severe"
        ? "Grave"
        : severity === "moderate"
          ? "Modéré"
          : "Léger";
  }
  return severity === "contraindicated"
    ? "Contraindicated"
    : severity.charAt(0).toUpperCase() + severity.slice(1);
}

async function resolvePairRedirect(
  herbSlug: string,
  rawDrug: string,
  locale: string
): Promise<string | null> {
  try {
    const herbPairs = await getHerbPairs(herbSlug, locale);
    const resolved = resolveCanonicalDrugSlugFromPairs(rawDrug, herbPairs);
    if (resolved) return resolved;
    if (locale !== "fr") {
      const frPairs = await getHerbPairs(herbSlug, "fr");
      return resolveCanonicalDrugSlugFromPairs(rawDrug, frPairs);
    }
    return null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { herb, drug } = await params;
  const baseUrl = siteUrl();
  const locale = await getLocale();
  const fr = locale === "fr";
  const outcome = await loadPair(herb, drug, locale);

  if (outcome.kind === "unavailable") {
    logger.warn("interactions.pair_metadata_degraded", {
      herb,
      drug,
      locale,
      error: outcome.error.message,
    });
    return {
      title: {
        absolute: fr
          ? "Interaction herbe-médicament | HerbAlly"
          : "Herb-Drug Interaction | HerbAlly",
      },
      robots: { index: false, follow: false },
    };
  }

  if (outcome.kind === "collision") {
    const first = outcome.pairs[0];
    return {
      title: {
        absolute: fr
          ? `${first?.herbName ?? herb} : plusieurs fiches d'interaction | HerbAlly`
          : `${first?.herbName ?? herb}: Multiple Interaction Records | HerbAlly`,
      },
      robots: { index: false, follow: false },
    };
  }

  if (outcome.kind === "not_found") {
    const canonicalDrugSlug = await resolvePairRedirect(herb, drug, locale);
    if (canonicalDrugSlug && canonicalDrugSlug !== drug) {
      permanentRedirect(
        addLocalePrefix(`/interactions/${herb}/${canonicalDrugSlug}`, locale)
      );
    }
    return {
      title: {
        absolute: fr
          ? "Interaction Non Trouvée | HerbAlly"
          : "Interaction Not Found | HerbAlly",
      },
      robots: { index: false, follow: false },
    };
  }

  const pair = outcome.pair;

  const displayDrug = fr
    ? pair.localizedDrugName || pair.drugName
    : pair.drugName;
  // 105 of the 174 pair pages ran past 60 characters with the old fixed
  // suffix, so Google cut the part that identifies the pair. The budget lives
  // in src/lib/seo/pair-title.ts and accounts for the " | HerbAlly" template
  // that the rendered <title> carries.
  const title = pairTitleMeta(pair.herbName, displayDrug, fr);
  const ogTitle =
    typeof title === "string"
      ? title
      : title && typeof title === "object" && "absolute" in title
        ? String(title.absolute)
        : `${pair.herbName} + ${displayDrug}`;
  // 133 of 174 pairs carry no citation; the old description promised sources
  // on every one of them while the body said "no primary citation recorded".
  const hasCitation = Boolean(pair.source || pair.sourceUrl);
  const evidenceCopy = pair.evidenceLevel
    ? evidenceLabel(pair.evidenceLevel, fr)
    : null;
  const severityCopy = evidenceCopy
    ? `${severityLabel(pair.severity, fr).toLowerCase()} (${evidenceCopy})`
    : severityLabel(pair.severity, fr).toLowerCase();
  const description = truncateDescription(
    fr
      ? `Associer ${pair.herbName} et ${displayDrug} ? Signal ${severityCopy} — mécanisme et vérification pharmacien${hasCitation ? ", sources citées." : "."}`
      : `Can you take ${pair.herbName} with ${displayDrug}? ${severityLabel(pair.severity, false)}${evidenceCopy ? ` (${evidenceCopy})` : ""} interaction — mechanism & pharmacist check${hasCitation ? ", with primary citations." : "."}`,
    155
  );
  const path = `/interactions/${pair.herbSlug}/${pair.drugSlug}`;
  const isUntranslatedFr = fr && !pair.hasFr;
  const canonicalUrl =
    fr && !isUntranslatedFr ? `${baseUrl}/fr${path}` : `${baseUrl}${path}`;

  const hasUnresolvedCollision = isKnownUnresolvedPairCollision(
    pair.herbSlug,
    pair.drugSlug
  );
  const canIndex =
    !isDangerousHerb(pair.herbSlug) &&
    isIndexableInteractionRecord({
      publicationStatus: pair.publicationStatus,
      description: pair.description,
      source: pair.source,
      sourceUrl: pair.sourceUrl,
      hasUnresolvedCollision,
    });

  return {
    title,
    description,
    ...(!canIndex || isUntranslatedFr
      ? { robots: { index: false, follow: true } }
      : {}),
    alternates: pair.hasFr
      ? {
          canonical: canonicalUrl,
          languages: {
            en: `${baseUrl}${path}`,
            fr: `${baseUrl}/fr${path}`,
            "x-default": `${baseUrl}${path}`,
          },
        }
      : {
          canonical: canonicalUrl,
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
      locale: fr && !isUntranslatedFr ? "fr_CA" : "en_US",
      // Restated because a child openGraph object replaces the root one.
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: ogTitle,
        },
      ],
    },
    // Without this the Twitter card inherited the homepage title/description.
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: ["/twitter-image"],
    },
  };
}

function SeverityIcon({ severity }: { severity: InteractionPair["severity"] }) {
  const cls = "size-5 shrink-0";
  if (severity === "contraindicated") {
    return <AlertOctagon className={cls} aria-hidden="true" />;
  }
  if (severity === "severe") {
    return <AlertTriangle className={cls} aria-hidden="true" />;
  }
  if (severity === "moderate") {
    return <Info className={cls} aria-hidden="true" />;
  }
  return <ShieldCheck className={cls} aria-hidden="true" />;
}

export default async function InteractionPairPage({ params }: Props) {
  const { herb, drug } = await params;
  const locale = await getLocale();
  const fr = locale === "fr";
  const t = await getTranslations({ locale });
  const outcome = await loadPair(herb, drug, locale);

  if (outcome.kind === "unavailable") {
    throw outcome.error;
  }

  if (outcome.kind === "not_found") {
    const canonicalDrugSlug = await resolvePairRedirect(herb, drug, locale);
    if (canonicalDrugSlug && canonicalDrugSlug !== drug) {
      permanentRedirect(
        addLocalePrefix(`/interactions/${herb}/${canonicalDrugSlug}`, locale)
      );
    }
    notFound();
  }

  if (outcome.kind === "collision") {
    const lead = outcome.pairs[0];
    return (
      <div className="space-y-6">
        <Breadcrumbs
          items={[
            { name: t("common.breadcrumbHome"), href: "/" },
            {
              name: fr
                ? "Interactions plante-médicament"
                : "Herb–Drug Interactions",
              href: "/herb-drug-interactions",
            },
            { name: `${lead.herbName} + ${drug}` },
          ]}
        />
        {isDangerousHerb(lead.herbSlug) && (
          <DangerousHerbBanner slug={lead.herbSlug} locale={fr ? "fr" : "en"} />
        )}
        <div
          role="alert"
          className="rounded-2xl border border-amber-300 bg-amber-50/70 p-5 text-sm dark:border-amber-800 dark:bg-amber-950/30"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h1 className="text-lg font-bold text-foreground">
                {fr
                  ? `${lead.herbName} : plusieurs fiches d'interaction correspondent à cette adresse`
                  : `${lead.herbName}: Multiple interaction records match this URL`}
              </h1>
              <p className="text-muted-foreground">
                {fr
                  ? "Plusieurs fiches médicament distinctes partagent ce chemin et attendent une révision éditoriale. Toutes les fiches enregistrées sont affichées ci-dessous sans en masquer aucune — vérifiez auprès d'un pharmacien."
                  : "Multiple distinct medication records share this URL and are pending editorial disambiguation. All recorded entries are shown below rather than choosing one — confirm with a pharmacist."}
              </p>
            </div>
          </div>
        </div>
        <ul className="space-y-4">
          {outcome.pairs.map((p) => {
            const label = fr ? p.localizedDrugName || p.drugName : p.drugName;
            return (
              <li
                key={p.id}
                className={cn(
                  "rounded-2xl border p-5",
                  SEVERITY_STYLE[p.severity]
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-foreground">
                    {p.herbName} + {label}
                  </h2>
                  <span className="text-xs font-semibold uppercase">
                    {severityLabel(p.severity, fr)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-foreground/90">
                  {p.description}
                </p>
                {p.mechanism && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    <strong>{fr ? "Mécanisme : " : "Mechanism: "}</strong>
                    {p.mechanism}
                  </p>
                )}
                {(p.sourceUrl || p.source) && (
                  <p className="mt-2 break-words text-xs text-muted-foreground">
                    {fr ? "Source : " : "Source: "}
                    {p.sourceUrl ? (
                      <a
                        href={p.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-words underline"
                      >
                        {formatCitationLabel(
                          p.source,
                          p.sourceUrl,
                          fr ? "fr" : "en"
                        )}
                      </a>
                    ) : (
                      formatCitationLabel(p.source, null, fr ? "fr" : "en")
                    )}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const pair = outcome.pair;

  const [{ sameHerb, sameDrug }] = await Promise.all([
    getRelatedPairs(pair, locale),
  ]);
  const baseUrl = siteUrl();
  // Locale-aware: a /fr page that declares the English URL competes with its
  // own EN twin instead of pairing with it through hreflang.
  const path = `${fr ? "/fr" : ""}/interactions/${pair.herbSlug}/${pair.drugSlug}`;
  const url = `${baseUrl}${path}`;
  const displayDrug = fr
    ? pair.localizedDrugName || pair.drugName
    : pair.drugName;
  const isDangerous = isDangerousHerb(pair.herbSlug);
  const isClinicianApproved =
    pair.clinicalActionStatus === "clinician_approved";
  const verdict = verdictCopy(
    pair.severity,
    pair.herbName,
    displayDrug,
    fr,
    isClinicianApproved,
    isDangerous
  );
  const evidenceClass = classifyInteractionEvidence({
    evidenceLevel: pair.evidenceLevel,
    evidenceTier: pair.evidenceTier ?? "unknown",
    extrapolationScope: pair.extrapolationScope ?? "unverified",
  });
  const clinicalAction = getClinicalActionDisplay({
    publicationStatus:
      (pair.publicationStatus as
        | "legacy_unreviewed"
        | "draft"
        | "clinically_verified"
        | "published"
        | "quarantined_collision"
        | "retracted_hold") ?? "legacy_unreviewed",
    clinicalActionStatus:
      (pair.clinicalActionStatus as
        | "unreviewed_blocked"
        | "draft_pending_review"
        | "clinician_approved"
        | "suspended_collision_conflict") ?? "unreviewed_blocked",
    pairSpecificClinicalAction: pair.pairSpecificClinicalAction ?? null,
    locale: fr ? "fr" : "en",
  });
  const checkerQuery = fr
    ? `Puis-je prendre ${pair.herbName} avec ${displayDrug} ?`
    : `Can I take ${pair.herbName} with ${displayDrug}?`;

  const faqs = [
    {
      question: fr
        ? `Puis-je prendre ${pair.herbName} avec ${displayDrug} ?`
        : `Can I take ${pair.herbName} with ${displayDrug}?`,
      answer: `${verdict.headline}. ${clinicalAction.text} ${pair.description}`,
    },
    {
      question: fr
        ? `Pourquoi ${pair.herbName} et ${displayDrug} interagissent-ils ?`
        : `Why do ${pair.herbName} and ${displayDrug} interact?`,
      answer:
        pair.mechanism ||
        (fr
          ? "Le mécanisme exact n'est pas entièrement élucidé — parlez-en à votre pharmacien."
          : "The exact mechanism is not fully characterized — discuss it with your pharmacist."),
    },
    {
      question: fr
        ? `Que faire si je prends déjà les deux ?`
        : `What should I do if I'm already taking both?`,
      answer: isDangerous
        ? fr
          ? `Cessez immédiatement tout usage de cette plante toxique et consultez en urgence ou appelez le centre antipoison (Canada 1-844-764-7669 · É.-U. 1-800-222-1222 · 911). N'arrêtez pas votre médicament prescrit sans l'avis de votre médecin.`
          : `Stop using this toxic plant immediately and seek urgent medical evaluation or contact Poison Control (US 1-800-222-1222 · Canada 1-844-764-7669 · Emergency 911). Do not stop your prescribed medication abruptly without your prescriber's guidance.`
        : fr
          ? `N'arrêtez rien brutalement de votre propre initiative. Parlez-en rapidement à votre médecin ou pharmacien et apportez cette page à votre rendez-vous.`
          : `Do not stop either abruptly on your own. Talk to your prescriber or pharmacist promptly — bring this page to your appointment.`,
    },
  ];

  return (
    <div className="space-y-8">
      <WebPageSchema
        type={isClinicianApproved ? "MedicalWebPage" : "WebPage"}
        title={
          fr
            ? `${pair.herbName} et ${displayDrug} : interaction, gravité et sécurité`
            : `${pair.herbName} and ${displayDrug}: Interaction, Severity & Safety`
        }
        description={pair.description}
        url={url}
        dateModified={pair.updatedAt}
        editor={buildEditorPersonSchema(fr ? "fr" : "en")}
      />
      <BreadcrumbListSchema
        items={[
          {
            name: t("common.breadcrumbHome"),
            url: `${siteUrl()}${addLocalePrefix("/", locale)}`,
          },
          {
            name: fr
              ? "Interactions plante-médicament"
              : "Herb–Drug Interactions",
            url: `${siteUrl()}${addLocalePrefix("/herb-drug-interactions", locale)}`,
          },
          {
            name: `${pair.herbName} + ${displayDrug}`,
            url: `${siteUrl()}${addLocalePrefix(path, locale)}`,
          },
        ]}
      />
      <FAQSchema items={faqs} />

      <Breadcrumbs
        items={[
          { name: t("common.breadcrumbHome"), href: "/" },
          {
            name: t("footer.herbDrugInteractions"),
            href: "/herb-drug-interactions",
          },
          { name: `${pair.herbName} + ${displayDrug}` },
        ]}
      />

      <header>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/herbs/${pair.herbSlug}`}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary hover:underline sm:min-h-0"
          >
            <Leaf className="size-3.5" aria-hidden="true" />
            {pair.herbName}
          </Link>
          <span className="text-muted-foreground" aria-hidden="true">
            +
          </span>
          <Link
            href={`/medications/${pair.drugSlug}`}
            className="inline-flex min-h-11 items-center text-sm font-medium text-foreground hover:text-primary hover:underline sm:min-h-0"
          >
            {pair.localizedDrugName || pair.drugName}
          </Link>
        </div>
        <h1 className="mt-2 font-serif text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
          {verdict.headline}
        </h1>
        <p className="mt-1 text-sm italic text-muted-foreground">
          {pair.herbScientificName}
        </p>
      </header>

      {isDangerous && (
        <DangerousHerbBanner slug={pair.herbSlug} locale={fr ? "fr" : "en"} />
      )}

      {/* Verdict hero — separate Potential Severity, Evidence Certainty, Evidence Type,
          and Clinician Review Status into 4 unambiguous badges so safety signals never
          contradict evidence labels or masquerade as clinician-confirmed directives. */}
      <div
        className={cn(
          "print-keep-together rounded-2xl border p-5",
          isClinicianApproved
            ? SEVERITY_STYLE[pair.severity]
            : "border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
        )}
        role="region"
        aria-label={
          fr
            ? "Synthèse de sécurité de l'interaction"
            : "Interaction safety summary"
        }
      >
        <div className="flex items-start gap-3">
          <SeverityIcon severity={pair.severity} />
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold",
                  SEVERITY_STYLE[pair.severity]
                )}
              >
                {fr ? "Gravité potentielle : " : "Potential severity: "}
                {severityLabel(pair.severity, fr)}
              </span>
              {pair.evidenceLevel && (
                <span className="inline-flex items-center rounded-full border border-border/80 bg-background/80 px-2.5 py-0.5 font-medium text-foreground">
                  {fr ? "Preuves : " : "Evidence: "}
                  {evidenceLabel(pair.evidenceLevel, fr)}
                </span>
              )}
              <span className="inline-flex items-center rounded-full border border-border/80 bg-background/80 px-2.5 py-0.5 font-medium text-foreground">
                {fr ? evidenceClass.badgeFr : evidenceClass.badgeEn}
              </span>
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold",
                  isClinicianApproved
                    ? "border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                    : "border-amber-400/70 bg-background/90 text-amber-950 dark:border-amber-700 dark:text-amber-200"
                )}
              >
                {isClinicianApproved
                  ? fr
                    ? "Validé par un clinicien"
                    : "Clinician-reviewed"
                  : fr
                    ? "Non révisé cliniquement"
                    : "Not clinician-reviewed"}
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-sm font-semibold leading-snug text-foreground">
                {isClinicianApproved
                  ? fr
                    ? `${severityLabel(pair.severity, true)} — conduite validée par un clinicien`
                    : `${severityLabel(pair.severity, false)} — clinician-verified guidance`
                  : fr
                    ? `Signal ${severityLabel(pair.severity, true).toLowerCase()} potentiel — validation clinique indépendante en attente`
                    : `Potential ${severityLabel(pair.severity, false).toLowerCase()} signal — independent clinician sign-off pending`}
              </p>
              <p className="text-sm leading-relaxed">{clinicalAction.text}</p>
              <p className="text-xs leading-relaxed opacity-85">
                {fr ? evidenceClass.explanationFr : evidenceClass.explanationEn}
              </p>
              <p className="pt-1 text-[11px] leading-relaxed opacity-80">
                {fr
                  ? "Curation éditoriale et indexation des sources : Yasser Bheekun, T.M. (OPTMQ · SCSLM). "
                  : "Editorial curation and source indexing: Yasser Bheekun, MLT (OPTMQ · CSMLS). "}
                {!isClinicianApproved &&
                  (fr
                    ? "Sans validation d'un clinicien licencié — "
                    : "Not signed by a licensed clinician — ")}
                <Link
                  href="/editorial-policy"
                  className="underline underline-offset-2 hover:opacity-100"
                >
                  {fr ? "politique éditoriale" : "editorial policy"}
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </div>

      <InteractionPairRadarBridge
        locale={fr ? "fr" : "en"}
        herbId={pair.herbSlug}
        herbSlug={pair.herbSlug}
        herbName={pair.herbName}
        herbScientificName={pair.herbScientificName}
        drugName={pair.drugName}
        localizedDrugName={pair.localizedDrugName ?? null}
      />

      {/* 7-dimension structured interaction card */}
      {(() => {
        const prepCtx = getInteractionPreparationContext(pair.herbSlug, fr);
        const medScope = classifyMedicationScope(pair.drugName);
        return (
          <>
            <dl className="print-keep-together glass-card grid grid-cols-2 gap-3 rounded-2xl p-4 text-xs sm:grid-cols-3 lg:grid-cols-4">
              <div>
                <dt className="font-medium text-muted-foreground">
                  {fr ? "Gravité potentielle" : "Potential severity"}
                </dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {severityLabel(pair.severity, fr)}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-muted-foreground">
                  {fr ? "Certitude des preuves" : "Evidence certainty"}
                </dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {pair.evidenceLevel
                    ? evidenceLabel(pair.evidenceLevel, fr)
                    : fr
                      ? "Limitée / préclinique"
                      : "Limited / mechanistic"}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-muted-foreground">
                  {fr ? "Type de preuve" : "Evidence type"}
                </dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {fr ? evidenceClass.badgeFr : evidenceClass.badgeEn}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-muted-foreground">
                  {fr ? "Confirmation clinique" : "Clinical confirmation"}
                </dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {isClinicianApproved
                    ? fr
                      ? "Confirmée par clinicien"
                      : "Clinician-confirmed"
                    : fr
                      ? "Non confirmée (dossier hérité)"
                      : "Unestablished (legacy record)"}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-muted-foreground">
                  {fr ? "Portée du médicament" : "Medication scope"}
                </dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {medScope === "class"
                    ? fr
                      ? "Classe thérapeutique (vérifier la molécule)"
                      : "Drug class (verify exact drug)"
                    : fr
                      ? "Molécule précise"
                      : "Single molecule"}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-muted-foreground">
                  {fr ? "Préparation" : "Preparation"}
                </dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {prepCtx.shortLabel}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-muted-foreground">
                  {fr ? "Statut de révision" : "Review status"}
                </dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {pair.verifiedAt
                    ? fr
                      ? `Révisé (${pair.verifiedAt})`
                      : `Reviewed (${pair.verifiedAt})`
                    : fr
                      ? "Non révisé cliniquement"
                      : "Not clinically reviewed"}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-muted-foreground">
                  {fr ? "Source primaire" : "Primary citation"}
                </dt>
                <dd className="mt-0.5 break-words font-semibold text-foreground">
                  {pair.source
                    ? formatCitationLabel(
                        pair.source,
                        pair.sourceUrl,
                        fr ? "fr" : "en"
                      )
                    : fr
                      ? "Pharmacologie"
                      : "Pharmacology"}
                </dd>
              </div>
            </dl>

            <p className="glass-card -mt-4 rounded-xl px-4 py-2.5 text-xs text-muted-foreground">
              <strong className="text-foreground">
                {fr ? "Forme et dose : " : "Preparation & dose note: "}
              </strong>
              {prepCtx.detail}
            </p>

            <InteractionPathwayDiagram
              herbName={pair.herbName}
              herbScientificName={pair.herbScientificName}
              drugName={displayDrug}
              severity={pair.severity}
              medScope={medScope}
              isClinicianApproved={isClinicianApproved}
              locale={fr ? "fr" : "en"}
            />
          </>
        );
      })()}

      {/* What the data says */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">
          {fr ? "Ce que montrent les données" : "What the data shows"}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          {pair.description}
        </p>
        {pair.mechanism && (
          <details className="herbarium-card group overflow-hidden px-4 py-2">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
              <span>
                {fr
                  ? "Mécanisme pharmacologique (détails cliniques)"
                  : "Pharmacological mechanism (clinician & detailed view)"}
              </span>
              <ChevronDown
                className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 group-open:text-primary"
                aria-hidden="true"
              />
            </summary>
            <p className="pb-2 pt-2 text-sm leading-relaxed text-muted-foreground">
              {pair.mechanism}
            </p>
          </details>
        )}
        <dl className="glass-card grid grid-cols-1 gap-3 rounded-xl p-3.5 text-xs sm:grid-cols-3">
          <div>
            <dt className="font-medium text-muted-foreground">
              {fr ? "Source primaire" : "Primary citation"}
            </dt>
            <dd className="mt-0.5 break-words font-medium text-foreground">
              {pair.sourceUrl ? (
                <a
                  href={pair.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-words text-primary underline underline-offset-4 hover:text-primary/80"
                >
                  {formatCitationLabel(
                    pair.source,
                    pair.sourceUrl,
                    fr ? "fr" : "en"
                  )}
                </a>
              ) : fr ? (
                "Pharmacologie générale (sans étude précise)"
              ) : (
                "General pharmacology (no single study linked)"
              )}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-muted-foreground">
              {fr ? "Dernière mise à jour source" : "Last source record update"}
            </dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {pair.updatedAt
                ? new Date(pair.updatedAt).toLocaleDateString(
                    fr ? "fr-CA" : "en-CA",
                    { year: "numeric", month: "long", day: "numeric" }
                  )
                : fr
                  ? "Date non enregistrée"
                  : "Date not recorded"}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-muted-foreground">
              {fr
                ? "Validation clinique indépendante"
                : "Independent clinician sign-off"}
            </dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {pair.verifiedAt
                ? `${fr ? "Signé le " : "Signed "}${pair.verifiedAt}`
                : fr
                  ? "En attente (fiche héritée)"
                  : "Pending (legacy unreviewed record)"}
            </dd>
          </div>
        </dl>
      </section>

      {/* What the cited paper actually found, when it qualifies the severity
          above. Ten pairs cite a study whose abstract reports no change — the page
          has to say that rather than let the reader assume the paper supports the
          warning. */}
      {(() => {
        const cleanEvidenceNote = sanitizeContradictoryEvidenceNote(
          pair.evidenceNote,
          pair.severity
        );
        if (!cleanEvidenceNote) return null;
        return (
          <section className="glass-callout space-y-2 rounded-xl border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
            <h2 className="text-sm font-semibold text-foreground">
              {fr
                ? "Ce que montrent les études humaines vs ce qui reste incertain"
                : "What human studies found vs. what remains uncertain"}
            </h2>
            <p
              data-sanitized-note="true"
              className="text-sm leading-relaxed text-muted-foreground"
            >
              {cleanEvidenceNote}
            </p>
            <p className="text-xs text-muted-foreground">
              {fr
                ? "Les résultats négatifs dans de petits essais à court terme chez des volontaires sains ne permettent pas d'écarter un risque hémorragique ou métabolique avec des extraits concentrés ni chez les patients sous traitement au long cours."
                : "Small short-term healthy-volunteer trials do not rule out clinical risk across patients, longer durations, or concentrated extracts; signal distinctions (human trials vs. case reports vs. preclinical mechanisms) are kept separate above."}
            </p>
          </section>
        );
      })()}

      {/* Clinical guidance status (no severity-templated instructions until clinician sign-off) */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-foreground">
          {fr ? "Statut de conduite clinique" : "Clinical guidance status"}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          {clinicalAction.text}
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          {(fr
            ? [
                "N'arrêtez jamais un médicament prescrit de vous-même : un arrêt brutal peut être plus dangereux que l'interaction.",
                "Dites à votre pharmacien le nom exact de la plante et la forme prise (tisane, gélule, extrait, poudre), car la dose change le risque.",
                "Apportez la liste complète de vos médicaments et produits naturels à chaque rendez-vous.",
              ]
            : [
                "Never stop a prescribed medicine on your own — an abrupt stop can be more dangerous than the interaction.",
                "Tell your pharmacist the exact herb and the form you take (tea, capsule, extract, powder); the dose changes the risk.",
                "Bring the full list of your medicines and natural products to every appointment.",
              ]
          ).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      {/* How to read the two grades. A reader cannot act on "severe · moderate
          evidence" without knowing what each axis means, and the page never
          explained it. */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-foreground">
          {fr ? "Comment lire ces niveaux" : "How to read these grades"}
        </h2>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="glass-card rounded-xl p-4">
            <dt className="text-sm font-semibold text-foreground">
              {fr ? "Niveau de risque" : "Risk level"}
            </dt>
            <dd className="mt-1 text-sm text-muted-foreground">
              {severityExplainer(fr, !isClinicianApproved, isDangerous)}
            </dd>
          </div>
          <div className="glass-card rounded-xl p-4">
            <dt className="text-sm font-semibold text-foreground">
              {fr ? "Niveau de preuve" : "Evidence level"}
            </dt>
            <dd className="mt-1 text-sm text-muted-foreground">
              {evidenceExplainer(fr)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Patient CTAs */}
      <div className="no-print flex flex-wrap gap-3">
        <CopyInteractionSummaryButton
          locale={fr ? "fr" : "en"}
          summaryText={
            fr
              ? [
                  "Résumé de consultation HerbAlly (FR)",
                  `Paire : ${pair.herbName} (${pair.herbScientificName}) + ${pair.localizedDrugName || pair.drugName}`,
                  `Gravité potentielle : ${severityLabel(pair.severity, true)}`,
                  `Certitude des preuves : ${pair.evidenceLevel ? evidenceLabel(pair.evidenceLevel, true) : "Limitée / mécanistique"}`,
                  `Classification : ${evidenceClass.badgeFr}`,
                  `Validation clinique : ${isClinicianApproved ? `Validé par un clinicien (${pair.verifiedAt ?? ""})` : "Non validé indépendamment par un clinicien"}`,
                  pair.sourceUrl
                    ? `Source primaire : ${formatCitationLabel(pair.source, pair.sourceUrl, "fr")} (${pair.sourceUrl})`
                    : "Source primaire : Pharmacologie générale (à confirmer avec votre pharmacien)",
                  `URL : ${siteUrl()}/fr${pairPath(pair.herbSlug, pair.drugName)}`,
                  "Note : Référence éducative uniquement — ne constitue pas un avis médical personnalisé ni une validation clinique.",
                ].join("\n")
              : [
                  "HerbAlly Consultation Summary (EN)",
                  `Pair: ${pair.herbName} (${pair.herbScientificName}) + ${pair.drugName}`,
                  `Potential severity: ${severityLabel(pair.severity, false)}`,
                  `Evidence certainty: ${pair.evidenceLevel ? evidenceLabel(pair.evidenceLevel, false) : "Limited / mechanistic"}`,
                  `Evidence classification: ${evidenceClass.badgeEn}`,
                  `Clinician review status: ${isClinicianApproved ? `Clinician-reviewed (${pair.verifiedAt ?? ""})` : "Not independently clinician-reviewed"}`,
                  pair.sourceUrl
                    ? `Primary source: ${formatCitationLabel(pair.source, pair.sourceUrl, "en")} (${pair.sourceUrl})`
                    : "Primary source: General pharmacology (verify with pharmacist)",
                  `URL: ${siteUrl()}${pairPath(pair.herbSlug, pair.drugName)}`,
                  "Note: Educational reference only — not personalized medical advice or clinical clearance.",
                ].join("\n")
          }
        />
        <PrintPageButton locale={fr ? "fr" : "en"} />
        <Link
          href={`/herbalist?q=${encodeURIComponent(checkerQuery)}`}
          rel="nofollow"
          className={buttonVariants({
            className:
              "h-auto min-h-11 max-w-full whitespace-normal py-2 text-left leading-snug",
          })}
        >
          <MessageCircle className="mr-1 size-4 shrink-0" aria-hidden="true" />
          {fr ? "Poser la question à l'herboriste IA" : "Ask the AI herbalist"}
        </Link>
        {!isCalculatorBlockedSlug(pair.herbSlug) && (
          <Link
            href={`/calculator?herb=${pair.herbSlug}`}
            rel="nofollow"
            className={buttonVariants({
              variant: "outline",
              className:
                "h-auto min-h-11 max-w-full whitespace-normal py-2 text-left leading-snug",
            })}
          >
            <Calculator className="mr-1 size-4 shrink-0" aria-hidden="true" />
            {fr ? "Référence posologique adulte" : "Adult Dose Reference"}
          </Link>
        )}
        <Link
          href={`/herbs/${pair.herbSlug}`}
          className={buttonVariants({
            variant: "ghost",
            className:
              "h-auto min-h-11 max-w-full whitespace-normal py-2 text-left leading-snug",
          })}
        >
          <ArrowLeft className="mr-1 size-4 shrink-0" aria-hidden="true" />
          {pair.herbName}
        </Link>
        {!isDangerous && (
          <ReportIssueModal
            locale={fr ? "fr" : "en"}
            surfaceUrl={`/interactions/${pair.herbSlug}/${pair.drugSlug}`}
            contextLabel={`${pair.herbName} + ${displayDrug}`}
          />
        )}
      </div>

      <details className="no-print rounded-xl border border-border/70 bg-muted/20 px-4 py-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-foreground">
          {fr
            ? "Pour les cliniciens : réviser ou suggérer une correction pour cette fiche"
            : "For clinicians: Review or suggest an edit for this record"}
        </summary>
        <div className="mt-3 space-y-3">
          {!isClinicianApproved && (
            <ClinicianSignOffBanner
              locale={fr ? "fr" : "en"}
              targetType="interaction"
              herbSlug={pair.herbSlug}
              drugName={pair.drugName}
              recordTitle={`${pair.herbName} + ${fr ? pair.localizedDrugName || pair.drugName : pair.drugName}`}
              compact
            />
          )}
          <div>
            <Link
              href={`/clinical-review?intent=signoff&targetType=interaction&slug=${pair.herbSlug}&drug=${encodeURIComponent(pair.drugName)}`}
              rel="nofollow"
              className={buttonVariants({
                variant: "outline",
                className:
                  "h-auto min-h-11 max-w-full whitespace-normal py-2 text-left leading-snug",
              })}
            >
              {fr
                ? "Validation clinique / suggérer une correction"
                : "Clinician sign-off / suggest edit"}
            </Link>
          </div>
        </div>
      </details>

      {/* Related pairs */}
      {sameHerb.length > 0 && (
        <section className="no-print">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-semibold text-foreground">
              {fr
                ? `Autres interactions de ${pair.herbName}`
                : `More ${pair.herbName} interactions`}
            </h2>
            <Link
              href={`/interactions/${pair.herbSlug}`}
              className="inline-flex min-h-11 items-center text-xs font-medium text-primary hover:underline sm:min-h-0"
            >
              {fr
                ? `Voir toutes les interactions de ${pair.herbName} →`
                : `View all ${pair.herbName} interactions →`}
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {sameHerb
              .sort(
                (a, b) =>
                  SEVERITY_ORDER.indexOf(a.severity) -
                  SEVERITY_ORDER.indexOf(b.severity)
              )
              .map((p) => (
                <Link
                  key={p.id}
                  href={pairPath(p.herbSlug, p.drugName)}
                  className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground sm:min-h-8"
                >
                  {p.herbName} +{" "}
                  {fr ? p.localizedDrugName || p.drugName : p.drugName}
                </Link>
              ))}
          </div>
        </section>
      )}
      {sameDrug.length > 0 && (
        <section className="no-print">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-semibold text-foreground">
              {fr
                ? `Autres plantes interagissant avec ${pair.localizedDrugName || pair.drugName}`
                : `More herbs that interact with ${pair.drugName}`}
            </h2>
            <Link
              href={`/medications/${pair.drugSlug}`}
              className="inline-flex min-h-11 items-center text-xs font-medium text-primary hover:underline sm:min-h-0"
            >
              {fr
                ? `Voir toutes les plantes pour ce médicament →`
                : `View full medication guide →`}
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {sameDrug
              .sort(
                (a, b) =>
                  SEVERITY_ORDER.indexOf(a.severity) -
                  SEVERITY_ORDER.indexOf(b.severity)
              )
              .map((p) => (
                <Link
                  key={p.id}
                  href={pairPath(p.herbSlug, p.drugName)}
                  className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground sm:min-h-8"
                >
                  {p.herbName} +{" "}
                  {fr ? p.localizedDrugName || p.drugName : p.drugName}
                </Link>
              ))}
          </div>
        </section>
      )}

      {/* Core safety & medication hub links for orphan-page crawlability */}
      <section aria-labelledby="interaction-hubs-heading" className="no-print">
        <h2
          id="interaction-hubs-heading"
          className="mb-3 text-xl font-semibold text-foreground"
        >
          {fr
            ? "Outils et répertoires associés"
            : "Related Safety Hubs & Tools"}
        </h2>
        <div className="flex flex-wrap gap-2">
          {[
            {
              href: "/herb-drug-interactions#stack-checker",
              label: fr
                ? "Vérificateur multi-plantes"
                : "Multi-Herb Stack Checker",
            },
            {
              href: "/medications/warfarin",
              label: fr ? "Hub Warfarine" : "Warfarin Hub",
            },
            {
              href: "/medications/levothyroxine-and-thyroid-medications",
              label: fr
                ? "Lévothyroxine et thyroïde"
                : "Levothyroxine & Thyroid Hub",
            },
            {
              href: "/medications/ssris-snris-and-maois",
              label: fr
                ? "Antidépresseurs (ISRS / IRSN)"
                : "SSRIs, SNRIs & MAOIs Hub",
            },
            {
              href: "/medications/prescription-statins",
              label: fr
                ? "Statines et cholestérol"
                : "Statins & Cholesterol Hub",
            },
            {
              href: "/npn-checker",
              label: fr
                ? "Décodeur NPN Santé Canada"
                : "Health Canada NPN Decoder",
            },
            {
              href: "/medications",
              label: fr
                ? "Répertoire des médicaments"
                : "Medications Directory",
            },
            {
              href: "/pregnancy",
              label: fr ? "Grossesse et allaitement" : "Pregnancy & Lactation",
            },
            {
              href: "/surgery-planner",
              label: fr
                ? "Planificateur préopératoire"
                : "Pre-Surgery Hold Planner",
            },
            {
              href: "/compare",
              label: fr ? "Comparateur de plantes" : "Compare Herbs",
            },
            {
              href: "/guides",
              label: fr ? "Guides de sécurité" : "Safety Guides",
            },
          ].map((hub) => (
            <Link
              key={hub.href}
              href={hub.href}
              className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground sm:min-h-8"
            >
              {hub.label}
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">
          {fr ? "Questions fréquentes" : "Frequently asked questions"}
        </h2>
        <div className="herbarium-card divide-y divide-border/70 overflow-hidden">
          {faqs.map((f) => (
            <details key={f.question} className="group px-5 py-3.5">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-medium text-foreground [&::-webkit-details-marker]:hidden">
                <span>{f.question}</span>
                <ChevronDown
                  className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 group-open:text-primary"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-2 pb-1 text-sm text-muted-foreground">
                {f.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      <p className="text-xs text-muted-foreground">
        {fr
          ? "Informations éducatives uniquement — pas un avis médical. Vérifiez toujours auprès d'un professionnel de santé."
          : "Educational information only — not medical advice. Always verify with a healthcare professional."}
      </p>

      <div className="print-only">
        <PrintSafetyFooter locale={fr ? "fr" : "en"} />
      </div>
    </div>
  );
}
