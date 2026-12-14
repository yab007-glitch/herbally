"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { ApothecaryEmptyIllustration } from "@/components/graphics/apothecary-empty-illustration";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Heart,
  Info,
  Layers,
  Pill,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { InteractionSeverity } from "@/lib/interactions/pairs";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import {
  addToGarden,
  getEmptyGardenSlugs,
  getGardenSlugsSnapshot,
  removeFromGarden,
  subscribeGarden,
} from "@/lib/garden/local-garden";
import {
  getEmptySessionStack,
  getStableSessionStackSnapshot,
  readSessionStack,
  subscribeSessionStack,
  writeSessionStack,
} from "@/lib/garden/regimen-sync";

export interface InteractionHubPairItem {
  id: string;
  drugName: string;
  localizedDrugName: string | null;
  drugSlug: string;
  severity: InteractionSeverity;
  evidenceLevel: string | null;
  description: string;
  mechanism: string | null;
  sourceUrl: string | null;
  citationLabel: string;
  statusBadgeLabel: string;
  statusBadgeToneClass: string;
  pairHref: string;
  drugHref: string;
}

const SEVERITY_CARD_STYLE: Record<InteractionSeverity, string> = {
  contraindicated:
    "border-red-300/80 bg-red-50/60 dark:border-red-800/80 dark:bg-red-950/25",
  severe:
    "border-red-200/80 bg-red-50/40 dark:border-red-900/60 dark:bg-red-950/20",
  moderate:
    "border-orange-200/80 bg-orange-50/40 dark:border-orange-900/60 dark:bg-orange-950/20",
  mild: "border-yellow-200/80 bg-yellow-50/40 dark:border-yellow-900/60 dark:bg-yellow-950/20",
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

const SEVERITY_FILTERS: ReadonlyArray<InteractionSeverity> = [
  "contraindicated",
  "severe",
  "moderate",
  "mild",
];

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

function evidenceBadgeText(level: string, fr: boolean): string {
  const norm = level.trim().toLowerCase();
  if (fr) {
    if (norm === "a") return "Preuves : A (Élevé)";
    if (norm === "b") return "Preuves : B (Modéré)";
    if (norm === "c") return "Preuves : C (Limité)";
    if (norm === "d") return "Preuves : D (Théorique)";
    if (norm === "trad") return "Usage traditionnel";
    if (norm === "well-documented" || norm === "established")
      return "Bien documentée";
    if (
      norm === "moderate" ||
      norm === "moderate-evidence" ||
      norm === "probable"
    )
      return "Preuve modérée";
    if (
      norm === "limited" ||
      norm === "limited-evidence" ||
      norm === "theoretical"
    )
      return "Preuve limitée";
    if (norm === "case-report" || norm === "case_report")
      return "Rapport de cas";
    return `Preuves : ${level}`;
  }
  if (norm === "a") return "Evidence: A (High)";
  if (norm === "b") return "Evidence: B (Moderate)";
  if (norm === "c") return "Evidence: C (Limited)";
  if (norm === "d") return "Evidence: D (Preclinical)";
  if (norm === "trad") return "Traditional use";
  if (norm === "well-documented" || norm === "established")
    return "Well-documented";
  if (
    norm === "moderate" ||
    norm === "moderate-evidence" ||
    norm === "probable"
  )
    return "Moderate evidence";
  if (
    norm === "limited" ||
    norm === "limited-evidence" ||
    norm === "theoretical"
  )
    return "Limited evidence";
  if (norm === "case-report" || norm === "case_report") return "Case report";
  return `Evidence: ${level}`;
}

function SeverityIcon({ severity }: { severity: InteractionSeverity }) {
  const cls = "size-4 shrink-0";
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

function isDrugMatchedInSession(
  pair: Pick<InteractionHubPairItem, "drugName" | "localizedDrugName">,
  sessionDrugs: ReadonlyArray<string>
): boolean {
  if (sessionDrugs.length === 0) return false;
  const targets = [pair.drugName, pair.localizedDrugName]
    .filter((x): x is string => Boolean(x))
    .map((x) => x.trim().toLowerCase());

  return sessionDrugs.some((rawDrug) => {
    const query = rawDrug.trim().toLowerCase();
    if (query.length < 3) return false;
    return targets.some(
      (target) =>
        target === query || target.includes(query) || query.includes(target)
    );
  });
}

export function HerbInteractionsRadarHub({
  locale,
  herbId,
  herbSlug,
  herbName,
  herbScientificName,
  pairs,
}: {
  locale: "en" | "fr";
  herbId: string;
  herbSlug: string;
  herbName: string;
  herbScientificName: string;
  pairs: ReadonlyArray<InteractionHubPairItem>;
}) {
  const fr = locale === "fr";
  const dangerous = isDangerousHerb(herbSlug);

  const gardenSlugs = useSyncExternalStore(
    subscribeGarden,
    getGardenSlugsSnapshot,
    getEmptyGardenSlugs
  );
  const sessionStack = useSyncExternalStore(
    subscribeSessionStack,
    getStableSessionStackSnapshot,
    getEmptySessionStack
  );

  const savedInGarden = !dangerous && gardenSlugs.has(herbSlug);
  const [selectedSeverity, setSelectedSeverity] = useState<
    "all" | InteractionSeverity
  >("all");
  const [searchQuery, setSearchQuery] = useState("");

  const severityCounts = useMemo(() => {
    const counts: Record<InteractionSeverity, number> = {
      contraindicated: 0,
      severe: 0,
      moderate: 0,
      mild: 0,
    };
    for (const pair of pairs) {
      counts[pair.severity] += 1;
    }
    return counts;
  }, [pairs]);

  const matchedSessionPairs = useMemo(
    () =>
      pairs.filter((pair) => isDrugMatchedInSession(pair, sessionStack.drugs)),
    [pairs, sessionStack.drugs]
  );

  const filteredPairs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pairs.filter((pair) => {
      if (selectedSeverity !== "all" && pair.severity !== selectedSeverity) {
        return false;
      }
      if (!q) return true;
      return (
        pair.drugName.toLowerCase().includes(q) ||
        (pair.localizedDrugName?.toLowerCase().includes(q) ?? false) ||
        pair.description.toLowerCase().includes(q) ||
        (pair.mechanism?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [pairs, selectedSeverity, searchQuery]);

  function handleToggleGarden() {
    if (dangerous) return;
    if (savedInGarden) {
      removeFromGarden(herbSlug);
    } else {
      addToGarden({
        id: herbId,
        slug: herbSlug,
        name: herbName,
        scientific_name: herbScientificName,
      });
    }
  }

  function handleLoadIntoStack() {
    const current = readSessionStack();
    const nextHerbs = dangerous ? current.herbs : [...current.herbs, herbName];
    writeSessionStack(nextHerbs, current.drugs);
  }

  return (
    <div className="space-y-5">
      {/* Live Session & Garden Radar Bridge */}
      <section
        aria-label={fr ? "Radar session et jardin" : "Session and Garden radar"}
        className="no-print glass-panel-hero rounded-2xl p-4 sm:p-5"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="eyebrow">
              {fr ? "Radar clinique actif" : "Live Regimen Radar"}
            </p>
            <p className="text-sm text-muted-foreground">
              {sessionStack.drugs.length > 0
                ? fr
                  ? `Comparé en direct avec vos ${sessionStack.drugs.length} médicament(s) de session.`
                  : `Live cross-check against your ${sessionStack.drugs.length} active session medication${sessionStack.drugs.length === 1 ? "" : "s"}.`
                : fr
                  ? "Ajoutez cette plante à Mon Jardin ou préchargez-la dans le vérificateur multi-plantes."
                  : "Save this herb to My Garden or preload it into the Full-Stack Checker alongside your medications."}
            </p>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {!dangerous && (
              <Button
                type="button"
                variant={savedInGarden ? "secondary" : "outline"}
                aria-pressed={savedInGarden}
                onClick={handleToggleGarden}
                className="h-auto min-h-11 max-w-full shrink gap-1.5 whitespace-normal py-2 text-left leading-snug"
              >
                <Heart
                  className={cn(
                    "size-4 shrink-0",
                    savedInGarden && "fill-rose-600 text-rose-600"
                  )}
                  aria-hidden="true"
                />
                <span>
                  {savedInGarden
                    ? fr
                      ? "Dans Mon Jardin"
                      : "Saved in My Garden"
                    : fr
                      ? "Enregistrer dans Mon Jardin"
                      : "Save to My Garden"}
                </span>
              </Button>
            )}
            <Link
              href={
                dangerous
                  ? "/herb-drug-interactions#stack-checker"
                  : `/herb-drug-interactions?herb=${encodeURIComponent(herbName)}#stack-checker`
              }
              prefetch={false}
              rel="nofollow"
              onClick={handleLoadIntoStack}
              className={buttonVariants({
                variant: "outline",
                className:
                  "h-auto min-h-11 max-w-full shrink gap-1.5 whitespace-normal py-2 text-left leading-snug",
              })}
            >
              <Layers
                className="size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>
                {fr
                  ? "Analyser dans le vérificateur multi-plantes"
                  : "Screen in Full-Stack Checker"}
              </span>
            </Link>
          </div>
        </div>

        {matchedSessionPairs.length > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="mt-3 rounded-xl border border-amber-400/50 bg-amber-50/75 p-3 text-xs text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/35 dark:text-amber-100"
          >
            <div className="flex items-start gap-2">
              <ShieldAlert
                className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-semibold">
                  {fr
                    ? `${matchedSessionPairs.length} correspondance${matchedSessionPairs.length > 1 ? "s" : ""} avec vos médicaments en session :`
                    : `${matchedSessionPairs.length} match${matchedSessionPairs.length === 1 ? "" : "es"} with your active session medications:`}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {matchedSessionPairs.map((m) => (
                    <Link
                      key={m.id}
                      href={m.pairHref}
                      className="glass-pill inline-flex min-h-9 max-w-full items-center gap-1 whitespace-normal px-2.5 py-1 text-xs font-medium text-foreground hover:border-primary/50"
                    >
                      <span>{m.localizedDrugName || m.drugName}</span>
                      <span className="opacity-75">
                        ({severityLabel(m.severity, fr)})
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {pairs.length > 0 && (
        <>
          {/* Severity KPIs & Search Filter */}
          <div className="no-print glass-card space-y-3 rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={selectedSeverity === "all" ? "default" : "outline"}
                aria-pressed={selectedSeverity === "all"}
                onClick={() => setSelectedSeverity("all")}
                className="min-h-11 rounded-full px-3.5 sm:min-h-9"
              >
                {fr ? `Toutes (${pairs.length})` : `All (${pairs.length})`}
              </Button>
              {SEVERITY_FILTERS.filter((sev) => severityCounts[sev] > 0).map(
                (sev) => (
                  <Button
                    key={sev}
                    type="button"
                    size="sm"
                    variant={selectedSeverity === sev ? "default" : "outline"}
                    aria-pressed={selectedSeverity === sev}
                    onClick={() =>
                      setSelectedSeverity((prev) =>
                        prev === sev ? "all" : sev
                      )
                    }
                    className="min-h-11 gap-1.5 rounded-full px-3.5 sm:min-h-9"
                  >
                    <span>{severityLabel(sev, fr)}</span>
                    <span className="opacity-80">({severityCounts[sev]})</span>
                  </Button>
                )
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    fr
                      ? "Filtrer par médicament, classe ou mécanisme…"
                      : "Filter by medication, drug class, or mechanism…"
                  }
                  aria-label={
                    fr
                      ? "Filtrer les interactions par médicament"
                      : "Filter interactions by medication"
                  }
                  className="min-h-11 pl-9 pr-11"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label={
                      fr ? "Effacer le filtre" : "Clear medication filter"
                    }
                    className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <p
                role="status"
                aria-live="polite"
                className="text-xs text-muted-foreground sm:text-right"
              >
                {fr
                  ? `${filteredPairs.length} sur ${pairs.length} interaction${pairs.length > 1 ? "s" : ""}`
                  : `Showing ${filteredPairs.length} of ${pairs.length} interaction${pairs.length === 1 ? "" : "s"}`}
              </p>
            </div>
          </div>

          {filteredPairs.length > 0 ? (
            <ul className="space-y-4">
              {filteredPairs.map((pair, idx) => {
                const isSessionMatch = isDrugMatchedInSession(
                  pair,
                  sessionStack.drugs
                );
                return (
                  <li
                    key={pair.id}
                    className={cn(
                      "glass-card rounded-2xl border p-4 sm:p-5",
                      SEVERITY_CARD_STYLE[pair.severity],
                      isSessionMatch && "ring-2 ring-amber-500/70",
                      idx >= 3 && "cv-auto"
                    )}
                  >
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                      <Link
                        href={pair.drugHref}
                        prefetch={false}
                        className="inline-flex min-h-11 items-center gap-1.5 text-lg font-semibold text-foreground hover:text-primary hover:underline sm:min-h-0"
                      >
                        <Pill
                          className="size-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <span>{pair.localizedDrugName || pair.drugName}</span>
                      </Link>
                      <div className="flex flex-wrap items-center gap-2">
                        {isSessionMatch && (
                          <span className="inline-flex w-fit items-center gap-1 rounded-full border border-amber-400/70 bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950 dark:border-amber-600 dark:bg-amber-900/50 dark:text-amber-100">
                            <ShieldAlert
                              className="size-3 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {fr ? "Dans votre session" : "In your session"}
                            </span>
                          </span>
                        )}
                        <span
                          className={cn(
                            "inline-flex w-fit items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                            SEVERITY_BADGE_STYLE[pair.severity]
                          )}
                        >
                          <SeverityIcon severity={pair.severity} />
                          {severityLabel(pair.severity, fr)}
                        </span>
                        {pair.evidenceLevel && (
                          <span className="inline-flex w-fit items-center rounded-full border border-border/70 bg-background/80 px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                            {evidenceBadgeText(pair.evidenceLevel, fr)}
                          </span>
                        )}
                        <span
                          className={cn(
                            "inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                            pair.statusBadgeToneClass
                          )}
                        >
                          {pair.statusBadgeLabel}
                        </span>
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

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3 text-xs">
                      <div className="min-w-0 break-words text-muted-foreground">
                        {pair.sourceUrl ? (
                          <a
                            href={pair.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center gap-1 break-words py-1 underline hover:text-foreground sm:min-h-8"
                          >
                            <span className="break-words">
                              {fr ? "Source : " : "Source: "}
                              {pair.citationLabel}
                            </span>
                            <ExternalLink
                              className="size-3 shrink-0"
                              aria-hidden="true"
                            />
                          </a>
                        ) : (
                          <span className="break-words">
                            {pair.citationLabel}
                          </span>
                        )}
                      </div>
                      <Link
                        href={pair.pairHref}
                        prefetch={false}
                        className="inline-flex min-h-11 items-center gap-1 py-1 font-semibold text-primary hover:underline sm:min-h-8"
                      >
                        <span>
                          {fr
                            ? "Fiche complète de la paire"
                            : "Full pair analysis"}
                        </span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div
              role="status"
              aria-live="polite"
              className="herbarium-card p-6 text-center text-sm text-muted-foreground"
            >
              <ApothecaryEmptyIllustration
                variant="search"
                className="mx-auto mb-2 size-24"
              />
              <p>
                {fr
                  ? "Aucune interaction ne correspond à ce filtre."
                  : "No documented interactions match this filter."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedSeverity("all");
                  setSearchQuery("");
                }}
                className="glass-pill mt-3 inline-flex min-h-11 items-center rounded-full px-4 py-2 text-xs font-medium text-foreground hover:text-primary"
              >
                {fr ? "Réinitialiser les filtres" : "Reset filters"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function InteractionPairRadarBridge({
  locale,
  herbId,
  herbSlug,
  herbName,
  herbScientificName,
  drugName,
  localizedDrugName,
}: {
  locale: "en" | "fr";
  herbId: string;
  herbSlug: string;
  herbName: string;
  herbScientificName: string;
  drugName: string;
  localizedDrugName?: string | null;
}) {
  const fr = locale === "fr";
  const dangerous = isDangerousHerb(herbSlug);
  const displayDrug = (fr && localizedDrugName) || drugName;

  const gardenSlugs = useSyncExternalStore(
    subscribeGarden,
    getGardenSlugsSnapshot,
    getEmptyGardenSlugs
  );
  const sessionStack = useSyncExternalStore(
    subscribeSessionStack,
    getStableSessionStackSnapshot,
    getEmptySessionStack
  );

  const savedInGarden = !dangerous && gardenSlugs.has(herbSlug);
  const inSessionDrugs = sessionStack.drugs.some(
    (d) => d.trim().toLowerCase() === drugName.trim().toLowerCase()
  );

  function handleToggleGarden() {
    if (dangerous) return;
    if (savedInGarden) {
      removeFromGarden(herbSlug);
    } else {
      addToGarden({
        id: herbId,
        slug: herbSlug,
        name: herbName,
        scientific_name: herbScientificName,
      });
    }
  }

  function handleToggleSessionDrug() {
    const current = readSessionStack();
    const targetKey = drugName.trim().toLowerCase();
    const nextDrugs = inSessionDrugs
      ? current.drugs.filter((d) => d.trim().toLowerCase() !== targetKey)
      : [...current.drugs, drugName];
    writeSessionStack(current.herbs, nextDrugs);
  }

  function handlePreloadPairInStack() {
    const current = readSessionStack();
    const nextHerbs = dangerous ? current.herbs : [...current.herbs, herbName];
    writeSessionStack(nextHerbs, [...current.drugs, drugName]);
  }

  return (
    <section
      aria-label={
        fr ? "Actions session et Mon Jardin" : "Session and My Garden actions"
      }
      className="no-print glass-card rounded-2xl p-4"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-xs leading-relaxed text-muted-foreground">
          {fr
            ? "Les médicaments ajoutés à votre session restent uniquement dans sessionStorage pour ce navigateur."
            : "Medications added to your session radar remain strictly in browser sessionStorage (cleared when you close the session)."}
        </p>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {!dangerous && (
            <Button
              type="button"
              variant={savedInGarden ? "secondary" : "outline"}
              aria-pressed={savedInGarden}
              onClick={handleToggleGarden}
              className="h-auto min-h-11 max-w-full shrink gap-1.5 whitespace-normal py-2 text-left leading-snug"
            >
              <Heart
                className={cn(
                  "size-4 shrink-0",
                  savedInGarden && "fill-rose-600 text-rose-600"
                )}
                aria-hidden="true"
              />
              <span>
                {savedInGarden
                  ? fr
                    ? `${herbName} dans Mon Jardin`
                    : `${herbName} in My Garden`
                  : fr
                    ? `Enregistrer ${herbName}`
                    : `Save ${herbName}`}
              </span>
            </Button>
          )}
          <Button
            type="button"
            variant={inSessionDrugs ? "secondary" : "outline"}
            aria-pressed={inSessionDrugs}
            onClick={handleToggleSessionDrug}
            className="h-auto min-h-11 max-w-full shrink gap-1.5 whitespace-normal py-2 text-left leading-snug"
          >
            {inSessionDrugs ? (
              <ShieldCheck
                className="size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
            ) : (
              <Plus className="size-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {inSessionDrugs
                ? fr
                  ? `${displayDrug} en session`
                  : `${displayDrug} in session radar`
                : fr
                  ? `Ajouter ${displayDrug} à ma session`
                  : `Add ${displayDrug} to session radar`}
            </span>
          </Button>
          <Link
            href={
              dangerous
                ? `/herb-drug-interactions?drug=${encodeURIComponent(drugName)}#stack-checker`
                : `/herb-drug-interactions?herb=${encodeURIComponent(herbName)}&drug=${encodeURIComponent(drugName)}#stack-checker`
            }
            prefetch={false}
            rel="nofollow"
            onClick={handlePreloadPairInStack}
            className={buttonVariants({
              variant: "outline",
              className:
                "h-auto min-h-11 max-w-full shrink gap-1.5 whitespace-normal py-2 text-left leading-snug",
            })}
          >
            <Layers
              className="size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              {fr
                ? "Tester avec d'autres plantes"
                : "Screen in Full-Stack Checker"}
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
