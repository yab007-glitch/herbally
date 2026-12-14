"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Check,
  Info,
  Pill,
  ShieldCheck,
  Sprout,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button-variants";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import {
  getGarden,
  subscribeGarden,
  type GardenHerb,
} from "@/lib/garden/local-garden";
import {
  dedupeRegimenTerms,
  readSessionStack,
  writeSessionStack,
} from "@/lib/garden/regimen-sync";
import { formatInteractionSeverity } from "@/lib/interactions/format-display";
import type { InteractionSeverity } from "@/lib/interactions/pairs";
import { cn } from "@/lib/utils";

export interface MedicationBridgeInteraction {
  herbSlug: string;
  herbName: string;
  severity: InteractionSeverity;
  pairHref: string;
}

const EMPTY_GARDEN: GardenHerb[] = [];
const SEVERITY_RANK: Record<InteractionSeverity, number> = {
  contraindicated: 4,
  severe: 3,
  moderate: 2,
  mild: 1,
};

const SEVERITY_PILL: Record<InteractionSeverity, string> = {
  contraindicated:
    "border-red-300 bg-red-100 text-red-900 dark:border-red-700 dark:bg-red-950/60 dark:text-red-200",
  severe:
    "border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300",
  moderate:
    "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200",
  mild: "border-yellow-200 bg-yellow-50 text-yellow-900 dark:border-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-200",
};

let cachedGardenKey = "__init__";
let cachedGardenValue: GardenHerb[] = EMPTY_GARDEN;

function getStableGardenSnapshot(): GardenHerb[] {
  if (typeof window === "undefined") return EMPTY_GARDEN;
  let raw = "";
  try {
    raw = window.localStorage.getItem("herbally-garden") ?? "";
  } catch {
    raw = "";
  }
  if (raw === cachedGardenKey) return cachedGardenValue;
  cachedGardenKey = raw;
  cachedGardenValue = getGarden();
  return cachedGardenValue;
}

const sessionListeners = new Set<() => void>();

function subscribeSessionStack(onChange: () => void): () => void {
  sessionListeners.add(onChange);
  const handleStorage = (e: StorageEvent) => {
    if (
      e.storageArea === window.sessionStorage &&
      e.key === "herbally-my-stack-v1"
    ) {
      onChange();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    sessionListeners.delete(onChange);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function emitSessionStackChange(): void {
  for (const listener of sessionListeners) {
    listener();
  }
}

function getSessionDrugsRawSnapshot(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.sessionStorage.getItem("herbally-my-stack-v1") ?? "";
  } catch {
    return "";
  }
}

function SeverityIcon({ severity }: { severity: InteractionSeverity }) {
  const cls = "size-3.5 shrink-0";
  if (severity === "contraindicated") return <AlertOctagon className={cls} />;
  if (severity === "severe") return <AlertTriangle className={cls} />;
  if (severity === "moderate") return <Info className={cls} />;
  return <ShieldCheck className={cls} />;
}

export function MedicationGardenBridge({
  locale,
  drugName,
  enDrugName,
  interactions,
  printSlot,
}: {
  locale: string;
  drugName: string;
  enDrugName: string;
  interactions: ReadonlyArray<MedicationBridgeInteraction>;
  printSlot?: React.ReactNode;
}) {
  const fr = locale === "fr";
  const resolvedLocale = fr ? "fr" : "en";
  const gardenHerbs = useSyncExternalStore(
    subscribeGarden,
    getStableGardenSnapshot,
    () => EMPTY_GARDEN
  );

  const rawSession = useSyncExternalStore(
    subscribeSessionStack,
    getSessionDrugsRawSnapshot,
    () => ""
  );

  const inSession = useMemo(() => {
    void rawSession;
    const { drugs } = readSessionStack();
    const target = enDrugName.trim().toLowerCase();
    const localizedTarget = drugName.trim().toLowerCase();
    return drugs.some((d) => {
      const k = d.trim().toLowerCase();
      return k === target || k === localizedTarget;
    });
  }, [rawSession, enDrugName, drugName]);

  const [announcement, setAnnouncement] = useState("");

  const safeGardenHerbs = useMemo(
    () => gardenHerbs.filter((h) => h.slug && !isDangerousHerb(h.slug)),
    [gardenHerbs]
  );

  const gardenMatches = useMemo(() => {
    if (safeGardenHerbs.length === 0) return [];
    const savedSlugs = new Set(safeGardenHerbs.map((h) => h.slug));
    const bestBySlug = new Map<string, MedicationBridgeInteraction>();
    for (const ix of interactions) {
      if (!savedSlugs.has(ix.herbSlug)) continue;
      const prev = bestBySlug.get(ix.herbSlug);
      if (!prev || SEVERITY_RANK[ix.severity] > SEVERITY_RANK[prev.severity]) {
        bestBySlug.set(ix.herbSlug, ix);
      }
    }
    return Array.from(bestBySlug.values()).sort(
      (a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]
    );
  }, [safeGardenHerbs, interactions]);

  const handleToggleSessionDrug = () => {
    const current = readSessionStack();
    const target = enDrugName.trim().toLowerCase();
    const localizedTarget = drugName.trim().toLowerCase();
    const nextDrugs = inSession
      ? current.drugs.filter((d) => {
          const k = d.trim().toLowerCase();
          return k !== target && k !== localizedTarget;
        })
      : dedupeRegimenTerms([enDrugName, ...current.drugs]);
    writeSessionStack(current.herbs, nextDrugs);
    emitSessionStackChange();
    setAnnouncement(
      inSession
        ? fr
          ? `${drugName} retiré des médicaments de session.`
          : `${drugName} removed from session medications.`
        : fr
          ? `${drugName} ajouté aux médicaments de session.`
          : `${drugName} added to session medications.`
    );
  };

  const handlePreloadStackChecker = () => {
    const current = readSessionStack();
    const mergedHerbs = dedupeRegimenTerms([
      ...safeGardenHerbs.map((h) => h.name),
      ...current.herbs,
    ]);
    const mergedDrugs = dedupeRegimenTerms([enDrugName, ...current.drugs]);
    writeSessionStack(mergedHerbs, mergedDrugs);
    emitSessionStackChange();
  };

  return (
    <div className="no-print space-y-4">
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Link
          href={addLocalePrefix(
            `/herb-drug-interactions?drug=${encodeURIComponent(enDrugName)}#stack-checker`,
            resolvedLocale
          )}
          prefetch={false}
          rel="nofollow"
          onClick={handlePreloadStackChecker}
          className={cn(
            buttonVariants({ size: "sm" }),
            "min-h-11 h-auto max-w-full whitespace-normal py-2 text-left"
          )}
        >
          <span>
            {fr
              ? `Vérifier ma liste complète avec ${drugName}`
              : `Check full supplement stack with ${drugName}`}
          </span>
          <ArrowRight className="ml-1 size-3.5 shrink-0" aria-hidden="true" />
        </Link>

        <button
          type="button"
          onClick={handleToggleSessionDrug}
          aria-pressed={inSession}
          className={cn(
            "glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors",
            inSession
              ? "border-primary/45 bg-primary/12 text-primary"
              : "text-foreground hover:border-primary/40 hover:bg-accent/70"
          )}
        >
          {inSession ? (
            <Check className="size-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Pill
              className="size-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
          )}
          <span>
            {inSession
              ? fr
                ? "Dans mes médicaments de session"
                : "In session medications"
              : fr
                ? "Ajouter à ma session"
                : "Add to session medications"}
          </span>
        </button>

        {printSlot}
      </div>

      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>

      {gardenMatches.length > 0 && (
        <section
          aria-label={
            fr
              ? `Correspondances avec votre Jardin pour ${drugName}`
              : `My Garden matches for ${drugName}`
          }
          className="glass-panel-hero rounded-2xl border border-amber-300/60 p-4 sm:p-5 dark:border-amber-700/50"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="eyebrow inline-flex items-center gap-1.5 text-primary">
                <Sprout className="size-3.5" aria-hidden="true" />
                <span>
                  {fr
                    ? "Détection en direct — Mon Jardin"
                    : "Live cross-match — My Garden"}
                </span>
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {fr
                  ? `${gardenMatches.length} plante${gardenMatches.length > 1 ? "s" : ""} de votre Jardin figure${gardenMatches.length > 1 ? "nt" : ""} dans cette liste pour ${drugName}`
                  : `${gardenMatches.length} herb${gardenMatches.length > 1 ? "s" : ""} in your saved Garden appear on ${drugName}'s interaction list`}
              </p>
            </div>
            <Link
              href={addLocalePrefix("/garden", resolvedLocale)}
              className="glass-pill inline-flex min-h-11 items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-primary hover:bg-primary/10 sm:min-h-9"
            >
              <span>{fr ? "Ouvrir Mon Jardin" : "Open My Garden"}</span>
              <ArrowRight className="size-3" aria-hidden="true" />
            </Link>
          </div>

          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {gardenMatches.map((m) => (
              <li key={m.herbSlug} className="min-w-0">
                <Link
                  href={m.pairHref}
                  prefetch={false}
                  className="glass-pill flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs hover:border-primary/40"
                >
                  <span className="truncate font-semibold text-foreground">
                    {m.herbName} × {drugName}
                  </span>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                      SEVERITY_PILL[m.severity]
                    )}
                  >
                    <SeverityIcon severity={m.severity} />
                    <span>
                      {formatInteractionSeverity(m.severity, fr ? "fr" : "en")}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
