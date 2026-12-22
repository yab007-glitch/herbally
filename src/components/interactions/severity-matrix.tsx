"use client";

import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  AlertOctagon,
  AlertTriangle,
  ExternalLink,
  Info,
  Minus,
  ShieldAlert,
} from "lucide-react";
import type {
  StackConflictItem,
  StackHerbSummary,
  StackMatchItem,
  StackWithheldItem,
} from "@/lib/interactions/stack";
import type { InteractionSeverity } from "@/lib/interactions/pairs";
import { cn } from "@/lib/utils";

export interface MatrixResultShape {
  herbs: StackHerbSummary[];
  drugs: string[];
  matches: StackMatchItem[];
  conflicts?: StackConflictItem[];
  withheld?: StackWithheldItem[];
}

const CELL_STYLES: Record<InteractionSeverity, string> = {
  contraindicated:
    "border-red-400/70 bg-red-100/90 text-red-950 hover:bg-red-200/80 dark:border-red-700/70 dark:bg-red-950/70 dark:text-red-100 dark:hover:bg-red-900/70",
  severe:
    "border-red-300/70 bg-red-50/90 text-red-900 hover:bg-red-100/80 dark:border-red-800/70 dark:bg-red-950/45 dark:text-red-200 dark:hover:bg-red-900/50",
  moderate:
    "border-amber-300/80 bg-amber-50/90 text-amber-950 hover:bg-amber-100/80 dark:border-amber-700/70 dark:bg-amber-950/45 dark:text-amber-100 dark:hover:bg-amber-900/50",
  mild: "border-yellow-300/80 bg-yellow-50/90 text-yellow-950 hover:bg-yellow-100/80 dark:border-yellow-700/70 dark:bg-yellow-950/35 dark:text-yellow-100 dark:hover:bg-yellow-900/45",
};

function labelForSeverity(sev: InteractionSeverity, fr: boolean): string {
  if (fr) {
    switch (sev) {
      case "contraindicated":
        return "Contre-ind.";
      case "severe":
        return "Majeure";
      case "moderate":
        return "Modérée";
      case "mild":
        return "Légère";
    }
  }
  switch (sev) {
    case "contraindicated":
      return "Contraind.";
    case "severe":
      return "Severe";
    case "moderate":
      return "Moderate";
    case "mild":
      return "Mild";
  }
}

function IconForSeverity({ severity }: { severity: InteractionSeverity }) {
  if (severity === "contraindicated") {
    return <AlertOctagon className="size-3.5 shrink-0" aria-hidden="true" />;
  }
  if (severity === "severe" || severity === "moderate") {
    return <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />;
  }
  return <Info className="size-3.5 shrink-0" aria-hidden="true" />;
}

export function SeverityMatrix({
  result,
  locale,
}: {
  result: MatrixResultShape;
  locale: "en" | "fr";
}) {
  const fr = locale === "fr";
  if (result.herbs.length === 0 || result.drugs.length === 0) return null;

  const norm = (value?: string | null) => (value ?? "").trim().toLowerCase();

  const findCell = (herb: StackHerbSummary, drugInput: string) => {
    if (herb.isDangerous && herb.slug) {
      return { kind: "quarantined" as const, slug: herb.slug };
    }
    const herbSlug = herb.slug;
    const drugLower = norm(drugInput);
    const herbInputLower = norm(herb.input);

    const match = result.matches.find(
      (m) =>
        (herbSlug
          ? m.herbSlug === herbSlug
          : norm(m.herbInput) === herbInputLower) &&
        (norm(m.drugInput) || norm(m.drugName)) === drugLower
    );
    if (match) return { kind: "match" as const, match };

    const conflict = result.conflicts?.find(
      (c) =>
        (herbSlug
          ? c.herbSlug === herbSlug
          : norm(c.herbInput) === herbInputLower) &&
        norm(c.drugInput) === drugLower
    );
    if (conflict) return { kind: "conflict" as const, conflict };

    const held = result.withheld?.find(
      (w) =>
        (herbSlug
          ? w.herbSlug === herbSlug
          : norm(w.herbInput) === herbInputLower) &&
        norm(w.drugInput) === drugLower
    );
    if (held) return { kind: "withheld" as const, held };

    return { kind: "unrecorded" as const };
  };

  return (
    <section
      aria-labelledby="stack-severity-matrix-heading"
      className="glass-card rounded-2xl p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4
            id="stack-severity-matrix-heading"
            className="text-sm font-semibold text-foreground"
          >
            {fr
              ? "Matrice visuelle plantes × médicaments"
              : "Visual herb × medication severity matrix"}
          </h4>
          <p className="text-xs text-muted-foreground">
            {fr
              ? "Vue synthétique de chaque paire testée. Cliquez sur un signal pour consulter ses sources."
              : "At-a-glance grid for every tested pair. Click any documented signal to inspect citations."}
          </p>
        </div>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label={
          fr
            ? "Tableau matriciel plantes et médicaments"
            : "Herb by medication interaction matrix"
        }
        className="overflow-x-auto pb-1 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <table className="w-full min-w-[460px] border-separate border-spacing-1.5 text-left text-xs">
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 rounded-lg bg-background/95 px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground md:backdrop-blur-xs"
              >
                {fr ? "Plante \\ Méd." : "Herb \\ Med"}
              </th>
              {result.drugs.map((drug) => (
                <th
                  key={drug}
                  scope="col"
                  className="px-2.5 py-2 text-center text-[11px] font-semibold text-foreground"
                >
                  {drug}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.herbs.map((herb) => (
              <tr key={herb.input}>
                <th
                  scope="row"
                  className="sticky left-0 z-10 max-w-[10rem] truncate rounded-lg bg-background/95 px-2.5 py-2 font-medium text-foreground md:backdrop-blur-xs"
                >
                  {herb.name ?? herb.input}
                </th>
                {result.drugs.map((drug) => {
                  const cell = findCell(herb, drug);

                  if (cell.kind === "quarantined") {
                    return (
                      <td key={drug} className="text-center">
                        <Link
                          href={`/herbs/${cell.slug}`}
                          className="inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-lg border border-destructive/60 bg-destructive/15 px-2 py-1 font-semibold text-destructive hover:bg-destructive/25 sm:min-h-10"
                        >
                          <ShieldAlert
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{fr ? "Toxique" : "Toxic"}</span>
                        </Link>
                      </td>
                    );
                  }

                  if (cell.kind === "match") {
                    const sev = cell.match.severity;
                    return (
                      <td key={drug} className="text-center">
                        <Link
                          href={cell.match.pairUrl}
                          className={cn(
                            "inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-lg border px-2 py-1 font-semibold transition-colors sm:min-h-10",
                            CELL_STYLES[sev]
                          )}
                        >
                          <IconForSeverity severity={sev} />
                          <span>{labelForSeverity(sev, fr)}</span>
                          <ExternalLink
                            className="size-3 shrink-0 opacity-70"
                            aria-hidden="true"
                          />
                        </Link>
                      </td>
                    );
                  }

                  if (cell.kind === "conflict") {
                    return (
                      <td key={drug} className="text-center">
                        <Link
                          href={cell.conflict.pairUrl}
                          className="inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-lg border border-amber-400/70 bg-amber-100/75 px-2 py-1 font-semibold text-amber-950 hover:bg-amber-200/70 sm:min-h-10 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-100"
                        >
                          <ShieldAlert
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{fr ? "Conflit" : "Conflict"}</span>
                        </Link>
                      </td>
                    );
                  }

                  if (cell.kind === "withheld") {
                    return (
                      <td key={drug} className="text-center">
                        <span className="inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-lg border border-destructive/40 bg-destructive/10 px-2 py-1 font-medium text-destructive sm:min-h-10">
                          <ShieldAlert
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{fr ? "Retenu" : "Withheld"}</span>
                        </span>
                      </td>
                    );
                  }

                  return (
                    <td key={drug} className="text-center">
                      <span className="inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-lg border border-border/60 bg-muted/25 px-2 py-1 text-muted-foreground sm:min-h-10">
                        <Minus className="size-3 shrink-0" aria-hidden="true" />
                        <span>{fr ? "Non répertorié" : "Unrecorded"}</span>
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
