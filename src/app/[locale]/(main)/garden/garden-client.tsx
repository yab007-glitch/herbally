"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  Check,
  Flame,
  Info,
  Layers,
  Leaf,
  NotebookPen,
  Pill,
  Plus,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  Sprout,
  Stethoscope,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  MEDICATION_SUGGESTIONS,
  matchMedicationSuggestions,
} from "@/lib/interactions/medication-suggestions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button-variants";
import {
  addToGarden,
  getGarden,
  getGardenNote,
  mergeServerGarden,
  removeFromGarden,
  setGardenNote,
  type GardenHerb,
} from "@/lib/garden/local-garden";
import {
  buildGardenStackPayload,
  dedupeRegimenTerms,
  MAX_REGIMEN_ITEMS,
  readSessionStack,
  writeSessionStack,
} from "@/lib/garden/regimen-sync";
import { recordVisit, getExploredCount } from "@/lib/garden/streaks";
import {
  dismissDatasetUpdateNudge,
  getDatasetUpdateNudgeState,
  recordCheckedDatasetVersion,
  type DatasetUpdateNudgeState,
} from "@/lib/garden/dataset-update-nudge";
import { OPEN_DATA_DATASET_VERSION } from "@/lib/open-data/version";
import { HerbImage } from "@/components/herbs/HerbImage";
import {
  EvidenceGradeBadge,
  type EvidenceLevel,
} from "@/components/herbs/evidence-grade";
import type {
  StackAlert,
  StackConflictItem,
  StackMatchItem,
  StackWithheldItem,
} from "@/lib/interactions/stack";
import type { InteractionSeverity } from "@/lib/interactions/pairs";
import { cn } from "@/lib/utils";
import { useTranslations, useLocale } from "next-intl";

interface SearchHerbHit {
  id: string;
  name: string;
  slug: string;
  scientific_name: string;
  evidence_level: EvidenceLevel | null;
  isDangerous?: boolean;
}

interface LiveStackSummary {
  summary: {
    totalCombinations: number;
    matchedCount: number;
    unrecordedCount: number;
    withheldCount?: number;
    conflictCount?: number;
    highestSeverity: InteractionSeverity | null;
  };
  matches: StackMatchItem[];
  conflicts?: StackConflictItem[];
  withheld?: StackWithheldItem[];
  stackAlerts: StackAlert[];
}

const QUICK_MED_PRESETS = MEDICATION_SUGGESTIONS.slice(0, 8);

const SEVERITY_STYLE: Record<InteractionSeverity, string> = {
  contraindicated:
    "border-red-300 bg-red-100 text-red-950 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200",
  severe:
    "border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200",
  moderate:
    "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
  mild: "border-yellow-200 bg-yellow-50 text-yellow-900 dark:border-yellow-800 dark:bg-yellow-950/30 dark:text-yellow-200",
};

function severityLabel(sev: InteractionSeverity, fr: boolean): string {
  if (fr) {
    switch (sev) {
      case "contraindicated":
        return "Contre-indiqué";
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
      return "Contraindicated";
    case "severe":
      return "Severe";
    case "moderate":
      return "Moderate";
    case "mild":
      return "Mild";
  }
}

export function GardenClient() {
  const t = useTranslations();
  const locale = useLocale() === "fr" ? "fr" : "en";
  const fr = locale === "fr";

  const [garden, setGarden] = useState<GardenHerb[]>(() => getGarden());
  const [sessionDrugs, setSessionDrugs] = useState<string[]>(
    () => readSessionStack().drugs
  );
  const [drugDraft, setDrugDraft] = useState("");
  const [drugDropdownOpen, setDrugDropdownOpen] = useState(false);
  const [importingProfileMeds, setImportingProfileMeds] = useState(false);
  const [hasAuthCookie, setHasAuthCookie] = useState(false);
  const [streak, setStreak] = useState({ current: 0, longest: 0 });
  const [explored, setExplored] = useState(0);
  const [mounted, setMounted] = useState(false);

  // Quick-add herb search
  const [herbQuery, setHerbQuery] = useState("");
  const [herbResults, setHerbResults] = useState<SearchHerbHit[]>([]);
  const [herbSearching, setHerbSearching] = useState(false);
  const herbSearchAbortRef = useRef<AbortController | null>(null);

  // Live regimen check state
  const [liveReport, setLiveReport] = useState<LiveStackSummary | null>(null);
  const [checkingLive, setCheckingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const checkAbortRef = useRef<AbortController | null>(null);

  // Inline note editing state per slug
  const [editingNoteSlug, setEditingNoteSlug] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [noteRevision, setNoteRevision] = useState(0);
  const [recheckNonce, setRecheckNonce] = useState(0);
  const [nudgeState, setNudgeState] = useState<DatasetUpdateNudgeState>(() => ({
    shouldShow: false,
    previousVersion: null,
    currentVersion: OPEN_DATA_DATASET_VERSION,
  }));

  useEffect(() => {
    const timer = setTimeout(() => {
      setStreak(recordVisit());
      setExplored(getExploredCount());
      setHasAuthCookie(
        typeof document !== "undefined" &&
          /(?:^|;\s*)sb-[^;=]+-auth-token/.test(document.cookie)
      );
      setNudgeState(getDatasetUpdateNudgeState(OPEN_DATA_DATASET_VERSION));
      setMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    let active = true;
    mergeServerGarden().then((merged) => {
      if (active) setGarden(merged);
    });
    return () => {
      active = false;
    };
  }, [mounted]);

  const validGarden = useMemo(
    () => garden.filter((herb) => herb && herb.slug),
    [garden]
  );

  // Quick-add herb debounced search
  useEffect(() => {
    const trimmed = herbQuery.trim();
    if (!mounted || trimmed.length < 2) {
      herbSearchAbortRef.current?.abort();
      return;
    }

    const timer = window.setTimeout(async () => {
      herbSearchAbortRef.current?.abort();
      const controller = new AbortController();
      herbSearchAbortRef.current = controller;
      setHerbSearching(true);
      try {
        const res = await fetch(
          `/api/herbs/search?q=${encodeURIComponent(trimmed)}&limit=6&locale=${locale}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          if (herbSearchAbortRef.current === controller) setHerbResults([]);
          return;
        }
        const data = await res.json();
        const rows = (
          Array.isArray(data) ? data : (data?.herbs ?? [])
        ) as SearchHerbHit[];
        if (herbSearchAbortRef.current === controller) {
          setHerbResults(rows.slice(0, 6));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (herbSearchAbortRef.current === controller) setHerbResults([]);
      } finally {
        if (herbSearchAbortRef.current === controller) setHerbSearching(false);
      }
    }, 160);

    return () => {
      window.clearTimeout(timer);
      herbSearchAbortRef.current?.abort();
    };
  }, [herbQuery, mounted, locale]);

  // Automatic live regimen screening whenever Garden herbs + session drugs both exist
  useEffect(() => {
    if (!mounted || validGarden.length === 0 || sessionDrugs.length === 0) {
      checkAbortRef.current?.abort();
      return;
    }

    const payload = buildGardenStackPayload(validGarden, sessionDrugs);
    if (payload.herbs.length === 0 || payload.drugs.length === 0) return;

    const timer = window.setTimeout(async () => {
      checkAbortRef.current?.abort();
      const controller = new AbortController();
      checkAbortRef.current = controller;
      setCheckingLive(true);
      setLiveError(null);
      try {
        const res = await fetch("/api/interactions/check-stack", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            herbs: payload.herbs,
            drugs: payload.drugs,
            locale,
          }),
          signal: controller.signal,
        });
        if (!res.ok) {
          if (checkAbortRef.current === controller) {
            setLiveError(
              fr
                ? "Impossible de vérifier les interactions pour le moment."
                : "Unable to screen regimen interactions right now."
            );
          }
          return;
        }
        const json = (await res.json()) as LiveStackSummary;
        if (checkAbortRef.current === controller) {
          setLiveReport(json);
          recordCheckedDatasetVersion(OPEN_DATA_DATASET_VERSION);
          setNudgeState(getDatasetUpdateNudgeState(OPEN_DATA_DATASET_VERSION));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (checkAbortRef.current === controller) {
          setLiveError(
            fr
              ? "Impossible de vérifier les interactions pour le moment."
              : "Unable to screen regimen interactions right now."
          );
        }
      } finally {
        if (checkAbortRef.current === controller) setCheckingLive(false);
      }
    }, 240);

    return () => {
      window.clearTimeout(timer);
      checkAbortRef.current?.abort();
    };
  }, [fr, locale, mounted, recheckNonce, sessionDrugs, validGarden]);

  const syncSessionDrugs = useCallback(
    (nextDrugs: string[]) => {
      const existing = readSessionStack();
      const normalized = dedupeRegimenTerms(nextDrugs);
      writeSessionStack(
        existing.herbs.length > 0
          ? existing.herbs
          : validGarden.map((h) => h.name),
        normalized
      );
      setSessionDrugs(normalized);
    },
    [validGarden]
  );

  const handleAddDrug = (rawName: string) => {
    const clean = rawName.replace(/[<>]/g, "").trim().slice(0, 120);
    if (clean.length < 2 || sessionDrugs.length >= MAX_REGIMEN_ITEMS) return;
    syncSessionDrugs([...sessionDrugs, clean]);
    setDrugDraft("");
    setDrugDropdownOpen(false);
  };

  const handleImportProfileMeds = async () => {
    if (importingProfileMeds) return;
    setImportingProfileMeds(true);
    try {
      const { getUserMedications } = await import("@/lib/actions/profile");
      const res = await getUserMedications();
      if (!res.success || !res.data || res.data.length === 0) {
        toast.info(
          fr
            ? "Aucun médicament enregistré dans votre profil."
            : "No saved medications found in your profile."
        );
        return;
      }
      const names = res.data.map((m) => m.drug_name).filter(Boolean);
      const merged = dedupeRegimenTerms(
        [...sessionDrugs, ...names],
        MAX_REGIMEN_ITEMS
      );
      syncSessionDrugs(merged);
      toast.success(
        fr
          ? `${names.length} médicament(s) importé(s) pour cette session`
          : `Imported ${names.length} medication(s) for this session`
      );
    } catch {
      toast.error(
        fr
          ? "Impossible d'importer vos médicaments du profil."
          : "Could not import medications from your profile."
      );
    } finally {
      setImportingProfileMeds(false);
    }
  };

  const handleRemoveDrug = (drugName: string) => {
    syncSessionDrugs(
      sessionDrugs.filter((d) => d.toLowerCase() !== drugName.toLowerCase())
    );
  };

  const handleQuickAddHerb = (hit: SearchHerbHit) => {
    if (hit.isDangerous || typeof addToGarden !== "function") {
      return;
    }
    const updated = addToGarden({
      id: hit.id,
      slug: hit.slug,
      name: hit.name,
      scientific_name: hit.scientific_name,
    });
    setGarden(updated);
    setHerbQuery("");
    setHerbResults([]);
  };

  const handleRemove = useCallback((slug: string) => {
    const updated = removeFromGarden(slug);
    setGarden(updated);
  }, []);

  const syncStackToSession = () => {
    const payload = buildGardenStackPayload(validGarden, sessionDrugs);
    writeSessionStack(payload.herbs, payload.drugs);
  };

  const drugSuggestions = useMemo(
    () =>
      matchMedicationSuggestions(drugDraft, fr, {
        exclude: sessionDrugs,
        limit: 5,
      }),
    [drugDraft, fr, sessionDrugs]
  );

  if (!mounted) {
    return (
      <div className="space-y-6">
        <div className="glass-panel-hero h-32 animate-pulse rounded-3xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="glass-card h-24 animate-pulse rounded-2xl"
            />
          ))}
        </div>
        <div className="glass-panel-hero h-56 animate-pulse rounded-3xl" />
      </div>
    );
  }

  const hasGarden = validGarden.length > 0;
  const canScreenRegimen = hasGarden && sessionDrugs.length > 0;
  const activeLiveReport = canScreenRegimen ? liveReport : null;
  const activeLiveError = canScreenRegimen ? liveError : null;
  const activeCheckingLive = canScreenRegimen ? checkingLive : false;
  const visibleHerbResults = herbQuery.trim().length >= 2 ? herbResults : [];
  const visibleHerbSearching =
    herbQuery.trim().length >= 2 ? herbSearching : false;
  const withheldCount =
    activeLiveReport?.withheld?.length ??
    activeLiveReport?.summary.withheldCount ??
    0;
  const conflictCount =
    activeLiveReport?.conflicts?.length ??
    activeLiveReport?.summary.conflictCount ??
    0;
  const hasCautionarySignals = conflictCount > 0 || withheldCount > 0;
  const totalSignals =
    (activeLiveReport?.summary.matchedCount ?? 0) +
    (activeLiveReport?.stackAlerts.length ?? 0) +
    withheldCount +
    conflictCount;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow inline-flex items-center gap-1.5 text-primary">
            <Sprout className="size-3.5" aria-hidden="true" />
            {fr ? "Espace botanique personnel" : "Personal botanical regimen"}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
            {t("garden.title") || "My Garden"}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            {fr
              ? "Enregistrez vos plantes médicinales, associez vos médicaments pour la session en cours et repérez les signaux d'interaction documentés en temps réel."
              : "Save medicinal herbs, list session-only medications to screen your regimen live, and jump straight into full-stack reports or pre-surgery planning."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!hasGarden && sessionDrugs.length === 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled
              className="glass-pill min-h-10 gap-1.5 rounded-full px-4"
            >
              <Layers className="size-4 text-primary" aria-hidden="true" />
              <span>
                {fr ? "Ouvrir le bilan multi-plantes" : "Full Stack Report"}
              </span>
            </Button>
          ) : (
            <Link
              href="/herb-drug-interactions#stack-checker"
              onClick={syncStackToSession}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "glass-pill min-h-10 gap-1.5 rounded-full px-4"
              )}
            >
              <Layers className="size-4 text-primary" aria-hidden="true" />
              <span>
                {fr ? "Ouvrir le bilan multi-plantes" : "Full Stack Report"}
              </span>
            </Link>
          )}
          {validGarden.length >= 2 && (
            <Link
              href={`/compare/${validGarden[0].slug}/vs/${validGarden[1].slug}`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "glass-pill min-h-10 gap-1.5 rounded-full px-4"
              )}
            >
              <Scale className="size-4 text-primary" aria-hidden="true" />
              <span>{fr ? "Comparer mes 2 premières" : "Compare top 2"}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Zero-PII Dataset-Update Nudge */}
      {mounted && nudgeState.shouldShow && validGarden.length > 0 && (
        <div
          role="region"
          aria-label={
            fr
              ? "Mise à jour du jeu de données HerbAlly"
              : "HerbAlly dataset update notice"
          }
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 p-3.5 text-xs"
        >
          <p className="min-w-0 flex-1 leading-relaxed text-foreground">
            {fr
              ? `Données ouvertes HerbAlly mises à jour (v${nudgeState.previousVersion} → v${nudgeState.currentVersion}). Avis local sans aucune donnée personnelle — revérifiez vos plantes et médicaments en 1 clic.`
              : `Dataset updated (v${nudgeState.previousVersion} → v${nudgeState.currentVersion}). Stored strictly locally with zero PII — re-check your saved herbs & medications in 1 click.`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {sessionDrugs.length > 0 ? (
              <Button
                type="button"
                size="sm"
                className="min-h-9 gap-1.5"
                disabled={activeCheckingLive}
                onClick={() => setRecheckNonce((n) => n + 1)}
              >
                <RefreshCw
                  className={cn(
                    "size-3.5",
                    activeCheckingLive && "animate-spin"
                  )}
                  aria-hidden="true"
                />
                <span>
                  {fr ? "Revérifier mon bilan" : "Re-check saved stack"}
                </span>
              </Button>
            ) : (
              <Link
                href="/herb-drug-interactions"
                onClick={() =>
                  recordCheckedDatasetVersion(nudgeState.currentVersion)
                }
                className={cn(
                  buttonVariants({ size: "sm" }),
                  "min-h-9 gap-1.5"
                )}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                <span>
                  {fr
                    ? "Revérifier dans le bilan"
                    : "Re-check in Stack Checker"}
                </span>
              </Link>
            )}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="min-h-9"
              onClick={() => {
                dismissDatasetUpdateNudge(nudgeState.currentVersion);
                setNudgeState(
                  getDatasetUpdateNudgeState(nudgeState.currentVersion)
                );
              }}
            >
              {fr ? "Masquer" : "Dismiss"}
            </Button>
          </div>
        </div>
      )}

      {/* 4 Luminous KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="herbarium-card p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary ring-1 ring-primary/25">
              <Sprout className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums text-foreground">
                {validGarden.length}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("garden.savedHerbs") || "Saved Herbs"}
              </p>
            </div>
          </div>
        </div>

        <div className="herbarium-card p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-700 ring-1 ring-sky-500/25 dark:text-sky-300">
              <Pill className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums text-foreground">
                {sessionDrugs.length}
              </p>
              <p className="text-xs text-muted-foreground">
                {fr ? "Médicaments (session)" : "Session medications"}
              </p>
            </div>
          </div>
        </div>

        <div className="herbarium-card p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
                totalSignals > 0
                  ? "bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-300"
                  : canScreenRegimen
                    ? "bg-sky-500/12 text-sky-700 ring-sky-500/25 dark:text-sky-300"
                    : "bg-muted text-muted-foreground ring-border"
              )}
            >
              {totalSignals > 0 ? (
                <AlertTriangle className="size-5" aria-hidden="true" />
              ) : (
                <Info className="size-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums text-foreground">
                {!canScreenRegimen
                  ? "—"
                  : activeCheckingLive
                    ? "…"
                    : totalSignals}
              </p>
              <p className="text-xs text-muted-foreground">
                {!canScreenRegimen
                  ? fr
                    ? "Non vérifié"
                    : "Not screened yet"
                  : fr
                    ? "Signaux détectés"
                    : "Live signals"}
              </p>
            </div>
          </div>
        </div>

        <div className="herbarium-card p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning/12 text-warning ring-1 ring-warning/25">
              <Flame className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums text-foreground">
                {explored}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  · {streak.current}d
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                {t("garden.explored") || "Explored"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Live Regimen Safety Radar (Session-only medications + Auto Check) */}
      <section
        aria-labelledby="garden-regimen-radar-heading"
        className="glass-panel-hero rounded-3xl p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow inline-flex items-center gap-1.5 text-primary">
              <ShieldAlert className="size-3.5" aria-hidden="true" />
              {fr
                ? "Radar d'interactions en direct"
                : "Live regimen safety radar"}
            </p>
            <h2
              id="garden-regimen-radar-heading"
              className="mt-1 font-display text-lg font-semibold text-foreground sm:text-xl"
            >
              {fr
                ? "Vos médicaments actuels (session uniquement)"
                : "Current medications (session-only)"}
            </h2>
          </div>
          <span className="glass-pill rounded-full px-3 py-1 text-[11px] font-medium text-muted-foreground">
            {fr
              ? "Stocké en session navigateur uniquement — jamais dans localStorage ni sur nos serveurs"
              : "Browser session only — never saved to localStorage or HerbAlly servers"}
          </span>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex flex-1 gap-2">
            <div className="relative flex-1">
              <Input
                aria-label={
                  fr
                    ? "Ajouter un médicament à la session"
                    : "Add session medication"
                }
                value={drugDraft}
                onFocus={() => setDrugDropdownOpen(true)}
                onBlur={() =>
                  window.setTimeout(() => setDrugDropdownOpen(false), 150)
                }
                onChange={(e) => {
                  setDrugDraft(e.target.value);
                  setDrugDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (drugSuggestions.length > 0 && drugDropdownOpen) {
                      handleAddDrug(drugSuggestions[0].label);
                    } else {
                      handleAddDrug(drugDraft);
                    }
                  } else if (e.key === "Escape") {
                    setDrugDropdownOpen(false);
                  }
                }}
                placeholder={
                  fr
                    ? "ex. Warfarine, Eliquis, Synthroid, Metformine..."
                    : "e.g. Warfarin, Eliquis, Synthroid, Metformin..."
                }
                className="h-11"
              />
              {drugDropdownOpen && drugSuggestions.length > 0 && (
                <ul
                  role="listbox"
                  aria-label={
                    fr ? "Suggestions de médicaments" : "Medication suggestions"
                  }
                  className="glass-popover absolute left-0 right-0 top-full z-30 mt-1.5 divide-y divide-border/60 overflow-hidden rounded-xl border border-border shadow-lg"
                >
                  {drugSuggestions.map((item) => (
                    <li key={item.canonicalEn}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleAddDrug(item.label);
                        }}
                        className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-muted/70"
                      >
                        <span className="font-medium text-foreground">
                          {item.label}
                        </span>
                        {item.matchedAlias && (
                          <span className="text-[11px] text-muted-foreground">
                            ({item.matchedAlias})
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={() => handleAddDrug(drugDraft)}
              disabled={
                drugDraft.trim().length < 2 ||
                sessionDrugs.length >= MAX_REGIMEN_ITEMS
              }
              className="h-11 min-w-11 shrink-0"
              aria-label={fr ? "Ajouter médicament" : "Add medication"}
            >
              <Plus className="size-4" aria-hidden="true" />
            </Button>
          </div>
          {hasAuthCookie && (
            <Button
              type="button"
              variant="outline"
              disabled={importingProfileMeds}
              onClick={handleImportProfileMeds}
              className="min-h-11 shrink-0 gap-1.5 rounded-xl"
            >
              <UserCheck className="size-4 text-primary" aria-hidden="true" />
              <span>
                {importingProfileMeds
                  ? fr
                    ? "Importation..."
                    : "Importing..."
                  : fr
                    ? "Importer de mon profil"
                    : "Import from Profile"}
              </span>
            </Button>
          )}
        </div>

        {/* Active session medication pills + quick presets */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {sessionDrugs.map((d) => (
            <span
              key={d}
              className="glass-pill inline-flex min-h-9 items-center gap-1.5 rounded-full border-sky-500/35 bg-sky-500/10 pl-3 pr-1.5 text-xs font-medium text-foreground"
            >
              <Pill
                className="size-3.5 text-sky-700 dark:text-sky-300"
                aria-hidden="true"
              />
              <span>{d}</span>
              <button
                type="button"
                onClick={() => handleRemoveDrug(d)}
                aria-label={fr ? `Retirer ${d}` : `Remove ${d}`}
                className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </span>
          ))}
          {QUICK_MED_PRESETS.filter(
            (m) =>
              !sessionDrugs.some(
                (d) =>
                  d.toLowerCase() === m.canonicalEn.toLowerCase() ||
                  d.toLowerCase() === m.canonicalFr.toLowerCase()
              )
          )
            .slice(0, sessionDrugs.length === 0 ? 6 : 3)
            .map((preset) => {
              const label = fr ? preset.canonicalFr : preset.canonicalEn;
              return (
                <button
                  key={preset.canonicalEn}
                  type="button"
                  onClick={() => handleAddDrug(label)}
                  className="glass-pill inline-flex min-h-11 items-center gap-1 rounded-full px-3 py-1 text-xs text-muted-foreground hover:text-foreground sm:min-h-9"
                >
                  <Plus className="size-3 text-primary" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
        </div>

        {/* Live screening result output */}
        <div className="mt-5" aria-live="polite">
          {!hasGarden || sessionDrugs.length === 0 ? (
            <div className="glass-callout rounded-2xl p-4 text-xs text-muted-foreground">
              {fr
                ? "Ajoutez au moins une plante dans Mon Jardin et un médicament ci-dessus pour afficher automatiquement les signaux documentés et alertes cumulatives."
                : "Save at least one herb below and add a medication above to run automatic live interaction and cumulative pathway screening."}
            </div>
          ) : activeCheckingLive ? (
            <div className="glass-card rounded-2xl p-4 text-sm text-muted-foreground">
              {fr
                ? "Analyse des combinaisons enregistrées en cours..."
                : "Screening saved herbs against session medications..."}
            </div>
          ) : activeLiveError ? (
            <p
              role="alert"
              className="rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
            >
              {activeLiveError}
            </p>
          ) : activeLiveReport ? (
            <div className="space-y-4">
              <div className="glass-card rounded-2xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {activeLiveReport.summary.highestSeverity ? (
                      <AlertOctagon
                        className="size-5 shrink-0 text-amber-600 dark:text-amber-400"
                        aria-hidden="true"
                      />
                    ) : (
                      <Info
                        className="size-5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    )}
                    <p className="text-sm font-semibold text-foreground">
                      {activeLiveReport.summary.highestSeverity
                        ? fr
                          ? `${activeLiveReport.summary.matchedCount} interaction(s) documentée(s) sur ${activeLiveReport.summary.totalCombinations} combinaison(s)`
                          : `${activeLiveReport.summary.matchedCount} documented pair(s) across ${activeLiveReport.summary.totalCombinations} combination(s)`
                        : hasCautionarySignals
                          ? fr
                            ? `${conflictCount + withheldCount} fiche(s) conflictuelle(s) ou retenue(s) à vérifier avec un pharmacien`
                            : `${conflictCount + withheldCount} conflicting or withheld record(s) — verify with a pharmacist`
                          : fr
                            ? `Aucune paire documentée sur ${activeLiveReport.summary.totalCombinations} combinaison(s) — ce n'est pas une garantie de sécurité`
                            : `No documented pairs across ${activeLiveReport.summary.totalCombinations} combination(s) — absence never proves safety`}
                    </p>
                  </div>
                  {activeLiveReport.summary.highestSeverity && (
                    <span
                      className={cn(
                        "rounded-full border px-3 py-0.5 text-xs font-semibold",
                        SEVERITY_STYLE[activeLiveReport.summary.highestSeverity]
                      )}
                    >
                      {severityLabel(
                        activeLiveReport.summary.highestSeverity,
                        fr
                      )}
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs text-muted-foreground">
                  {fr
                    ? "Référence éducative uniquement — l'absence de fiche ne signifie jamais qu'une association est sécuritaire. Confirmez avec votre pharmacien ou médecin."
                    : "Educational reference only — absence of a recorded pair never proves a combination is safe. Confirm with your pharmacist or physician."}
                </p>

                {/* Cumulative pathway alerts */}
                {activeLiveReport.stackAlerts.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-border/60 pt-3">
                    {activeLiveReport.stackAlerts.map((alert) => (
                      <div
                        key={alert.code}
                        className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs"
                      >
                        <p className="font-semibold text-amber-950 dark:text-amber-200">
                          {alert.title} ({alert.herbs.join(", ")})
                        </p>
                        <p className="mt-0.5 text-amber-900/90 dark:text-amber-100/80">
                          {alert.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Conflicting or retracted-hold clinical notices */}
                {hasCautionarySignals && (
                  <div className="mt-3 space-y-2 border-t border-border/60 pt-3">
                    {(activeLiveReport.conflicts ?? []).map((conflict) => (
                      <Link
                        key={`conflict-${conflict.herbSlug}-${conflict.drugSlug}`}
                        href={conflict.pairUrl}
                        className="glass-pill flex min-h-11 items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-950 hover:border-amber-500 dark:text-amber-100"
                      >
                        <span className="truncate font-medium">
                          {conflict.herbName} × {conflict.drugInput}
                        </span>
                        <span className="shrink-0 font-semibold">
                          {fr ? "Fiches conflictuelles" : "Conflicting records"}
                        </span>
                      </Link>
                    ))}
                    {(activeLiveReport.withheld ?? []).map((w) => (
                      <div
                        key={`withheld-${w.herbSlug}-${w.drugInput}`}
                        className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-950 dark:text-amber-100"
                      >
                        <span className="font-semibold">
                          {w.herbName} × {w.drugInput}:
                        </span>{" "}
                        {fr
                          ? "Fiche retenue (rétractation en cours de révision). Vérifiez avec un pharmacien."
                          : "Record withheld due to retracted citation under clinical review. Verify with a pharmacist."}
                      </div>
                    ))}
                  </div>
                )}

                {/* Top matched pair links */}
                {activeLiveReport.matches.length > 0 && (
                  <ul className="mt-3 grid grid-cols-1 gap-2 border-t border-border/60 pt-3 sm:grid-cols-2">
                    {activeLiveReport.matches.slice(0, 6).map((m) => (
                      <li
                        key={`${m.herbSlug}-${m.drugSlug}`}
                        className="min-w-0"
                      >
                        <Link
                          href={m.pairUrl}
                          className="glass-pill flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs hover:border-primary/40"
                        >
                          <span className="truncate font-medium text-foreground">
                            {m.herbName} × {m.drugName}
                          </span>
                          <span
                            className={cn(
                              "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                              SEVERITY_STYLE[m.severity]
                            )}
                          >
                            {severityLabel(m.severity, fr)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Link
                  href="/herb-drug-interactions#stack-checker"
                  onClick={syncStackToSession}
                  className={cn(
                    buttonVariants(),
                    "min-h-11 gap-2 rounded-full px-5"
                  )}
                >
                  <Layers className="size-4" aria-hidden="true" />
                  <span>
                    {fr
                      ? "Voir la matrice complète & imprimer la fiche pharmacien"
                      : "Open full matrix & print pharmacist brief"}
                  </span>
                </Link>
                <Link
                  href="/surgery-planner?from=garden"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "glass-pill min-h-11 gap-2 rounded-full px-4"
                  )}
                >
                  <CalendarClock
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    {fr
                      ? "Vérifier avant une chirurgie"
                      : "Pre-surgery checklist"}
                  </span>
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Quick Add Herb Bar */}
      <section
        aria-labelledby="garden-quick-add-heading"
        className="glass-card rounded-2xl p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="garden-quick-add-heading"
              className="text-sm font-semibold text-foreground"
            >
              {fr
                ? "Ajouter rapidement une plante à Mon Jardin"
                : "Quick-add an herb to My Garden"}
            </h2>
            <p className="text-xs text-muted-foreground">
              {fr
                ? "Recherchez parmi les 3 100+ fiches publiées sans quitter cette page."
                : "Search across 3,100+ published botanical monographs without leaving this hub."}
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              aria-label={
                fr ? "Chercher une plante à ajouter" : "Search herbs to add"
              }
              value={herbQuery}
              onChange={(e) => setHerbQuery(e.target.value)}
              placeholder={
                fr
                  ? "ex. Curcuma, Camomille, Valériane..."
                  : "e.g. Turmeric, Chamomile, Valerian..."
              }
              className="h-11 pl-9 pr-9"
            />
            {herbQuery && (
              <button
                type="button"
                onClick={() => {
                  setHerbQuery("");
                  setHerbResults([]);
                }}
                aria-label={fr ? "Effacer" : "Clear search"}
                className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {(visibleHerbSearching || visibleHerbResults.length > 0) && (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {visibleHerbSearching && visibleHerbResults.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {fr ? "Recherche..." : "Searching..."}
              </p>
            ) : (
              visibleHerbResults.map((hit) => {
                const alreadySaved = validGarden.some(
                  (g) => g.slug === hit.slug
                );
                const rowClassName =
                  "glass-pill flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs disabled:opacity-60";

                if (hit.isDangerous) {
                  return (
                    <Link
                      key={hit.slug}
                      href={`/herbs/${hit.slug}`}
                      className={rowClassName}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {hit.name}
                        </p>
                        <p className="truncate italic text-muted-foreground">
                          {hit.scientific_name}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full border border-destructive/35 bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold text-destructive">
                        {fr ? "Toxique" : "Quarantined"}
                      </span>
                    </Link>
                  );
                }

                return (
                  <button
                    key={hit.slug}
                    type="button"
                    disabled={alreadySaved}
                    onClick={() => handleQuickAddHerb(hit)}
                    className={rowClassName}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">
                        {hit.name}
                      </p>
                      <p className="truncate italic text-muted-foreground">
                        {hit.scientific_name}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {alreadySaved ? (
                        <Check
                          className="size-4 text-primary"
                          aria-label={fr ? "Ajoutée" : "Saved"}
                        />
                      ) : (
                        <>
                          {hit.evidence_level && (
                            <EvidenceGradeBadge level={hit.evidence_level} />
                          )}
                          <Plus
                            className="size-4 text-primary"
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </section>

      {/* Saved Herbs Grid with Inline Notes & Quick Compare */}
      {hasGarden ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold text-foreground">
              {t("garden.yourCollection") || "Your Collection"}
            </h2>
            <span className="text-xs text-muted-foreground">
              {fr
                ? `${validGarden.length} plante(s) suivie(s)`
                : `${validGarden.length} botanical(s) saved`}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {validGarden.map((herb) => {
              const currentNote =
                noteRevision >= 0 && typeof getGardenNote === "function"
                  ? getGardenNote(herb.slug)
                  : "";
              const isEditing = editingNoteSlug === herb.slug;

              return (
                <div
                  key={herb.slug}
                  className="herbarium-card glass-card-interactive group relative flex min-w-0 flex-col justify-between p-4"
                >
                  <div className="flex items-start gap-3.5 pr-8">
                    <Link
                      href={`/herbs/${herb.slug}`}
                      className="flex min-w-0 flex-1 items-start gap-3.5"
                    >
                      <HerbImage
                        name={herb.name}
                        imageUrl={herb.image_url}
                        sizePx={56}
                        className="size-14 shrink-0 rounded-xl shadow-xs transition-transform group-hover:scale-105"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-semibold text-foreground transition-colors group-hover:text-primary">
                          {herb.name}
                        </h3>
                        <p className="truncate text-xs italic text-muted-foreground">
                          {herb.scientific_name}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {new Date(herb.savedAt).toLocaleDateString(
                            locale === "fr" ? "fr-FR" : "en-US"
                          )}
                        </p>
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleRemove(herb.slug)}
                      className="absolute right-2 top-2 flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`${t("garden.remove")} ${herb.name}`}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Personal herb note & cross-links */}
                  <div className="mt-3 space-y-2 border-t border-border/60 pt-2.5">
                    {isEditing ? (
                      <div className="space-y-2">
                        <Input
                          aria-label={
                            fr
                              ? `Note personnelle pour ${herb.name}`
                              : `Personal note for ${herb.name}`
                          }
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder={
                            fr
                              ? "ex. Posologie habituelle, question au pharmacien..."
                              : "e.g. Form used, question for pharmacist..."
                          }
                          className="h-9 text-xs"
                        />
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            className="h-8 px-3 text-xs"
                            onClick={() => {
                              if (typeof setGardenNote === "function") {
                                setGardenNote(herb.slug, noteDraft.trim());
                              }
                              setNoteRevision((n) => n + 1);
                              setEditingNoteSlug(null);
                            }}
                          >
                            {fr ? "Enregistrer" : "Save"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 px-3 text-xs"
                            onClick={() => setEditingNoteSlug(null)}
                          >
                            {fr ? "Annuler" : "Cancel"}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteSlug(herb.slug);
                            setNoteDraft(currentNote);
                          }}
                          className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
                        >
                          <NotebookPen
                            className="size-3.5 text-primary"
                            aria-hidden="true"
                          />
                          <span className="max-w-[11rem] truncate">
                            {currentNote ||
                              (fr ? "Ajouter une note" : "Add personal note")}
                          </span>
                        </button>

                        <Link
                          href={`/compare?herb=${herb.slug}&name=${encodeURIComponent(herb.name)}`}
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          <Scale className="size-3" aria-hidden="true" />
                          <span>{fr ? "Comparer" : "Compare"}</span>
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="glass-card rounded-3xl border-dashed p-10 text-center">
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-primary/12 text-primary shadow-[0_0_24px_-6px_var(--glass-glow)] ring-1 ring-primary/25">
            <Sprout className="size-8" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">
            {t("garden.emptyTitle") || "Your garden is empty"}
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            {t("garden.emptyDesc") ||
              "Save herbs you discover above or tap the heart icon on any herb card to build your personal regimen."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/herbs"
              className={buttonVariants({ className: "rounded-full" })}
            >
              <Leaf className="mr-2 size-4" aria-hidden="true" />
              {t("garden.exploreHerbs") || "Explore Herbs"}
            </Link>
            <Link
              href="/herbalist"
              className={buttonVariants({
                variant: "outline",
                className: "glass-pill rounded-full",
              })}
            >
              <Stethoscope className="mr-2 size-4" aria-hidden="true" />
              {t("garden.askHerbalist") || "Ask Herbalist"}
            </Link>
          </div>
        </div>
      )}

      {/* Quick Actions Launchpad */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/herbs"
          className="herbarium-card glass-card-interactive group flex min-w-0 items-center gap-4 p-5"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <BookOpen className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium text-foreground">
              {t("garden.browseHerbs") || "Browse Herbs"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {t("garden.browseHerbsDesc") || "Discover referenced botanicals"}
            </p>
          </div>
          <ArrowRight
            className="size-4 shrink-0 text-muted-foreground group-hover:text-primary"
            aria-hidden="true"
          />
        </Link>

        <Link
          href="/surgery-planner?from=garden"
          className="herbarium-card glass-card-interactive group flex min-w-0 items-center gap-4 p-5"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <CalendarClock className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium text-foreground">
              {fr ? "Planificateur chirurgical" : "Pre-Surgery Checklist"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {fr
                ? "Importer vos plantes enregistrées"
                : "Import saved herbs for washout prep"}
            </p>
          </div>
          <ArrowRight
            className="size-4 shrink-0 text-muted-foreground group-hover:text-primary"
            aria-hidden="true"
          />
        </Link>

        <Link
          href="/herbalist"
          className="herbarium-card glass-card-interactive group flex min-w-0 items-center gap-4 p-5"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <Stethoscope className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium text-foreground">
              {t("garden.talkToHerbalist") || "Talk to Herbalist"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {t("garden.talkToHerbalistDesc") ||
                "Educational Q&A grounded in citations"}
            </p>
          </div>
          <ArrowRight
            className="size-4 shrink-0 text-muted-foreground group-hover:text-primary"
            aria-hidden="true"
          />
        </Link>
      </div>
    </div>
  );
}
