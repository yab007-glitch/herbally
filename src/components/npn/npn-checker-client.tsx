"use client";

import { PrintPageButton } from "@/components/shared/print-page-button";
import { PrintSafetyFooter } from "@/components/shared/print-safety-footer";
import { X as ClearIcon } from "lucide-react";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  ExternalLink,
  FileSearch,
  FlaskConical,
  Heart,
  Layers,
  Leaf,
  Pill,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Input } from "@/components/ui/input";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import {
  addToGarden,
  isInGarden,
  removeFromGarden,
  subscribeGarden,
} from "@/lib/garden/local-garden";
import {
  dedupeRegimenTerms,
  readSessionStack,
  STACK_SESSION_KEY,
  writeSessionStack,
} from "@/lib/garden/regimen-sync";
import { formatInteractionSeverity } from "@/lib/interactions/format-display";
import {
  matchMedicationSuggestions,
  type MedicationSuggestionMatch,
} from "@/lib/interactions/medication-suggestions";
import type { InteractionSeverity } from "@/lib/interactions/pairs";
import { cn } from "@/lib/utils";

interface NpnIngredient {
  name: string;
  cleanedName: string;
  quantity: number | null;
  unit: string | null;
  potencyAmount: number | null;
  potencyConstituent: string | null;
  potencyUnit: string | null;
  dhe: string | number | null;
  dheUnit: string | null;
  extractType: string | null;
  sourceMaterial: string | null;
  matchedHerb: {
    slug: string;
    name: string;
    scientificName: string;
    interactionCount: number;
    isDangerous?: boolean;
  } | null;
}

interface NpnLookupResult {
  npn: string;
  lnhpdId: number;
  locale: "en" | "fr";
  productName: string;
  companyName: string | null;
  dosageForm: string | null;
  submissionType: string | null;
  licenceDate: string | null;
  revisedDate: string | null;
  status: { active: boolean; label: string };
  partial?: boolean;
  unavailableSections?: Array<
    "ingredients" | "purposes" | "risks" | "doses" | "nonMedicinal"
  >;
  sectionStatus?: {
    ingredients: "ok" | "unavailable";
    purposes: "ok" | "unavailable";
    risks: "ok" | "unavailable";
    doses: "ok" | "unavailable";
    nonMedicinal?: "ok" | "unavailable";
  };
  herbMatchingUnavailable?: boolean;
  totalUniqueBotanicals?: number;
  resolvedBotanicalsCount?: number;
  herbMatchingTruncated?: boolean;
  unscannedIngredients?: string[];
  ingredients: NpnIngredient[];
  nonMedicinalIngredients?: string[];
  purposes: string[];
  risks: Array<{ type: string; subType: string; text: string }>;
  doses: Array<{
    population: string;
    quantity: number | null;
    unit: string;
    frequency: number | null;
    frequencyUnit: string;
  }>;
  checkedAt?: string;
  sourceUrl: string;
}

interface StackMatchResult {
  matches: Array<{
    herbName: string;
    herbSlug: string;
    drugName: string;
    severity: InteractionSeverity;
    description: string;
    pairUrl: string;
    publicationStatus?: string;
  }>;
  conflicts?: Array<{
    herbName: string;
    herbSlug: string;
    drugInput: string;
    drugSlug: string;
    pairUrl: string;
    records: Array<{
      herbName: string;
      herbSlug: string;
      drugName: string;
      severity: InteractionSeverity;
      description: string;
      pairUrl: string;
      publicationStatus?: string;
    }>;
  }>;
  withheld?: Array<{
    herbInput: string;
    herbSlug: string;
    herbName: string;
    drugInput: string;
    status: "withheld";
    reason: "retracted_hold";
  }>;
  quarantinedHerbs?: Array<{
    herbInput: string;
    herbSlug: string;
    herbName: string;
    reason: string;
    parts?: string;
    emergencyContacts?: {
      usPoisonControl: string;
      canadaPoisonControl: string;
      emergency: string;
    };
  }>;
  stackAlerts?: Array<{
    code: string;
    severity: "severe" | "moderate";
    herbs: string[];
    title: string;
    message: string;
  }>;
  unrecorded: Array<{ herbName: string; drugInput: string }>;
}

const SAMPLE_NPNS = [
  { npn: "80000001", labelKey: "sampleFlax" },
  { npn: "80010538", labelKey: "sampleGreens" },
  { npn: "80035032", labelKey: "sampleAstragalus" },
] as const;

const noopSubscribe = () => () => {};

function getSessionRawSnapshot(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.sessionStorage.getItem(STACK_SESSION_KEY) ?? "";
  } catch {
    return "";
  }
}

function NpnHerbGardenToggle({
  herb,
  fr,
}: {
  herb: NonNullable<NpnIngredient["matchedHerb"]>;
  fr: boolean;
}) {
  const saved = useSyncExternalStore(
    subscribeGarden,
    () => isInGarden(herb.slug),
    () => false
  );

  if (isDangerousHerb(herb.slug)) return null;

  return (
    <button
      type="button"
      onClick={() => {
        if (saved) {
          removeFromGarden(herb.slug);
        } else {
          addToGarden({
            id: herb.slug,
            slug: herb.slug,
            name: herb.name,
            scientific_name: herb.scientificName,
          });
        }
      }}
      aria-pressed={saved}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors sm:min-h-9",
        saved
          ? "border-primary/45 bg-primary/12 text-primary"
          : "border-border/80 bg-background/80 text-muted-foreground hover:border-primary/40 hover:text-foreground"
      )}
    >
      {saved ? (
        <Check className="size-3.5" aria-hidden="true" />
      ) : (
        <Heart className="size-3.5" aria-hidden="true" />
      )}
      <span>
        {saved
          ? fr
            ? "Dans Mon Jardin"
            : "In Garden"
          : fr
            ? "Sauvegarder"
            : "Save"}
      </span>
    </button>
  );
}

export function NpnCheckerClient() {
  const t = useTranslations("npnCheckerPage");
  const locale = useLocale() === "fr" ? "fr" : "en";
  const fr = locale === "fr";
  const rawSessionSnapshot = useSyncExternalStore(
    noopSubscribe,
    getSessionRawSnapshot,
    () => ""
  );
  const sessionDrugs = useMemo(() => {
    void rawSessionSnapshot;
    return readSessionStack().drugs;
  }, [rawSessionSnapshot]);

  const [npnInput, setNpnInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<NpnLookupResult | null>(null);

  const [medInput, setMedInput] = useState("");
  const [medFocused, setMedFocused] = useState(false);
  const [activeMedIndex, setActiveMedIndex] = useState(-1);
  const [checkingMed, setCheckingMed] = useState(false);
  const [medError, setMedError] = useState<string | null>(null);
  const [medResult, setMedResult] = useState<StackMatchResult | null>(null);

  const npnGenRef = useRef(0);
  const npnAbortRef = useRef<AbortController | null>(null);
  const medGenRef = useRef(0);
  const medAbortRef = useRef<AbortController | null>(null);
  const initialNpnCheckedRef = useRef(false);

  useEffect(() => {
    return () => {
      npnAbortRef.current?.abort();
      medAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (initialNpnCheckedRef.current || typeof window === "undefined") return;
    initialNpnCheckedRef.current = true;
    const rawParam = new URLSearchParams(window.location.search).get("npn");
    const digits = rawParam?.replace(/\D/g, "") ?? "";
    if (digits.length === 8) {
      const timer = window.setTimeout(() => {
        setNpnInput(digits);
        void lookupNpn(digits);
      }, 0);
      return () => window.clearTimeout(timer);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function invalidateMedCheck() {
    medGenRef.current += 1;
    medAbortRef.current?.abort();
    medAbortRef.current = null;
    setCheckingMed(false);
    setMedResult(null);
    setMedError(null);
  }

  async function lookupNpn(targetNpn: string) {
    const trimmed = targetNpn.trim();
    if (!trimmed) {
      npnGenRef.current += 1;
      npnAbortRef.current?.abort();
      npnAbortRef.current = null;
      setLoading(false);
      setData(null);
      setError(t("emptyError"));
      invalidateMedCheck();
      return;
    }

    const gen = ++npnGenRef.current;
    npnAbortRef.current?.abort();
    const controller = new AbortController();
    npnAbortRef.current = controller;

    setLoading(true);
    setError(null);
    invalidateMedCheck();

    try {
      const res = await fetch(
        `/api/npn/lookup?npn=${encodeURIComponent(trimmed)}&locale=${locale}`,
        { signal: controller.signal }
      );
      if (gen !== npnGenRef.current) return;
      const payload = (await res.json()) as NpnLookupResult & {
        error?: string;
      };
      if (gen !== npnGenRef.current) return;
      if (!res.ok) {
        setData(null);
        setError(payload.error || t("errorGeneric"));
        return;
      }
      setData(payload);
      const cleanDigits = (payload.npn || trimmed).replace(/\D/g, "");
      if (typeof window !== "undefined" && cleanDigits.length === 8) {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set("npn", cleanDigits);
        window.history.replaceState(null, "", nextUrl.toString());
      }
    } catch {
      if (gen !== npnGenRef.current) return;
      setData(null);
      setError(t("errorGeneric"));
    } finally {
      if (gen === npnGenRef.current) {
        setLoading(false);
        if (npnAbortRef.current === controller) {
          npnAbortRef.current = null;
        }
      }
    }
  }

  // Prioritize quarantined/dangerous matched herbs first across both the
  // 10-herb quick-check request cap and the overflow banner so neither diverges.
  function prioritizeMatchedHerbs(ingredients: NpnIngredient[]): string[] {
    const sorted = ingredients
      .map((i) => i.matchedHerb)
      .filter((h): h is NonNullable<NpnIngredient["matchedHerb"]> => h !== null)
      .sort((a, b) => {
        const aDanger = Boolean(a.isDangerous || isDangerousHerb(a.slug));
        const bDanger = Boolean(b.isDangerous || isDangerousHerb(b.slug));
        return Number(bDanger) - Number(aDanger);
      });
    return [...new Set(sorted.map((h) => h.name))];
  }

  async function checkBottleAgainstMed(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    const matchedNames = prioritizeMatchedHerbs(data.ingredients);
    const parsedDrugs = dedupeRegimenTerms(medInput.split(/[,;]+/));
    const drugsToCheck =
      parsedDrugs.length > 0
        ? parsedDrugs.slice(0, 10)
        : medInput.trim().length >= 2
          ? [medInput.trim()]
          : [];
    if (matchedNames.length === 0 || drugsToCheck.length === 0) {
      invalidateMedCheck();
      setMedError(t("medCheckNeedInput"));
      return;
    }

    const gen = ++medGenRef.current;
    medAbortRef.current?.abort();
    const controller = new AbortController();
    medAbortRef.current = controller;

    setCheckingMed(true);
    setMedError(null);
    setMedResult(null);
    try {
      const res = await fetch("/api/interactions/check-stack", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-locale": locale },
        body: JSON.stringify({
          herbs: matchedNames.slice(0, 10),
          drugs: drugsToCheck,
          locale,
        }),
        signal: controller.signal,
      });
      if (gen !== medGenRef.current) return;
      const payload = (await res.json()) as StackMatchResult & {
        error?: string;
      };
      if (gen !== medGenRef.current) return;
      if (!res.ok) {
        setMedResult(null);
        setMedError(payload.error || t("errorGeneric"));
        return;
      }
      setMedResult(payload);
    } catch {
      if (gen !== medGenRef.current) return;
      setMedResult(null);
      setMedError(t("errorGeneric"));
    } finally {
      if (gen === medGenRef.current) {
        setCheckingMed(false);
        if (medAbortRef.current === controller) {
          medAbortRef.current = null;
        }
      }
    }
  }

  const matchedHerbNames = data ? prioritizeMatchedHerbs(data.ingredients) : [];
  const matchedHerbsCount = matchedHerbNames.length;
  const uncheckedExtraHerbs = matchedHerbNames.slice(10);

  const medTokenParts = medInput.split(/[,;]+/);
  const activeMedQuery = (medTokenParts[medTokenParts.length - 1] ?? "").trim();
  const committedMedTokens = medTokenParts
    .slice(0, -1)
    .map((s) => s.trim())
    .filter(Boolean);
  const medSuggestions =
    activeMedQuery.length >= 2
      ? matchMedicationSuggestions(activeMedQuery, fr, {
          exclude: committedMedTokens,
          limit: 6,
        })
      : [];
  const showMedSuggestions = medFocused && medSuggestions.length > 0;
  const activeMedOptionId =
    showMedSuggestions && activeMedIndex >= 0
      ? `npn-med-option-${activeMedIndex}`
      : undefined;

  function selectMedSuggestion(entry: MedicationSuggestionMatch) {
    const nextTokens = dedupeRegimenTerms([...committedMedTokens, entry.label]);
    setMedInput(nextTokens.join(", "));
    setMedFocused(false);
    setActiveMedIndex(-1);
    invalidateMedCheck();
  }

  const matchedSafeHerbNames = data
    ? [
        ...new Set(
          data.ingredients
            .filter(
              (i) =>
                i.matchedHerb !== null && !isDangerousHerb(i.matchedHerb.slug)
            )
            .map((i) => i.matchedHerb!.name)
        ),
      ]
    : [];

  const syncBottleToSession = () => {
    const current = readSessionStack();
    const typedDrugs = dedupeRegimenTerms(medInput.split(/[,;]+/));
    const mergedHerbs = dedupeRegimenTerms([
      ...matchedSafeHerbNames,
      ...current.herbs,
    ]);
    const mergedDrugs = dedupeRegimenTerms([...typedDrugs, ...current.drugs]);
    writeSessionStack(mergedHerbs, mergedDrugs);
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void lookupNpn(npnInput);
        }}
        className="glass-panel-hero no-print rounded-2xl p-5 sm:p-6"
      >
        <label
          htmlFor="npn-number-input"
          className="text-sm font-medium text-foreground"
        >
          {t("inputLabel")}
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Input
              id="npn-number-input"
              value={npnInput}
              onChange={(e) => {
                setNpnInput(e.target.value);
                npnGenRef.current += 1;
                npnAbortRef.current?.abort();
                npnAbortRef.current = null;
                setLoading(false);
                setError(null);
                setData(null);
                invalidateMedCheck();
              }}
              placeholder={t("inputPlaceholder")}
              inputMode="numeric"
              className="h-11 pr-10"
            />
            {npnInput && (
              <button
                type="button"
                onClick={() => {
                  setNpnInput("");
                  npnGenRef.current += 1;
                  npnAbortRef.current?.abort();
                  npnAbortRef.current = null;
                  setLoading(false);
                  setError(null);
                  setData(null);
                  invalidateMedCheck();
                }}
                aria-label={fr ? "Effacer le numéro NPN" : "Clear NPN input"}
                className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ClearIcon className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <Button type="submit" disabled={loading} className="min-h-11">
            <FileSearch className="mr-1.5 size-4" />
            {loading ? t("searchingButton") : t("searchButton")}
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground">{t("samplesLabel")}</span>
          {SAMPLE_NPNS.map((sample) => (
            <button
              key={sample.npn}
              type="button"
              onClick={() => {
                setNpnInput(sample.npn);
                void lookupNpn(sample.npn);
              }}
              className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-2 text-foreground"
            >
              {sample.npn} · {t(sample.labelKey)}
            </button>
          ))}
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
      </form>

      {loading && !data && (
        <div
          role="status"
          aria-live="polite"
          className="herbarium-card space-y-4 p-5 sm:p-6"
        >
          <div className="h-5 w-40 animate-pulse rounded bg-muted" />
          <div className="h-7 w-2/3 animate-pulse rounded bg-muted" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="h-20 animate-pulse rounded-xl bg-muted/70" />
            <div className="h-20 animate-pulse rounded-xl bg-muted/70" />
          </div>
        </div>
      )}

      {data && (
        <div
          aria-busy={loading}
          className={cn(
            "space-y-6 rounded-2xl border border-border bg-card p-5 transition-opacity sm:p-6",
            loading && "pointer-events-none opacity-60"
          )}
        >
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                  NPN {data.npn}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                    data.status.active
                      ? "border-green-300 bg-green-50 text-green-900 dark:border-green-800 dark:bg-green-950/40 dark:text-green-200"
                      : "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                  }`}
                >
                  {data.status.active ? (
                    <CheckCircle2 className="size-3.5" />
                  ) : (
                    <AlertTriangle className="size-3.5" />
                  )}
                  {data.status.label}
                </span>
              </div>
              <h2 className="mt-2 text-2xl font-semibold text-foreground">
                {data.productName}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {[data.companyName, data.dosageForm, data.submissionType]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {[
                  data.licenceDate
                    ? `${locale === "fr" ? "Homologation" : "Licensed"}: ${data.licenceDate}`
                    : null,
                  data.revisedDate
                    ? `${locale === "fr" ? "Révisé" : "Revised"}: ${data.revisedDate}`
                    : null,
                  data.checkedAt
                    ? `${locale === "fr" ? "Vérifié via LNHPD" : "Checked"}: ${data.checkedAt.slice(0, 10)}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <a
              href={data.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              {t("officialRecordLink")}
              <ExternalLink className="size-3.5" />
            </a>
          </div>

          <dl className="grid grid-cols-1 gap-2 rounded-xl border border-border/80 bg-muted/20 p-3 text-xs sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-foreground">
                {locale === "fr"
                  ? "Statut de la licence Santé Canada :"
                  : "Health Canada licence status:"}
              </dt>
              <dd className="mt-0.5 text-muted-foreground">
                {data.status.label}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-foreground">
                {locale === "fr"
                  ? "Statut de commercialisation :"
                  : "Market status:"}
              </dt>
              <dd className="mt-0.5 text-muted-foreground">
                {locale === "fr"
                  ? "Non transmis par l'API JSON publique BDPSNH — vérifier sur la fiche officielle Santé Canada"
                  : "Not reported via public LNHPD JSON API — verify on official Health Canada page"}
              </dd>
            </div>
          </dl>

          {!data.status.active && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50/80 p-4 text-xs leading-relaxed text-red-950 dark:border-red-800 dark:bg-red-950/30 dark:text-red-100"
            >
              <p className="font-semibold">
                {locale === "fr"
                  ? "Attention : cette licence NPN n'est pas active dans le registre de Santé Canada"
                  : "Warning: This NPN licence is NOT currently Active in Health Canada's register"}
              </p>
              <p className="mt-1">
                {locale === "fr"
                  ? "Une licence suspendue, discontinuée ou annulée signifie que le produit n'est peut-être plus autorisé à la vente au Canada. Demandez conseil à un pharmacien avant utilisation."
                  : "A suspended, discontinued, or cancelled status means this product may no longer be authorized for sale in Canada. Check the product bottle and ask a pharmacist before use."}
              </p>
            </div>
          )}

          <div className="rounded-lg border border-border/70 bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground space-y-1">
            <p>
              {locale === "fr"
                ? "Portée réglementaire (statut de licence vs statut de commercialisation) : un numéro de produit naturel (NPN) atteste de l'homologation d'une formule auprès de Santé Canada — il ne garantit pas que le produit est actuellement vendu sur le marché, que chaque lot correspond exactement à la licence ni qu'il convient sans danger à vos médicaments."
                : "Regulatory scope (licence status vs market status): a Health Canada NPN confirms regulatory authorization of a formulation — it does NOT establish that the product is actively marketed today, that every retail bottle matches the licensed specification, or personal suitability alongside your medications."}
            </p>
          </div>

          {/* Partial upstream failure banner */}
          {data.partial && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
            >
              <p className="font-semibold">
                {locale === "fr"
                  ? "Fiche partielle : certaines données de Santé Canada ou de correspondance n'ont pas pu être chargées."
                  : "Incomplete record: some Health Canada sections or interaction checks could not be loaded."}
              </p>
              <p className="mt-1 opacity-90">
                {locale === "fr"
                  ? "Ne considérez pas une section absente ou vide comme une absence de mise en garde. Consultez la fiche officielle Santé Canada ou un pharmacien."
                  : "Do not interpret missing or empty sections as absence of ingredients or cautions. Verify the official Health Canada listing or ask a pharmacist."}
              </p>
            </div>
          )}

          {/* Medicinal Ingredients */}
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <FlaskConical className="size-4 text-primary" />
              {t("ingredientsHeading")}{" "}
              {data.sectionStatus?.ingredients === "unavailable"
                ? ""
                : `(${data.ingredients.length})`}
            </h3>
            {data.sectionStatus?.ingredients === "unavailable" ? (
              <p
                role="alert"
                className="mt-2 rounded-lg border border-amber-300 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
              >
                {locale === "fr"
                  ? "Les ingrédients médicinaux n'ont pas pu être récupérés depuis le registre de Santé Canada."
                  : "Medicinal ingredients could not be loaded from Health Canada right now."}
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {data.ingredients.map((ing, idx) => (
                  <li
                    key={`${ing.name}-${idx}`}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-border/80 bg-background/60 p-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {ing.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {[
                          ing.quantity && ing.unit
                            ? `${ing.quantity} ${ing.unit}`
                            : null,
                          ing.dhe && ing.dheUnit
                            ? `DHE/QBE ${ing.dhe} ${ing.dheUnit}`
                            : null,
                          ing.potencyAmount && ing.potencyConstituent
                            ? `${ing.potencyAmount} ${ing.potencyUnit ?? ""} ${ing.potencyConstituent}`
                            : null,
                          ing.sourceMaterial,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    {ing.matchedHerb &&
                      (() => {
                        const herbDanger = isDangerousHerb(
                          ing.matchedHerb.slug
                        );
                        return (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link
                              href={`/herbs/${ing.matchedHerb.slug}`}
                              className={
                                herbDanger
                                  ? "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/15 sm:min-h-9"
                                  : "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/15 sm:min-h-9"
                              }
                            >
                              {herbDanger ? (
                                <AlertTriangle
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Leaf className="size-3.5" aria-hidden="true" />
                              )}
                              <span>{ing.matchedHerb.name}</span>
                              {herbDanger && (
                                <span className="rounded bg-destructive/20 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                                  {fr ? "Toxique" : "Toxic"}
                                </span>
                              )}
                              {!herbDanger &&
                                ing.matchedHerb.interactionCount > 0 && (
                                  <span className="opacity-80">
                                    ({ing.matchedHerb.interactionCount})
                                  </span>
                                )}
                            </Link>
                            <NpnHerbGardenToggle
                              herb={ing.matchedHerb}
                              fr={fr}
                            />
                          </div>
                        );
                      })()}
                  </li>
                ))}
              </ul>
            )}
            {data.herbMatchingTruncated &&
              (data.unscannedIngredients?.length ?? 0) > 0 && (
                <div
                  role="alert"
                  className="mt-2.5 rounded-lg border border-amber-300 bg-amber-50/80 p-3 text-xs text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100"
                >
                  {locale === "fr"
                    ? `Plafond de correspondance atteint (${data.resolvedBotanicalsCount ?? 20} sur ${data.totalUniqueBotanicals ?? 20} ingrédients uniques analysés). Ingrédients non vérifiés automatiquement : ${(data.unscannedIngredients ?? []).join(", ")} — vérifiez-les dans le vérificateur multi-plantes ou avec votre pharmacien.`
                    : `Botanical matching limit reached (${data.resolvedBotanicalsCount ?? 20} of ${data.totalUniqueBotanicals ?? 20} unique ingredients screened). Unscanned ingredients were not automatically checked: ${(data.unscannedIngredients ?? []).join(", ")} — screen them separately or review the full bottle label with a pharmacist.`}
                </div>
              )}
            {data.herbMatchingUnavailable && (
              <p className="mt-2 text-xs text-amber-800 dark:text-amber-300">
                {locale === "fr"
                  ? "La correspondance avec les fiches d'interactions HerbAlly est temporairement indisponible."
                  : "HerbAlly interaction cross-referencing is temporarily unavailable."}
              </p>
            )}
          </div>

          {/* Quick Medication Cross-Check */}
          {matchedHerbsCount > 0 && (
            <form
              onSubmit={checkBottleAgainstMed}
              className="no-print rounded-xl border border-primary/30 bg-primary/5 p-4"
            >
              <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                <Pill className="size-4 text-primary" />
                {t("medCheckTitle")}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("medCheckSubtitle")}
              </p>
              {uncheckedExtraHerbs.length > 0 && (
                <div
                  role="alert"
                  className="mt-2.5 rounded-lg border border-amber-300 bg-amber-50/80 px-3 py-2 text-xs text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100"
                >
                  {locale === "fr"
                    ? `Limite de vérification rapide atteinte (10 plantes max). Plantes supplémentaires non vérifiées ici — utilisez le vérificateur multi-plantes : ${uncheckedExtraHerbs.join(", ")}.`
                    : `Quick check covers the first 10 matched botanicals only. Unchecked botanicals in this bottle (${uncheckedExtraHerbs.join(", ")}) must be reviewed separately or with your pharmacist.`}
                </div>
              )}
              {sessionDrugs.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMedInput(sessionDrugs.join(", "));
                      invalidateMedCheck();
                    }}
                    className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full border border-primary/35 bg-background/80 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10 sm:min-h-9"
                  >
                    <Pill className="size-3.5" aria-hidden="true" />
                    <span>
                      {fr
                        ? `Utiliser mes médicaments de session (${sessionDrugs.join(", ")})`
                        : `Use session meds (${sessionDrugs.join(", ")})`}
                    </span>
                  </button>
                </div>
              )}
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Input
                    id="npn-med-input"
                    role="combobox"
                    aria-label={t("medCheckPlaceholder")}
                    aria-autocomplete="list"
                    aria-expanded={showMedSuggestions}
                    aria-controls={
                      showMedSuggestions ? "npn-med-listbox" : undefined
                    }
                    aria-activedescendant={activeMedOptionId}
                    value={medInput}
                    onFocus={() => setMedFocused(true)}
                    onBlur={() => {
                      setMedFocused(false);
                      setActiveMedIndex(-1);
                    }}
                    onChange={(e) => {
                      setMedInput(e.target.value);
                      setMedFocused(true);
                      setActiveMedIndex(-1);
                      invalidateMedCheck();
                    }}
                    onKeyDown={(e) => {
                      if (!showMedSuggestions) return;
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
                        e.preventDefault();
                        setMedFocused(false);
                        setActiveMedIndex(-1);
                      } else if (
                        e.key === "Enter" &&
                        activeMedIndex >= 0 &&
                        medSuggestions[activeMedIndex]
                      ) {
                        e.preventDefault();
                        selectMedSuggestion(medSuggestions[activeMedIndex]);
                      }
                    }}
                    placeholder={t("medCheckPlaceholder")}
                    className="h-11 bg-background pr-10"
                  />
                  {showMedSuggestions && (
                    <ul
                      id="npn-med-listbox"
                      role="listbox"
                      aria-label={
                        fr
                          ? "Suggestions de médicaments"
                          : "Medication suggestions"
                      }
                      className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
                    >
                      {medSuggestions.map((entry, idx) => {
                        const active = idx === activeMedIndex;
                        return (
                          <li
                            key={entry.canonicalEn}
                            id={`npn-med-option-${idx}`}
                            role="option"
                            aria-selected={active}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              selectMedSuggestion(entry);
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
                  {medInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setMedInput("");
                        setMedFocused(false);
                        setActiveMedIndex(-1);
                        invalidateMedCheck();
                      }}
                      aria-label={
                        fr ? "Effacer le médicament" : "Clear medication input"
                      }
                      className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <ClearIcon className="size-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <Button
                  type="submit"
                  disabled={checkingMed}
                  className="min-h-11"
                >
                  {checkingMed ? t("checkingMedButton") : t("checkMedButton")}
                </Button>
              </div>
              {medError && (
                <p role="alert" className="mt-2 text-xs text-destructive">
                  {medError}
                </p>
              )}
              {medResult && (
                <div className="mt-3 space-y-2">
                  {medResult.quarantinedHerbs &&
                    medResult.quarantinedHerbs.length > 0 && (
                      <div
                        role="alert"
                        className="space-y-2 rounded-lg border border-destructive/60 bg-destructive/10 p-3 text-xs text-foreground"
                      >
                        <p className="flex items-center gap-1.5 font-bold uppercase tracking-wide text-destructive">
                          <AlertTriangle
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {locale === "fr"
                              ? "Quarantaine toxicologique — ne pas consommer"
                              : "Toxicological quarantine — do not consume"}
                          </span>
                        </p>
                        {medResult.quarantinedHerbs.map((q) => (
                          <div
                            key={`npn-q-${q.herbSlug}`}
                            className="space-y-1 rounded border border-destructive/35 bg-background/95 p-2.5"
                          >
                            <div className="font-semibold text-foreground">
                              {q.herbName}
                            </div>
                            <p className="text-muted-foreground">{q.reason}</p>
                            {q.parts && (
                              <p className="font-medium text-foreground">
                                {locale === "fr"
                                  ? `Parties concernées : ${q.parts}`
                                  : `Hazardous parts: ${q.parts}`}
                              </p>
                            )}
                            <p className="tabular-nums font-medium text-destructive">
                              {locale === "fr"
                                ? `Urgence : ${q.emergencyContacts?.emergency ?? "911"} · CAPQ (Québec) : 1-800-463-5060 · Canada : ${q.emergencyContacts?.canadaPoisonControl ?? "1-844-764-7669"} · É.-U. : ${q.emergencyContacts?.usPoisonControl ?? "1-800-222-1222"}`
                                : `Emergency: ${q.emergencyContacts?.emergency ?? "911"} · Canada Poison Control: ${q.emergencyContacts?.canadaPoisonControl ?? "1-844-764-7669"} · Quebec CAPQ: 1-800-463-5060 · US: ${q.emergencyContacts?.usPoisonControl ?? "1-800-222-1222"}`}
                            </p>
                            <Link
                              href={`/herbs/${q.herbSlug}`}
                              className="inline-block font-semibold text-destructive hover:underline"
                            >
                              {locale === "fr"
                                ? "Lire l'avis toxicologique →"
                                : "Read toxicological safety notice →"}
                            </Link>
                          </div>
                        ))}
                      </div>
                    )}
                  {medResult.stackAlerts &&
                    medResult.stackAlerts.length > 0 && (
                      <div role="alert" className="space-y-2">
                        {medResult.stackAlerts.map((alert) => (
                          <div
                            key={alert.code}
                            className="rounded-lg border border-amber-300 bg-amber-50/80 p-3 text-xs text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold">
                                {alert.title}
                              </span>
                              <span className="font-semibold uppercase">
                                {formatInteractionSeverity(
                                  alert.severity,
                                  locale
                                )}
                              </span>
                            </div>
                            <p className="mt-1">{alert.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  {medResult.withheld && medResult.withheld.length > 0 && (
                    <div role="alert" className="space-y-2">
                      {medResult.withheld.map((w, idx) => (
                        <div
                          key={`${w.herbSlug}-${w.drugInput}-${idx}`}
                          className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-foreground"
                        >
                          <div className="font-semibold">
                            {w.herbName} + {w.drugInput}
                          </div>
                          <p className="mt-1 text-muted-foreground">
                            {locale === "fr"
                              ? "Fiche retenue pour citation retirée ou en révision de sécurité — ne considérez pas cette combinaison comme sécuritaire sans avis d'un pharmacien."
                              : "Interaction summary withheld due to retracted citation review — do not treat this combination as safe without pharmacist review."}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                  {medResult.conflicts && medResult.conflicts.length > 0 && (
                    <div role="alert" className="space-y-2">
                      {medResult.conflicts.flatMap((c) =>
                        c.records.map((r, idx) => (
                          <div
                            key={`${c.herbSlug}-${r.drugName}-${idx}`}
                            className="rounded-lg border border-amber-300 bg-background p-3 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-foreground">
                                {r.herbName} + {r.drugName}
                              </span>
                              <span className="font-semibold uppercase text-amber-800 dark:text-amber-300">
                                {formatInteractionSeverity(r.severity, locale)}
                              </span>
                            </div>
                            {r.publicationStatus &&
                              r.publicationStatus !== "published" && (
                                <p className="mt-1 font-medium text-amber-800 dark:text-amber-300">
                                  {locale === "fr"
                                    ? "Signal hérité ou en révision (non signé par clinicien)"
                                    : "Unreviewed legacy or quarantined signal (not clinician-signed)"}
                                </p>
                              )}
                            <p className="mt-1 text-muted-foreground">
                              {r.description}
                            </p>
                            <Link
                              href={r.pairUrl}
                              className="mt-1.5 inline-block font-medium text-primary hover:underline"
                            >
                              {t("readInteractionDetails")} →
                            </Link>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                  {medResult.matches.length > 0 ? (
                    medResult.matches.map((m, i) => (
                      <div
                        key={`${m.herbSlug}-${i}`}
                        className="rounded-lg border border-amber-300 bg-background p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">
                            {m.herbName} + {m.drugName}
                          </span>
                          <span className="font-semibold uppercase text-amber-800 dark:text-amber-300">
                            {formatInteractionSeverity(m.severity, locale)}
                          </span>
                        </div>
                        {m.publicationStatus &&
                          m.publicationStatus !== "published" && (
                            <p className="mt-1 font-medium text-amber-800 dark:text-amber-300">
                              {locale === "fr"
                                ? "Signal hérité non signé par un clinicien"
                                : "Unreviewed legacy signal (not clinician-signed)"}
                            </p>
                          )}
                        <p className="mt-1 text-muted-foreground">
                          {m.description}
                        </p>
                        <Link
                          href={m.pairUrl}
                          className="mt-1.5 inline-block font-medium text-primary hover:underline"
                        >
                          {t("readInteractionDetails")} →
                        </Link>
                      </div>
                    ))
                  ) : (medResult.quarantinedHerbs?.length ?? 0) === 0 &&
                    (medResult.conflicts?.length ?? 0) === 0 &&
                    (medResult.withheld?.length ?? 0) === 0 &&
                    (medResult.stackAlerts?.length ?? 0) === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      {t("medCheckNoMatches")}
                    </p>
                  ) : null}
                </div>
              )}

              {matchedSafeHerbNames.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-primary/20 pt-3">
                  <Link
                    href="/herb-drug-interactions#stack-checker"
                    onClick={syncBottleToSession}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "glass-pill min-h-11 gap-1.5 rounded-full px-3.5 text-xs sm:min-h-9"
                    )}
                  >
                    <Layers
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      {fr
                        ? "Ouvrir tout dans le vérificateur multiple"
                        : "Open all in Full Stack Checker"}
                    </span>
                  </Link>
                  <Link
                    href="/surgery-planner?from=stack"
                    onClick={syncBottleToSession}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "glass-pill min-h-11 gap-1.5 rounded-full px-3.5 text-xs sm:min-h-9"
                    )}
                  >
                    <CalendarClock
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      {fr
                        ? "Vérifier les délais avant chirurgie"
                        : "Check Pre-Surgery Washout"}
                    </span>
                  </Link>
                </div>
              )}
            </form>
          )}

          {/* Recommended Uses */}
          {(data.purposes.length > 0 ||
            data.sectionStatus?.purposes === "unavailable") && (
            <div>
              <h3 className="text-base font-semibold text-foreground">
                {t("purposesHeading")}
              </h3>
              {data.sectionStatus?.purposes === "unavailable" ? (
                <p
                  role="alert"
                  className="mt-2 rounded-lg border border-amber-300 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
                >
                  {locale === "fr"
                    ? "Les usages recommandés par Santé Canada n'ont pas pu être chargés."
                    : "Recommended uses could not be loaded from Health Canada right now."}
                </p>
              ) : (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {data.purposes.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Official Health Canada Risks / Cautions */}
          {data.nonMedicinalIngredients &&
            data.nonMedicinalIngredients.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  {locale === "fr"
                    ? "Ingrédients non médicinaux (excipients / allergènes possibles)"
                    : "Non-medicinal ingredients (excipients / potential allergens)"}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {data.nonMedicinalIngredients.join(", ")}
                </p>
              </div>
            )}

          {(data.risks.length > 0 ||
            data.sectionStatus?.risks === "unavailable") && (
            <div>
              <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                <ShieldAlert className="size-4 text-amber-600" />
                {t("risksHeading")}
              </h3>
              {data.sectionStatus?.risks === "unavailable" ? (
                <p
                  role="alert"
                  className="mt-2 rounded-lg border border-amber-300 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
                >
                  {locale === "fr"
                    ? "Les mises en garde et énoncés de risque officiels de Santé Canada n'ont pas pu être chargés. Consultez la fiche officielle ou demandez conseil à un pharmacien."
                    : "Official Health Canada cautions and risk statements could not be loaded right now. Check the official Health Canada record or ask a pharmacist."}
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {data.risks.map((r, i) => (
                    <li
                      key={`${r.text}-${i}`}
                      className="rounded-lg border border-border/70 bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground"
                    >
                      {r.type && (
                        <span className="mr-1.5 font-semibold text-foreground">
                          {r.type}:
                        </span>
                      )}
                      {r.text}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {((data.doses && data.doses.length > 0) ||
            data.sectionStatus?.doses === "unavailable") && (
            <div>
              <h3 className="text-base font-semibold text-foreground">
                {locale === "fr"
                  ? "Posologie adulte autorisée (Santé Canada)"
                  : "Authorised Adult Labelled Dosage (Health Canada)"}
              </h3>
              {data.sectionStatus?.doses === "unavailable" ? (
                <p
                  role="alert"
                  className="mt-2 rounded-lg border border-amber-300 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
                >
                  {locale === "fr"
                    ? "Les directives posologiques de Santé Canada n'ont pas pu être chargées pour le moment."
                    : "Health Canada labelled dosage directions could not be loaded right now."}
                </p>
              ) : (
                <div className="mt-2 space-y-1.5">
                  <ul className="space-y-1.5">
                    {data.doses.map((d, i) => {
                      const amount =
                        d.quantity != null
                          ? `${d.quantity}${d.unit ? ` ${d.unit}` : ""}`
                          : d.unit || null;
                      const freq =
                        d.frequency != null
                          ? `${d.frequency}${d.frequencyUnit ? ` ${d.frequencyUnit}` : ""}`
                          : d.frequencyUnit || null;
                      const line = [
                        d.population || (fr ? "Adultes (18+)" : "Adults (18+)"),
                        amount,
                        freq,
                      ]
                        .filter(Boolean)
                        .join(" · ");
                      return (
                        <li
                          key={`${line}-${i}`}
                          className="rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-xs text-muted-foreground"
                        >
                          {line}
                        </li>
                      );
                    })}
                  </ul>
                  <p className="text-[11px] text-muted-foreground">
                    {locale === "fr"
                      ? "Posologie issue de la licence BDPSNH pour adultes — vérifiez toujours l'étiquette physique du flacon."
                      : "Official LNHPD product licence adult directions — always verify your physical bottle label."}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="no-print flex justify-end border-t border-border/60 pt-4">
            <PrintPageButton locale={fr ? "fr" : "en"} />
          </div>
          <div className="print-only">
            <PrintSafetyFooter locale={fr ? "fr" : "en"} />
          </div>
        </div>
      )}
    </div>
  );
}
