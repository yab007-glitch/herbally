"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DoseCalculatorForm } from "@/components/calculator/dose-calculator-form";
import { DangerousHerbBanner } from "@/components/herbs/dangerous-herb-banner";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import { canonicalizeHerbSlug } from "@/lib/herbs/canonical-slug";
import type { DosePrefillData } from "@/lib/utils/dosage-prefill";

type PrefillResponse =
  | { status: "ok"; prefill: DosePrefillData }
  | { status: "dangerous"; blockedDangerousSlug: string }
  | { status: "non_dosable"; nonDosableHerbName: string }
  | { status: "not_found" | "rate_limited" | "unavailable" };

/**
 * Client wrapper around `DoseCalculatorForm` reading `?herb=` via `useSearchParams()`
 * so `/calculator` SSR HTML remains ISR-cacheable (`revalidate = 86400`).
 *
 * Safety invariant: synchronous client-side check against `isDangerousHerb()`
 * runs before render/fetch so quarantined toxic botanicals never flash the
 * dosage calculator form.
 */
export function CalculatorPrefillShell({ locale }: { locale: "en" | "fr" }) {
  const searchParams = useSearchParams();
  const rawHerb = searchParams.get("herb")?.trim() ?? "";
  const normalizedRaw = rawHerb.toLowerCase();
  const resolvedSlug = normalizedRaw ? canonicalizeHerbSlug(normalizedRaw) : "";

  const syncBlockedSlug =
    normalizedRaw &&
    (isDangerousHerb(normalizedRaw) || isDangerousHerb(resolvedSlug))
      ? isDangerousHerb(resolvedSlug)
        ? resolvedSlug
        : normalizedRaw
      : null;

  const [prefill, setPrefill] = useState<DosePrefillData | null>(null);
  const [apiBlockedSlug, setApiBlockedSlug] = useState<string | null>(null);
  const [nonDosableHerbName, setNonDosableHerbName] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!normalizedRaw || syncBlockedSlug) {
      return;
    }

    const controller = new AbortController();
    fetch(
      `/api/herbs/calculator-prefill?slug=${encodeURIComponent(normalizedRaw)}&locale=${locale}`,
      { signal: controller.signal }
    )
      .then((res) => (res.ok ? (res.json() as Promise<PrefillResponse>) : null))
      .then((data) => {
        if (!data || controller.signal.aborted) return;
        if (data.status === "dangerous") {
          setApiBlockedSlug(data.blockedDangerousSlug);
          setNonDosableHerbName(null);
          setPrefill(null);
        } else if (data.status === "non_dosable") {
          setNonDosableHerbName(data.nonDosableHerbName);
          setApiBlockedSlug(null);
          setPrefill(null);
        } else if (data.status === "ok") {
          setPrefill(data.prefill);
          setApiBlockedSlug(null);
          setNonDosableHerbName(null);
        }
      })
      .catch(() => {
        // Non-critical prefill fallback: form stays usable without prefill
      });

    return () => controller.abort();
  }, [normalizedRaw, syncBlockedSlug, locale]);

  const blockedDangerousSlug = syncBlockedSlug ?? apiBlockedSlug;

  if (blockedDangerousSlug) {
    return (
      <div className="space-y-4">
        <DangerousHerbBanner slug={blockedDangerousSlug} locale={locale} />
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-sm leading-relaxed text-foreground">
          {locale === "fr"
            ? "HerbAlly ne calcule pas de posologie pour les plantes toxiques ou potentiellement mortelles. N'utilisez pas cette plante en automédication et consultez un centre antipoison ou un médecin en cas d'exposition."
            : "HerbAlly does not calculate doses for toxic or potentially lethal plants. Do not self-administer preparations of this plant; contact Poison Control or a licensed clinician if exposure occurs."}
        </div>
      </div>
    );
  }

  if (nonDosableHerbName) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200">
        {locale === "fr"
          ? `HerbAlly ne calcule ni n'automatise de posologie pour ${nonDosableHerbName} : cette entrée correspond à un usage strictement externe, à une préparation homéopathique, à une plante à marge thérapeutique étroite, ou ne dispose pas d'une dose adulte quantitative vérifiée. Consultez un pharmacien ou un médecin.`
          : `HerbAlly does not calculate or automate doses for ${nonDosableHerbName}: this entry is topical-only, homeopathic, narrow-margin, or lacks an established quantitative oral adult reference dose. Consult a licensed pharmacist or clinician.`}
      </div>
    );
  }

  return (
    <DoseCalculatorForm key={prefill?.slug ?? "blank"} prefill={prefill} />
  );
}
