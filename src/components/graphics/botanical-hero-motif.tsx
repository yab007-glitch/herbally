import type { Locale } from "@/lib/i18n/config";

/**
 * Pure GPU-animated scientific herbarium vector motif rendered softly at the
 * edges of the desktop hero wash. `aria-hidden` and non-interactive so it
 * adds visual depth without affecting LCP or layout geometry.
 */
export function BotanicalHeroMotif() {
  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none absolute inset-0 overflow-hidden"
    >
      <svg
        viewBox="0 0 360 360"
        fill="none"
        className="botanical-float absolute -left-24 top-4 hidden size-80 text-primary/[0.09] dark:text-primary/[0.15] lg:block"
      >
        <circle
          cx="180"
          cy="180"
          r="138"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="4 8"
        />
        <polygon
          points="180,82 265,131 265,229 180,278 95,229 95,131"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <path
          d="M126 238C138 176 178 134 240 120C226 184 186 224 126 238Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M126 238C158 202 194 166 240 120"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <circle cx="180" cy="82" r="4" fill="currentColor" />
        <circle cx="265" cy="131" r="3" fill="currentColor" />
        <circle cx="95" cy="229" r="3" fill="currentColor" />
      </svg>

      <svg
        viewBox="0 0 340 340"
        fill="none"
        className="botanical-float absolute -right-20 -bottom-10 hidden size-72 text-primary/[0.08] dark:text-primary/[0.14] md:block"
      >
        <circle
          cx="170"
          cy="170"
          r="128"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="6 10"
        />
        <circle
          cx="170"
          cy="170"
          r="84"
          stroke="currentColor"
          strokeWidth="1.15"
        />
        <path
          d="M170 250C140 212 136 154 170 100C204 154 200 212 170 250Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M170 250V108"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M170 198L194 176M170 170L148 148M170 144L190 126"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/**
 * Compact desktop hero telemetry strip placed beneath the hero shortcut pills
 * to surface database scope and reference provenance cleanly without adding
 * mobile fold height.
 */
export function HeroClinicalVignette({ locale }: { locale: Locale }) {
  const fr = locale === "fr";

  const metrics = [
    {
      value: fr ? "3 122" : "3,122",
      label: fr ? "Monographies de plantes" : "Botanical monographs",
    },
    {
      value: "515",
      label: fr ? "Paires citées" : "Cited drug–herb pairs",
    },
    {
      value: "HC · NIH · EMA",
      label: fr ? "Sources primaires" : "Primary monographs",
    },
  ];

  return (
    <div
      aria-label={
        fr ? "Couverture de la base HerbAlly" : "HerbAlly reference scope"
      }
      className="no-print glass-card mt-6 hidden max-w-xl items-center justify-between gap-4 rounded-2xl px-4 py-3 lg:flex"
    >
      {metrics.map((metric, idx) => (
        <div
          key={metric.value}
          className={
            idx === 0
              ? "flex min-w-0 items-center gap-2.5"
              : "flex min-w-0 items-center gap-2.5 border-l border-border/60 pl-4"
          }
        >
          {idx === 0 && (
            <span className="relative flex size-2.5 shrink-0 items-center justify-center">
              <span
                aria-hidden="true"
                className="aura-breathe absolute inset-0 rounded-full bg-primary/40"
              />
              <span
                aria-hidden="true"
                className="relative size-1.5 rounded-full bg-primary"
              />
            </span>
          )}
          <div className="min-w-0">
            <p className="font-serif text-sm font-medium leading-none text-foreground tabular-nums">
              {metric.value}
            </p>
            <p className="mt-1 truncate text-[11px] leading-none text-muted-foreground">
              {metric.label}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
