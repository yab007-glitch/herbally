"use client";

import { LocalizedLink } from "@/components/i18n/localized-link";

import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { Calculator, Info, Leaf, Sprout } from "lucide-react";
import { AlertTriangle } from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { UserInteractionAlert } from "@/components/herbs/user-interaction-alert";
import { PrintPageButton } from "@/components/shared/print-page-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  DOSAGE_FORMULAS,
  type FormulaKey,
} from "@/lib/constants/dosage-formulas";
import {
  buildAdultReferenceDose,
  type DoseResult,
} from "@/lib/utils/dosage-calculations";
import {
  assessDoseEligibility,
  MINIMUM_DOSE_AGE_YEARS,
} from "@/lib/utils/dosage-safety";
import {
  matchCalculatorBlockedInput,
  type DangerousHerb,
} from "@/lib/data/dangerous-herbs";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import {
  getGarden,
  subscribeGarden,
  type GardenHerb,
} from "@/lib/garden/local-garden";
import { useLocale, useTranslations } from "next-intl";
import {
  useDefaultPatientProfile,
  AutoFillBadge,
  SaveCalcButton,
} from "./profile-integration";
import { PrintSafetyFooter } from "@/components/shared/print-safety-footer";
import { ApothecaryEmptyIllustration } from "@/components/graphics/apothecary-empty-illustration";

const unitOptions = ["mg", "ml", "g", "drops"] as const;

const MAX_PLAUSIBLE_ADULT_DOSE: Record<(typeof unitOptions)[number], number> = {
  mg: 100_000,
  g: 1_000,
  ml: 1_000,
  drops: 1_000,
};

const EMPTY_GARDEN: GardenHerb[] = [];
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

const DOSAGE_FORM_FR: Record<string, string> = {
  capsule: "capsule",
  capsules: "capsules",
  tablet: "comprimé",
  tablets: "comprimés",
  tea: "infusion / tisane",
  infusion: "infusion",
  decoction: "décoction",
  tincture: "teinture",
  extract: "extrait",
  standardized_extract: "extrait standardisé",
  fluid_extract: "extrait fluide",
  dry_extract: "extrait sec",
  powder: "poudre",
  oil: "huile",
  essential_oil: "huile essentielle",
  root: "racine",
  dried_root: "racine séchée",
  leaf: "feuille",
  dried_leaf: "feuille séchée",
  seed: "graine",
  berry: "baie",
  syrup: "sirop",
  lozenge: "pastille",
  softgel: "capsule molle",
  gummy: "gomme",
  topical: "usage topique",
  cream: "crème",
  ointment: "onguent",
  poultice: "cataplasme",
};

function formatDosageForm(form: string, fr: boolean): string {
  const normalized = form
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (fr && DOSAGE_FORM_FR[normalized]) {
    return DOSAGE_FORM_FR[normalized];
  }
  return form.replace(/_/g, " ");
}

interface HerbSearchSuggestion {
  id: string;
  slug: string;
  name: string;
  scientific_name: string | null;
  isDangerous?: boolean;
}

type PrefillData = {
  slug?: string;
  herbName: string;
  adultDose: string;
  doseUnit: "mg" | "ml" | "g" | "drops";
  dosageAdultRaw: string | null;
  dosageRange: {
    low: number;
    high: number;
    unit: "mg" | "ml" | "g" | "drops";
  } | null;
  dosageForms: string[];
  verified: boolean;
} | null;

type SafetyBlockState =
  | { type: "dangerous_herb"; slug: string; entry: DangerousHerb }
  | { type: "non_dosable"; slug: string }
  | { type: "pediatric_unavailable"; ageYears: number }
  | { type: "age_unverified" }
  | null;

interface CalculationSnapshot {
  id: number;
  result: DoseResult;
  herbName: string;
  adultDose: string;
  doseUnit: (typeof unitOptions)[number];
  weightKg: number | null;
  ageYears: number | null;
  heightCm: number | null;
  formula: FormulaKey;
  isMonographOrigin: boolean;
}

export function DoseCalculatorForm({ prefill }: { prefill?: PrefillData }) {
  const t = useTranslations();
  const locale = useLocale();
  const fr = locale === "fr";
  const unitLabel = (u: string) =>
    u === "drops" ? t("calculatorForm.drops") : u;
  const [activeHerbSlug, setActiveHerbSlug] = useState<string | null>(
    prefill?.slug ?? null
  );
  const [herbName, setHerbName] = useState(prefill?.herbName ?? "");
  const [adultDose, setAdultDose] = useState(prefill?.adultDose ?? "");
  const [doseUnit, setDoseUnit] = useState<(typeof unitOptions)[number]>(
    prefill?.doseUnit ?? "mg"
  );
  const [isMonographDoseActive, setIsMonographDoseActive] = useState(
    Boolean(prefill?.verified && prefill.adultDose.trim() !== "")
  );
  const [ageYears, setAgeYears] = useState("");
  const selectedFormula: FormulaKey = "adult_reference";
  const [snapshot, setSnapshot] = useState<CalculationSnapshot | null>(null);
  const snapshotSeqRef = useRef(0);
  const [error, setError] = useState<string | null>(null);
  /** Set when dangerous/non-dosable herb or age gate blocks calculation. */
  const [safetyBlock, setSafetyBlock] = useState<SafetyBlockState>(null);
  const [autoFilled, setAutoFilled] = useState(false);
  const { profile, loaded: profileLoaded } = useDefaultPatientProfile();
  const dirtyFieldsRef = useRef({ age: false });
  const appliedProfileRef = useRef(false);
  const unitRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [herbSuggestions, setHerbSuggestions] = useState<
    HerbSearchSuggestion[]
  >([]);
  const [isSearchingHerbs, setIsSearchingHerbs] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suppressSearchRef = useRef(false);
  const gardenHerbs = useSyncExternalStore(
    subscribeGarden,
    getStableGardenSnapshot,
    () => EMPTY_GARDEN
  );
  const safeGardenHerbs = gardenHerbs.filter((h) => !isDangerousHerb(h.slug));

  const liveBlockedHerb = matchCalculatorBlockedInput(herbName);

  useEffect(() => {
    const trimmed = herbName.trim();
    if (
      !showSuggestions ||
      suppressSearchRef.current ||
      trimmed.length < 2 ||
      typeof fetch !== "function"
    ) {
      suppressSearchRef.current = false;
      setHerbSuggestions([]);
      setIsSearchingHerbs(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearchingHerbs(true);
      try {
        const res = await fetch(
          `/api/herbs/search?q=${encodeURIComponent(trimmed)}&limit=6&locale=${fr ? "fr" : "en"}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          setHerbSuggestions([]);
          return;
        }
        const data = (await res.json()) as HerbSearchSuggestion[];
        if (!controller.signal.aborted && Array.isArray(data)) {
          setHerbSuggestions(data.filter((item) => !item.isDangerous));
        }
      } catch {
        if (!controller.signal.aborted) {
          setHerbSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearchingHerbs(false);
        }
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [herbName, showSuggestions, fr]);

  function invalidateCalculation() {
    setSnapshot(null);
    setSafetyBlock(null);
    setError(null);
  }

  useEffect(() => {
    if (!profileLoaded || !profile || appliedProfileRef.current) return;
    appliedProfileRef.current = true;

    let changed = false;
    if (profile.age_years && !dirtyFieldsRef.current.age) {
      setAgeYears(String(profile.age_years));
      changed = true;
    }

    if (changed) {
      setAutoFilled(true);
      setSnapshot(null);
      setSafetyBlock(null);
      setError(null);
    }
  }, [profileLoaded, profile]);

  function handleCalculate() {
    setError(null);
    setSnapshot(null);
    setSafetyBlock(null);

    // 1) Hazard precedence: block dangerous or non-dosable free-text herbs
    // before age or adult-dose checks so toxic plants never get a benign error.
    const blockedHerb = matchCalculatorBlockedInput(herbName);
    if (blockedHerb) {
      if (blockedHerb.kind === "dangerous") {
        setSafetyBlock({
          type: "dangerous_herb",
          slug: blockedHerb.slug,
          entry: blockedHerb.entry,
        });
      } else {
        setSafetyBlock({ type: "non_dosable", slug: blockedHerb.slug });
      }
      return;
    }

    // 2) Age gate BEFORE adult-dose validation: newborn/infant (0), minor (<18),
    // and unverified/unknown/out-of-range ages all fail closed distinctly.
    const trimmedAge = ageYears.trim();
    const parsedAge = trimmedAge === "" ? null : Number(trimmedAge);
    const eligibility = assessDoseEligibility(parsedAge);
    if (eligibility.status === "pediatric_unavailable") {
      setSafetyBlock({
        type: "pediatric_unavailable",
        ageYears: eligibility.ageYears,
      });
      return;
    }
    if (eligibility.status === "age_unverified") {
      setSafetyBlock({ type: "age_unverified" });
      return;
    }

    // 3) Validate positive finite adult reference dose & plausibility upper bound
    const dose = parseFloat(adultDose);
    const maxDose = MAX_PLAUSIBLE_ADULT_DOSE[doseUnit];
    if (!Number.isFinite(dose) || dose <= 0) {
      setError(t("calculator.errors.invalidDose"));
      return;
    }
    if (dose > maxDose) {
      setError(
        locale === "fr"
          ? `La dose adulte saisie (${dose} ${unitLabel(doseUnit)}) dépasse le maximum plausible (${maxDose.toLocaleString("fr-CA")} ${unitLabel(doseUnit)}). Vérifiez l'unité et l'étiquette.`
          : `Entered adult dose (${dose} ${unitLabel(doseUnit)}) exceeds the plausible maximum (${maxDose.toLocaleString("en-CA")} ${unitLabel(doseUnit)}). Check the unit and product label.`
      );
      return;
    }

    try {
      const calcResult = buildAdultReferenceDose({
        adultDose: dose,
        unit: doseUnit,
        ageYears: eligibility.ageYears,
        weightKg: null,
        heightCm: null,
      });

      snapshotSeqRef.current += 1;
      setSnapshot({
        id: snapshotSeqRef.current,
        result: calcResult,
        herbName,
        adultDose,
        doseUnit,
        weightKg: null,
        ageYears: eligibility.ageYears,
        heightCm: null,
        formula: selectedFormula,
        isMonographOrigin: isMonographDoseActive && Boolean(prefill?.verified),
      });
    } catch {
      setError(t("calculator.errors.calculationError"));
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_400px]">
      {/* Form */}
      <Card className="no-print glass-panel-hero">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-serif text-xl font-medium">
            <Calculator className="size-5 text-primary" aria-hidden="true" />
            {t("calculatorForm.calculatedDose")}
          </CardTitle>
          <CardDescription>{t("calculator.description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCalculate();
            }}
            className="space-y-6"
          >
            {/* Adult-only notice — shown before any field is filled, so the
                under-18 block is never a surprise after the user has done
                the work. The calculator refuses anyone under 18. */}
            <div className="glass-callout rounded-xl p-4">
              <p className="text-sm font-medium leading-relaxed text-foreground">
                {t("calculatorForm.adultOnlyNotice")}
              </p>
            </div>

            {/* Prefill Context Banner */}
            {prefill && (
              <div className="glass-card rounded-xl border-primary/25 p-4">
                <div className="flex items-start gap-3">
                  <Leaf
                    className="mt-0.5 size-5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div className="space-y-1 text-sm">
                    <p className="font-medium text-foreground">
                      {t("calculatorForm.prefillContext", {
                        name: prefill.herbName,
                      })}
                    </p>
                    {prefill.verified && prefill.dosageAdultRaw && (
                      <p className="text-muted-foreground">
                        {t("calculatorForm.standardAdultDose")}:{" "}
                        {prefill.dosageAdultRaw}
                      </p>
                    )}

                    {prefill.dosageForms.length > 0 && (
                      <div className="space-y-1 pt-1">
                        <div className="flex flex-wrap gap-1.5">
                          {prefill.dosageForms.map((form) => (
                            <Badge
                              key={form}
                              variant="secondary"
                              className="text-xs"
                            >
                              {formatDosageForm(form, fr)}
                            </Badge>
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {t("calculatorForm.preparationNotInterchangeable")}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Standard adult range picker — suppressed whenever any safety block
                or blocked herb input is active so blocked displays never appear
                alongside clickable adult dose suggestions. */}
            {prefill?.dosageRange && !safetyBlock && !liveBlockedHerb && (
              <div className="glass-card rounded-xl p-4">
                <p className="text-sm font-medium text-foreground">
                  {t("calculatorForm.rangePickerTitle")}
                </p>
                {prefill.dosageAdultRaw && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("calculatorForm.standardAdultDose")}:{" "}
                    {prefill.dosageAdultRaw}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {(
                    [
                      ["low", prefill.dosageRange.low],
                      [
                        "middle",
                        (prefill.dosageRange.low + prefill.dosageRange.high) /
                          2,
                      ],
                      ["high", prefill.dosageRange.high],
                    ] as const
                  ).map(([key, value]) => (
                    <Button
                      key={key}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11"
                      onClick={() => {
                        setAdultDose(String(value));
                        setDoseUnit(prefill.dosageRange!.unit);
                        setIsMonographDoseActive(Boolean(prefill.verified));
                        invalidateCalculation();
                      }}
                    >
                      {t(
                        `calculatorForm.range${key === "low" ? "Low" : key === "middle" ? "Middle" : "High"}`
                      )}{" "}
                      {value} {unitLabel(prefill.dosageRange!.unit)}
                    </Button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {t("calculatorForm.rangePickerNote")}
                </p>
              </div>
            )}

            {/* Unverified-source notice — do not present AI dosages as reference doses */}
            {prefill && !prefill.verified && (
              <div className="glass-callout rounded-xl border-amber-300/70 bg-amber-50/75 p-4 dark:border-amber-700/60 dark:bg-amber-950/30">
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                  <div className="space-y-1 text-sm text-amber-900 dark:text-amber-100">
                    <p>{t("calculatorForm.unverifiedHerbNotice")}</p>
                    {/* Unverified stated range, shown as information only:
                      the dose field stays blank and no range picker is
                      offered for unverified herbs, so nothing here is
                      presented as a validated reference dose or a
                      recommendation. The user must enter a dose explicitly. */}
                    {prefill.dosageAdultRaw && (
                      <p>
                        {t("calculatorForm.unverifiedStatedRange", {
                          dose: prefill.dosageAdultRaw,
                        })}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Herb Name */}
            <div className="relative space-y-2">
              <Label htmlFor="herb-name">{t("calculatorForm.herbName")}</Label>
              <Input
                className="h-11"
                id="herb-name"
                autoComplete="off"
                placeholder={t("calculatorForm.herbNamePlaceholder")}
                value={herbName}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => {
                  window.setTimeout(() => setShowSuggestions(false), 180);
                }}
                onChange={(e) => {
                  setHerbName(e.target.value);
                  setActiveHerbSlug(null);
                  setShowSuggestions(true);
                  setIsMonographDoseActive(false);
                  invalidateCalculation();
                }}
              />
              {showSuggestions &&
                (isSearchingHerbs || herbSuggestions.length > 0) && (
                  <div
                    role="listbox"
                    aria-label={
                      fr ? "Monographies suggérées" : "Suggested monographs"
                    }
                    className="glass-card absolute left-0 right-0 top-full z-20 mt-1.5 max-h-60 overflow-y-auto rounded-xl p-1.5 shadow-lg"
                  >
                    {isSearchingHerbs && herbSuggestions.length === 0 ? (
                      <p className="px-3 py-2 text-xs text-muted-foreground">
                        {fr
                          ? "Recherche de monographies..."
                          : "Searching monographs..."}
                      </p>
                    ) : (
                      herbSuggestions.map((item) => (
                        <Link
                          key={item.id}
                          href={`/calculator?herb=${encodeURIComponent(item.slug)}`}
                          rel="nofollow"
                          onClick={() => {
                            suppressSearchRef.current = true;
                            setHerbName(item.name);
                            setActiveHerbSlug(item.slug);
                            setShowSuggestions(false);
                            invalidateCalculation();
                          }}
                          className="flex min-h-11 flex-col justify-center rounded-lg px-3 py-1.5 text-sm transition-colors hover:bg-muted/70"
                        >
                          <span className="font-medium text-foreground">
                            {item.name}
                          </span>
                          {item.scientific_name && (
                            <span className="text-xs italic text-muted-foreground">
                              {item.scientific_name}
                            </span>
                          )}
                        </Link>
                      ))
                    )}
                  </div>
                )}
              {safeGardenHerbs.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Sprout
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      {fr
                        ? "Charger depuis Mon Jardin :"
                        : "Load from My Garden:"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {safeGardenHerbs.slice(0, 8).map((herb) => {
                      const isSelected = activeHerbSlug === herb.slug;
                      return (
                        <Link
                          key={herb.slug}
                          href={`/calculator?herb=${encodeURIComponent(herb.slug)}`}
                          rel="nofollow"
                          aria-current={isSelected ? "page" : undefined}
                          className={cn(
                            "glass-pill inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors sm:min-h-8",
                            isSelected &&
                              "border-primary/50 bg-primary/15 text-primary"
                          )}
                        >
                          {herb.name}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Adult Dose + Unit */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto]">
              <div className="space-y-2">
                <Label htmlFor="adult-dose">
                  {t("calculatorForm.adultDose")}
                </Label>
                <Input
                  className="h-11"
                  id="adult-dose"
                  type="number"
                  min="0"
                  step="any"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "calc-error" : undefined}
                  placeholder={t("calculatorForm.adultDosePlaceholder")}
                  value={adultDose}
                  onChange={(e) => {
                    setAdultDose(e.target.value);
                    setIsMonographDoseActive(false);
                    invalidateCalculation();
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label id="dose-unit-label">{t("calculatorForm.unit")}</Label>
                <div
                  className="flex flex-wrap gap-1.5"
                  role="radiogroup"
                  aria-labelledby="dose-unit-label"
                >
                  {unitOptions.map((unit, idx) => (
                    <button
                      key={unit}
                      ref={(el) => {
                        unitRefs.current[idx] = el;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={doseUnit === unit}
                      tabIndex={doseUnit === unit ? 0 : -1}
                      onClick={() => {
                        setDoseUnit(unit);
                        setIsMonographDoseActive(false);
                        invalidateCalculation();
                      }}
                      onKeyDown={(e) => {
                        let delta = 0;
                        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                          delta = 1;
                        } else if (
                          e.key === "ArrowLeft" ||
                          e.key === "ArrowUp"
                        ) {
                          delta = -1;
                        } else {
                          return;
                        }
                        e.preventDefault();
                        const nextIdx =
                          (idx + delta + unitOptions.length) %
                          unitOptions.length;
                        setDoseUnit(unitOptions[nextIdx]);
                        setIsMonographDoseActive(false);
                        invalidateCalculation();
                        unitRefs.current[nextIdx]?.focus();
                      }}
                      className={cn(
                        "min-h-11 min-w-11 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                        doseUnit === unit
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {unitLabel(unit)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <AutoFillBadge show={autoFilled} />

            {/* Age (years only — weight & height inputs removed; unscaled adult reference only) */}
            <div className="space-y-2">
              <Label htmlFor="patient-age">
                {t("calculatorForm.childAge")} (
                {t("calculatorForm.years").toLowerCase()})
              </Label>
              <Input
                className="h-11"
                id="patient-age"
                type="number"
                min="0"
                step="any"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "calc-error" : undefined}
                placeholder={locale === "fr" ? "ex. 30" : "e.g. 30"}
                value={ageYears}
                onChange={(e) => {
                  dirtyFieldsRef.current.age = true;
                  setAgeYears(e.target.value);
                  invalidateCalculation();
                }}
              />
              <p className="text-[11px] text-muted-foreground">
                {locale === "fr"
                  ? "Sert uniquement à confirmer que vous avez 18 ans ou plus — l'âge ne modifie pas la dose adulte affichée."
                  : "Used solely to confirm adult age (18+) — does not scale or personalize the reference dose."}
              </p>
            </div>

            {/* Error */}
            {error && (
              <div
                id="calc-error"
                role="alert"
                aria-live="polite"
                className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400"
              >
                {error}
              </div>
            )}

            {/* Calculate Button */}
            <Button type="submit" className="min-h-11 w-full" size="lg">
              <Calculator className="size-4" aria-hidden="true" />
              {t("calculatorForm.calculate")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Results Panel */}
      <div className="space-y-6" aria-live="polite">
        {activeHerbSlug && !safetyBlock && !liveBlockedHerb && (
          <UserInteractionAlert
            herbSlug={activeHerbSlug}
            herbName={herbName || prefill?.herbName}
          />
        )}
        {safetyBlock ? (
          safetyBlock.type === "dangerous_herb" ? (
            <Card className="border-destructive/40 bg-destructive/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <AlertTriangle
                    className="size-5 shrink-0"
                    aria-hidden="true"
                  />
                  {t("calculatorForm.dangerousHerbBlockedTitle")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div
                  role="alert"
                  aria-live="polite"
                  className="text-sm leading-relaxed text-foreground"
                >
                  {locale === "fr"
                    ? safetyBlock.entry.reasonFr
                    : safetyBlock.entry.reason}
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("calculatorForm.dangerousHerbBlockedFooter")}
                </p>
              </CardContent>
            </Card>
          ) : safetyBlock.type === "non_dosable" ? (
            <Card className="border-amber-300 bg-amber-50/60 dark:border-amber-700 dark:bg-amber-950/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-amber-900 dark:text-amber-100">
                  <AlertTriangle
                    className="size-5 shrink-0"
                    aria-hidden="true"
                  />
                  {t("calculatorForm.nonDosableHerbBlockedTitle")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  role="alert"
                  aria-live="polite"
                  className="text-sm leading-relaxed text-amber-900 dark:text-amber-100"
                >
                  {t("calculatorForm.nonDosableHerbBlockedDesc")}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-amber-300 bg-amber-50/60 dark:border-amber-700 dark:bg-amber-950/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-amber-900 dark:text-amber-100">
                  <AlertTriangle
                    className="size-5 shrink-0"
                    aria-hidden="true"
                  />
                  {safetyBlock.type === "pediatric_unavailable"
                    ? t("calculatorForm.pediatricDoseBlockedTitle")
                    : t("calculatorForm.ageUnverifiedTitle")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div
                  role="alert"
                  aria-live="polite"
                  className="text-sm leading-relaxed text-amber-900 dark:text-amber-100"
                >
                  {safetyBlock.type === "pediatric_unavailable"
                    ? t("calculatorForm.pediatricDoseBlocked", {
                        age: MINIMUM_DOSE_AGE_YEARS,
                      })
                    : t("calculatorForm.ageRequiredForAdultDose", {
                        age: MINIMUM_DOSE_AGE_YEARS,
                      })}
                </div>
                <div className="rounded-lg bg-background/80 px-3 py-2 text-xs text-muted-foreground">
                  <Info
                    className="mb-0.5 mr-1 inline-block size-3"
                    aria-hidden="true"
                  />
                  {t("calculatorForm.pediatricDoseBlockedRationale")}
                </div>
              </CardContent>
            </Card>
          )
        ) : snapshot ? (
          <Card className="glass-panel-hero border-primary/25 animate-message-in">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-primary">
                  {t("calculatorForm.calculatedDose")}
                </CardTitle>
                <PrintPageButton locale={fr ? "fr" : "en"} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center">
                <div className="text-4xl font-bold text-primary animate-count-up">
                  {snapshot.result.dose > 0 && snapshot.result.dose < 0.1
                    ? "<0.1"
                    : snapshot.result.dose}
                  <span className="ml-1 text-lg font-normal text-muted-foreground">
                    {unitLabel(snapshot.result.unit)}
                  </span>
                </div>
                {snapshot.herbName && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("calculatorForm.forHerb", { name: snapshot.herbName })}
                  </p>
                )}
              </div>

              <div className="space-y-3 rounded-xl border border-border/60 bg-background/75 p-4">
                <div>
                  <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {t("calculatorForm.formulaUsed")}
                  </span>
                  <p className="mt-0.5 font-mono text-sm text-foreground">
                    {fr
                      ? `Référence adulte non ajustée (18+) : ${snapshot.result.dose} ${unitLabel(snapshot.result.unit)}`
                      : snapshot.result.formula}
                  </p>
                </div>
                <div>
                  <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {t("calculatorForm.explanation")}
                  </span>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {t(
                      `calculatorForm.explanations.${snapshot.result.explanationKey}`,
                      {
                        ...snapshot.result.explanationParams,
                        unit: unitLabel(snapshot.result.unit),
                      }
                    )}
                  </p>
                </div>
                <div className="border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {locale === "fr"
                      ? "Origine de la dose : "
                      : "Dose origin: "}
                  </span>
                  {snapshot.isMonographOrigin && prefill ? (
                    <span>
                      {locale === "fr"
                        ? `Monographie / registre (${prefill.herbName}${prefill.dosageAdultRaw ? ` · "${prefill.dosageAdultRaw}"` : ""})`
                        : `Monograph / reference entry (${prefill.herbName}${prefill.dosageAdultRaw ? ` · "${prefill.dosageAdultRaw}"` : ""})`}
                    </span>
                  ) : (
                    <span>
                      {locale === "fr"
                        ? "Valeur saisie manuellement (non issue d'une monographie vérifiée — comparez avec votre flacon)"
                        : "User-entered amount (manual input, not pulled from a verified monograph — verify against product label)"}
                    </span>
                  )}
                </div>
                <div className="border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {locale === "fr"
                      ? "Forme & standardisation : "
                      : "Form & extract caveat: "}
                  </span>
                  {prefill?.dosageForms && prefill.dosageForms.length > 0 && (
                    <span>
                      {locale === "fr"
                        ? `Formes monographiques (${prefill.dosageForms.map((f) => formatDosageForm(f, true)).join(", ")}). `
                        : `Monograph forms (${prefill.dosageForms.map((f) => formatDosageForm(f, false)).join(", ")}). `}
                    </span>
                  )}
                  {locale === "fr"
                    ? "Poids de plante brute et extrait standardisé ne sont jamais interchangeables 1:1 — confirmez la concentration exacte avec votre pharmacien."
                    : "Raw dried herb weight and standardized extracts are NOT 1:1 interchangeable — confirm your exact extract ratio with a pharmacist."}
                </div>
              </div>

              <SaveCalcButton
                key={snapshot.id}
                result={snapshot.result}
                herbName={snapshot.herbName}
                adultDose={snapshot.adultDose}
                doseUnit={snapshot.doseUnit}
                weightValue={
                  snapshot.weightKg !== null ? String(snapshot.weightKg) : ""
                }
                weightUnit="kg"
                ageYears={
                  snapshot.ageYears !== null ? String(snapshot.ageYears) : ""
                }
                heightCm={
                  snapshot.heightCm !== null ? String(snapshot.heightCm) : ""
                }
                selectedFormula={snapshot.formula}
              />

              <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
                <Info
                  className="mb-0.5 mr-1 inline-block size-3"
                  aria-hidden="true"
                />
                {t("calculatorForm.disclaimer")}
              </div>
              <div className="no-print flex flex-wrap gap-2 border-t border-border/60 pt-3">
                <LocalizedLink
                  href={
                    activeHerbSlug
                      ? `/interactions/${activeHerbSlug}`
                      : snapshot.herbName
                        ? `/herb-drug-interactions?herb=${encodeURIComponent(snapshot.herbName)}`
                        : "/herb-drug-interactions#stack-checker"
                  }
                  rel={
                    !activeHerbSlug && snapshot.herbName
                      ? "nofollow"
                      : undefined
                  }
                  className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-foreground hover:text-primary"
                >
                  {fr
                    ? "Vérifier les interactions médicamenteuses"
                    : "Check herb–drug interactions"}
                </LocalizedLink>
                <LocalizedLink
                  href="/surgery-planner"
                  className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-foreground hover:text-primary"
                >
                  {fr ? "Liste pré-chirurgie" : "Pre-Surgery Checklist"}
                </LocalizedLink>
              </div>
              <div className="print-only">
                <PrintSafetyFooter
                  locale={locale === "fr" ? "fr" : "en"}
                  adultAgeYears={snapshot.ageYears}
                />
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="glass-card border-dashed border-[var(--glass-border-outer)]">
            <CardContent className="flex flex-col items-center justify-center py-10 text-center">
              <ApothecaryEmptyIllustration
                variant="calculator"
                className="mb-3"
              />
              <p className="max-w-xs text-sm font-medium leading-relaxed text-muted-foreground">
                {t("calculatorForm.enterDetailsPrompt")}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Formula Info */}
        <Card className="glass-card no-print">
          <CardHeader>
            <CardTitle className="font-serif text-base font-medium">
              {t("calculatorForm.adultReferenceTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p className="leading-relaxed">
              {t("calculatorForm.adultReferenceDesc")}
            </p>
            <p className="rounded-lg border border-border/70 bg-secondary/50 px-3 py-2 font-mono text-[11px] leading-relaxed text-foreground">
              {fr
                ? "Référence adulte = Dose orale adulte établie (aucun ajustement)"
                : DOSAGE_FORMULAS.adult_reference.formula}
            </p>
            <Badge variant="secondary">
              {t("calculatorForm.adultReferenceBadge")}
            </Badge>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
