"use client";

import type { InteractionSeverity } from "@/lib/interactions/pairs";
import { cn } from "@/lib/utils";

interface SeverityDistributionChartProps {
  counts: Record<InteractionSeverity, number>;
  total: number;
  activeSeverity: InteractionSeverity | "all";
  onSelectSeverity: (severity: InteractionSeverity | "all") => void;
  fr: boolean;
}

const ORDER: InteractionSeverity[] = [
  "contraindicated",
  "severe",
  "moderate",
  "mild",
];

const SEVERITY_META: Record<
  InteractionSeverity,
  {
    labelEn: string;
    labelFr: string;
    barClass: string;
    dotClass: string;
    activeClass: string;
  }
> = {
  contraindicated: {
    labelEn: "Contraindicated",
    labelFr: "Contre-indiqué",
    barClass: "bg-red-700 dark:bg-red-500",
    dotClass: "bg-red-600 dark:bg-red-400",
    activeClass:
      "border-red-400 bg-red-50/90 ring-2 ring-red-400/40 dark:border-red-600 dark:bg-red-950/45 dark:ring-red-500/35",
  },
  severe: {
    labelEn: "Severe",
    labelFr: "Grave",
    barClass: "bg-red-500 dark:bg-red-400",
    dotClass: "bg-red-500 dark:bg-red-400",
    activeClass:
      "border-red-300 bg-red-50/80 ring-2 ring-red-400/35 dark:border-red-700 dark:bg-red-950/35 dark:ring-red-500/30",
  },
  moderate: {
    labelEn: "Moderate",
    labelFr: "Modéré",
    barClass: "bg-amber-500 dark:bg-amber-400",
    dotClass: "bg-amber-500 dark:bg-amber-400",
    activeClass:
      "border-amber-300 bg-amber-50/85 ring-2 ring-amber-400/35 dark:border-amber-700 dark:bg-amber-950/35 dark:ring-amber-500/30",
  },
  mild: {
    labelEn: "Mild",
    labelFr: "Léger",
    barClass: "bg-emerald-500 dark:bg-emerald-400",
    dotClass: "bg-emerald-500 dark:bg-emerald-400",
    activeClass:
      "border-emerald-300 bg-emerald-50/85 ring-2 ring-emerald-400/35 dark:border-emerald-700 dark:bg-emerald-950/35 dark:ring-emerald-500/30",
  },
};

export function SeverityDistributionChart({
  counts,
  total,
  activeSeverity,
  onSelectSeverity,
  fr,
}: SeverityDistributionChartProps) {
  const safeTotal = total > 0 ? total : 1;

  return (
    <section
      aria-label={
        fr
          ? "Répartition par gravité potentielle"
          : "Severity distribution breakdown"
      }
      className="herbarium-card print-keep-together p-4 sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">
          {fr ? "Profil de gravité documenté" : "Documented severity profile"}
        </span>
        {activeSeverity !== "all" && (
          <button
            type="button"
            onClick={() => onSelectSeverity("all")}
            className="no-print glass-pill inline-flex min-h-9 items-center rounded-full px-3 py-1 text-xs font-medium text-primary hover:bg-primary/10"
          >
            {fr ? `Tout afficher (${total})` : `Show all (${total})`}
          </button>
        )}
      </div>

      {/* Animated proportional stacked bar (visual summary; interactive 44px+ filter tiles sit below) */}
      <div
        role="presentation"
        className="flex h-3 w-full overflow-hidden rounded-full bg-secondary/70 p-0.5 ring-1 ring-border/50"
      >
        {ORDER.map((sev) => {
          const count = counts[sev] ?? 0;
          if (count <= 0) return null;
          const pct = Math.max(4, (count / safeTotal) * 100);
          return (
            <div
              key={sev}
              style={{ width: `${pct}%` }}
              className={cn(
                "bar-grow h-full transition-opacity first:rounded-l-full last:rounded-r-full",
                SEVERITY_META[sev].barClass,
                activeSeverity !== "all" && activeSeverity !== sev
                  ? "opacity-35"
                  : "opacity-100"
              )}
            />
          );
        })}
      </div>

      {/* Interactive severity tiles */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {ORDER.map((sev) => {
          const meta = SEVERITY_META[sev];
          const count = counts[sev] ?? 0;
          const share = Math.round((count / safeTotal) * 100);
          const isSelected = activeSeverity === sev;
          return (
            <button
              key={sev}
              type="button"
              disabled={count === 0}
              aria-pressed={isSelected}
              onClick={() => onSelectSeverity(isSelected ? "all" : sev)}
              className={cn(
                "glass-card flex min-h-11 flex-col items-start justify-between rounded-xl p-3 text-left transition-all",
                count > 0 && "cursor-pointer hover:-translate-y-0.5",
                count === 0 && "cursor-default opacity-60",
                isSelected && meta.activeClass
              )}
            >
              <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <span
                  aria-hidden="true"
                  className={cn("size-2 rounded-full", meta.dotClass)}
                />
                {fr ? meta.labelFr : meta.labelEn}
              </span>
              <span className="mt-1.5 flex w-full items-baseline justify-between gap-2 tabular-nums">
                <span className="font-serif text-xl font-medium text-foreground">
                  {count}
                </span>
                {count > 0 && (
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {share}%
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
