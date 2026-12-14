"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useLocalizedRouter as useRouter } from "@/components/i18n/use-localized-router";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";
import { matchMedicationSuggestions } from "@/lib/interactions/medication-suggestions";
import {
  getInteractionStatusBadge,
  summarizeInteractionPublicationStatus,
} from "@/lib/interactions/evidence";
import { formatSinglePairPharmacistQuestions } from "@/lib/interactions/consultation-brief";
import {
  formatCitationLabel,
  formatMatchedDrugDisplay,
} from "@/lib/interactions/format-display";
import {
  AlertTriangle,
  Check,
  Copy,
  Layers,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

type Labels = {
  herbLabel: string;
  medLabel: string;
  herbPlaceholder: string;
  medPlaceholder: string;
  checkButton: string;
  suggestionsTitle: string;
  suggestion1: string;
  suggestion2: string;
  suggestion3: string;
  suggestion4: string;
  trustLine: string;
  symptomsLink: string;
  emptyCheckError: string;
  sameCheckError: string;
  checking: string;
  checkerFoundTitle: string;
  checkerAskHerbalist: string;
  checkerAskPrompt: string;
  checkerViewPair: string;
  checkerViewHerb: string;
  checkerDisclaimer: string;
  checkerNotFoundTitle: string;
  checkerNotFoundBody: string;
  checkerAiNote: string;
  checkerError: string;
  checkerSource: string;
  checkerEvidence: string;
  checkerMechanism: string;
  severityMild: string;
  severityModerate: string;
  severitySevere: string;
  severityContraindicated: string;
};

interface HerbResult {
  id: string;
  name: string;
  slug: string;
  scientific_name: string;
  isDangerous?: boolean;
}

interface CheckPair {
  id: string;
  drugName: string;
  severity: "mild" | "moderate" | "severe" | "contraindicated";
  description: string;
  mechanism: string | null;
  evidenceLevel: string | null;
  source: string | null;
  sourceUrl: string | null;
  pairUrl: string;
  publicationStatus?: string | null;
}

type CheckResult =
  | {
      found: true;
      ambiguous?: false;
      herb: { slug: string; name: string };
      pair: CheckPair;
    }
  | {
      found: true;
      ambiguous: true;
      conflict?: boolean;
      herb: { slug: string; name: string };
      pair: null;
      conflictingPairs: CheckPair[];
    }
  | {
      found: false;
      herb: { slug: string; name: string } | null;
      unavailable?: boolean;
      quarantined?: boolean;
      withheld?: boolean;
      status?: "withheld" | "quarantined_toxic";
      reason?: string;
      message?: string;
      quarantine?: {
        slug: string;
        reason: string;
        parts: string;
        emergencyContacts: {
          usPoisonControl: string;
          canadaPoisonControl: string;
          emergency: string;
        };
      };
    };

const SEVERITY_STYLES: Record<CheckPair["severity"], string> = {
  mild: "border border-yellow-300/80 bg-yellow-100/90 text-yellow-900 dark:border-yellow-700/60 dark:bg-yellow-900/35 dark:text-yellow-200",
  moderate:
    "border border-orange-300/80 bg-orange-100/90 text-orange-900 dark:border-orange-700/60 dark:bg-orange-900/35 dark:text-orange-200",
  severe:
    "border border-red-300/80 bg-red-100/90 text-red-900 dark:border-red-800/60 dark:bg-red-900/35 dark:text-red-200",
  contraindicated:
    "border border-red-400/80 bg-red-200/90 text-red-950 dark:border-red-700/70 dark:bg-red-900/55 dark:text-red-100",
};

function formatEvidenceLevel(level: string | null, fr: boolean): string {
  if (!level) return fr ? "Non précisé" : "Unspecified";
  const normalized = level.trim().toLowerCase();
  const known: Record<string, { en: string; fr: string }> = {
    "strong-evidence": { en: "Strong evidence", fr: "Preuves solides" },
    "well-documented": {
      en: "Well-documented evidence",
      fr: "Preuves bien documentées",
    },
    "moderate-evidence": { en: "Moderate evidence", fr: "Preuves modérées" },
    "limited-evidence": { en: "Limited evidence", fr: "Preuves limitées" },
    "theoretical-evidence": {
      en: "Theoretical evidence",
      fr: "Preuves théoriques",
    },
    "case-report": { en: "Case report", fr: "Étude de cas" },
  };
  if (known[normalized])
    return fr ? known[normalized].fr : known[normalized].en;
  if (level.includes("-") && level.length > 3) {
    const cleaned = level.replace(/-/g, " ");
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }
  return level;
}

const SUGGESTIONS = [
  {
    herb: "St. John's Wort",
    herbFr: "Millepertuis",
    med: "SSRI antidepressants",
    medFr: "antidépresseurs ISRS",
    query: "Is St. John's Wort safe to take with SSRIs?",
  },
  {
    herb: "Turmeric",
    herbFr: "Curcuma",
    med: "blood thinners like warfarin",
    medFr: "anticoagulants (warfarine)",
    query: "Can I take turmeric with blood thinners?",
  },
  {
    herb: "Ginkgo biloba",
    herbFr: "Ginkgo biloba",
    med: "aspirin",
    medFr: "aspirine",
    query: "Is ginkgo safe with aspirin?",
  },
  {
    herb: "Echinacea",
    herbFr: "Échinacée",
    med: "immunosuppressants",
    medFr: "immunosuppresseurs",
    query: "Can I take echinacea with immunosuppressants?",
  },
];

export function HomeSearchClient({
  labels,
  locale = "en",
}: {
  labels: Labels;
  locale?: "en" | "fr";
}) {
  const fr = locale === "fr";
  const router = useRouter();
  const [herbInput, setHerbInput] = useState("");
  const [medInput, setMedInput] = useState("");
  const [checkError, setCheckError] = useState<string | null>(null);
  const [herbResults, setHerbResults] = useState<HerbResult[]>([]);
  const [showHerbResults, setShowHerbResults] = useState(false);
  const [activeHerbIndex, setActiveHerbIndex] = useState(-1);
  const [showMedSuggestions, setShowMedSuggestions] = useState(false);
  const [activeMedIndex, setActiveMedIndex] = useState(-1);
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<CheckResult | null>(null);
  const [checkedPair, setCheckedPair] = useState<{
    herb: string;
    med: string;
  } | null>(null);
  const [resultFocusNonce, setResultFocusNonce] = useState(0);
  const [copiedQuestions, setCopiedQuestions] = useState(false);
  const [showCopyPreview, setShowCopyPreview] = useState(false);
  const [liveStatus, setLiveStatus] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "quarantined" | "unreviewed"
  >("all");
  const herbRef = useRef<HTMLInputElement>(null);
  const medRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLUListElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const searchTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);
  const searchAbort = useRef<AbortController | null>(null);
  const justSelected = useRef<string | null>(null);
  const herbSearchGenRef = useRef(0);
  const latestHerbInputRef = useRef("");
  const herbSuggestionsDismissedRef = useRef(false);
  const checkGenRef = useRef(0);
  const checkAbortRef = useRef<AbortController | null>(null);

  const closeHerbSuggestions = useCallback(() => {
    herbSearchGenRef.current += 1;
    herbSuggestionsDismissedRef.current = true;
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
      searchTimeout.current = undefined;
    }
    searchAbort.current?.abort();
    searchAbort.current = null;
    setShowHerbResults(false);
    setActiveHerbIndex(-1);
  }, []);

  const searchHerbs = useCallback(
    async (term: string) => {
      const clean = term.trim();
      if (clean.length < 2) {
        setHerbResults([]);
        setShowHerbResults(false);
        setActiveHerbIndex(-1);
        return;
      }
      if (herbSuggestionsDismissedRef.current) {
        setShowHerbResults(false);
        setActiveHerbIndex(-1);
        return;
      }
      if (justSelected.current !== null && clean === justSelected.current) {
        setShowHerbResults(false);
        setActiveHerbIndex(-1);
        return;
      }
      justSelected.current = null;
      const gen = ++herbSearchGenRef.current;
      const focusedAtStart =
        typeof document !== "undefined" &&
        document.activeElement === herbRef.current;
      searchAbort.current?.abort();
      const controller = new AbortController();
      searchAbort.current = controller;

      const isStaleOrDismissed = () =>
        gen !== herbSearchGenRef.current ||
        herbSuggestionsDismissedRef.current ||
        latestHerbInputRef.current.trim() !== clean ||
        (focusedAtStart &&
          typeof document !== "undefined" &&
          document.activeElement !== herbRef.current);

      try {
        const res = await fetch(
          `/api/herbs/search?q=${encodeURIComponent(clean)}&locale=${fr ? "fr" : "en"}`,
          { signal: controller.signal }
        );
        if (isStaleOrDismissed()) return;
        if (!res.ok) {
          setHerbResults([]);
          setShowHerbResults(false);
          setActiveHerbIndex(-1);
          return;
        }
        const data = await res.json();
        if (isStaleOrDismissed()) return;
        const sliced = Array.isArray(data) ? data.slice(0, 5) : [];
        setHerbResults(sliced);
        setShowHerbResults(sliced.length > 0);
        setActiveHerbIndex(-1);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        if (isStaleOrDismissed()) return;
        setHerbResults([]);
        setShowHerbResults(false);
        setActiveHerbIndex(-1);
      }
    },
    [fr]
  );

  useEffect(() => {
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => searchHerbs(herbInput), 200);
    return () => {
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
    };
  }, [herbInput, searchHerbs]);

  useEffect(
    () => () => {
      searchAbort.current?.abort();
      checkAbortRef.current?.abort();
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
    },
    []
  );

  useEffect(() => {
    if (!copiedQuestions) return;
    const id = setTimeout(() => setCopiedQuestions(false), 2500);
    return () => clearTimeout(id);
  }, [copiedQuestions]);

  // Move focus to the completed result heading (without stealing focus during typing).
  useEffect(() => {
    if (resultFocusNonce > 0) {
      resultHeadingRef.current?.focus();
    }
  }, [resultFocusNonce]);

  // Let FloatingChatButton hide or defer its greeting while an active result is shown.
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("herbally:interaction-result-change", {
        detail: { active: Boolean(checkResult) },
      })
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent("herbally:interaction-result-change", {
          detail: { active: false },
        })
      );
    };
  }, [checkResult]);

  function invalidateCheck() {
    checkGenRef.current += 1;
    checkAbortRef.current?.abort();
    checkAbortRef.current = null;
    setChecking(false);
    setCheckResult(null);
    setCheckedPair(null);
    setCopiedQuestions(false);
    setShowCopyPreview(false);
    setStatusFilter("all");
    setCheckError(null);
  }

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const target = e.target as Node | null;
      if (
        !target ||
        herbRef.current?.contains(target) ||
        resultsRef.current?.contains(target)
      ) {
        return;
      }
      closeHerbSuggestions();
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [closeHerbSuggestions]);

  async function handleCheck(herbOverride?: string, medOverride?: string) {
    invalidateCheck();
    closeHerbSuggestions();
    if (herbOverride !== undefined) {
      justSelected.current = herbOverride.trim();
    }
    const herbName = (herbOverride ?? herbInput).trim();
    const medName = (medOverride ?? medInput).trim();
    if (!herbName && !medName) {
      setCheckError(labels.emptyCheckError);
      return;
    }
    if (
      herbName &&
      medName &&
      herbName.localeCompare(medName, undefined, { sensitivity: "base" }) === 0
    ) {
      setCheckError(labels.sameCheckError);
      return;
    }

    if (!herbName || !medName) {
      const query = herbName
        ? fr
          ? `Parle-moi de ${herbName}`
          : `Tell me about ${herbName}`
        : fr
          ? `Parle-moi de ${medName}`
          : `Tell me about ${medName}`;
      router.push(`/herbalist?q=${encodeURIComponent(query)}`);
      return;
    }

    const gen = ++checkGenRef.current;
    checkAbortRef.current?.abort();
    const controller = new AbortController();
    checkAbortRef.current = controller;

    setChecking(true);
    try {
      const res = await fetch(
        `/api/interactions/check?herb=${encodeURIComponent(herbName)}&drug=${encodeURIComponent(medName)}&locale=${locale}`,
        {
          signal: controller.signal,
          headers: { "x-locale": locale },
        }
      );
      if (gen !== checkGenRef.current) return;
      const data = (await res.json()) as CheckResult & {
        unavailable?: boolean;
      };
      if (gen !== checkGenRef.current) return;
      if (!res.ok || data.unavailable) {
        setCheckError(labels.checkerError);
        setCheckResult(null);
        return;
      }
      setCheckedPair({ herb: herbName, med: medName });
      setCheckResult(data);
      setResultFocusNonce((n) => n + 1);
    } catch {
      if (gen !== checkGenRef.current) return;
      setCheckError(labels.checkerError);
      setCheckResult(null);
    } finally {
      if (gen === checkGenRef.current) {
        setChecking(false);
        if (checkAbortRef.current === controller) {
          checkAbortRef.current = null;
        }
      }
    }
  }

  function selectHerb(herb: HerbResult) {
    justSelected.current = herb.name;
    latestHerbInputRef.current = herb.name;
    setHerbInput(herb.name);
    closeHerbSuggestions();
    invalidateCheck();
    setLiveStatus(
      fr
        ? `${herb.name} sélectionné. Saisissez le médicament.`
        : `Selected ${herb.name}. Enter medication.`
    );
    medRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      if (herbResults.length > 0) {
        e.preventDefault();
        if (!showHerbResults) {
          herbSuggestionsDismissedRef.current = false;
          setShowHerbResults(true);
          setActiveHerbIndex(0);
          return;
        }
        setActiveHerbIndex((i) => (i + 1 < herbResults.length ? i + 1 : 0));
      }
      return;
    }
    if (e.key === "ArrowUp") {
      if (showHerbResults && herbResults.length > 0) {
        e.preventDefault();
        setActiveHerbIndex((i) => (i > 0 ? i - 1 : herbResults.length - 1));
      }
      return;
    }
    if (e.key === "Escape") {
      if (showHerbResults) {
        e.preventDefault();
        closeHerbSuggestions();
      }
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (
        showHerbResults &&
        activeHerbIndex >= 0 &&
        herbResults[activeHerbIndex]
      ) {
        selectHerb(herbResults[activeHerbIndex]);
        return;
      }
      void handleCheck();
    }
  }

  async function copyPharmacistText(text: string) {
    setCopiedQuestions(false);
    if (
      typeof navigator === "undefined" ||
      typeof navigator.clipboard?.writeText !== "function"
    ) {
      setShowCopyPreview(true);
      setLiveStatus(
        fr
          ? "Impossible de copier automatiquement ; ouvrez l'aperçu ci-dessous."
          : "Could not copy automatically; open the preview below."
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuestions(true);
      setLiveStatus(
        fr
          ? "Questions et résumé copiés pour votre pharmacien."
          : "Pharmacist questions and summary copied to clipboard."
      );
    } catch {
      setCopiedQuestions(false);
      setShowCopyPreview(true);
      setLiveStatus(
        fr
          ? "Impossible de copier automatiquement ; ouvrez l'aperçu ci-dessous."
          : "Could not copy automatically; open the preview below."
      );
    }
  }

  function renderPharmacistPreview(text: string, summaryLabel: string) {
    return (
      <details
        open={showCopyPreview}
        onToggle={(e) => setShowCopyPreview(e.currentTarget.open)}
        className="mt-2.5 text-xs"
      >
        <summary className="flex min-h-11 cursor-pointer items-center font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground sm:min-h-9">
          {summaryLabel}
        </summary>
        <pre className="mt-2 max-h-52 overflow-auto rounded-lg border border-border bg-background p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap select-text text-foreground">
          {text}
        </pre>
      </details>
    );
  }

  const severityLabel: Record<CheckPair["severity"], string> = {
    mild: labels.severityMild,
    moderate: labels.severityModerate,
    severe: labels.severitySevere,
    contraindicated: labels.severityContraindicated,
  };

  const isHerbListboxOpen = showHerbResults && herbResults.length > 0;
  const activeHerbOptionId =
    isHerbListboxOpen && activeHerbIndex >= 0
      ? `home-herb-option-${activeHerbIndex}`
      : undefined;

  const medSuggestions = matchMedicationSuggestions(medInput, fr, { limit: 6 });
  const isExactSingleMedMatch =
    medSuggestions.length === 1 &&
    medSuggestions[0].label.toLowerCase() === medInput.trim().toLowerCase();
  const isMedListboxOpen =
    showMedSuggestions && medSuggestions.length > 0 && !isExactSingleMedMatch;
  const activeMedOptionId =
    isMedListboxOpen && activeMedIndex >= 0
      ? `home-med-option-${activeMedIndex}`
      : undefined;

  const displayHerb =
    checkedPair?.herb || (checkResult?.herb?.name ?? herbInput.trim());
  const displayMed = checkedPair?.med || medInput.trim();

  function renderCheckedSummaryBar() {
    if (!displayHerb || !displayMed) return null;
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-xs">
        <span className="min-w-0 break-words text-muted-foreground">
          <span className="font-medium text-foreground">
            {fr ? "Paire vérifiée : " : "Checked: "}
          </span>
          {displayHerb} + {displayMed}
        </span>
        <button
          type="button"
          onClick={() => {
            justSelected.current = herbInput.trim() || null;
            closeHerbSuggestions();
            herbRef.current?.focus();
          }}
          className="inline-flex min-h-11 items-center rounded-md px-2 font-medium text-primary underline underline-offset-4 hover:text-primary/80 sm:min-h-9"
        >
          {fr ? "Modifier" : "Edit pair"}
        </button>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="w-full text-left">
        <span role="status" aria-live="polite" className="sr-only">
          {liveStatus}
        </span>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setShowMedSuggestions(false);
            setActiveMedIndex(-1);
            void handleCheck();
          }}
          className="space-y-3"
        >
          <div className="relative text-left">
            <label htmlFor="home-herb" className="eyebrow mb-1.5 block">
              {labels.herbLabel}
            </label>
            <div className="relative">
              <input
                id="home-herb"
                ref={herbRef}
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={isHerbListboxOpen}
                aria-controls="home-herb-listbox"
                aria-activedescendant={activeHerbOptionId}
                value={herbInput}
                onChange={(e) => {
                  justSelected.current = null;
                  herbSuggestionsDismissedRef.current = false;
                  latestHerbInputRef.current = e.target.value;
                  setShowMedSuggestions(false);
                  setActiveMedIndex(-1);
                  setHerbInput(e.target.value);
                  invalidateCheck();
                }}
                onKeyDown={handleKeyDown}
                onFocus={() => {
                  setShowMedSuggestions(false);
                  setActiveMedIndex(-1);
                  herbSuggestionsDismissedRef.current = false;
                  const clean = herbInput.trim();
                  if (clean.length < 2 || justSelected.current === clean)
                    return;
                  if (herbResults.length > 0) {
                    setShowHerbResults(true);
                  } else {
                    if (searchTimeout.current)
                      clearTimeout(searchTimeout.current);
                    searchTimeout.current = setTimeout(
                      () => searchHerbs(clean),
                      200
                    );
                  }
                }}
                onBlur={(e) => {
                  const related = e.relatedTarget as Node | null;
                  if (related && resultsRef.current?.contains(related)) return;
                  closeHerbSuggestions();
                }}
                placeholder={labels.herbPlaceholder}
                className={cn(
                  "h-11 w-full rounded-xl border border-[var(--glass-border-outer)] bg-[var(--glass-bg)] px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] transition-all focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  herbInput && "pr-11"
                )}
                autoComplete="off"
              />
              {herbInput && (
                <button
                  type="button"
                  onClick={() => {
                    justSelected.current = null;
                    latestHerbInputRef.current = "";
                    setHerbInput("");
                    closeHerbSuggestions();
                    invalidateCheck();
                    herbRef.current?.focus();
                  }}
                  aria-label={fr ? "Effacer la plante" : "Clear herb input"}
                  className="absolute right-1 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
            {isHerbListboxOpen && (
              <ul
                id="home-herb-listbox"
                ref={resultsRef}
                role="listbox"
                aria-label={fr ? "Suggestions de plantes" : "Herb suggestions"}
                className="glass-popover absolute left-0 right-0 top-full z-20 mt-1.5 max-h-60 overflow-y-auto rounded-2xl p-1.5 text-popover-foreground"
              >
                {herbResults.map((herb, i) => {
                  const isActive = i === activeHerbIndex;
                  return (
                    <li
                      key={herb.id}
                      id={`home-herb-option-${i}`}
                      role="option"
                      aria-selected={isActive}
                      onMouseDown={(e) => {
                        e.preventDefault();
                      }}
                      onClick={() => selectHerb(herb)}
                      className={cn(
                        "flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                        isActive
                          ? "bg-accent text-accent-foreground"
                          : "hover:bg-accent/65"
                      )}
                    >
                      <div className="min-w-0">
                        <span className="block truncate font-medium text-foreground">
                          {herb.name}
                        </span>
                        <span className="block truncate text-xs italic text-muted-foreground">
                          {herb.scientific_name}
                        </span>
                      </div>
                      {herb.isDangerous && (
                        <span className="shrink-0 rounded-full bg-destructive/15 px-2 py-0.5 text-[11px] font-semibold text-destructive">
                          {fr ? "Toxique" : "Toxic — do not use"}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="relative text-left">
            <label htmlFor="home-med" className="eyebrow mb-1.5 block">
              {labels.medLabel}
            </label>
            <div className="relative">
              <input
                id="home-med"
                ref={medRef}
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={isMedListboxOpen}
                aria-controls="home-med-listbox"
                aria-activedescendant={activeMedOptionId}
                value={medInput}
                onChange={(e) => {
                  setMedInput(e.target.value);
                  setShowMedSuggestions(true);
                  setActiveMedIndex(-1);
                  invalidateCheck();
                }}
                onFocus={() => {
                  closeHerbSuggestions();
                }}
                onBlur={() =>
                  window.setTimeout(() => {
                    setShowMedSuggestions(false);
                    setActiveMedIndex(-1);
                  }, 150)
                }
                onKeyDown={(e) => {
                  if (!isMedListboxOpen) return;
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActiveMedIndex((prev) =>
                      prev + 1 < medSuggestions.length ? prev + 1 : 0
                    );
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActiveMedIndex((prev) =>
                      prev > 0 ? prev - 1 : medSuggestions.length - 1
                    );
                  } else if (e.key === "Escape") {
                    setShowMedSuggestions(false);
                    setActiveMedIndex(-1);
                  } else if (
                    e.key === "Enter" &&
                    activeMedIndex >= 0 &&
                    medSuggestions[activeMedIndex]
                  ) {
                    e.preventDefault();
                    setMedInput(medSuggestions[activeMedIndex].label);
                    setShowMedSuggestions(false);
                    setActiveMedIndex(-1);
                    invalidateCheck();
                  }
                }}
                placeholder={labels.medPlaceholder}
                className={cn(
                  "h-11 w-full rounded-xl border border-[var(--glass-border-outer)] bg-[var(--glass-bg)] px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] transition-all focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  medInput && "pr-11"
                )}
              />
              {isMedListboxOpen && (
                <ul
                  id="home-med-listbox"
                  role="listbox"
                  aria-label={
                    fr ? "Suggestions de médicaments" : "Medication suggestions"
                  }
                  className="glass-popover absolute left-0 right-0 top-full z-40 mt-1.5 max-h-60 overflow-y-auto rounded-2xl p-1.5 shadow-xl"
                >
                  {medSuggestions.map((med, i) => {
                    const isActive = i === activeMedIndex;
                    return (
                      <li
                        key={med.canonicalEn}
                        id={`home-med-option-${i}`}
                        role="option"
                        aria-selected={isActive}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setMedInput(med.label);
                          setShowMedSuggestions(false);
                          setActiveMedIndex(-1);
                          invalidateCheck();
                        }}
                        className={cn(
                          "flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                          isActive
                            ? "bg-accent text-accent-foreground"
                            : "hover:bg-accent/65"
                        )}
                      >
                        <span className="font-medium text-foreground">
                          {med.label}
                        </span>
                        {med.matchedAlias && (
                          <span className="text-xs text-muted-foreground">
                            {med.matchedAlias}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {medInput && (
                <button
                  type="button"
                  onClick={() => {
                    setMedInput("");
                    invalidateCheck();
                    medRef.current?.focus();
                  }}
                  aria-label={
                    fr ? "Effacer le médicament" : "Clear medication input"
                  }
                  className="absolute right-1 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <Button
            type="submit"
            disabled={checking}
            aria-busy={checking}
            className="h-12 w-full rounded-xl text-sm font-medium"
            size="lg"
          >
            <ShieldCheck className="size-4" />
            {checking ? labels.checking : labels.checkButton}
          </Button>
          {checkError && (
            <p
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
            >
              {checkError}
            </p>
          )}

          {checkResult &&
            checkResult.found &&
            checkResult.ambiguous &&
            checkResult.conflictingPairs.length > 0 &&
            (() => {
              const activeConflicts = checkResult.conflictingPairs.filter(
                (cp) => cp.publicationStatus !== "retracted_hold"
              );
              const pubSummary = summarizeInteractionPublicationStatus(
                activeConflicts,
                locale
              );
              const publishedCount = activeConflicts.filter(
                (cp) => cp.publicationStatus === "published"
              ).length;
              const quarantinedCount = activeConflicts.filter(
                (cp) => cp.publicationStatus === "quarantined_collision"
              ).length;
              const unreviewedCount = activeConflicts.filter(
                (cp) =>
                  cp.publicationStatus !== "published" &&
                  cp.publicationStatus !== "quarantined_collision"
              ).length;
              const visibleConflicts = activeConflicts.filter((cp) => {
                if (statusFilter === "published")
                  return cp.publicationStatus === "published";
                if (statusFilter === "quarantined")
                  return cp.publicationStatus === "quarantined_collision";
                if (statusFilter === "unreviewed")
                  return (
                    cp.publicationStatus !== "published" &&
                    cp.publicationStatus !== "quarantined_collision"
                  );
                return true;
              });
              const conflictSummaryText = formatSinglePairPharmacistQuestions({
                herb: checkResult.herb.name,
                drug: displayMed,
                locale,
                status: "conflict",
                conflicts: activeConflicts.map((c) => ({
                  drugName: c.drugName,
                  severity: c.severity,
                  description: c.description,
                  mechanism: c.mechanism,
                  source: c.source,
                  sourceUrl: c.sourceUrl,
                  publicationStatus: c.publicationStatus,
                })),
              });
              return (
                <div
                  role="alert"
                  data-interaction-result-active="true"
                  className="space-y-3 rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-left shadow-sm dark:border-amber-800 dark:bg-amber-950/30"
                >
                  {renderCheckedSummaryBar()}
                  <h3
                    ref={resultHeadingRef}
                    tabIndex={-1}
                    className="rounded-sm text-sm font-semibold text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {fr
                      ? `${checkResult.herb.name} : Plusieurs fiches d'interaction correspondent à ce médicament — vérifiez toutes les fiches avec un pharmacien.`
                      : `${checkResult.herb.name}: Multiple interaction records match this medication — review all entries with a pharmacist.`}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      className="min-h-11 gap-1.5"
                      onClick={() =>
                        void copyPharmacistText(conflictSummaryText)
                      }
                    >
                      {copiedQuestions ? (
                        <Check className="size-4" aria-hidden="true" />
                      ) : (
                        <Copy className="size-4" aria-hidden="true" />
                      )}
                      {fr
                        ? copiedQuestions
                          ? "Questions copiées"
                          : "Copier les questions pour mon pharmacien"
                        : copiedQuestions
                          ? "Questions copied"
                          : "Copy questions for my pharmacist"}
                    </Button>
                  </div>
                  {renderPharmacistPreview(
                    conflictSummaryText,
                    fr
                      ? "Aperçu du résumé des fiches pour votre pharmacien"
                      : "Preview pharmacist conflict summary"
                  )}
                  <p className="rounded-md border border-amber-200/80 bg-background/80 px-3 py-2 text-xs text-muted-foreground">
                    {pubSummary.banner}
                  </p>
                  {[
                    publishedCount > 0,
                    quarantinedCount > 0,
                    unreviewedCount > 0,
                  ].filter(Boolean).length >= 2 && (
                    <div
                      role="group"
                      aria-label={
                        fr
                          ? "Filtrer par statut de révision"
                          : "Filter by review status"
                      }
                      className="flex flex-wrap gap-1.5 text-xs"
                    >
                      <button
                        type="button"
                        aria-pressed={statusFilter === "all"}
                        onClick={() => setStatusFilter("all")}
                        className={cn(
                          "min-h-11 rounded-full border px-3 py-1.5 font-medium transition-colors sm:min-h-9",
                          statusFilter === "all"
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {fr
                          ? `Toutes (${activeConflicts.length})`
                          : `All (${activeConflicts.length})`}
                      </button>
                      {publishedCount > 0 && (
                        <button
                          type="button"
                          aria-pressed={statusFilter === "published"}
                          onClick={() => setStatusFilter("published")}
                          className={cn(
                            "min-h-11 rounded-full border px-3 py-1.5 font-medium transition-colors sm:min-h-9",
                            statusFilter === "published"
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-background text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {fr
                            ? `Révisées par clinicien (${publishedCount})`
                            : `Clinician-reviewed (${publishedCount})`}
                        </button>
                      )}
                      {quarantinedCount > 0 && (
                        <button
                          type="button"
                          aria-pressed={statusFilter === "quarantined"}
                          onClick={() => setStatusFilter("quarantined")}
                          className={cn(
                            "min-h-11 rounded-full border px-3 py-1.5 font-medium transition-colors sm:min-h-9",
                            statusFilter === "quarantined"
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-background text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {fr
                            ? `Conflits en quarantaine (${quarantinedCount})`
                            : `Quarantined collision (${quarantinedCount})`}
                        </button>
                      )}
                      {unreviewedCount > 0 && (
                        <button
                          type="button"
                          aria-pressed={statusFilter === "unreviewed"}
                          onClick={() => setStatusFilter("unreviewed")}
                          className={cn(
                            "min-h-11 rounded-full border px-3 py-1.5 font-medium transition-colors sm:min-h-9",
                            statusFilter === "unreviewed"
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-background text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {fr
                            ? `Héritées non révisées (${unreviewedCount})`
                            : `Unreviewed legacy (${unreviewedCount})`}
                        </button>
                      )}
                    </div>
                  )}
                  {visibleConflicts.length === 0 ? (
                    <p className="rounded-lg border border-border bg-card p-3 text-xs text-muted-foreground">
                      {fr
                        ? "Aucune fiche ne correspond au filtre sélectionné."
                        : "No matches for the selected status filter."}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {visibleConflicts.map((cp) => {
                        const statusBadge = getInteractionStatusBadge(
                          cp.publicationStatus,
                          locale
                        );
                        return (
                          <div
                            key={cp.id}
                            className="rounded-lg border border-border bg-card p-3"
                          >
                            <p className="text-sm font-semibold text-foreground">
                              {checkResult.herb.name} + {cp.drugName}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${SEVERITY_STYLES[cp.severity]}`}
                              >
                                {severityLabel[cp.severity]}
                              </span>
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.toneClass}`}
                              >
                                {statusBadge.label}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                              {cp.description}
                            </p>
                            {cp.mechanism && (
                              <p className="mt-1 text-xs text-muted-foreground">
                                <span className="font-medium text-foreground">
                                  {labels.checkerMechanism}:{" "}
                                </span>
                                {cp.mechanism}
                              </p>
                            )}
                            <div className="mt-2">
                              <Link
                                href={cp.pairUrl}
                                className={buttonVariants({
                                  size: "sm",
                                  variant: "outline",
                                  className: "min-h-11 sm:min-h-9",
                                })}
                              >
                                {labels.checkerViewPair}
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {labels.checkerDisclaimer}
                  </p>
                </div>
              );
            })()}

          {checkResult &&
            checkResult.found &&
            !checkResult.ambiguous &&
            checkResult.pair &&
            (() => {
              const pair = checkResult.pair;
              const statusBadge = getInteractionStatusBadge(
                pair.publicationStatus,
                locale
              );
              const pubSummary = summarizeInteractionPublicationStatus(
                [pair],
                locale
              );
              const isPublished = pair.publicationStatus === "published";
              const isQuarantined =
                pair.publicationStatus === "quarantined_collision";
              const isUnreviewed = !isPublished && !isQuarantined;
              const matchesFilter =
                statusFilter === "all" ||
                (statusFilter === "published"
                  ? isPublished
                  : statusFilter === "quarantined"
                    ? isQuarantined
                    : isUnreviewed);
              const drugDisplay = formatMatchedDrugDisplay(
                pair.drugName,
                displayMed
              );
              const formattedSource = pair.source
                ? formatCitationLabel(pair.source, pair.sourceUrl, locale)
                : null;
              const pharmacistSummaryText = formatSinglePairPharmacistQuestions(
                {
                  herb: checkResult.herb.name,
                  drug: drugDisplay.primary,
                  locale,
                  status: "found",
                  pair: {
                    severity: pair.severity,
                    description: pair.description,
                    mechanism: pair.mechanism,
                    source: pair.source,
                    sourceUrl: pair.sourceUrl,
                    publicationStatus: pair.publicationStatus,
                  },
                }
              );

              return (
                <div
                  role="status"
                  data-interaction-result-active="true"
                  className="space-y-4 rounded-xl border border-border bg-card p-4 text-left shadow-xs sm:p-5"
                >
                  {renderCheckedSummaryBar()}

                  {/* 1. Highest concern */}
                  <div>
                    <p className="eyebrow text-muted-foreground">
                      {labels.checkerFoundTitle}
                    </p>
                    <h3
                      ref={resultHeadingRef}
                      tabIndex={-1}
                      className="mt-1 rounded-sm font-serif text-lg font-medium text-foreground focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {checkResult.herb.name} + {drugDisplay.primary}
                      {drugDisplay.inputNote
                        ? ` (${drugDisplay.inputNote})`
                        : ""}
                    </h3>
                  </div>

                  <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border/70 bg-secondary/45 p-3 text-xs sm:grid-cols-3">
                    <div>
                      <dt className="font-medium text-muted-foreground">
                        {fr ? "Gravité potentielle" : "Potential severity"}
                      </dt>
                      <dd className="mt-1.5">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${SEVERITY_STYLES[pair.severity]}`}
                        >
                          {severityLabel[pair.severity]}
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-muted-foreground">
                        {labels.checkerEvidence}
                      </dt>
                      <dd className="mt-1.5 font-medium text-foreground">
                        {formatEvidenceLevel(pair.evidenceLevel, fr)}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-muted-foreground">
                        {fr ? "Statut éditorial" : "Editorial status"}
                      </dt>
                      <dd className="mt-1.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.toneClass}`}
                        >
                          {statusBadge.label}
                        </span>
                      </dd>
                    </div>
                  </dl>

                  {/* 2. Immediate safe next step + primary action */}
                  <div className="glass-callout rounded-xl p-3.5">
                    <p className="text-xs leading-relaxed text-foreground">
                      <span className="font-semibold">
                        {fr ? "Que faire : " : "What to do: "}
                      </span>
                      {fr
                        ? "Discutez de cette association avec votre pharmacien ou médecin avant tout changement ; n'interrompez jamais un médicament prescrit de votre propre initiative."
                        : "Discuss this combination with your pharmacist or prescriber before making changes; do not stop prescribed medication independently."}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <Link
                        href={pair.pairUrl}
                        className={buttonVariants({
                          className: "min-h-11",
                        })}
                      >
                        {labels.checkerViewPair}
                      </Link>
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11 gap-1.5"
                        onClick={() =>
                          void copyPharmacistText(pharmacistSummaryText)
                        }
                      >
                        {copiedQuestions ? (
                          <Check className="size-4" aria-hidden="true" />
                        ) : (
                          <Copy className="size-4" aria-hidden="true" />
                        )}
                        {fr
                          ? copiedQuestions
                            ? "Résumé copié"
                            : "Copier le résumé pharmacien"
                          : copiedQuestions
                            ? "Summary copied"
                            : "Copy pharmacist summary"}
                      </Button>
                    </div>
                    {renderPharmacistPreview(
                      pharmacistSummaryText,
                      fr
                        ? "Aperçu du résumé pour votre pharmacien"
                        : "Preview pharmacist summary"
                    )}
                  </div>

                  {/* 3. Unreviewed / status caveats & filter */}
                  <p className="rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                    {pubSummary.banner}
                  </p>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setStatusFilter("all")}
                      className={cn(
                        "min-h-11 rounded-full border px-3 py-1.5 font-medium transition-colors sm:min-h-9",
                        statusFilter === "all"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {fr ? "Toutes (1)" : "All (1)"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatusFilter("published")}
                      className={cn(
                        "min-h-11 rounded-full border px-3 py-1.5 font-medium transition-colors sm:min-h-9",
                        statusFilter === "published"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {fr
                        ? `Révisées par clinicien (${isPublished ? 1 : 0})`
                        : `Clinician-reviewed (${isPublished ? 1 : 0})`}
                    </button>
                    {isQuarantined && (
                      <button
                        type="button"
                        onClick={() => setStatusFilter("quarantined")}
                        className={cn(
                          "min-h-11 rounded-full border px-3 py-1.5 font-medium transition-colors sm:min-h-9",
                          statusFilter === "quarantined"
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {fr
                          ? "Conflits en quarantaine (1)"
                          : "Quarantined collision (1)"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setStatusFilter("unreviewed")}
                      className={cn(
                        "min-h-11 rounded-full border px-3 py-1.5 font-medium transition-colors sm:min-h-9",
                        statusFilter === "unreviewed"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {fr
                        ? `Héritées non révisées (${isUnreviewed ? 1 : 0})`
                        : `Unreviewed legacy (${isUnreviewed ? 1 : 0})`}
                    </button>
                  </div>

                  {/* 4. Pair details & collapsed technical sources/mechanism */}
                  {!matchesFilter ? (
                    <p className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                      {fr
                        ? "Aucune fiche ne correspond au filtre sélectionné."
                        : "No matches for the selected status filter."}
                    </p>
                  ) : (
                    <>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {pair.description}
                      </p>
                      {(pair.mechanism || formattedSource) && (
                        <details className="rounded-lg border border-border/80 bg-muted/20 px-3 py-2 text-xs">
                          <summary className="flex min-h-11 cursor-pointer items-center font-medium text-foreground sm:min-h-9">
                            {fr
                              ? "Mécanisme et source primaire"
                              : "Mechanism & primary source"}
                          </summary>
                          <div className="mt-2 space-y-2 pb-1">
                            {pair.mechanism && (
                              <p className="text-sm leading-relaxed text-muted-foreground">
                                <span className="font-medium text-foreground">
                                  {labels.checkerMechanism}:{" "}
                                </span>
                                {pair.mechanism}
                              </p>
                            )}
                            {formattedSource && (
                              <p className="break-words text-xs text-muted-foreground">
                                <span>
                                  {labels.checkerSource}:{" "}
                                  {pair.sourceUrl ? (
                                    <a
                                      href={pair.sourceUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="break-words text-primary hover:underline"
                                    >
                                      {formattedSource}
                                    </a>
                                  ) : (
                                    formattedSource
                                  )}
                                </span>
                              </p>
                            )}
                          </div>
                        </details>
                      )}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Link
                          href={`/herbs/${checkResult.herb.slug}`}
                          className={buttonVariants({
                            variant: "outline",
                            className: "min-h-11",
                          })}
                        >
                          {labels.checkerViewHerb}
                        </Link>
                        <Link
                          href={`/herbalist?q=${encodeURIComponent(
                            labels.checkerAskPrompt
                              .replace("{herb}", checkResult.herb.name)
                              .replace("{drug}", pair.drugName)
                          )}`}
                          rel="nofollow"
                          className={buttonVariants({
                            variant: "ghost",
                            className: "min-h-11",
                          })}
                        >
                          <MessageCircle
                            className="mr-1 size-4"
                            aria-hidden="true"
                          />
                          {labels.checkerAskHerbalist}
                        </Link>
                        <Link
                          href="/herb-drug-interactions#stack-checker"
                          className={buttonVariants({
                            variant: "outline",
                            className: "min-h-11",
                          })}
                        >
                          <Layers className="mr-1 size-4" aria-hidden="true" />
                          {fr
                            ? "Ouvrir le bilan multiple"
                            : "Open in Full Stack Checker"}
                        </Link>
                      </div>
                    </>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {labels.checkerDisclaimer}
                  </p>
                </div>
              );
            })()}

          {checkResult &&
            !checkResult.found &&
            checkResult.quarantined &&
            (() => {
              const qSlug =
                checkResult.quarantine?.slug || checkResult.herb?.slug;
              const contacts = checkResult.quarantine?.emergencyContacts ?? {
                usPoisonControl: "1-800-222-1222",
                canadaPoisonControl: "1-844-764-7669",
                emergency: "911",
              };
              return (
                <div
                  role="alert"
                  data-interaction-result-active="true"
                  className="space-y-3 rounded-xl border border-destructive/60 bg-destructive/10 p-4 text-left shadow-sm"
                >
                  {renderCheckedSummaryBar()}
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="mt-0.5 size-5 shrink-0 text-destructive"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3
                        ref={resultHeadingRef}
                        tabIndex={-1}
                        className="rounded-sm text-base font-semibold text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {fr
                          ? "Quarantaine toxicologique — ne pas consommer"
                          : "Toxicological quarantine — do not consume"}
                      </h3>
                      <p className="text-sm leading-relaxed text-foreground">
                        {checkResult.message ||
                          checkResult.quarantine?.reason ||
                          (fr
                            ? "Cette plante est placée en quarantaine toxicologique permanente et ne doit pas être consommée."
                            : "This botanical is permanently quarantined due to severe toxicity and must not be consumed.")}
                      </p>
                      {checkResult.quarantine?.parts && (
                        <p className="text-xs font-medium text-foreground">
                          {fr ? "Parties concernées : " : "Hazardous parts: "}
                          {checkResult.quarantine.parts}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="rounded-lg border border-destructive/30 bg-background/90 p-3 text-xs leading-relaxed text-foreground">
                    <p className="font-semibold text-destructive">
                      {fr
                        ? "Urgence ou ingestion accidentelle"
                        : "Emergency or accidental ingestion"}
                    </p>
                    <p className="mt-1 tabular-nums">
                      {fr
                        ? `Appelez le ${contacts.emergency} ou le centre antipoison : Canada ${contacts.canadaPoisonControl} · É.-U. ${contacts.usPoisonControl}.`
                        : `Call ${contacts.emergency} or Poison Control: US ${contacts.usPoisonControl} · Canada ${contacts.canadaPoisonControl}.`}
                    </p>
                  </div>
                  {qSlug && (
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/herbs/${qSlug}`}
                        className={buttonVariants({
                          variant: "destructive",
                          className:
                            "h-auto min-h-11 max-w-full shrink whitespace-normal py-2 text-left leading-snug",
                        })}
                      >
                        {fr
                          ? "Lire l'avis toxicologique"
                          : "Read toxicological safety notice"}
                      </Link>
                    </div>
                  )}
                </div>
              );
            })()}

          {checkResult &&
            !checkResult.found &&
            !checkResult.quarantined &&
            checkResult.withheld &&
            (() => {
              const withheldQuestions = formatSinglePairPharmacistQuestions({
                herb: displayHerb,
                drug: displayMed,
                locale,
                status: "withheld",
              });
              return (
                <div
                  role="alert"
                  data-interaction-result-active="true"
                  className="space-y-3 rounded-xl border border-red-300/80 bg-red-50/60 p-4 text-left shadow-sm dark:border-red-900 dark:bg-red-950/30"
                >
                  {renderCheckedSummaryBar()}
                  <h3
                    ref={resultHeadingRef}
                    tabIndex={-1}
                    className="rounded-sm text-base font-semibold text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {fr
                      ? "Fiche d'interaction retenue (citation retirée)"
                      : "Interaction record withheld (retracted citation)"}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {checkResult.message ||
                      (fr
                        ? "Une fiche correspondante est retenue en raison d'une citation retirée. Ne supposez pas que l'association est sans risque — consultez un pharmacien."
                        : "A matching interaction record is currently withheld due to a retracted citation and is under clinical review. Do not assume safety — consult a pharmacist or prescriber.")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      className="min-h-11 gap-1.5"
                      onClick={() => void copyPharmacistText(withheldQuestions)}
                    >
                      {copiedQuestions ? (
                        <Check className="size-4" aria-hidden="true" />
                      ) : (
                        <Copy className="size-4" aria-hidden="true" />
                      )}
                      {fr
                        ? copiedQuestions
                          ? "Questions copiées"
                          : "Copier les questions pour mon pharmacien"
                        : copiedQuestions
                          ? "Questions copied"
                          : "Copy questions for my pharmacist"}
                    </Button>
                  </div>
                  {renderPharmacistPreview(
                    withheldQuestions,
                    fr
                      ? "Aperçu des questions pour votre pharmacien"
                      : "Preview pharmacist questions"
                  )}
                  <div className="border-t border-border/70 pt-3">
                    <p className="text-xs font-medium text-muted-foreground">
                      {fr
                        ? "Option secondaire : assistant IA éducatif (distinct de la base)"
                        : "Secondary option: AI educational assistant (separate from database records)"}
                    </p>
                    <Link
                      href={`/herbalist?q=${encodeURIComponent(
                        labels.checkerAskPrompt
                          .replace("{herb}", displayHerb)
                          .replace("{drug}", displayMed)
                      )}`}
                      rel="nofollow"
                      className={buttonVariants({
                        variant: "outline",
                        className: "mt-2 min-h-11",
                      })}
                    >
                      <MessageCircle className="mr-1.5 size-4" />
                      {labels.checkerAskHerbalist}
                    </Link>
                  </div>
                </div>
              );
            })()}

          {checkResult &&
            !checkResult.found &&
            !checkResult.quarantined &&
            !checkResult.withheld &&
            (() => {
              const noRecordQuestions = formatSinglePairPharmacistQuestions({
                herb: displayHerb,
                drug: displayMed,
                locale,
                status: "no_record",
              });
              return (
                <div
                  role="status"
                  data-interaction-result-active="true"
                  className="space-y-3 rounded-xl border border-amber-300/80 bg-amber-50/50 p-4 text-left shadow-sm dark:border-amber-800/70 dark:bg-amber-950/20"
                >
                  {renderCheckedSummaryBar()}

                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-400"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3
                        ref={resultHeadingRef}
                        tabIndex={-1}
                        className="rounded-sm text-base font-semibold text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {fr
                          ? "L'absence de fiche ne signifie pas que c'est sécuritaire. Ceci n'est pas une validation clinique."
                          : "No record does not mean safe. This is not clinical clearance."}
                      </h3>
                      <p className="text-xs font-medium text-muted-foreground">
                        {labels.checkerNotFoundTitle}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {labels.checkerNotFoundBody
                      .replace("{herb}", displayHerb)
                      .replace("{drug}", displayMed)}
                  </p>

                  {/* Primary action: pharmacist handoff */}
                  <div className="rounded-lg border border-primary/25 bg-background/80 p-3">
                    <p className="text-xs font-medium text-foreground">
                      {fr
                        ? "Prochaine étape recommandée : préparez des questions précises pour votre pharmacien ou médecin."
                        : "Recommended next step: bring specific questions to your pharmacist or prescriber."}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        className="min-h-11 gap-1.5"
                        onClick={() =>
                          void copyPharmacistText(noRecordQuestions)
                        }
                      >
                        {copiedQuestions ? (
                          <Check className="size-4" aria-hidden="true" />
                        ) : (
                          <Copy className="size-4" aria-hidden="true" />
                        )}
                        {fr
                          ? copiedQuestions
                            ? "Questions copiées"
                            : "Copier les questions pour mon pharmacien"
                          : copiedQuestions
                            ? "Questions copied"
                            : "Copy questions for my pharmacist"}
                      </Button>
                    </div>
                    {renderPharmacistPreview(
                      noRecordQuestions,
                      fr
                        ? "Aperçu de la liste pour votre pharmacien"
                        : "Preview pharmacist question checklist"
                    )}
                  </div>

                  {/* Secondary action: AI clearly separated from structured DB evidence */}
                  <div className="border-t border-border/70 pt-3">
                    <p className="text-xs font-semibold text-foreground">
                      {fr
                        ? "Explication éducative IA facultative (distincte des fiches de la base)"
                        : "Optional AI educational explanation (separate from structured database evidence)"}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {labels.checkerAiNote}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <Link
                        href={`/herbalist?q=${encodeURIComponent(
                          labels.checkerAskPrompt
                            .replace("{herb}", displayHerb)
                            .replace("{drug}", displayMed)
                        )}`}
                        rel="nofollow"
                        className={buttonVariants({
                          variant: "outline",
                          className: "min-h-11",
                        })}
                      >
                        <MessageCircle
                          className="mr-1.5 size-4"
                          aria-hidden="true"
                        />
                        {labels.checkerAskHerbalist}
                      </Link>
                      <Link
                        href="/herb-drug-interactions#stack-checker"
                        className={buttonVariants({
                          variant: "outline",
                          className: "min-h-11",
                        })}
                      >
                        <Layers className="mr-1.5 size-4" aria-hidden="true" />
                        {fr
                          ? "Ouvrir le bilan multiple"
                          : "Open in Full Stack Checker"}
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })()}
        </form>

        <div className="mt-6 border-t border-border/60 pt-5">
          <p className="eyebrow mb-2.5">{labels.suggestionsTitle}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SUGGESTIONS.map((s, i) => (
              <button
                key={i}
                type="button"
                disabled={checking}
                onClick={() => {
                  const pickedHerb = fr ? s.herbFr : s.herb;
                  const pickedMed = fr ? s.medFr : s.med;
                  justSelected.current = pickedHerb;
                  latestHerbInputRef.current = pickedHerb;
                  closeHerbSuggestions();
                  setHerbInput(pickedHerb);
                  setMedInput(pickedMed);
                  void handleCheck(pickedHerb, pickedMed);
                }}
                className="glass-pill min-h-11 rounded-full px-3.5 py-2 text-left text-xs font-medium text-foreground disabled:opacity-50"
              >
                {labels[`suggestion${i + 1}` as keyof Labels] || s.query}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-4">
          <button
            type="button"
            onClick={() => router.push("/symptoms")}
            className="inline-flex min-h-11 items-center gap-1.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
            {labels.symptomsLink}
          </button>
          <p className="text-xs text-muted-foreground">
            <ShieldCheck
              className="mr-1 -mt-0.5 inline size-3.5 text-primary"
              aria-hidden="true"
            />
            {labels.trustLine}
          </p>
        </div>
      </div>
    </div>
  );
}
