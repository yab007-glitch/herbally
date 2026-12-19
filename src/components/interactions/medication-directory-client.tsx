"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ArrowRight, RotateCcw, ShieldAlert, X } from "lucide-react";
import { ApothecaryEmptyIllustration } from "@/components/graphics/apothecary-empty-illustration";
import { Button } from "@/components/ui/button";
import { addLocalePrefix } from "@/lib/i18n/routing";
import type { InteractionSeverity } from "@/lib/interactions/pairs";
import type { MedicationSummary } from "@/lib/interactions/medications";
import { classifyMedicationScope } from "@/lib/interactions/medication-scope";
import { cn } from "@/lib/utils";

const SEVERITY_ORDER: InteractionSeverity[] = [
  "contraindicated",
  "severe",
  "moderate",
  "mild",
];

const SEVERITY_BADGE: Record<InteractionSeverity, string> = {
  contraindicated:
    "border-red-300 bg-red-100 text-red-950 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200",
  severe:
    "border-red-200 bg-red-50 text-red-900 dark:border-red-800/70 dark:bg-red-950/40 dark:text-red-200",
  moderate:
    "border-orange-200 bg-orange-50 text-orange-900 dark:border-orange-800/70 dark:bg-orange-950/40 dark:text-orange-200",
  mild: "border-yellow-200 bg-yellow-50 text-yellow-900 dark:border-yellow-800/70 dark:bg-yellow-950/40 dark:text-yellow-200",
};

const SEVERITY_TOP_STRIPE: Record<InteractionSeverity, string> = {
  contraindicated: "border-t-red-700/80 dark:border-t-red-500/75",
  severe: "border-t-red-500/70 dark:border-t-red-400/65",
  moderate: "border-t-amber-500/70 dark:border-t-amber-400/65",
  mild: "border-t-border",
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

export type MedicationCardSummary = Pick<
  MedicationSummary,
  "drugSlug" | "drugName" | "totalInteractions" | "highestSeverity"
> & {
  enDrugName?: string;
  publishedCount?: number;
  countsBySeverity?: Record<InteractionSeverity, number>;
  sampleHerbs: Array<{ slug: string; name: string }>;
};

function formatSeverityBreakdown(
  counts: Record<InteractionSeverity, number> | undefined,
  fr: boolean
): string | null {
  if (!counts) return null;
  const parts: string[] = [];
  for (const sev of SEVERITY_ORDER) {
    const n = counts[sev] ?? 0;
    if (n <= 0) continue;
    const label = fr
      ? sev === "contraindicated"
        ? n > 1
          ? "contre-indiquées"
          : "contre-indiquée"
        : sev === "severe"
          ? n > 1
            ? "graves"
            : "grave"
          : sev === "moderate"
            ? n > 1
              ? "modérées"
              : "modérée"
            : n > 1
              ? "légères"
              : "légère"
      : sev;
    parts.push(`${n} ${label}`);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}

interface Props {
  medications: MedicationCardSummary[];
  locale: string;
}

export function MedicationDirectoryClient({ medications, locale }: Props) {
  const fr = locale === "fr";
  const [query, setQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<
    InteractionSeverity | "all"
  >("all");
  const [scopeFilter, setScopeFilter] = useState<"all" | "molecule" | "class">(
    "all"
  );
  const [sortBy, setSortBy] = useState<"count" | "az">("count");
  const [showAll, setShowAll] = useState(false);

  const isFiltered =
    Boolean(query.trim()) ||
    severityFilter !== "all" ||
    scopeFilter !== "all" ||
    sortBy !== "count";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = medications.filter((med) => {
      if (severityFilter !== "all" && med.highestSeverity !== severityFilter) {
        return false;
      }
      if (
        scopeFilter !== "all" &&
        classifyMedicationScope(med.enDrugName ?? med.drugName ?? "") !==
          scopeFilter
      ) {
        return false;
      }
      if (!q) return true;
      if ((med.drugName ?? "").toLowerCase().includes(q)) return true;
      if ((med.enDrugName ?? "").toLowerCase().includes(q)) return true;
      return med.sampleHerbs.some((h) =>
        (h.name ?? "").toLowerCase().includes(q)
      );
    });
    if (sortBy === "az") {
      return [...list].sort((a, b) =>
        (a.drugName ?? "").localeCompare(b.drugName ?? "", fr ? "fr" : "en")
      );
    }
    return list;
  }, [medications, query, severityFilter, scopeFilter, sortBy, fr]);

  const INITIAL_VISIBLE = 24;
  const visibleMedications =
    showAll || isFiltered ? filtered : filtered.slice(0, INITIAL_VISIBLE);
  const hasMoreUnfiltered =
    !showAll && !isFiltered && filtered.length > INITIAL_VISIBLE;

  return (
    <div className="space-y-6">
      <div className="herbarium-card space-y-3.5 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                fr
                  ? "Filtrer par médicament ou plante (ex. warfarine, metformine)..."
                  : "Filter by medication or herb (e.g. warfarin, metformin)..."
              }
              aria-label={fr ? "Filtrer les médicaments" : "Filter medications"}
              className={cn(
                "h-11 w-full rounded-lg border border-input bg-background pr-3 pl-10 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                query && "pr-11"
              )}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={fr ? "Effacer la recherche" : "Clear filter"}
                className="absolute right-1 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span
              aria-live="polite"
              className="text-xs font-medium text-muted-foreground tabular-nums"
            >
              {fr
                ? `${filtered.length} sur ${medications.length} médicaments`
                : `Showing ${filtered.length} of ${medications.length} medications`}
            </span>
            <button
              type="button"
              onClick={() => setSortBy(sortBy === "count" ? "az" : "count")}
              className="inline-flex min-h-11 items-center rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-accent"
            >
              {sortBy === "count"
                ? fr
                  ? "Tri : Plus d'interactions"
                  : "Sort: Most herbs"
                : fr
                  ? "Tri : A–Z"
                  : "Sort: A–Z"}
            </button>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3.5"
          role="group"
          aria-label={fr ? "Filtrer par gravité" : "Filter by severity"}
        >
          <button
            type="button"
            aria-pressed={severityFilter === "all"}
            onClick={() => setSeverityFilter("all")}
            className={cn(
              "inline-flex min-h-10 items-center rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              severityFilter === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
            )}
          >
            {fr
              ? `Tous (${medications.length})`
              : `All (${medications.length})`}
          </button>
          {SEVERITY_ORDER.map((sev) => {
            const count = medications.filter(
              (m) => m.highestSeverity === sev
            ).length;
            if (count === 0) return null;
            return (
              <button
                key={sev}
                type="button"
                aria-pressed={severityFilter === sev}
                onClick={() => setSeverityFilter(sev)}
                className={cn(
                  "inline-flex min-h-10 items-center rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                  severityFilter === sev
                    ? "border-primary bg-primary text-primary-foreground"
                    : cn("hover:opacity-85", SEVERITY_BADGE[sev])
                )}
              >
                {severityLabel(sev, fr)} ({count})
              </button>
            );
          })}
          <span
            className="mx-1 hidden text-border sm:inline"
            aria-hidden="true"
          >
            |
          </span>
          {(["all", "molecule", "class"] as const).map((sc) => (
            <button
              key={sc}
              type="button"
              aria-pressed={scopeFilter === sc}
              onClick={() => setScopeFilter(sc)}
              className={cn(
                "inline-flex min-h-10 items-center rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                scopeFilter === sc
                  ? "border-primary/50 bg-primary/12 text-primary"
                  : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              {sc === "all"
                ? fr
                  ? "Molécules + classes"
                  : "Molecules + classes"
                : sc === "molecule"
                  ? fr
                    ? "Molécule précise"
                    : "Single molecule"
                  : fr
                    ? "Classe thérapeutique"
                    : "Drug class"}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="herbarium-card flex flex-col items-center gap-4 p-8 text-center text-sm text-muted-foreground"
        >
          <ApothecaryEmptyIllustration variant="medications" />
          <div className="space-y-1.5">
            <p className="font-serif text-lg font-medium text-foreground">
              {fr
                ? "Aucun médicament ne correspond à ce filtre."
                : "No medications match this filter."}
            </p>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-muted-foreground">
              {fr
                ? "L'absence d'un médicament dans ce répertoire ne prouve jamais son innocuité avec des plantes. Essayez le vérificateur principal ou l'Herboriste Virtuel."
                : "Absence of a drug here never proves it is safe to combine with herbal supplements. Try the interaction checker or Virtual Herbalist."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setQuery("");
                setSeverityFilter("all");
                setScopeFilter("all");
              }}
              className="min-h-11 gap-2 rounded-full px-5"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              {fr ? "Réinitialiser les filtres" : "Reset filters"}
            </Button>
            <Link
              href={addLocalePrefix(
                "/herb-drug-interactions",
                fr ? "fr" : "en"
              )}
              className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-foreground hover:text-primary"
            >
              {fr ? "Vérificateur principal" : "Interaction Checker"}
            </Link>
            <Link
              href={addLocalePrefix("/herbalist", fr ? "fr" : "en")}
              className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-foreground hover:text-primary"
            >
              {fr ? "Herboriste Virtuel" : "Virtual Herbalist"}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleMedications.map((med, idx) => {
              const highestCount =
                med.countsBySeverity?.[med.highestSeverity] ??
                med.totalInteractions;
              const isMixed = highestCount < med.totalInteractions;
              const breakdown = formatSeverityBreakdown(
                med.countsBySeverity,
                fr
              );
              return (
                <li
                  key={med.drugSlug}
                  className={cn("min-w-0", idx >= 4 && "cv-auto")}
                >
                  <Link
                    href={addLocalePrefix(
                      `/medications/${med.drugSlug}`,
                      fr ? "fr" : "en"
                    )}
                    prefetch={false}
                    className={cn(
                      "herbarium-card group flex h-full flex-col justify-between border-t-2 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 sm:p-5",
                      SEVERITY_TOP_STRIPE[med.highestSeverity]
                    )}
                  >
                    <div className="min-w-0 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="min-w-0 font-serif text-lg font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
                          {med.drugName}
                        </h2>
                        <span
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                            SEVERITY_BADGE[med.highestSeverity]
                          )}
                        >
                          <ShieldAlert className="size-3" aria-hidden="true" />
                          {isMixed
                            ? fr
                              ? `Jusqu'à ${severityLabel(med.highestSeverity, fr)}`
                              : `Up to ${severityLabel(med.highestSeverity, fr)}`
                            : severityLabel(med.highestSeverity, fr)}
                        </span>
                      </div>

                      <div className="space-y-1 text-xs text-muted-foreground">
                        <p className="font-medium text-foreground">
                          {fr
                            ? `Gravité max. : ${severityLabel(med.highestSeverity, fr)}${isMixed ? " (pas tous les cas)" : ""} · ${med.totalInteractions} fiche${med.totalInteractions > 1 ? "s" : ""}`
                            : `Highest recorded: ${severityLabel(med.highestSeverity, fr)}${isMixed ? " (not all records)" : ""} · ${med.totalInteractions} record${med.totalInteractions === 1 ? "" : "s"}`}
                        </p>
                        {breakdown && (
                          <p className="text-[11px] text-muted-foreground">
                            {breakdown}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {(med.publishedCount ?? 0) === 0 && (
                            <span className="inline-block rounded-md border border-amber-300/80 bg-amber-50/80 px-1.5 py-0.5 text-[10px] font-medium text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-200">
                              {fr
                                ? "En attente de révision clinique"
                                : "Awaiting clinical review"}
                            </span>
                          )}
                          <span className="inline-block rounded-md border border-border/80 bg-secondary/50 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                            {classifyMedicationScope(
                              med.enDrugName ?? med.drugName
                            ) === "class"
                              ? fr
                                ? "Classe thérapeutique"
                                : "Drug class"
                              : fr
                                ? "Molécule précise"
                                : "Single molecule"}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {med.sampleHerbs.slice(0, 4).map((h) => (
                          <span
                            key={h.slug}
                            className="rounded-full border border-border/60 bg-secondary/45 px-2.5 py-0.5 text-[11px] text-foreground"
                          >
                            {h.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-xs font-medium text-primary">
                      <span>
                        {fr
                          ? "Voir les plantes concernées"
                          : "View interacting herbs"}
                      </span>
                      <ArrowRight
                        className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          {hasMoreUnfiltered && (
            <div className="flex flex-col items-center gap-2 pt-2">
              <p className="text-xs text-muted-foreground">
                {fr
                  ? `Affichage de ${visibleMedications.length} sur ${filtered.length} médicaments (utilisez le filtre ci-dessus pour rechercher dans l'ensemble des ${filtered.length})`
                  : `Showing ${visibleMedications.length} of ${filtered.length} medications (filter above searches all ${filtered.length} immediately)`}
              </p>
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                {fr
                  ? `Afficher les ${filtered.length} médicaments`
                  : `Show all ${filtered.length} medications`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
