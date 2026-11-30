"use client";

import Link from "next/link";
import {
  StaticAlertOctagonIcon,
  StaticAlertTriangleIcon,
  StaticArrowRightIcon,
  StaticExternalLinkIcon,
  StaticInfoIcon,
  StaticLeafIcon,
  StaticShieldCheckIcon,
} from "@/components/shared/static-icons";
import { getInteractionStatusBadge } from "@/lib/interactions/evidence";
import { getInteractionPreparationContext } from "@/lib/interactions/preparation-context";
import { formatCitationLabel } from "@/lib/interactions/format-display";
import type { InteractionSeverity } from "@/lib/interactions/pairs";
import { cn } from "@/lib/utils";

export interface MedicationInteractionListItem {
  id: string;
  herbSlug: string;
  herbName: string;
  herbScientificName: string;
  severity: InteractionSeverity;
  publicationStatus?: string;
  evidenceLevel: string | null;
  description: string;
  mechanism: string | null;
  source: string | null;
  sourceUrl: string | null;
  pairHref: string;
  herbHref: string;
}

export interface MedicationInteractionGroup {
  severity: InteractionSeverity;
  items: MedicationInteractionListItem[];
}

const SEVERITY_CARD_STYLE: Record<InteractionSeverity, string> = {
  contraindicated:
    "border-red-300 bg-red-50/70 dark:border-red-800 dark:bg-red-950/30",
  severe:
    "border-red-200 bg-red-50/40 dark:border-red-900/60 dark:bg-red-950/20",
  moderate:
    "border-orange-200 bg-orange-50/40 dark:border-orange-900/60 dark:bg-orange-950/20",
  mild: "border-yellow-200 bg-yellow-50/40 dark:border-yellow-900/60 dark:bg-yellow-950/20",
};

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

function evidenceLabel(level: string | null, fr: boolean): string | null {
  if (!level) return null;
  if (fr) {
    switch (level) {
      case "clinical":
      case "strong":
        return "Preuve clinique";
      case "moderate":
        return "Preuve modérée";
      case "case_report":
        return "Cas clinique";
      case "theoretical":
      case "limited":
        return "Mécanisme théorique";
      case "traditional":
        return "Usage traditionnel";
      default:
        return level;
    }
  }
  switch (level) {
    case "case_report":
      return "Case report";
    case "clinical":
      return "Clinical evidence";
    case "theoretical":
      return "Theoretical mechanism";
    case "traditional":
      return "Traditional warning";
    default:
      return `${level.charAt(0).toUpperCase()}${level.slice(1)} evidence`;
  }
}

function SeverityIcon({ severity }: { severity: InteractionSeverity }) {
  const cls = "size-4 shrink-0";
  if (severity === "contraindicated") {
    return <StaticAlertOctagonIcon className={cls} />;
  }
  if (severity === "severe") return <StaticAlertTriangleIcon className={cls} />;
  if (severity === "moderate") return <StaticInfoIcon className={cls} />;
  return <StaticShieldCheckIcon className={cls} />;
}

export function MedicationInteractionList({
  groups,
  drugName,
  fr,
}: {
  groups: MedicationInteractionGroup[];
  drugName: string;
  fr: boolean;
}) {
  const locale = fr ? "fr" : "en";

  return (
    <div className="space-y-8">
      {groups.map(({ severity: sev, items }, sectionIdx) => (
        <section key={sev} className="space-y-3">
          <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
            <SeverityIcon severity={sev} />
            <span>
              {severityLabel(sev, fr)} ({items.length})
            </span>
          </h2>

          <ul className="space-y-3">
            {items.map((pair, itemIdx) => {
              const ev = evidenceLabel(pair.evidenceLevel, fr);
              const pub = getInteractionStatusBadge(
                pair.publicationStatus,
                locale
              );
              return (
                <li
                  key={pair.id}
                  className={cn(
                    "rounded-2xl border p-4 sm:p-5",
                    SEVERITY_CARD_STYLE[pair.severity],
                    (sectionIdx > 0 || itemIdx >= 3) && "cv-auto"
                  )}
                >
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div>
                      <Link
                        href={pair.herbHref}
                        prefetch={false}
                        className="inline-flex min-h-11 items-center gap-1.5 text-lg font-semibold text-foreground hover:text-primary hover:underline"
                      >
                        <StaticLeafIcon className="size-4 shrink-0 text-primary" />
                        <span>{pair.herbName}</span>
                      </Link>
                      {pair.herbScientificName && (
                        <span className="ml-2 text-xs italic text-muted-foreground">
                          ({pair.herbScientificName})
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                          SEVERITY_BADGE_STYLE[pair.severity]
                        )}
                      >
                        {severityLabel(pair.severity, fr)}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                          pub.toneClass
                        )}
                      >
                        {pub.label}
                      </span>
                      {ev && (
                        <span className="rounded-full border bg-background/80 px-2.5 py-0.5 text-xs text-muted-foreground">
                          {ev}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-foreground/90">
                    {pair.description}
                  </p>

                  {pair.mechanism && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {fr ? "Mécanisme : " : "Mechanism: "}
                      </span>
                      {pair.mechanism}
                    </p>
                  )}

                  <p className="mt-1.5 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {fr ? "Préparation : " : "Preparation context: "}
                    </span>
                    {
                      getInteractionPreparationContext(pair.herbSlug, fr)
                        .shortLabel
                    }
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3 text-xs">
                    <div className="min-w-0 break-words text-muted-foreground">
                      {pair.sourceUrl ? (
                        <a
                          href={pair.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center gap-1 break-words py-1 underline hover:text-foreground"
                        >
                          <span className="break-words">
                            {fr ? "Source : " : "Source: "}
                            {formatCitationLabel(
                              pair.source,
                              pair.sourceUrl,
                              locale
                            )}
                          </span>
                          <StaticExternalLinkIcon className="size-3 shrink-0" />
                        </a>
                      ) : (
                        <span className="break-words">
                          {pair.source
                            ? `${fr ? "Source : " : "Source: "}${formatCitationLabel(pair.source, null, locale)}`
                            : fr
                              ? "Pharmacologie clinique répertoriée"
                              : "Recorded clinical pharmacology"}
                        </span>
                      )}
                    </div>

                    <Link
                      href={pair.pairHref}
                      prefetch={false}
                      className="inline-flex min-h-11 items-center gap-1 py-1 font-semibold text-primary hover:underline"
                    >
                      <span>
                        {fr
                          ? `Fiche complète ${pair.herbName} + ${drugName}`
                          : `Full ${pair.herbName} + ${drugName} interaction`}
                      </span>
                      <StaticArrowRightIcon className="size-3.5" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
