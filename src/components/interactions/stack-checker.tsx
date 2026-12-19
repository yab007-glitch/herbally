"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useTranslations, useLocale } from "next-intl";
import {
  AlertOctagon,
  AlertTriangle,
  CalendarClock,
  Check,
  Copy,
  Download,
  Eye,
  FileJson,
  Info,
  Layers,
  Leaf,
  Link2,
  Pill,
  Plus,
  Printer,
  Sparkles,
  Sprout,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  matchMedicationSuggestions,
  type MedicationSuggestionMatch,
} from "@/lib/interactions/medication-suggestions";
import {
  readSessionStack,
  subscribeSessionStack,
} from "@/lib/garden/regimen-sync";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Input } from "@/components/ui/input";
import { PrintSafetyFooter } from "@/components/shared/print-safety-footer";
import { QrCodeSvg } from "@/components/shared/qr-code-svg";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import { getGarden } from "@/lib/garden/local-garden";
import {
  getInteractionStatusBadge,
  summarizeInteractionPublicationStatus,
} from "@/lib/interactions/evidence";
import {
  formatCitationLabel,
  formatMatchedDrugDisplay,
} from "@/lib/interactions/format-display";
import {
  buildStackShareUrl,
  decodeStackShareFragment,
} from "@/lib/interactions/stack-share-hash";
import { OPEN_DATA_DATASET_VERSION } from "@/lib/open-data/version";
import { recordCheckedDatasetVersion } from "@/lib/garden/dataset-update-nudge";
import { cn } from "@/lib/utils";
import type {
  StackAlert,
  StackConflictItem,
  StackHerbSummary,
  StackMatchItem,
  StackQuarantinedHerbItem,
  StackUnrecordedItem,
  StackWithheldItem,
} from "@/lib/interactions/stack";
import type { InteractionSeverity } from "@/lib/interactions/pairs";

const SeverityMatrix = dynamic(() =>
  import("@/components/interactions/severity-matrix").then(
    (m) => m.SeverityMatrix
  )
);

const STORAGE_KEY = "herbally-my-stack-v1";
const MAX_ITEMS = 10;

interface HerbSuggestion {
  id: string;
  slug: string;
  name: string;
  scientific_name: string;
  isDangerous?: boolean;
}

function parseQueryTerms(
  qs: URLSearchParams,
  keys: ReadonlyArray<string>
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const key of keys) {
    for (const raw of qs.getAll(key)) {
      for (const piece of raw.split(",")) {
        const clean = piece.trim();
        if (clean.length < 2) continue;
        const lower = clean.toLowerCase();
        if (seen.has(lower)) continue;
        seen.add(lower);
        out.push(clean);
        if (out.length >= MAX_ITEMS) return out;
      }
    }
  }
  return out;
}

interface StackApiResponse {
  checkedAt: string;
  locale: "en" | "fr";
  herbs: StackHerbSummary[];
  drugs: string[];
  summary: {
    totalCombinations: number;
    matchedCount: number;
    unrecordedCount: number;
    withheldCount?: number;
    quarantinedCount?: number;
    conflictCount?: number;
    hasConflicts?: boolean;
    highestSeverity: InteractionSeverity | null;
    unresolvedHerbs: string[];
  };
  matches: StackMatchItem[];
  conflicts?: StackConflictItem[];
  quarantinedHerbs?: StackQuarantinedHerbItem[];
  withheld?: StackWithheldItem[];
  unrecorded: StackUnrecordedItem[];
  stackAlerts: StackAlert[];
}

const SEVERITY_BADGE: Record<InteractionSeverity, string> = {
  contraindicated:
    "border-red-300 bg-red-100 text-red-950 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200",
  severe:
    "border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200",
  moderate:
    "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
  mild: "border-yellow-200 bg-yellow-50 text-yellow-900 dark:border-yellow-800 dark:bg-yellow-950/30 dark:text-yellow-200",
};

export function StackChecker() {
  const t = useTranslations("stackChecker");
  const locale = useLocale() === "fr" ? "fr" : "en";

  const [herbs, setHerbs] = useState<string[]>([]);
  const [drugs, setDrugs] = useState<string[]>([]);
  const [herbDraft, setHerbDraft] = useState("");
  const [drugDraft, setDrugDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<StackApiResponse | null>(null);
  const [showWalletCard, setShowWalletCard] = useState(false);
  const [showBriefPreview, setShowBriefPreview] = useState(false);
  const [briefPreviewText, setBriefPreviewText] = useState("");
  const [preparationContext, setPreparationContext] = useState<
    "mixed" | "culinary" | "standardized_extract" | "tincture" | "tea"
  >("mixed");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "quarantined" | "unreviewed"
  >("all");
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [herbSuggestions, setHerbSuggestions] = useState<HerbSuggestion[]>([]);
  const [herbFocused, setHerbFocused] = useState(false);
  const [activeHerbIndex, setActiveHerbIndex] = useState(-1);
  const [drugFocused, setDrugFocused] = useState(false);
  const [activeDrugIndex, setActiveDrugIndex] = useState(-1);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [gardenHerbNames, setGardenHerbNames] = useState<string[]>([]);
  const [hasAuthCookie, setHasAuthCookie] = useState(false);
  const [importingProfileMeds, setImportingProfileMeds] = useState(false);
  const [resultFocusNonce, setResultFocusNonce] = useState(0);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shareLinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const herbSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const herbSearchAbortRef = useRef<AbortController | null>(null);
  const herbSearchGenRef = useRef(0);
  const resultHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const hasHydratedRef = useRef(false);
  const requestGenRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const briefModuleRef = useRef<
    typeof import("@/lib/interactions/consultation-brief") | null
  >(null);
  const performStackCheckRef = useRef<
    ((nextHerbs: string[], nextDrugs: string[]) => Promise<void>) | null
  >(null);

  useEffect(() => {
    if (!result) return;
    let active = true;
    void import("@/lib/interactions/consultation-brief")
      .then((mod) => {
        if (active) briefModuleRef.current = mod;
      })
      .catch(() => {
        // Retry on explicit export click.
      });
    return () => {
      active = false;
    };
  }, [result]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (shareLinkTimerRef.current) clearTimeout(shareLinkTimerRef.current);
      if (herbSearchTimerRef.current) clearTimeout(herbSearchTimerRef.current);
      herbSearchAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (resultFocusNonce > 0) {
      resultHeadingRef.current?.focus();
    }
  }, [resultFocusNonce]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("herbally:interaction-result-change", {
        detail: { active: Boolean(result) },
      })
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent("herbally:interaction-result-change", {
          detail: { active: false },
        })
      );
    };
  }, [result]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        // Hydrate from zero-PII client-only `#s=v1:` URL fragment first (never
        // reaches server logs), then scrub the fragment immediately so shared
        // combinations do not remain in browser history or shoulder-surfable UI.
        const hashPayload = decodeStackShareFragment(window.location.hash);
        if (hashPayload) {
          if (window.localStorage.getItem(STORAGE_KEY) !== null) {
            window.localStorage.removeItem(STORAGE_KEY);
          }
          window.history.replaceState(
            null,
            "",
            `${window.location.pathname}${window.location.search}`
          );
          setHerbs(hashPayload.herbs);
          setDrugs(hashPayload.drugs);
          const isFrDoc =
            typeof document !== "undefined" &&
            document.documentElement.lang.startsWith("fr");
          setLiveAnnouncement(
            isFrDoc
              ? "Combinaison restaurée localement depuis le lien partagé."
              : "Herb and medication combination restored locally from shared link."
          );
          if (hashPayload.herbs.length > 0 && hashPayload.drugs.length > 0) {
            void performStackCheckRef.current?.(
              hashPayload.herbs,
              hashPayload.drugs
            );
          }
        } else {
          // Persist personal herb/medication stacks only for the browser session
          // (sessionStorage clears automatically when the session closes). Any
          // legacy localStorage entry from earlier releases is migrated once and
          // scrubbed so health-stack inputs do not linger on the shared origin.
          const sessionSaved = window.sessionStorage.getItem(STORAGE_KEY);
          const legacySaved = window.localStorage.getItem(STORAGE_KEY);
          if (legacySaved !== null) {
            window.localStorage.removeItem(STORAGE_KEY);
          }
          const saved = sessionSaved ?? legacySaved;
          if (saved) {
            if (!sessionSaved && legacySaved) {
              window.sessionStorage.setItem(STORAGE_KEY, legacySaved);
            }
            const parsed = JSON.parse(saved) as {
              herbs?: unknown;
              drugs?: unknown;
            };
            const initialHerbs = Array.isArray(parsed.herbs)
              ? parsed.herbs
                  .filter((x): x is string => typeof x === "string")
                  .slice(0, MAX_ITEMS)
              : [];
            const initialDrugs = Array.isArray(parsed.drugs)
              ? parsed.drugs
                  .filter((x): x is string => typeof x === "string")
                  .slice(0, MAX_ITEMS)
              : [];
            const qs = new URLSearchParams(window.location.search);
            const queryHerbs = parseQueryTerms(qs, ["herb", "herbs"]);
            const queryDrugs = parseQueryTerms(qs, ["drug", "drugs"]);

            const mergeTerms = (base: string[], extras: string[]) => {
              const seen = new Set(base.map((x) => x.toLowerCase()));
              const next = [...base];
              for (const item of extras) {
                if (next.length >= MAX_ITEMS) break;
                if (!seen.has(item.toLowerCase())) {
                  seen.add(item.toLowerCase());
                  next.push(item);
                }
              }
              return next;
            };

            const mergedHerbs = mergeTerms(initialHerbs, queryHerbs);
            const mergedDrugs = mergeTerms(initialDrugs, queryDrugs);
            if (mergedHerbs.length > 0) setHerbs(mergedHerbs);
            if (mergedDrugs.length > 0) setDrugs(mergedDrugs);
          } else {
            const qs = new URLSearchParams(window.location.search);
            const queryHerbs = parseQueryTerms(qs, ["herb", "herbs"]);
            const queryDrugs = parseQueryTerms(qs, ["drug", "drugs"]);
            if (queryHerbs.length > 0) setHerbs(queryHerbs);
            if (queryDrugs.length > 0) setDrugs(queryDrugs);
          }
        }
        setHasAuthCookie(
          /(?:^|;\s*)sb-[^;=]+-auth-token/.test(document.cookie)
        );
        const savedGarden = getGarden()
          .filter((g) => g && g.slug && g.name && !isDangerousHerb(g.slug))
          .map((g) => g.name);
        if (savedGarden.length > 0) {
          setGardenHerbNames(savedGarden.slice(0, MAX_ITEMS));
        }
      } catch {
        // Ignore corrupt or blocked storage
      } finally {
        hasHydratedRef.current = true;
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    return subscribeSessionStack(() => {
      const next = readSessionStack();
      if (next.herbs.length === 0 && next.drugs.length === 0) return;
      if (next.herbs.length > 0) setHerbs(next.herbs.slice(0, MAX_ITEMS));
      if (next.drugs.length > 0) setDrugs(next.drugs.slice(0, MAX_ITEMS));
      invalidateResult();
    });
  }, []);

  useEffect(() => {
    if (!herbFocused || herbs.length >= MAX_ITEMS) return;
    const q = herbDraft.trim();
    if (q.length < 2) {
      return;
    }
    const gen = ++herbSearchGenRef.current;
    if (herbSearchTimerRef.current) clearTimeout(herbSearchTimerRef.current);
    herbSearchAbortRef.current?.abort();
    const controller = new AbortController();
    herbSearchAbortRef.current = controller;

    herbSearchTimerRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/herbs/search?q=${encodeURIComponent(q)}&limit=6&locale=${locale}`,
          { signal: controller.signal }
        );
        if (!res.ok || gen !== herbSearchGenRef.current) return;
        const rows = (await res.json()) as unknown;
        if (!Array.isArray(rows) || gen !== herbSearchGenRef.current) return;
        const existingLower = new Set(herbs.map((h) => h.toLowerCase()));
        const filtered = rows
          .filter(
            (r): r is HerbSuggestion =>
              Boolean(r) &&
              typeof r === "object" &&
              typeof (r as HerbSuggestion).name === "string" &&
              typeof (r as HerbSuggestion).slug === "string" &&
              !existingLower.has((r as HerbSuggestion).name.toLowerCase())
          )
          .slice(0, 6);
        setHerbSuggestions(filtered);
        setActiveHerbIndex(-1);
      } catch {
        // Ignore aborted or failed autocomplete lookups
      }
    }, 200);

    return () => {
      if (herbSearchTimerRef.current) {
        clearTimeout(herbSearchTimerRef.current);
        herbSearchTimerRef.current = null;
      }
      controller.abort();
    };
  }, [herbDraft, herbFocused, herbs, locale]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    try {
      const payload = JSON.stringify({ herbs, drugs });
      if (herbs.length === 0 && drugs.length === 0) {
        window.sessionStorage.removeItem(STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(STORAGE_KEY, payload);
      }
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage quota / private-browsing errors
    }
  }, [herbs, drugs]);

  function invalidateResult() {
    requestGenRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setLoading(false);
    setResult(null);
    setShowWalletCard(false);
    setShowBriefPreview(false);
    setCopiedBrief(false);
    setCopiedShareLink(false);
    setStatusFilter("all");
    setError(null);
  }

  function addTerm(
    draft: string,
    list: string[],
    setList: (next: string[]) => void,
    clearDraft: () => void,
    category?: "herb" | "drug"
  ) {
    const clean = (draft ?? "").trim();
    if (clean.length < 2 || list.length >= MAX_ITEMS) return;
    if (list.some((x) => (x ?? "").toLowerCase() === clean.toLowerCase())) {
      clearDraft();
      return;
    }
    const nextList = [...list, clean];
    setList(nextList);
    clearDraft();
    invalidateResult();
    if (category) {
      setLiveAnnouncement(
        locale === "fr"
          ? `${clean} ajouté (${nextList.length} sur ${MAX_ITEMS}).`
          : `Added ${clean} (${nextList.length} of ${MAX_ITEMS}).`
      );
    }
  }

  function loadSample() {
    if (locale === "fr") {
      setHerbs(["Millepertuis", "Ail", "Ginkgo"]);
      setDrugs(["warfarine", "sertraline"]);
    } else {
      setHerbs(["St. John's Wort", "Garlic", "Ginkgo"]);
      setDrugs(["warfarin", "sertraline"]);
    }
    setHerbDraft("");
    setDrugDraft("");
    invalidateResult();
  }

  function clearAll() {
    setHerbs([]);
    setDrugs([]);
    setHerbDraft("");
    setDrugDraft("");
    invalidateResult();
    setLiveAnnouncement(
      locale === "fr"
        ? "Toutes les plantes et tous les médicaments ont été retirés."
        : "All selected herbs and medications cleared."
    );
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage cleanup errors
    }
  }

  async function runCheck() {
    // Commit pending typed text automatically if the user didn't click "+ Add"
    const pendingHerb = herbDraft.trim();
    const pendingDrug = drugDraft.trim();
    const nextHerbs =
      pendingHerb.length >= 2 &&
      herbs.length < MAX_ITEMS &&
      !herbs.some((x) => (x ?? "").toLowerCase() === pendingHerb.toLowerCase())
        ? [...herbs, pendingHerb]
        : herbs;
    const nextDrugs =
      pendingDrug.length >= 2 &&
      drugs.length < MAX_ITEMS &&
      !drugs.some((x) => (x ?? "").toLowerCase() === pendingDrug.toLowerCase())
        ? [...drugs, pendingDrug]
        : drugs;

    if (nextHerbs !== herbs) {
      setHerbs(nextHerbs);
      setHerbDraft("");
    }
    if (nextDrugs !== drugs) {
      setDrugs(nextDrugs);
      setDrugDraft("");
    }

    if (nextHerbs.length === 0 || nextDrugs.length === 0) {
      invalidateResult();
      setError(t("needBothError"));
      return;
    }

    await performStackCheck(nextHerbs, nextDrugs);
  }

  async function performStackCheck(nextHerbs: string[], nextDrugs: string[]) {
    if (nextHerbs.length === 0 || nextDrugs.length === 0) return;

    const gen = ++requestGenRef.current;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setResult(null);
    setShowWalletCard(false);
    setShowBriefPreview(false);
    setStatusFilter("all");
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/interactions/check-stack", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-locale": locale },
        body: JSON.stringify({ herbs: nextHerbs, drugs: nextDrugs, locale }),
        signal: controller.signal,
      });
      if (gen !== requestGenRef.current) return;
      const data = (await res.json()) as StackApiResponse & { error?: string };
      if (gen !== requestGenRef.current) return;
      if (!res.ok) {
        setError(data.error || t("errorGeneric"));
        return;
      }
      setResult(data);
      recordCheckedDatasetVersion(OPEN_DATA_DATASET_VERSION);
      setResultFocusNonce((n) => n + 1);
    } catch {
      if (gen !== requestGenRef.current) return;
      setError(t("errorGeneric"));
    } finally {
      if (gen === requestGenRef.current) {
        setLoading(false);
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
      }
    }
  }

  useEffect(() => {
    performStackCheckRef.current = performStackCheck;
  });

  function severityText(sev: InteractionSeverity): string {
    return t(`severity.${sev}`);
  }

  const prepLabelMap = {
    mixed: locale === "fr" ? "Mixte / non précisé" : "Mixed / unsure",
    culinary:
      locale === "fr"
        ? "Alimentaire / épice culinaire"
        : "Culinary / food-level spice",
    standardized_extract:
      locale === "fr"
        ? "Extrait standardisé / gélule"
        : "Standardized extract / capsule",
    tincture:
      locale === "fr"
        ? "Teinture / extrait concentré"
        : "Tincture / concentrated liquid",
    tea: locale === "fr" ? "Tisane / infusion" : "Herbal tea / infusion",
  } as const;

  const filteredDrugSuggestions =
    drugDraft.trim().length >= 2 && drugs.length < MAX_ITEMS
      ? matchMedicationSuggestions(drugDraft, locale === "fr", {
          exclude: drugs,
          limit: 6,
        })
      : [];
  const showDrugSuggestions = drugFocused && filteredDrugSuggestions.length > 0;
  const showHerbSuggestions =
    herbFocused && herbSuggestions.length > 0 && herbDraft.trim().length >= 2;
  const activeHerbOptionId =
    showHerbSuggestions && activeHerbIndex >= 0
      ? `stack-herb-option-${activeHerbIndex}`
      : undefined;

  function closeHerbSuggestions() {
    herbSearchGenRef.current += 1;
    if (herbSearchTimerRef.current) {
      clearTimeout(herbSearchTimerRef.current);
      herbSearchTimerRef.current = null;
    }
    herbSearchAbortRef.current?.abort();
    herbSearchAbortRef.current = null;
    setHerbSuggestions([]);
    setActiveHerbIndex(-1);
    setHerbFocused(false);
  }

  function selectHerbSuggestion(entry: HerbSuggestion) {
    addTerm(entry.name, herbs, setHerbs, () => setHerbDraft(""), "herb");
    closeHerbSuggestions();
  }

  function selectDrugSuggestion(entry: MedicationSuggestionMatch) {
    addTerm(entry.label, drugs, setDrugs, () => setDrugDraft(""), "drug");
    setDrugFocused(false);
    setActiveDrugIndex(-1);
  }

  async function loadBriefModule() {
    if (briefModuleRef.current) return briefModuleRef.current;
    const mod = await import("@/lib/interactions/consultation-brief");
    briefModuleRef.current = mod;
    return mod;
  }

  const shareLinks = buildStackShareUrl({
    herbs,
    drugs,
    locale: locale === "fr" ? "fr" : "en",
  });

  async function getFormattedBrief(): Promise<string> {
    if (!result) return "";
    const { formatConsultationBriefText } = await loadBriefModule();
    const text = formatConsultationBriefText(
      {
        ...result,
        datasetVersion: OPEN_DATA_DATASET_VERSION,
        clinicianSignedCount: 0,
        verificationUrl: shareLinks.qrUrl,
        preparationContextLabel: prepLabelMap[preparationContext],
      },
      locale
    );
    setBriefPreviewText(text);
    return text;
  }

  async function copyPharmacistSummary() {
    if (!result) return;
    setCopiedBrief(false);
    let text = "";
    if (briefModuleRef.current) {
      text = briefModuleRef.current.formatConsultationBriefText(
        {
          ...result,
          datasetVersion: OPEN_DATA_DATASET_VERSION,
          clinicianSignedCount: 0,
          verificationUrl: shareLinks.qrUrl,
          preparationContextLabel: prepLabelMap[preparationContext],
        },
        locale
      );
      setBriefPreviewText(text);
    } else {
      text = await getFormattedBrief();
    }
    if (!text) return;
    if (
      typeof navigator === "undefined" ||
      typeof navigator.clipboard?.writeText !== "function"
    ) {
      setShowBriefPreview(true);
      setLiveAnnouncement(
        locale === "fr"
          ? "Impossible de copier automatiquement ; ouvrez l'aperçu ou téléchargez le résumé."
          : "Could not copy automatically; open the preview or download instead."
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBrief(true);
      setLiveAnnouncement(
        locale === "fr"
          ? "Résumé pharmacien copié dans le presse-papiers."
          : "Pharmacist summary copied to clipboard."
      );
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedBrief(false), 2500);
    } catch {
      setCopiedBrief(false);
      setShowBriefPreview(true);
      setLiveAnnouncement(
        locale === "fr"
          ? "Impossible de copier automatiquement ; ouvrez l'aperçu ou téléchargez le résumé."
          : "Could not copy automatically; open the preview or download instead."
      );
    }
  }

  async function copyPharmacistShareLink() {
    if (shareLinks.isEmpty) return;
    setCopiedShareLink(false);
    if (
      typeof navigator === "undefined" ||
      typeof navigator.clipboard?.writeText !== "function"
    ) {
      toast.error(
        locale === "fr"
          ? "Presse-papiers indisponible dans ce navigateur."
          : "Clipboard unavailable in this browser."
      );
      setLiveAnnouncement(
        locale === "fr"
          ? "Impossible de copier le lien dans le presse-papiers."
          : "Could not copy link to clipboard."
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(shareLinks.url);
      setCopiedShareLink(true);
      setLiveAnnouncement(
        locale === "fr"
          ? "Lien pharmacien sans données serveur (#s=) copié."
          : "Zero-server client-only pharmacist link (#s=) copied."
      );
      if (shareLinkTimerRef.current) clearTimeout(shareLinkTimerRef.current);
      shareLinkTimerRef.current = setTimeout(
        () => setCopiedShareLink(false),
        2500
      );
    } catch {
      setCopiedShareLink(false);
      toast.error(
        locale === "fr"
          ? "Échec de la copie du lien pharmacien."
          : "Failed to copy pharmacist link."
      );
      setLiveAnnouncement(
        locale === "fr"
          ? "Impossible de copier le lien dans le presse-papiers."
          : "Could not copy link to clipboard."
      );
    }
  }

  const quickHerbs =
    locale === "fr"
      ? ["Millepertuis", "Curcuma", "Ginkgo"]
      : ["St. John's Wort", "Turmeric", "Ginkgo"];
  const quickDrugs =
    locale === "fr"
      ? ["Warfarine", "Rivaroxaban", "Sertraline"]
      : ["Warfarin", "Rivaroxaban", "Sertraline"];

  return (
    <section
      id="stack-checker"
      className="print-sheet herbarium-card scroll-mt-24 p-5 sm:p-6"
    >
      <div className="no-print flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="eyebrow inline-flex items-center gap-1.5 text-primary">
            <Layers className="size-4" aria-hidden="true" />
            <span>{t("eyebrow")}</span>
          </div>
          <h2 className="mt-1.5 font-serif text-xl font-medium text-foreground sm:text-2xl">
            {t("title")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={loadSample}
          >
            <Sparkles className="mr-1.5 size-3.5" />
            {t("loadSample")}
          </Button>
          {(herbs.length > 0 || drugs.length > 0 || result) && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-11"
              onClick={clearAll}
            >
              <Trash2 className="mr-1.5 size-3.5" />
              {t("clearAll")}
            </Button>
          )}
        </div>
      </div>

      {/* Print-only clinical visit header */}
      <div className="print-only mb-4 flex items-start justify-between gap-4 border-b border-border pb-3">
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold text-foreground">
            {t("printSheetTitle")}
          </p>
          <p className="text-xs text-muted-foreground">
            {result ? (
              <>
                {t("printGeneratedLabel")}{" "}
                {new Date(result.checkedAt).toLocaleString(
                  locale === "fr" ? "fr-CA" : "en-CA"
                )}
                {" — "}
              </>
            ) : null}
            herbally.app · v{OPEN_DATA_DATASET_VERSION} ·{" "}
            {locale === "fr"
              ? "0/655 paires validées par clinicien"
              : "0/655 clinician-signed"}
          </p>
          {result && !shareLinks.isEmpty && (
            <p className="mt-1 break-all font-mono text-[10px] text-muted-foreground">
              {shareLinks.qrUrl}
              {shareLinks.truncatedForQr
                ? locale === "fr"
                  ? " (raccourci pour lisibilité QR)"
                  : " (trimmed for QR readability)"
                : ""}
            </p>
          )}
        </div>
        {result && !shareLinks.isEmpty && (
          <div className="flex shrink-0 flex-col items-end gap-1">
            <QrCodeSvg
              value={shareLinks.qrUrl}
              size={76}
              ariaLabel={
                locale === "fr"
                  ? "Code QR hors ligne vers ce bilan HerbAlly"
                  : "Offline QR code to reopen this HerbAlly screening"
              }
            />
            <span className="text-[9px] text-muted-foreground">
              {locale === "fr"
                ? "QR local (#fragment)"
                : "Offline QR (#fragment)"}
            </span>
          </div>
        )}
      </div>

      {/* Keyboard help & explicit selection limits (R2-09, R2-10) */}
      <p
        id="stack-keyboard-help"
        className="no-print mt-4 text-xs text-muted-foreground"
      >
        {locale === "fr"
          ? `Jusqu'à ${MAX_ITEMS} plantes et ${MAX_ITEMS} médicaments par bilan. Appuyez sur Entrée pour ajouter un élément, puis sur Tab et Entrée sur × pour le retirer.`
          : `Up to ${MAX_ITEMS} herbs and ${MAX_ITEMS} medications per screening. Press Enter to add an item, or Tab and Enter on × to remove a chip.`}
      </p>
      <span role="status" aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </span>

      {/* Inputs */}
      <div className="no-print mt-3 grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Herbs column */}
        <div className="rounded-xl border border-border/80 bg-secondary/35 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="stack-herb-input"
              className="text-sm font-medium text-foreground"
            >
              {t("herbsHeading")} ({herbs.length}/{MAX_ITEMS})
            </label>
            {gardenHerbNames.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const seen = new Set(herbs.map((h) => h.toLowerCase()));
                  const next = [...herbs];
                  for (const gName of gardenHerbNames) {
                    if (next.length >= MAX_ITEMS) break;
                    if (!seen.has(gName.toLowerCase())) {
                      seen.add(gName.toLowerCase());
                      next.push(gName);
                    }
                  }
                  setHerbs(next);
                  invalidateResult();
                  setLiveAnnouncement(
                    locale === "fr"
                      ? "Plantes de Mon Jardin importées."
                      : "Imported herbs from My Garden."
                  );
                }}
                className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-primary hover:bg-primary/10 sm:min-h-9"
              >
                <Sprout className="size-3.5" aria-hidden="true" />
                <span>
                  {locale === "fr"
                    ? `Importer Mon Jardin (${gardenHerbNames.length})`
                    : `Import My Garden (${gardenHerbNames.length})`}
                </span>
              </button>
            )}
          </div>
          <div className="mt-2 flex gap-2">
            <div className="relative flex-1">
              <Input
                id="stack-herb-input"
                className="h-11"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={showHerbSuggestions}
                aria-controls={
                  showHerbSuggestions ? "stack-herb-listbox" : undefined
                }
                aria-activedescendant={activeHerbOptionId}
                aria-describedby="stack-keyboard-help"
                value={herbDraft}
                onFocus={() => setHerbFocused(true)}
                onBlur={() => {
                  setHerbFocused(false);
                  setActiveHerbIndex(-1);
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  setHerbDraft(val);
                  setHerbFocused(true);
                  setActiveHerbIndex(-1);
                  if (val.trim().length < 2) {
                    setHerbSuggestions([]);
                  }
                  invalidateResult();
                }}
                placeholder={t("herbPlaceholder")}
                onKeyDown={(e) => {
                  if (showHerbSuggestions) {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setActiveHerbIndex((prev) =>
                        prev + 1 < herbSuggestions.length ? prev + 1 : 0
                      );
                      return;
                    }
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setActiveHerbIndex((prev) =>
                        prev > 0 ? prev - 1 : herbSuggestions.length - 1
                      );
                      return;
                    }
                    if (e.key === "Escape") {
                      e.preventDefault();
                      closeHerbSuggestions();
                      return;
                    }
                    if (
                      e.key === "Enter" &&
                      activeHerbIndex >= 0 &&
                      herbSuggestions[activeHerbIndex]
                    ) {
                      e.preventDefault();
                      selectHerbSuggestion(herbSuggestions[activeHerbIndex]);
                      return;
                    }
                  }
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTerm(
                      herbDraft,
                      herbs,
                      setHerbs,
                      () => setHerbDraft(""),
                      "herb"
                    );
                    closeHerbSuggestions();
                  }
                }}
              />
              {showHerbSuggestions && (
                <ul
                  id="stack-herb-listbox"
                  role="listbox"
                  aria-label={
                    locale === "fr"
                      ? "Suggestions de plantes"
                      : "Herb suggestions"
                  }
                  className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
                >
                  {herbSuggestions.map((entry, idx) => {
                    const active = idx === activeHerbIndex;
                    return (
                      <li
                        key={entry.slug}
                        id={`stack-herb-option-${idx}`}
                        role="option"
                        aria-selected={active}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          selectHerbSuggestion(entry);
                        }}
                        className={cn(
                          "flex cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs transition-colors",
                          active
                            ? "bg-accent font-medium text-accent-foreground"
                            : "hover:bg-accent/70"
                        )}
                      >
                        <span className="min-w-0 truncate">
                          <span className="font-medium text-foreground">
                            {entry.name}
                          </span>
                          {entry.scientific_name && (
                            <span className="ml-1.5 italic text-muted-foreground">
                              {entry.scientific_name}
                            </span>
                          )}
                        </span>
                        {entry.isDangerous && (
                          <span className="shrink-0 rounded bg-destructive/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-destructive">
                            {locale === "fr" ? "Toxique" : "Toxic"}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <Button
              type="button"
              variant="secondary"
              className="h-11 min-w-11"
              onClick={() => {
                addTerm(
                  herbDraft,
                  herbs,
                  setHerbs,
                  () => setHerbDraft(""),
                  "herb"
                );
                closeHerbSuggestions();
              }}
              disabled={
                herbDraft.trim().length < 2 || herbs.length >= MAX_ITEMS
              }
              aria-label={t("addHerb")}
            >
              <Plus className="size-4" />
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {herbs.length === 0 ? (
              <div className="space-y-1.5">
                <span className="block text-xs text-muted-foreground">
                  {t("noHerbsYet")}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {quickHerbs.map((qh) => (
                    <button
                      key={qh}
                      type="button"
                      onClick={() =>
                        addTerm(qh, herbs, setHerbs, () => setHerbDraft(""))
                      }
                      className="inline-flex min-h-11 items-center gap-1 rounded-full border border-primary/30 bg-card px-3 py-2 text-xs font-medium text-foreground shadow-2xs transition-colors hover:border-primary hover:bg-primary/10 hover:text-primary"
                    >
                      <Plus
                        className="size-3 text-primary"
                        aria-hidden="true"
                      />
                      {qh}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              herbs.map((h) => (
                <span
                  key={h}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-primary/35 bg-primary/5 pl-2.5 pr-1 py-1 text-xs font-medium text-foreground"
                >
                  <Leaf
                    className="size-3 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-primary">
                    {locale === "fr" ? "Plante" : "Herb"}
                  </span>
                  <span>{h}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setHerbs(herbs.filter((x) => x !== h));
                      invalidateResult();
                      setLiveAnnouncement(
                        locale === "fr" ? `${h} retiré.` : `Removed ${h}.`
                      );
                    }}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                    aria-label={`${t("remove")} ${h}`}
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        {/* Medications column */}
        <div className="rounded-xl border border-border/80 bg-secondary/35 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="stack-drug-input"
              className="text-sm font-medium text-foreground"
            >
              {t("drugsHeading")} ({drugs.length}/{MAX_ITEMS})
            </label>
            {hasAuthCookie && (
              <button
                type="button"
                disabled={importingProfileMeds}
                onClick={async () => {
                  if (importingProfileMeds) return;
                  setImportingProfileMeds(true);
                  try {
                    const { getUserMedications } =
                      await import("@/lib/actions/profile");
                    const res = await getUserMedications();
                    if (!res.success || !res.data || res.data.length === 0) {
                      toast.info(
                        locale === "fr"
                          ? "Aucun médicament enregistré dans votre profil."
                          : "No saved medications found in your profile."
                      );
                      return;
                    }
                    const seen = new Set(drugs.map((d) => d.toLowerCase()));
                    const next = [...drugs];
                    let added = 0;
                    for (const row of res.data) {
                      if (next.length >= MAX_ITEMS) break;
                      const clean = row.drug_name.trim();
                      if (clean && !seen.has(clean.toLowerCase())) {
                        seen.add(clean.toLowerCase());
                        next.push(clean);
                        added += 1;
                      }
                    }
                    if (added > 0) {
                      setDrugs(next);
                      invalidateResult();
                      toast.success(
                        locale === "fr"
                          ? `${added} médicament(s) importé(s) de votre profil`
                          : `Imported ${added} medication(s) from your profile`
                      );
                    }
                  } catch {
                    toast.error(
                      locale === "fr"
                        ? "Impossible d'importer vos médicaments du profil."
                        : "Could not import medications from your profile."
                    );
                  } finally {
                    setImportingProfileMeds(false);
                  }
                }}
                className="inline-flex min-h-9 items-center gap-1 rounded-full border border-primary/30 bg-card px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10 disabled:opacity-60"
              >
                <UserCheck className="size-3.5" aria-hidden="true" />
                <span>
                  {importingProfileMeds
                    ? locale === "fr"
                      ? "Importation..."
                      : "Importing..."
                    : locale === "fr"
                      ? "Importer de mon profil"
                      : "Import from Profile"}
                </span>
              </button>
            )}
          </div>
          <div className="mt-2 flex gap-2">
            <div className="relative flex-1">
              <Input
                id="stack-drug-input"
                className="h-11"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={showDrugSuggestions}
                aria-controls="stack-drug-listbox"
                aria-activedescendant={
                  showDrugSuggestions && activeDrugIndex >= 0
                    ? `stack-drug-option-${activeDrugIndex}`
                    : undefined
                }
                aria-describedby="stack-keyboard-help"
                value={drugDraft}
                onFocus={() => setDrugFocused(true)}
                onBlur={() => {
                  setDrugFocused(false);
                  setActiveDrugIndex(-1);
                }}
                onChange={(e) => {
                  setDrugDraft(e.target.value);
                  setDrugFocused(true);
                  setActiveDrugIndex(-1);
                  invalidateResult();
                }}
                placeholder={t("drugPlaceholder")}
                onKeyDown={(e) => {
                  if (showDrugSuggestions) {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setActiveDrugIndex((prev) =>
                        prev + 1 < filteredDrugSuggestions.length ? prev + 1 : 0
                      );
                      return;
                    }
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setActiveDrugIndex((prev) =>
                        prev > 0 ? prev - 1 : filteredDrugSuggestions.length - 1
                      );
                      return;
                    }
                    if (e.key === "Escape") {
                      e.preventDefault();
                      setDrugFocused(false);
                      setActiveDrugIndex(-1);
                      return;
                    }
                    if (
                      e.key === "Enter" &&
                      activeDrugIndex >= 0 &&
                      filteredDrugSuggestions[activeDrugIndex]
                    ) {
                      e.preventDefault();
                      selectDrugSuggestion(
                        filteredDrugSuggestions[activeDrugIndex]
                      );
                      return;
                    }
                  }
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTerm(
                      drugDraft,
                      drugs,
                      setDrugs,
                      () => setDrugDraft(""),
                      "drug"
                    );
                  }
                }}
              />
              {showDrugSuggestions && (
                <ul
                  id="stack-drug-listbox"
                  role="listbox"
                  aria-label={
                    locale === "fr"
                      ? "Suggestions de médicaments"
                      : "Medication suggestions"
                  }
                  className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
                >
                  {filteredDrugSuggestions.map((entry, idx) => {
                    const active = idx === activeDrugIndex;
                    return (
                      <li
                        key={entry.canonicalEn}
                        id={`stack-drug-option-${idx}`}
                        role="option"
                        aria-selected={active}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          selectDrugSuggestion(entry);
                        }}
                        className={cn(
                          "flex cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs transition-colors",
                          active
                            ? "bg-accent font-medium text-accent-foreground"
                            : "hover:bg-accent/70"
                        )}
                      >
                        <span className="font-medium text-foreground">
                          {entry.label}
                        </span>
                        {entry.matchedAlias && (
                          <span className="text-[11px] text-muted-foreground">
                            {entry.matchedAlias}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <Button
              type="button"
              variant="secondary"
              className="h-11 min-w-11"
              onClick={() =>
                addTerm(
                  drugDraft,
                  drugs,
                  setDrugs,
                  () => setDrugDraft(""),
                  "drug"
                )
              }
              disabled={
                drugDraft.trim().length < 2 || drugs.length >= MAX_ITEMS
              }
              aria-label={t("addDrug")}
            >
              <Plus className="size-4" />
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {drugs.length === 0 ? (
              <div className="space-y-1.5">
                <span className="block text-xs text-muted-foreground">
                  {t("noDrugsYet")}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {quickDrugs.map((qd) => (
                    <button
                      key={qd}
                      type="button"
                      onClick={() =>
                        addTerm(qd, drugs, setDrugs, () => setDrugDraft(""))
                      }
                      className="inline-flex min-h-11 items-center gap-1 rounded-full border border-sky-600/30 bg-card px-3 py-2 text-xs font-medium text-foreground shadow-2xs transition-colors hover:border-sky-600 hover:bg-sky-500/10 dark:border-sky-400/35"
                    >
                      <Plus
                        className="size-3 text-sky-700 dark:text-sky-400"
                        aria-hidden="true"
                      />
                      {qd}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              drugs.map((d) => (
                <span
                  key={d}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-sky-600/35 bg-sky-500/5 pl-2.5 pr-1 py-1 text-xs font-medium text-foreground dark:border-sky-400/35"
                >
                  <Pill
                    className="size-3 shrink-0 text-sky-700 dark:text-sky-400"
                    aria-hidden="true"
                  />
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-sky-800 dark:text-sky-300">
                    {locale === "fr" ? "Méd." : "Med"}
                  </span>
                  <span>{d}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDrugs(drugs.filter((x) => x !== d));
                      invalidateResult();
                      setLiveAnnouncement(
                        locale === "fr" ? `${d} retiré.` : `Removed ${d}.`
                      );
                    }}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                    aria-label={`${t("remove")} ${d}`}
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Preparation & formulation context (included in consultation brief handoff) */}
      <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 px-4 py-2.5 text-xs">
        <label
          htmlFor="stack-prep-context"
          className="font-medium text-foreground"
        >
          {locale === "fr"
            ? "Forme / préparation des suppléments (inclus dans le résumé clinique) :"
            : "Supplement preparation context (included in consultation brief):"}
        </label>
        <select
          id="stack-prep-context"
          value={preparationContext}
          onChange={(e) =>
            setPreparationContext(
              e.target.value as
                | "mixed"
                | "culinary"
                | "standardized_extract"
                | "tincture"
                | "tea"
            )
          }
          className="min-h-11 rounded-md border border-input bg-background px-2.5 py-1 text-xs text-foreground"
        >
          {(
            [
              "mixed",
              "culinary",
              "standardized_extract",
              "tincture",
              "tea",
            ] as const
          ).map((key) => (
            <option key={key} value={key}>
              {prepLabelMap[key]}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p
          role="alert"
          className="no-print mt-4 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      <div className="no-print mt-5 flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          className="min-h-11"
          onClick={runCheck}
          disabled={loading}
        >
          {loading ? t("checkingButton") : t("checkButton")}
        </Button>
      </div>

      {loading && !result && (
        <div
          role="status"
          aria-busy="true"
          aria-label={t("checkingButton")}
          className="no-print mt-5 space-y-3 rounded-xl border border-border/70 bg-muted/20 p-4"
        >
          <p className="text-xs font-medium text-muted-foreground">
            {t("checkingButton")}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="h-14 animate-pulse rounded-lg bg-muted" />
            <div className="h-14 animate-pulse rounded-lg bg-muted" />
            <div className="h-14 animate-pulse rounded-lg bg-muted" />
          </div>
          <div className="h-20 animate-pulse rounded-lg bg-muted" />
        </div>
      )}

      {/* Results — ordered: highest concern -> immediate safe next step -> unreviewed/no-record caveats -> individual pairs -> sources/details */}
      {result && (
        <div
          aria-live="polite"
          data-interaction-result-active="true"
          className="mt-6 space-y-5 border-t border-border pt-6"
        >
          {/* 1. Highest concern heading & summary */}
          <div className="space-y-3">
            <h3
              ref={resultHeadingRef}
              tabIndex={-1}
              className="rounded-sm text-lg font-semibold text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {(result.quarantinedHerbs?.length ?? 0) > 0
                ? locale === "fr"
                  ? "Préoccupation principale : Plante toxique en quarantaine dans la liste — ne pas consommer"
                  : "Highest concern: Quarantined toxic botanical in stack — do not consume"
                : result.summary.highestSeverity
                  ? locale === "fr"
                    ? `Préoccupation principale : ${severityText(result.summary.highestSeverity)} — vérifiez avant d'associer`
                    : `Highest concern: ${severityText(result.summary.highestSeverity)} — confirm before combining`
                  : (result.conflicts?.length ?? 0) > 0 ||
                      (result.withheld?.length ?? 0) > 0
                    ? locale === "fr"
                      ? "Préoccupation principale : Fiches conflictuelles ou retenues — vérifiez auprès d'un pharmacien"
                      : "Highest concern: Conflicting or withheld records — verify with a pharmacist"
                    : locale === "fr"
                      ? "L'absence de fiche ne signifie pas que c'est sécuritaire. Ceci n'est pas une validation clinique."
                      : "No record does not mean safe. This is not clinical clearance."}
            </h3>

            {/* Summary header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex items-start gap-3">
                {(result.quarantinedHerbs?.length ?? 0) > 0 ||
                result.summary.highestSeverity ||
                (result.conflicts?.length ?? 0) > 0 ||
                (result.withheld?.length ?? 0) > 0 ? (
                  <AlertTriangle
                    className={cn(
                      "mt-0.5 size-5 shrink-0",
                      (result.quarantinedHerbs?.length ?? 0) > 0
                        ? "text-destructive"
                        : "text-amber-600"
                    )}
                    aria-hidden="true"
                  />
                ) : (
                  <Info
                    data-testid="stack-empty-info-icon"
                    className="mt-0.5 size-5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
                <div>
                  <p className="font-semibold text-foreground">
                    {result.summary.matchedCount > 0 ||
                    (result.conflicts?.length ?? 0) > 0
                      ? t("summaryFound", {
                          matched:
                            result.summary.matchedCount +
                            (result.conflicts?.length ?? 0),
                          total: result.summary.totalCombinations,
                        })
                      : t("summaryNone", {
                          total: result.summary.totalCombinations,
                        })}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t("summaryDisclaimer")}
                  </p>
                </div>
              </div>
              {result.summary.highestSeverity && (
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${SEVERITY_BADGE[result.summary.highestSeverity]}`}
                >
                  {t("highestSeverityLabel")}:{" "}
                  {severityText(result.summary.highestSeverity)}
                </span>
              )}
            </div>

            {/* Persistent 5-Metric Screening Summary Strip */}
            <dl className="grid grid-cols-2 gap-2.5 rounded-xl border border-border bg-muted/20 p-3.5 text-xs tabular-nums sm:grid-cols-5">
              <div>
                <dt className="text-muted-foreground">
                  {locale === "fr" ? "Plantes" : "Herbs"}
                </dt>
                <dd className="mt-0.5 text-lg font-bold text-foreground">
                  {result.herbs.length}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">
                  {locale === "fr" ? "Médicaments" : "Medications"}
                </dt>
                <dd className="mt-0.5 text-lg font-bold text-foreground">
                  {result.drugs.length}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">
                  {locale === "fr" ? "Gravité max." : "Highest severity"}
                </dt>
                <dd className="mt-0.5 text-sm font-bold text-foreground">
                  {result.summary.highestSeverity
                    ? severityText(result.summary.highestSeverity)
                    : locale === "fr"
                      ? "Aucun signal"
                      : "None recorded"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">
                  {locale === "fr" ? "Paires trouvées" : "Pairwise signals"}
                </dt>
                <dd className="mt-0.5 text-lg font-bold text-foreground">
                  {result.summary.matchedCount +
                    (result.conflicts?.length ?? 0)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">
                  {locale === "fr" ? "Voies cumulatives" : "Cumulative alerts"}
                </dt>
                <dd className="mt-0.5 text-lg font-bold text-foreground">
                  {result.stackAlerts.length}
                </dd>
              </div>
            </dl>
          </div>

          <SeverityMatrix result={result} locale={locale} />

          {/* 2. Immediate safe next step + single primary pharmacist handoff + secondary exports disclosure */}
          <div className="no-print space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-4">
            <p className="text-sm font-medium text-foreground">
              {locale === "fr"
                ? "Prochaine étape recommandée : n'interrompez jamais un médicament prescrit de votre propre initiative. Partagez ce résumé avec votre pharmacien ou médecin avant tout changement."
                : "Recommended next step: do not stop prescribed medications on your own. Share this summary with your pharmacist or prescriber before making changes."}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                className="min-h-11 gap-1.5"
                onClick={copyPharmacistSummary}
              >
                {copiedBrief ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <Copy className="size-4" aria-hidden="true" />
                )}
                {locale === "fr"
                  ? copiedBrief
                    ? "Copié"
                    : "Copier le résumé pharmacien"
                  : copiedBrief
                    ? "Copied"
                    : "Copy pharmacist summary"}
              </Button>
              {!shareLinks.isEmpty && (
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 gap-1.5"
                  onClick={copyPharmacistShareLink}
                >
                  {copiedShareLink ? (
                    <Check className="size-4" aria-hidden="true" />
                  ) : (
                    <Link2 className="size-4" aria-hidden="true" />
                  )}
                  {locale === "fr"
                    ? copiedShareLink
                      ? "Lien copié"
                      : "Copier le lien pharmacien"
                    : copiedShareLink
                      ? "Link copied"
                      : "Copy pharmacist link"}
                </Button>
              )}
              {herbs.length > 0 && (
                <Link
                  href="/surgery-planner?from=stack"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "glass-pill min-h-11 gap-1.5 rounded-full px-4"
                  )}
                >
                  <CalendarClock
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    {locale === "fr"
                      ? "Délais avant chirurgie"
                      : "Pre-Surgery Washout Check"}
                  </span>
                </Link>
              )}
              <span className="text-[11px] text-muted-foreground">
                {locale === "fr"
                  ? "Généré localement dans votre navigateur — jamais envoyé aux serveurs HerbAlly · Pas une validation clinique"
                  : "Generated locally in your browser — never uploaded to HerbAlly servers · Not a clinical clearance"}
              </span>
            </div>

            <details className="rounded-lg border border-border/80 bg-background/80 px-3 py-2">
              <summary className="flex min-h-11 cursor-pointer items-center text-xs font-medium text-foreground">
                {locale === "fr"
                  ? "Autres options d'exportation et d'impression"
                  : "More export & print options"}
              </summary>
              <div className="mt-2.5 flex flex-wrap gap-2 pb-1">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  onClick={() => window.print()}
                >
                  <Printer className="mr-1.5 size-4" />
                  {t("printButton")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  onClick={() => {
                    if (showBriefPreview) {
                      setShowBriefPreview(false);
                      return;
                    }
                    setShowBriefPreview(true);
                    void getFormattedBrief();
                  }}
                >
                  <Eye className="mr-1.5 size-4" aria-hidden="true" />
                  {locale === "fr"
                    ? showBriefPreview
                      ? "Masquer l'aperçu du résumé"
                      : "Aperçu du résumé clinique"
                    : showBriefPreview
                      ? "Hide brief preview"
                      : "Preview consultation summary"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  onClick={async () => {
                    const text = await getFormattedBrief();
                    if (!text) return;
                    const blob = new Blob([text], {
                      type: "text/plain;charset=utf-8",
                    });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = `herbally-consultation-brief-${result.checkedAt.slice(0, 10)}.txt`;
                    link.click();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                  }}
                >
                  <Download className="mr-1.5 size-4" />
                  {locale === "fr"
                    ? "Télécharger le résumé (.txt)"
                    : "Download consultation summary"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  onClick={() => {
                    setShowWalletCard((prev) => !prev);
                  }}
                >
                  <Printer className="mr-1.5 size-4" />
                  {locale === "fr"
                    ? showWalletCard
                      ? "Masquer carte portefeuille"
                      : "Carte portefeuille (pharmacien)"
                    : showWalletCard
                      ? "Hide wallet card"
                      : "Foldable Wallet Card"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11"
                  onClick={async () => {
                    const { buildConsultationBriefJson } =
                      await import("@/lib/interactions/consultation-brief");
                    const payload = {
                      preparationContext: prepLabelMap[preparationContext],
                      ...buildConsultationBriefJson(
                        {
                          ...result,
                          datasetVersion: OPEN_DATA_DATASET_VERSION,
                          clinicianSignedCount: 0,
                          verificationUrl: shareLinks.qrUrl,
                        },
                        locale
                      ),
                    };
                    const blob = new Blob([JSON.stringify(payload, null, 2)], {
                      type: "application/json;charset=utf-8",
                    });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = `herbally-consultation-brief-${result.checkedAt.slice(0, 10)}.json`;
                    link.click();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                  }}
                >
                  <FileJson className="mr-1.5 size-4" />
                  {locale === "fr"
                    ? "Données structurées (JSON)"
                    : "Download structured data (JSON)"}
                </Button>
              </div>
            </details>
          </div>

          {showBriefPreview && (
            <div
              aria-label={
                locale === "fr"
                  ? "Aperçu du résumé de consultation"
                  : "Consultation brief preview"
              }
              className="no-print rounded-xl border border-border bg-muted/20 p-4"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-foreground">
                  {locale === "fr"
                    ? "Aperçu avant téléchargement · Résumé de consultation"
                    : "Pre-download preview · Consultation summary"}
                </p>
                <span className="text-[11px] text-muted-foreground">
                  {locale === "fr"
                    ? `Préparation : ${prepLabelMap[preparationContext]}`
                    : `Preparation: ${prepLabelMap[preparationContext]}`}
                </span>
              </div>
              <pre className="max-h-72 overflow-auto rounded-lg border border-border bg-background p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground">
                {briefPreviewText}
              </pre>
            </div>
          )}

          {showWalletCard && (
            <div className="wallet-print-card print-sheet rounded-xl border-2 border-dashed border-primary/50 bg-background p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">
                    {locale === "fr"
                      ? "Carte portefeuille HerbAlly — Suppléments & Médicaments"
                      : "HerbAlly Pocket Wallet Card — Supplements & Medications"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {locale === "fr"
                      ? "Présentez cette carte à votre pharmacien, médecin ou dentiste avant toute nouvelle ordonnance."
                      : "Show this foldable card to your pharmacist, physician, or surgeon at every appointment."}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="no-print min-h-11"
                  onClick={() => {
                    document.body.classList.add("print-wallet-only");
                    const cleanup = () => {
                      document.body.classList.remove("print-wallet-only");
                      window.removeEventListener("afterprint", cleanup);
                    };
                    window.addEventListener("afterprint", cleanup);
                    window.print();
                    setTimeout(cleanup, 1500);
                  }}
                >
                  <Printer className="mr-1 size-3.5" />
                  {locale === "fr" ? "Imprimer la carte" : "Print card"}
                </Button>
              </div>
              {(result.quarantinedHerbs?.length ?? 0) > 0 && (
                <div
                  role="alert"
                  className="mt-3 rounded-lg border border-destructive/60 bg-destructive/10 p-3 text-[11px] text-foreground"
                >
                  <p className="font-bold uppercase tracking-wide text-destructive">
                    {locale === "fr"
                      ? "ALERTE QUARANTAINE TOXIQUE — NE PAS CONSOMMER"
                      : "TOXIC QUARANTINE ALERT — DO NOT CONSUME"}
                  </p>
                  <ul className="mt-1 space-y-1">
                    {(result.quarantinedHerbs ?? []).map((q) => (
                      <li key={`wallet-q-${q.herbSlug}`}>
                        <span className="font-semibold">{q.herbName}</span>:{" "}
                        {q.reason}{" "}
                        <span className="font-medium text-destructive">
                          (
                          {locale === "fr"
                            ? `Urgence ${q.emergencyContacts.emergency} · CAPQ 1-800-463-5060 · Canada ${q.emergencyContacts.canadaPoisonControl} · É.-U. ${q.emergencyContacts.usPoisonControl}`
                            : `911 · Canada ${q.emergencyContacts.canadaPoisonControl} · Quebec CAPQ 1-800-463-5060 · US ${q.emergencyContacts.usPoisonControl}`}
                          )
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {(result.withheld?.length ?? 0) > 0 && (
                <div className="mt-2 rounded-lg border border-amber-300 bg-amber-50/70 p-2.5 text-[11px] text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
                  <span className="font-semibold">
                    {locale === "fr"
                      ? "Paires retenues (révision requise) : "
                      : "Withheld pairs (not cleared as safe): "}
                  </span>
                  {(result.withheld ?? [])
                    .map((w) => `${w.herbName} + ${w.drugInput}`)
                    .join(" · ")}
                </div>
              )}
              <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-foreground">
                    {t("herbsHeading")}
                  </p>
                  <p className="mt-0.5 text-muted-foreground">
                    {result.herbs.map((h) => h.name ?? h.input).join(", ") ||
                      "—"}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    {t("drugsHeading")}
                  </p>
                  <p className="mt-0.5 text-muted-foreground">
                    {result.drugs.join(", ") || "—"}
                  </p>
                </div>
              </div>
              {(result.matches.length > 0 ||
                (result.conflicts?.length ?? 0) > 0) && (
                <div className="mt-3 border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {locale === "fr"
                      ? "Alertes répertoriées : "
                      : "Flagged pairs: "}
                  </span>
                  {[
                    ...result.matches,
                    ...(result.conflicts ?? []).flatMap((c) => c.records),
                  ]
                    .map((m) => {
                      const statusBadge = getInteractionStatusBadge(
                        m.publicationStatus,
                        locale
                      );
                      return `${m.herbName} + ${m.drugName} (${severityText(m.severity)} · ${statusBadge.label})`;
                    })
                    .join(" · ")}
                </div>
              )}
              {shareLinks.isEmpty ? (
                <div className="mt-3 border-t border-border/60 pt-2 text-[10px] text-muted-foreground">
                  <p className="font-semibold text-foreground">
                    v{OPEN_DATA_DATASET_VERSION} ·{" "}
                    {result.checkedAt.slice(0, 10)} ·{" "}
                    {locale === "fr"
                      ? "0/655 paires validées par clinicien (usage éducatif)"
                      : "0/655 clinician-signed (educational reference only)"}
                  </p>
                </div>
              ) : (
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/60 pt-2.5 text-[10px] text-muted-foreground">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="font-semibold text-foreground">
                      v{OPEN_DATA_DATASET_VERSION} ·{" "}
                      {result.checkedAt.slice(0, 10)} ·{" "}
                      {locale === "fr"
                        ? "0/655 paires validées par clinicien"
                        : "0/655 clinician-signed"}
                    </p>
                    <p className="break-all font-mono">{shareLinks.qrUrl}</p>
                    <p>
                      {locale === "fr"
                        ? "Lien client (#fragment uniquement) — aucune donnée transmise aux serveurs."
                        : "Client-only (#fragment link) — never sent to HerbAlly servers."}
                    </p>
                  </div>
                  <QrCodeSvg
                    value={shareLinks.qrUrl}
                    size={72}
                    ariaLabel={
                      locale === "fr"
                        ? "Code QR portefeuille pour rouvrir le bilan HerbAlly"
                        : "Wallet card QR code to reopen HerbAlly screening"
                    }
                  />
                </div>
              )}
            </div>
          )}

          {/* 3. Toxic quarantine / unreviewed / withheld / no-record caveats & cumulative overlap warnings */}
          {(result.quarantinedHerbs?.length ?? 0) > 0 && (
            <div
              role="alert"
              className="space-y-3 rounded-xl border border-destructive/60 bg-destructive/10 p-4"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="mt-0.5 size-5 shrink-0 text-destructive"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-semibold text-foreground">
                    {locale === "fr"
                      ? "Quarantaine toxicologique — ne pas consommer"
                      : "Toxicological quarantine — do not consume"}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {locale === "fr"
                      ? "Au moins une entrée de votre liste correspond à une plante placée en quarantaine permanente en raison d'une toxicité grave ou mortelle, indépendamment des médicaments associés."
                      : "One or more entries in your stack match a botanical under permanent toxicological quarantine and must not be consumed regardless of medication pairing."}
                  </p>
                </div>
              </div>
              <ul className="space-y-2.5 text-xs text-foreground">
                {(result.quarantinedHerbs ?? []).map((q) => (
                  <li
                    key={q.herbSlug}
                    className="space-y-2 rounded-lg border border-destructive/40 bg-background/95 p-3"
                  >
                    <p className="text-sm font-semibold text-foreground">
                      {q.herbName}
                    </p>
                    <p className="leading-relaxed text-muted-foreground">
                      {q.reason}
                    </p>
                    <p className="font-medium text-foreground">
                      {locale === "fr"
                        ? "Parties concernées : "
                        : "Hazardous parts: "}
                      {q.parts}
                    </p>
                    <p className="tabular-nums font-medium text-destructive">
                      {locale === "fr"
                        ? `Urgence : ${q.emergencyContacts.emergency} · Antipoison Canada : ${q.emergencyContacts.canadaPoisonControl} · É.-U. : ${q.emergencyContacts.usPoisonControl}`
                        : `Emergency: ${q.emergencyContacts.emergency} · US Poison Control: ${q.emergencyContacts.usPoisonControl} · Canada: ${q.emergencyContacts.canadaPoisonControl}`}
                    </p>
                    <div>
                      <Link
                        href={`/herbs/${q.herbSlug}`}
                        className={buttonVariants({
                          variant: "destructive",
                          size: "sm",
                          className:
                            "h-auto min-h-11 max-w-full shrink whitespace-normal py-2 text-left leading-snug",
                        })}
                      >
                        {locale === "fr"
                          ? "Lire l'avis toxicologique"
                          : "Read toxicological safety notice"}
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(result.withheld?.length ?? 0) > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-red-300/80 bg-red-50/60 p-4 dark:border-red-900 dark:bg-red-950/30"
            >
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <AlertTriangle className="size-4 text-red-600" />
                <span>
                  {locale === "fr"
                    ? "Fiches retenues (citation retirée)"
                    : "Withheld interaction records (retracted citation)"}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {locale === "fr"
                  ? "Une fiche correspondante pour ces associations est temporairement retenue en raison d'une citation retirée et fait l'objet d'une révision clinique. Consultez un pharmacien."
                  : "A matching interaction record for these combinations is currently withheld due to a retracted citation and is under clinical review. Do not assume safety — consult a pharmacist."}
              </p>
              <ul className="mt-2 flex flex-wrap gap-2 text-xs text-foreground">
                {(result.withheld ?? []).map((w, idx) => (
                  <li
                    key={`${w.herbSlug}-${w.drugInput}-${idx}`}
                    className="rounded-md border border-red-300/70 bg-background px-2 py-1 font-medium dark:border-red-900"
                  >
                    {w.herbName} + {w.drugInput}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(() => {
            const allRecords = [
              ...result.matches,
              ...(result.conflicts ?? []).flatMap((c) => c.records),
            ].filter((r) => r.publicationStatus !== "retracted_hold");
            if (allRecords.length === 0) return null;
            const pubSummary = summarizeInteractionPublicationStatus(
              allRecords,
              locale
            );
            const publishedCount = allRecords.filter(
              (r) => r.publicationStatus === "published"
            ).length;
            const quarantinedCount = allRecords.filter(
              (r) => r.publicationStatus === "quarantined_collision"
            ).length;
            const unreviewedCount = allRecords.filter(
              (r) =>
                r.publicationStatus !== "published" &&
                r.publicationStatus !== "quarantined_collision"
            ).length;
            const nonEmptyBuckets = [
              publishedCount > 0,
              quarantinedCount > 0,
              unreviewedCount > 0,
            ].filter(Boolean).length;
            return (
              <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3">
                <p className="text-xs text-muted-foreground">
                  {pubSummary.banner}
                </p>
                {nonEmptyBuckets >= 2 && (
                  <div
                    role="group"
                    aria-label={
                      locale === "fr"
                        ? "Filtrer par statut de révision"
                        : "Filter by review status"
                    }
                    className="no-print flex flex-wrap gap-1.5 text-xs"
                  >
                    <button
                      type="button"
                      aria-pressed={statusFilter === "all"}
                      onClick={() => setStatusFilter("all")}
                      className={cn(
                        "min-h-11 rounded-full border px-3 py-1.5 font-medium transition-colors",
                        statusFilter === "all"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {locale === "fr"
                        ? `Toutes (${allRecords.length})`
                        : `All (${allRecords.length})`}
                    </button>
                    {publishedCount > 0 && (
                      <button
                        type="button"
                        aria-pressed={statusFilter === "published"}
                        onClick={() => setStatusFilter("published")}
                        className={cn(
                          "min-h-11 rounded-full border px-3 py-1.5 font-medium transition-colors",
                          statusFilter === "published"
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {locale === "fr"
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
                          "min-h-11 rounded-full border px-3 py-1.5 font-medium transition-colors",
                          statusFilter === "quarantined"
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {locale === "fr"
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
                          "min-h-11 rounded-full border px-3 py-1.5 font-medium transition-colors",
                          statusFilter === "unreviewed"
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {locale === "fr"
                          ? `Héritées non révisées (${unreviewedCount})`
                          : `Unreviewed legacy (${unreviewedCount})`}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Unrecorded pairs (explicitly states absence ≠ safety, never green safe badge) */}
          {result.unrecorded.length > 0 && (
            <div className="rounded-xl border border-amber-300/70 bg-amber-50/40 p-4 dark:border-amber-800/70 dark:bg-amber-950/20">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <AlertTriangle className="size-4 text-amber-600" />
                <span>
                  {locale === "fr"
                    ? "L'absence de fiche ne signifie pas que c'est sécuritaire. Ceci n'est pas une validation clinique."
                    : "No record does not mean safe. This is not clinical clearance."}
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-foreground">
                {t("unrecordedHeading")}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("unrecordedNote")}
              </p>
              <ul className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
                {result.unrecorded.map((u, idx) => (
                  <li
                    key={`${u.herbName}-${u.drugInput}-${idx}`}
                    className="rounded-md border border-border/70 bg-card px-2 py-1"
                  >
                    {u.herbName} + {u.drugInput}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Cross-herb cumulative pathway warnings */}
          {result.stackAlerts.length > 0 && (
            <section
              aria-labelledby="cumulative-pathway-heading"
              className="space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                  id="cumulative-pathway-heading"
                  className="text-base font-semibold text-foreground"
                >
                  {locale === "fr"
                    ? `Signaux cumulatifs multi-plantes (${result.stackAlerts.length})`
                    : `Combined supplement overlap alerts (${result.stackAlerts.length})`}
                </h3>
                <span className="text-[11px] font-medium text-muted-foreground">
                  {locale === "fr"
                    ? "Distinct des interactions par paire ci-dessous"
                    : "Separate from individual herb–medication pairs below"}
                </span>
              </div>
              {result.stackAlerts.map((alert) => (
                <div
                  key={alert.code}
                  className="print-keep-together rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-sm dark:border-amber-800 dark:bg-amber-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertOctagon
                      className="mt-0.5 size-4 shrink-0 text-amber-800 dark:text-amber-300"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-amber-950 dark:text-amber-100">
                          {alert.title}
                        </p>
                        <span className="rounded-full border border-amber-400/70 bg-background/80 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-950 dark:border-amber-700 dark:text-amber-200">
                          {alert.severity === "severe"
                            ? locale === "fr"
                              ? "Chevauchement grave"
                              : "Severe overlap"
                            : locale === "fr"
                              ? "Chevauchement modéré"
                              : "Moderate overlap"}
                        </span>
                      </div>
                      {alert.herbs.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-medium text-amber-950 dark:text-amber-200">
                            {locale === "fr"
                              ? "Plantes concernées :"
                              : "Contributing supplements:"}
                          </span>
                          {alert.herbs.map((h) => (
                            <span
                              key={h}
                              className="inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-background/90 px-2 py-0.5 text-[11px] font-medium text-foreground"
                            >
                              <Leaf
                                className="size-3 text-primary"
                                aria-hidden="true"
                              />
                              {h}
                            </span>
                          ))}
                        </div>
                      )}
                      <details className="text-xs text-amber-950 dark:text-amber-200">
                        <summary className="flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-2 sm:min-h-9">
                          {locale === "fr"
                            ? "Détails pharmacologiques et justification"
                            : "View pharmacology details"}
                        </summary>
                        <p className="mt-1.5 leading-relaxed">
                          {alert.message}
                        </p>
                      </details>
                    </div>
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* 4. Individual pairs + checked items summary */}
          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-lg border border-border/70 p-3">
              <p className="font-semibold text-foreground">
                {t("checkedHerbsTitle")}
              </p>
              <ul className="mt-1 space-y-0.5 text-muted-foreground">
                {result.herbs.map((h) => (
                  <li key={h.input}>
                    {h.found && h.slug ? (
                      <Link
                        href={`/herbs/${h.slug}`}
                        className="inline-flex min-h-11 items-center text-foreground underline-offset-2 hover:underline sm:min-h-0"
                      >
                        {h.name} ({h.scientificName})
                      </Link>
                    ) : (
                      <span>
                        {h.input} — {t("herbNotInDb")}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-border/70 p-3">
              <p className="font-semibold text-foreground">
                {t("checkedDrugsTitle")}
              </p>
              <p className="mt-1 text-muted-foreground">
                {result.drugs.join(", ")}
              </p>
            </div>
          </div>

          {(() => {
            const matchesStatus = (status?: string | null) => {
              if (status === "retracted_hold") return false;
              if (statusFilter === "published") return status === "published";
              if (statusFilter === "quarantined")
                return status === "quarantined_collision";
              if (statusFilter === "unreviewed")
                return (
                  status !== "published" && status !== "quarantined_collision"
                );
              return true;
            };
            const visibleConflicts = (result.conflicts ?? [])
              .map((conflict) => ({
                ...conflict,
                records: conflict.records.filter((r) =>
                  matchesStatus(r.publicationStatus)
                ),
              }))
              .filter((conflict) => conflict.records.length > 0);
            const visibleMatches = result.matches.filter((m) =>
              matchesStatus(m.publicationStatus)
            );
            const hasAnySourceRecords =
              result.matches.length > 0 || (result.conflicts?.length ?? 0) > 0;

            return (
              <>
                {hasAnySourceRecords &&
                  visibleConflicts.length === 0 &&
                  visibleMatches.length === 0 && (
                    <p className="rounded-xl border border-border bg-muted/30 p-4 text-xs text-muted-foreground">
                      {locale === "fr"
                        ? "Aucune fiche ne correspond au filtre de statut sélectionné."
                        : "No interaction records match the selected publication status filter."}
                    </p>
                  )}

                {visibleConflicts.length > 0 && (
                  <div role="alert" className="space-y-3">
                    {visibleConflicts.map((conflict) => (
                      <div
                        key={`${conflict.herbSlug}-${conflict.drugSlug}-${conflict.drugInput}`}
                        className="space-y-3 rounded-xl border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800 dark:bg-amber-950/30"
                      >
                        <p className="text-sm font-semibold text-foreground">
                          {locale === "fr"
                            ? `${conflict.herbName} + ${conflict.drugInput} : plusieurs fiches d'interaction correspondent à cette recherche`
                            : `${conflict.herbName} + ${conflict.drugInput}: Multiple interaction records match this lookup`}
                        </p>
                        {conflict.records.map((rec, idx) => {
                          const statusBadge = getInteractionStatusBadge(
                            rec.publicationStatus,
                            locale
                          );
                          return (
                            <div
                              key={`${rec.herbSlug}-${rec.drugName}-${idx}`}
                              className="rounded-lg border border-border bg-background/80 p-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-foreground">
                                  {rec.herbName} + {rec.drugName}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${SEVERITY_BADGE[rec.severity]}`}
                                  >
                                    {severityText(rec.severity)}
                                  </span>
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.toneClass}`}
                                  >
                                    {statusBadge.label}
                                  </span>
                                </div>
                              </div>
                              <p className="mt-1.5 text-sm text-muted-foreground">
                                {rec.description}
                              </p>
                              <div className="no-print mt-2 flex flex-wrap items-center gap-3 text-xs">
                                <Link
                                  href={rec.pairUrl}
                                  className="inline-flex min-h-11 items-center font-medium text-primary hover:underline sm:min-h-9"
                                >
                                  {t("viewFullPair")} →
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}

                {/* Recorded matches */}
                {visibleMatches.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-base font-semibold text-foreground">
                      {t("matchesHeading")}
                    </h3>
                    {visibleMatches.map((m) => {
                      const statusBadge = getInteractionStatusBadge(
                        m.publicationStatus,
                        locale
                      );
                      const drugDisplay = formatMatchedDrugDisplay(
                        m.drugName,
                        m.drugInput
                      );
                      const citationLabel = m.source
                        ? formatCitationLabel(m.source, m.sourceUrl, locale)
                        : m.sourceUrl
                          ? formatCitationLabel(null, m.sourceUrl, locale)
                          : null;
                      return (
                        <div
                          key={`${m.herbSlug}-${m.drugSlug}-${m.drugInput}`}
                          className="print-keep-together rounded-xl border border-border bg-background/60 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold text-foreground">
                              <Link
                                href={`/herbs/${m.herbSlug}`}
                                className="inline-flex min-h-11 items-center hover:text-primary hover:underline sm:min-h-0"
                              >
                                {m.herbName}
                              </Link>
                              {" + "}
                              <span>{drugDisplay.primary}</span>
                              {drugDisplay.inputNote && (
                                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                                  ({drugDisplay.inputNote})
                                </span>
                              )}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${SEVERITY_BADGE[m.severity]}`}
                              >
                                {severityText(m.severity)}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.toneClass}`}
                              >
                                {statusBadge.label}
                              </span>
                            </div>
                          </div>
                          <p className="mt-2 text-sm text-muted-foreground">
                            {m.description}
                          </p>
                          {m.mechanism && (
                            <>
                              <details className="no-print mt-2 rounded-lg border border-border/60 bg-muted/20 px-3 py-1.5 text-xs text-muted-foreground">
                                <summary className="flex min-h-11 cursor-pointer items-center font-medium text-foreground sm:min-h-9">
                                  {t("mechanismLabel")}
                                </summary>
                                <p className="pb-1.5 pt-1 leading-relaxed">
                                  {m.mechanism}
                                </p>
                              </details>
                              <p className="print-only mt-1.5 text-xs text-muted-foreground">
                                <span className="font-medium text-foreground">
                                  {t("mechanismLabel")}:{" "}
                                </span>
                                {m.mechanism}
                              </p>
                            </>
                          )}
                          <div className="no-print mt-3 flex flex-wrap items-center gap-3 text-xs">
                            <Link
                              href={m.pairUrl}
                              className="inline-flex min-h-11 items-center font-medium text-primary hover:underline sm:min-h-9"
                            >
                              {t("viewFullPair")} →
                            </Link>
                            {m.sourceUrl && (
                              <a
                                href={m.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-11 items-center break-words text-muted-foreground underline hover:text-foreground sm:min-h-9"
                              >
                                {citationLabel || t("sourceLink")}
                              </a>
                            )}
                          </div>
                          {m.sourceUrl && (
                            <p className="print-only mt-1 break-words text-[11px] text-muted-foreground">
                              Source: {citationLabel || m.sourceUrl}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            );
          })()}

          {/* 5. Sources & clinical disclaimer footer */}
          <p className="text-xs leading-relaxed text-muted-foreground">
            <Info className="mr-1 inline size-3.5" aria-hidden="true" />
            {t("clinicalFooterNote")}
          </p>
          <div className="print-only">
            <PrintSafetyFooter locale={locale === "fr" ? "fr" : "en"} />
          </div>
        </div>
      )}
    </section>
  );
}
