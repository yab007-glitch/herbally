import { cn } from "@/lib/utils";
import type { InteractionSeverity } from "@/lib/interactions/pairs";

interface InteractionPathwayDiagramProps {
  herbName: string;
  herbScientificName?: string | null;
  drugName: string;
  severity: InteractionSeverity;
  medScope: "molecule" | "class";
  isClinicianApproved: boolean;
  locale: "en" | "fr";
}

const SEVERITY_CONFIG: Record<
  InteractionSeverity,
  {
    enLabel: string;
    frLabel: string;
    pillClass: string;
    strokeClass: string;
    glowClass: string;
  }
> = {
  contraindicated: {
    enLabel: "Contraindicated",
    frLabel: "Contre-indiqué",
    pillClass:
      "border-red-400/80 bg-red-100/90 text-red-950 dark:border-red-700 dark:bg-red-950/60 dark:text-red-100",
    strokeClass: "text-red-600 dark:text-red-400",
    glowClass: "bg-red-500/18 text-red-700 ring-red-500/35 dark:text-red-300",
  },
  severe: {
    enLabel: "Severe",
    frLabel: "Grave",
    pillClass:
      "border-red-300/80 bg-red-50/90 text-red-900 dark:border-red-800 dark:bg-red-950/45 dark:text-red-200",
    strokeClass: "text-red-600 dark:text-red-400",
    glowClass: "bg-red-500/15 text-red-700 ring-red-500/30 dark:text-red-300",
  },
  moderate: {
    enLabel: "Moderate",
    frLabel: "Modéré",
    pillClass:
      "border-amber-300/80 bg-amber-50/90 text-amber-950 dark:border-amber-800 dark:bg-amber-950/45 dark:text-amber-200",
    strokeClass: "text-amber-600 dark:text-amber-400",
    glowClass:
      "bg-amber-500/15 text-amber-800 ring-amber-500/30 dark:text-amber-300",
  },
  mild: {
    enLabel: "Mild",
    frLabel: "Léger",
    pillClass:
      "border-emerald-300/80 bg-emerald-50/90 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/45 dark:text-emerald-200",
    strokeClass: "text-emerald-600 dark:text-emerald-400",
    glowClass:
      "bg-emerald-500/15 text-emerald-800 ring-emerald-500/30 dark:text-emerald-300",
  },
};

export function InteractionPathwayDiagram({
  herbName,
  herbScientificName,
  drugName,
  severity,
  medScope,
  isClinicianApproved,
  locale,
}: InteractionPathwayDiagramProps) {
  const fr = locale === "fr";
  const cfg = SEVERITY_CONFIG[severity];
  const severityText = fr ? cfg.frLabel : cfg.enLabel;
  const heading = isClinicianApproved
    ? fr
      ? `Gravité : ${severityText}`
      : `Severity: ${severityText}`
    : fr
      ? `Gravité potentielle : ${severityText}`
      : `Potential severity: ${severityText}`;

  const scopeLabel =
    medScope === "class"
      ? fr
        ? "Classe médicamenteuse"
        : "Drug class"
      : fr
        ? "Molécule cible"
        : "Single molecule";

  return (
    <section
      aria-label={
        fr ? "Schéma visuel de l'interaction" : "Visual interaction pathway"
      }
      className="herbarium-card print-keep-together overflow-hidden p-4 sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">
          {fr
            ? "Voie d'interaction répertoriée"
            : "Documented interaction bridge"}
        </span>
        <span className="glass-pill rounded-full px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
          {scopeLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-[minmax(0,1fr)_minmax(180px,240px)_minmax(0,1fr)] md:gap-4">
        {/* Botanical Node */}
        <div className="glass-card flex items-center gap-3.5 rounded-2xl p-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/14 text-primary ring-1 ring-primary/25 shadow-[0_0_20px_-6px_var(--glass-glow)]">
            <svg
              viewBox="0 0 28 28"
              fill="none"
              className="size-6"
              aria-hidden="true"
            >
              <path
                d="M7 21C8.5 13 13.5 8 21 6.5C19.5 14 14.5 19 7 21Z"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M7 21C11 17 15.5 12.5 21 6.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
              {fr ? "Plante" : "Botanical"}
            </p>
            <p className="truncate font-serif text-base font-medium text-foreground">
              {herbName}
            </p>
            {herbScientificName && (
              <p className="truncate text-xs italic text-muted-foreground">
                {herbScientificName}
              </p>
            )}
          </div>
        </div>

        {/* Animated Signal Bridge */}
        <div className="flex flex-col items-center justify-center gap-1.5 py-1">
          {/* Desktop horizontal curved dual pathway */}
          <svg
            viewBox="0 0 220 44"
            fill="none"
            className={cn("hidden h-10 w-full md:block", cfg.strokeClass)}
            aria-hidden="true"
          >
            <path
              d="M8 22C62 6 158 6 212 22"
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeWidth="1.75"
            />
            <path
              d="M8 22C62 6 158 6 212 22"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="pathway-flow"
            />
            <path
              d="M8 22C62 38 158 38 212 22"
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeWidth="1.75"
            />
            <path
              d="M8 22C62 38 158 38 212 22"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="pathway-flow"
            />
            <circle cx="110" cy="22" r="5" fill="currentColor" />
            <circle
              cx="110"
              cy="22"
              r="11"
              stroke="currentColor"
              strokeOpacity="0.32"
              strokeWidth="1.5"
            />
          </svg>

          {/* Mobile vertical connector */}
          <div className="flex items-center justify-center md:hidden">
            <span
              aria-hidden="true"
              className={cn(
                "flex size-7 items-center justify-center rounded-full ring-1",
                cfg.glowClass
              )}
            >
              <svg viewBox="0 0 16 16" fill="none" className="size-3.5">
                <path
                  d="M8 2v12M4.5 10.5L8 14l3.5-3.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </div>

          <span
            className={cn(
              "inline-flex items-center rounded-full border px-3 py-1 text-center text-xs font-semibold shadow-xs",
              cfg.pillClass
            )}
          >
            {heading}
          </span>
        </div>

        {/* Medication Node */}
        <div className="glass-card flex items-center gap-3.5 rounded-2xl p-3.5">
          <div
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl ring-1",
              cfg.glowClass
            )}
          >
            <svg
              viewBox="0 0 28 28"
              fill="none"
              className="size-6"
              aria-hidden="true"
            >
              <rect
                x="5"
                y="10.5"
                width="18"
                height="7"
                rx="3.5"
                transform="rotate(-35 14 14)"
                stroke="currentColor"
                strokeWidth="1.75"
              />
              <path
                d="M11.8 10.8L16.2 17.2"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {fr ? "Médicament" : "Medication"}
            </p>
            <p className="truncate font-serif text-base font-medium text-foreground">
              {drugName}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {scopeLabel}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
