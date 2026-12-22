"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Sprout } from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { checkUserMedicationInteractions } from "@/lib/actions/profile";
import { readSessionStack } from "@/lib/garden/regimen-sync";
import { SafetyAlert } from "@/components/herbs/safety-alert";
import { formatInteractionSeverity } from "@/lib/interactions/format-display";
import type { InteractionSeverity } from "@/lib/interactions/pairs";
import type {
  StackConflictItem,
  StackMatchItem,
  StackWithheldItem,
} from "@/lib/interactions/stack";

interface MergedAlertItem {
  drugName: string;
  severity: string;
  description: string;
  pairUrl?: string;
  sourceKind: "profile" | "session" | "withheld";
}

/**
 * Renders a personalized drug-interaction warning on the herb detail page when:
 * 1. The signed-in user has medications in their profile (`sb-*-auth-token` cookie), OR
 * 2. The visitor has active session medications in `sessionStorage["herbally-my-stack-v1"]`.
 *
 * Client component deliberately so the herb detail page remains statically ISR-cached.
 * When neither cookie nor session medications exist, performs zero network requests
 * and renders null (zero CLS).
 */
export function UserInteractionAlert({
  herbSlug,
  herbName,
}: {
  herbSlug: string;
  herbName?: string;
}) {
  const t = useTranslations();
  const locale = useLocale() === "fr" ? "fr" : "en";
  const fr = locale === "fr";

  const [profileItems, setProfileItems] = useState<MergedAlertItem[]>([]);
  const [sessionItems, setSessionItems] = useState<MergedAlertItem[]>([]);
  const [sessionDrugsCount, setSessionDrugsCount] = useState(0);

  useEffect(() => {
    const hasAuthCookie =
      typeof document !== "undefined" &&
      /(?:^|;\s*)sb-[^=;]+-auth-token/.test(document.cookie);
    const { drugs: sessionDrugs } = readSessionStack();

    let cancelled = false;

    if (hasAuthCookie) {
      checkUserMedicationInteractions(herbSlug, locale)
        .then((res) => {
          if (cancelled) return;
          if (res.success && res.data && res.data.interactions.length > 0) {
            setProfileItems(
              res.data.interactions.map((ix) => ({
                drugName: ix.drug_name,
                severity: ix.severity,
                description: ix.description,
                sourceKind: "profile" as const,
              }))
            );
          }
        })
        .catch(() => {
          // Swallow — never block page render on a failed interaction check.
        });
    }

    const controller = new AbortController();
    if (sessionDrugs.length > 0) {
      const herbQuery = herbName?.trim() || herbSlug;
      fetch("/api/interactions/check-stack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          herbs: [herbQuery],
          drugs: sessionDrugs,
          locale,
        }),
        signal: controller.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            json: {
              matches?: StackMatchItem[];
              conflicts?: StackConflictItem[];
              withheld?: StackWithheldItem[];
            } | null
          ) => {
            if (cancelled || !json) return;
            const collected: MergedAlertItem[] = [];
            for (const m of json.matches ?? []) {
              collected.push({
                drugName: m.drugName || m.drugInput,
                severity: m.severity,
                description: m.description,
                pairUrl: m.pairUrl,
                sourceKind: "session",
              });
            }
            for (const c of json.conflicts ?? []) {
              const first = c.records?.[0];
              if (first) {
                collected.push({
                  drugName: first.drugName || c.drugInput,
                  severity: first.severity,
                  description: first.description,
                  pairUrl: c.pairUrl || first.pairUrl,
                  sourceKind: "session",
                });
              }
            }
            for (const w of json.withheld ?? []) {
              collected.push({
                drugName: w.drugInput,
                severity: "severe",
                description: fr
                  ? "Fiche retenue pour révision de citation — considérez cette combinaison avec prudence."
                  : "Record withheld during citation safety review — treat combination with heightened caution.",
                sourceKind: "withheld",
              });
            }
            setSessionDrugsCount(sessionDrugs.length);
            setSessionItems(collected);
          }
        )
        .catch(() => {
          // Ignore abort or transient offline error
        });
    }

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [herbSlug, herbName, locale, fr]);

  const merged = new Map<string, MergedAlertItem>();
  for (const item of [...profileItems, ...sessionItems]) {
    const key = item.drugName.trim().toLowerCase();
    const existing = merged.get(key);
    if (!existing) {
      merged.set(key, item);
    } else if (!existing.pairUrl && item.pairUrl) {
      merged.set(key, { ...existing, pairUrl: item.pairUrl });
    }
  }

  const items = Array.from(merged.values());
  if (items.length === 0) return null;

  const hasCritical = items.some(
    (i) =>
      i.severity === "contraindicated" ||
      i.severity === "severe" ||
      i.sourceKind === "withheld"
  );
  const hasSessionMatch = items.some(
    (i) => i.sourceKind === "session" || i.sourceKind === "withheld"
  );
  const hasProfileMatch = items.some((i) => i.sourceKind === "profile");

  const title =
    hasSessionMatch && !hasProfileMatch
      ? fr
        ? `Alerte session active : ${items.length} interaction${items.length > 1 ? "s" : ""} détectée${items.length > 1 ? "s" : ""}`
        : `Active session alert: ${items.length} medication interaction${items.length > 1 ? "s" : ""} matched`
      : t("safety.personalizedInteractionsTitle");

  const subtitle =
    hasSessionMatch && !hasProfileMatch
      ? fr
        ? `Correspondance en direct avec vos ${sessionDrugsCount} médicament(s) de session en cours :`
        : `Live match against your ${sessionDrugsCount} active browser-session medication${sessionDrugsCount > 1 ? "s" : ""}:`
      : t("safety.personalizedInteractionsBody");

  return (
    <SafetyAlert
      severity={hasCritical ? "critical" : "warning"}
      title={title}
      className="md:backdrop-blur-md"
    >
      <p className="mb-2">{subtitle}</p>
      <ul className="space-y-1.5">
        {items.map((ix) => (
          <li
            key={ix.drugName}
            className="rounded-lg border border-current/15 bg-background/60 px-3 py-2 text-xs text-foreground"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-semibold capitalize">
                  {formatInteractionSeverity(
                    ix.severity as InteractionSeverity,
                    locale
                  )}
                  :
                </span>{" "}
                <span className="font-semibold">{ix.drugName}</span>
              </div>
              {ix.pairUrl && (
                <Link
                  href={ix.pairUrl}
                  className="inline-flex min-h-11 items-center gap-1 font-medium text-primary underline underline-offset-2 hover:opacity-80 sm:min-h-8"
                >
                  <span>{fr ? "Voir l'étude" : "Full evidence"}</span>
                  <ArrowRight className="size-3" aria-hidden="true" />
                </Link>
              )}
            </div>
            <p className="mt-1 text-muted-foreground">{ix.description}</p>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-current/15 pt-2.5 text-xs">
        <p className="text-muted-foreground">
          {hasSessionMatch
            ? fr
              ? "Comparé uniquement à vos médicaments de session navigateur — jamais enregistrés dans localStorage."
              : "Matched against your active browser session medications — never stored in localStorage."
            : t("interactions.coverageNotice")}
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/garden"
            className="inline-flex min-h-11 items-center gap-1 rounded-full border border-current/25 bg-background/80 px-3 py-1 font-medium text-foreground hover:bg-background sm:min-h-9"
          >
            <Sprout className="size-3.5 text-primary" aria-hidden="true" />
            <span>{fr ? "Mon Jardin" : "My Garden"}</span>
          </Link>
          <Link
            href="/herb-drug-interactions#stack-checker"
            className="inline-flex min-h-11 items-center gap-1 rounded-full border border-current/25 bg-background/80 px-3 py-1 font-medium text-foreground hover:bg-background sm:min-h-9"
          >
            <span>
              {fr ? "Vérificateur multi-plantes" : "Full Stack Checker"}
            </span>
            <ArrowRight className="size-3.5 text-primary" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </SafetyAlert>
  );
}
