"use client";

import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { AlertTriangle, CircleHelp, ShieldCheck, ShieldX } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button-variants";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";
import type { Interaction } from "@/components/herbs/interactions-table";
import { dedupeNormalizedStrings } from "@/lib/herbs/regulatory-evidence";

const InteractionsTable = dynamic(() =>
  import("@/components/herbs/interactions-table").then(
    (m) => m.InteractionsTable
  )
);
import { InteractionExplainer } from "@/components/herbs/interaction-explainer";
import {
  PregnancyAlert,
  InteractionAlert,
} from "@/components/herbs/safety-alert";
import { useLocale, useTranslations } from "next-intl";
import { herbPageCopy, type CopyLocale } from "@/lib/i18n/herb-page-copy";
import { cleanQuotedText } from "@/lib/herbs/clean-quote";
import { stripFieldLabels } from "@/lib/herbs/clean-faq";
import { stripPediatricDosageSentences } from "@/lib/herbs/regulatory-evidence";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import {
  resolvePregnancyNursingStatus,
  verdictToBoolean,
} from "@/lib/herbs/canonical-safety";

interface HerbSafetyPanelProps {
  herb: {
    slug: string;
    pregnancy_safe: boolean | null;
    nursing_safe: boolean | null;
    pregnancy_safe_oral?: boolean | null;
    pregnancy_safe_topical?: boolean | null;
    nursing_safe_oral?: boolean | null;
    nursing_safe_topical?: boolean | null;
    provenance?: Record<string, unknown> | null;
    contraindications?: string[] | null;
    side_effects?: string[] | null;
  };
  provenance?: Record<string, unknown> | null;
  safetyNotes?: string[] | null;
  interactions?: Interaction[];
  interactionCount?: number;
  severityCounts: {
    contraindicated: number;
    severe: number;
    moderate: number;
    mild: number;
  };
  /**
   * The interaction table also renders inline, above the tabs, so it is
   * visible without opening this panel. Set false here to avoid printing the
   * same table twice on one page.
   */
  showInteractions?: boolean;
  locale?: CopyLocale;
  isEnglishFallback?: boolean;
}

export function HerbSafetyPanel({
  herb,
  provenance,
  safetyNotes,
  interactions = [],
  interactionCount,
  severityCounts,
  showInteractions = true,
  locale,
  isEnglishFallback,
}: HerbSafetyPanelProps) {
  const t = useTranslations();
  const activeLocale = useLocale();
  const effectiveLocale: CopyLocale =
    locale ?? (activeLocale === "fr" ? "fr" : "en");
  const fr = effectiveLocale === "fr";
  const copy = herbPageCopy(effectiveLocale);
  const showSafetyNotesEnglishFallback =
    fr && (isEnglishFallback ?? true) && Boolean(copy.monographEnglishNotice);
  const dangerous = isDangerousHerb(herb.slug);
  const safetyStatus = resolvePregnancyNursingStatus(
    herb,
    provenance !== undefined ? provenance : herb.provenance
  );
  const effectivePregnancySafe = verdictToBoolean(safetyStatus.pregnancy);
  const effectiveNursingSafe = verdictToBoolean(safetyStatus.nursing);
  const pregSplit = safetyStatus.pregnancyRouteSplit;
  const nurseSplit = safetyStatus.nursingRouteSplit;
  const showPregSplit =
    pregSplit &&
    pregSplit.oral !== null &&
    pregSplit.topical !== null &&
    pregSplit.oral !== pregSplit.topical;
  const showNurseSplit =
    nurseSplit &&
    nurseSplit.oral !== null &&
    nurseSplit.topical !== null &&
    nurseSplit.oral !== nurseSplit.topical;
  const totalInteractions = interactionCount ?? interactions.length;

  return (
    <div className="space-y-6">
      {/* Pregnancy Alert */}
      {(effectivePregnancySafe !== true || effectiveNursingSafe !== true) && (
        <PregnancyAlert
          pregnancySafe={effectivePregnancySafe}
          nursingSafe={effectiveNursingSafe}
          evidenceLevel="limited"
        />
      )}

      {/* Interaction Alert Summary */}
      <InteractionAlert
        interactionCount={totalInteractions}
        severityCounts={severityCounts}
        isDangerous={dangerous}
      />

      {/* Safety Card */}
      <Card className="overflow-hidden rounded-2xl border-warning/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl text-warning">
            <div className="flex size-9 items-center justify-center rounded-xl bg-warning/10 text-warning">
              <AlertTriangle className="size-5" />
            </div>
            {t("herbDetail.safetyInfo")}
          </CardTitle>
          <CardDescription>
            {t("herbDetail.safetyConsiderations")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap gap-4">
            <div className="flex items-start gap-2">
              {effectivePregnancySafe === true ? (
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" />
              ) : effectivePregnancySafe === false ? (
                <ShieldX className="mt-0.5 size-5 shrink-0 text-destructive" />
              ) : (
                <CircleHelp className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              )}
              <div className="text-sm">
                <span>
                  {effectivePregnancySafe === true
                    ? t("herbDetail.safePregnancy")
                    : effectivePregnancySafe === false
                      ? t("herbDetail.notSafePregnancy")
                      : t("safetyGlance.unknown")}
                </span>
                {showPregSplit && pregSplit && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t("safetyGlance.orally")}:{" "}
                    {pregSplit.oral
                      ? t("safetyGlance.safe")
                      : t("safetyGlance.unsafe")}
                    {" · "}
                    {t("safetyGlance.topically")}:{" "}
                    {pregSplit.topical
                      ? t("safetyGlance.safe")
                      : t("safetyGlance.unsafe")}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-start gap-2">
              {effectiveNursingSafe === true ? (
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" />
              ) : effectiveNursingSafe === false ? (
                <ShieldX className="mt-0.5 size-5 shrink-0 text-destructive" />
              ) : (
                <CircleHelp className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              )}
              <div className="text-sm">
                <span>
                  {effectiveNursingSafe === true
                    ? t("herbDetail.safeNursing")
                    : effectiveNursingSafe === false
                      ? t("herbDetail.notSafeNursing")
                      : t("safetyGlance.unknown")}
                </span>
                {showNurseSplit && nurseSplit && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t("safetyGlance.orally")}:{" "}
                    {nurseSplit.oral
                      ? t("safetyGlance.safe")
                      : t("safetyGlance.unsafe")}
                    {" · "}
                    {t("safetyGlance.topically")}:{" "}
                    {nurseSplit.topical
                      ? t("safetyGlance.safe")
                      : t("safetyGlance.unsafe")}
                  </p>
                )}
              </div>
            </div>
          </div>
          {herb.contraindications && herb.contraindications.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-medium text-foreground">
                {t("herbDetail.contraindicationsLabel")}
              </h3>
              <ul className="space-y-2">
                {dedupeNormalizedStrings(herb.contraindications).map(
                  (c: string) => (
                    <li
                      key={c}
                      className="flex items-start gap-2 text-sm text-muted-foreground"
                    >
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-destructive" />
                      {cleanQuotedText(stripFieldLabels(c))}
                    </li>
                  )
                )}
              </ul>
            </div>
          )}
          {herb.side_effects && herb.side_effects.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-medium text-foreground">
                {t("herbDetail.possibleSideEffects")}
              </h3>
              <ul className="space-y-2">
                {herb.side_effects.map((s: string) => (
                  <li
                    key={s}
                    className="flex items-start gap-2 text-sm text-muted-foreground"
                  >
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-warning" />
                    {cleanQuotedText(stripFieldLabels(s))}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {(() => {
            const sanitizedNotes = (safetyNotes ?? [])
              .map((note) =>
                stripPediatricDosageSentences(
                  cleanQuotedText(stripFieldLabels(note))
                )
              )
              .filter(Boolean);
            if (sanitizedNotes.length === 0) return null;
            const notesList = (
              <ul
                lang={showSafetyNotesEnglishFallback ? "en" : undefined}
                className="space-y-2"
              >
                {sanitizedNotes.map((note) => (
                  <li
                    key={note}
                    className="flex items-start gap-2 text-sm text-muted-foreground"
                  >
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-600 dark:bg-amber-400" />
                    {note}
                  </li>
                ))}
              </ul>
            );
            return (
              <div>
                <h3 className="mb-2 text-sm font-medium text-foreground">
                  {fr
                    ? "Notes de sécurité de la monographie clinique"
                    : "Clinical monograph safety notes"}
                </h3>
                {showSafetyNotesEnglishFallback ? (
                  <>
                    <p className="mb-2 text-xs leading-relaxed text-muted-foreground">
                      {copy.monographEnglishNotice}
                    </p>
                    <details className="rounded-xl border border-border/60">
                      <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-foreground">
                        {copy.verbatimExpandLabel}
                      </summary>
                      <div lang="en" className="px-3 pb-3 pt-1">
                        {notesList}
                      </div>
                    </details>
                  </>
                ) : (
                  notesList
                )}
              </div>
            );
          })()}
        </CardContent>
      </Card>

      {/* Interactions Table */}
      {showInteractions ? (
        <>
          <InteractionExplainer />
          <InteractionsTable interactions={interactions} herbSlug={herb.slug} />
        </>
      ) : totalInteractions > 0 ? (
        <a
          href="#interactions"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          {t("herbDetail.knownInteractions", { count: totalInteractions })} ↑
        </a>
      ) : null}

      {/* CTA — replace generic chat/pharmacist prompt with emergency poison-control priority on toxic botanicals */}
      {dangerous ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-center text-xs font-medium text-destructive"
        >
          {fr
            ? "Centre antipoison (Québec CAPQ) : 1-800-463-5060 · Canada : 1-844-764-7669 · É.-U. : 1-800-222-1222 · Urgence : 911"
            : "Poison Control (US): 1-800-222-1222 · Canada: 1-844-764-7669 · Quebec CAPQ: 1-800-463-5060 · Emergency: 911"}
        </div>
      ) : (
        <div className="flex flex-wrap justify-center gap-2.5">
          {totalInteractions > 0 && (
            <Link
              href={`/interactions/${herb.slug}`}
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "min-h-11 rounded-full"
              )}
            >
              <AlertTriangle className="mr-2 size-4" aria-hidden="true" />
              {fr
                ? "Voir le dossier complet des interactions"
                : "View full interactions hub"}
            </Link>
          )}
          <Link
            href={`/herbalist?herb=${herb.slug}`}
            rel="nofollow"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "min-h-11 rounded-full"
            )}
          >
            <AlertTriangle className="mr-2 size-4" aria-hidden="true" />
            {t("herbDetail.checkInteractions")}
          </Link>
        </div>
      )}
    </div>
  );
}
