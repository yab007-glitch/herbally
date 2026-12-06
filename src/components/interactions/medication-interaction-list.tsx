"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { RotateCcw, Search, X } from "lucide-react";
import {
  StaticAlertOctagonIcon,
  StaticAlertTriangleIcon,
  StaticArrowRightIcon,
  StaticExternalLinkIcon,
  StaticInfoIcon,
  StaticLeafIcon,
  StaticShieldCheckIcon,
} from "@/components/shared/static-icons";
import { SeverityDistributionChart } from "@/components/graphics/severity-distribution-chart";
import { ApothecaryEmptyIllustration } from "@/components/graphics/apothecary-empty-illustration";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    "border-red-300/80 bg-red-50/55 dark:border-red-800/80 dark:bg-red-950/28",
  severe:
    "border-red-200/80 bg-red-50/35 dark:border-red-900/60 dark:bg-red-950/20",
  moderate:
    "border-orange-200/80 bg-orange-50/35 dark:border-orange-900/60 dark:bg-orange-950/18",
  mild: "border-emerald-200/80 bg-emerald-50/30 dark:border-emerald-900/60 dark:bg-emerald-950/16",
};

const SEVERITY_BADGE_STYLE: Record<InteractionSeverity, string> = {
  contraindicated:
    "border-red-300 bg-red-200 text-red-900 dark:border-red-700 dark:bg-red-900/50 dark:text-red-200",
  severe:
    "border-red-200 bg-red-100 text-red-800 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300",
  moderate:
    "border-orange-200 bg-orange-100 text-orange-800 dark:border-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  mild: "border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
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
  const key = level.trim().toLowerCase();
  if (fr) {
    switch (key) {
      case "clinical":
      case "strong":
      case "well-documented":
        return "Preuve bien documentée";
      case "moderate":
      case "moderate-evidence":
        return "Preuve modérée";
      case "case_report":
      case "case-report":
        return "Cas clinique";
      case "theoretical":
      case "limited":
      case "limited-evidence":
        return "Preuve limitée / mécanistique";
      case "traditional":
        return "Usage traditionnel";
      default:
        return level.replace(/[-_]+/g, " ");
    }
  }
  switch (key) {
    case "case_report":
    case "case-report":
      return "Case report";
    case "clinical":
      return "Clinical evidence";
    case "well-documented":
      return "Well-documented evidence";
    case "moderate":
    case "moderate-evidence":
      return "Moderate evidence";
    case "limited":
    case "limited-evidence":
      return "Limited evidence";
    case "theoretical":
      return "Theoretical mechanism";
    case "traditional":
      return "Traditional warning";
    default: {
      const clean = level.replace(/[-_]+/g, " ");
      return clean.includes("evidence")
        ? clean.charAt(0).toUpperCase() + clean.slice(1)
        : `${clean.charAt(0).toUpperCase()}${clean.slice(1)} evidence`;
    }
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
  countsBySeverity,
  totalInteractions,
  fr,
}: {
  groups: MedicationInteractionGroup[];
  drugName: string;
  countsBySeverity?: Record<InteractionSeverity, number>;
  totalInteractions?: number;
  fr: boolean;
}) {
  const locale = fr ? "fr" : "en";
  const [activeSeverity, setActiveSeverity] = useState<
    InteractionSeverity | "all"
  >("all");
  const [query, setQuery] = useState("");

  const computedCounts = useMemo(() => {
    if (countsBySeverity) return countsBySeverity;
    const acc: Record<InteractionSeverity, number> = {
      contraindicated: 0,
      severe: 0,
      moderate: 0,
      mild: 0,
    };
    for (const g of groups) {
      acc[g.severity] = (acc[g.severity] ?? 0) + g.items.length;
    }
    return acc;
  }, [countsBySeverity, groups]);

  const totalCount =
    totalInteractions ?? groups.reduce((sum, g) => sum + g.items.length, 0);

  const normalizedQuery = query.trim().toLowerCase();
  const isFiltered = activeSeverity !== "all" || normalizedQuery.length > 0;

  const filteredGroups = useMemo(() => {
    return groups
      .filter((g) => activeSeverity === "all" || g.severity === activeSeverity)
      .map((g) => {
        if (!normalizedQuery) return g;
        const matched = g.items.filter(
          (item) =>
            item.herbName.toLowerCase().includes(normalizedQuery) ||
            item.herbScientificName.toLowerCase().includes(normalizedQuery) ||
            item.description.toLowerCase().includes(normalizedQuery) ||
            (item.mechanism ?? "").toLowerCase().includes(normalizedQuery)
        );
        return { ...g, items: matched };
      })
      .filter((g) => g.items.length > 0);
  }, [groups, activeSeverity, normalizedQuery]);

  const visibleCount = useMemo(
    () => filteredGroups.reduce((sum, g) => sum + g.items.length, 0),
    [filteredGroups]
  );

  const resetFilters = () => {
    setActiveSeverity("all");
    setQuery("");
  };

  return (
    <div className="space-y-6">
      <SeverityDistributionChart
        counts={computedCounts}
        total={totalCount}
        activeSeverity={activeSeverity}
        onSelectSeverity={setActiveSeverity}
        fr={fr}
      />

      {totalCount >= 4 && (
        <div className="no-print herbarium-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                fr
                  ? `Filtrer les plantes interagissant avec ${drugName}...`
                  : `Filter herbs interacting with ${drugName}...`
              }
              aria-label={
                fr
                  ? `Filtrer les plantes pour ${drugName}`
                  : `Filter herbs interacting with ${drugName}`
              }
              className="h-11 rounded-full pl-10 pr-11"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={fr ? "Effacer la recherche" : "Clear filter"}
                className="absolute right-1.5 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <p
            aria-live="polite"
            className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums"
          >
            {fr
              ? `${visibleCount} sur ${totalCount} plantes affichées`
              : `Showing ${visibleCount} of ${totalCount} herbs`}
          </p>
        </div>
      )}

      {filteredGroups.length === 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="no-print herbarium-card flex flex-col items-center gap-4 p-8 text-center"
        >
          <ApothecaryEmptyIllustration variant="medications" />
          <div className="space-y-1">
            <p className="font-serif text-lg font-medium text-foreground">
              {fr
                ? "Aucune plante correspondante dans ce filtre"
                : "No matching herbs in this filter"}
            </p>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
              {fr
                ? `L'absence d'une plante dans ce filtre ne prouve jamais qu'elle est sûre avec ${drugName}.`
                : `Absence of an herb under this filter never establishes that it is safe with ${drugName}.`}
            </p>
          </div>
          {isFiltered && (
            <Button
              type="button"
              variant="outline"
              onClick={resetFilters}
              className="min-h-11 gap-2 rounded-full px-5"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              {fr ? "Réinitialiser les filtres" : "Reset filters"}
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {filteredGroups.map(({ severity: sev, items }, sectionIdx) => (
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
                        "herbarium-card print-keep-together p-4 sm:p-5",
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
                          className="no-print inline-flex min-h-11 items-center gap-1 py-1 font-semibold text-primary hover:underline"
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
      )}
    </div>
  );
}
