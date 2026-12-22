"use client";

import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  MessageCircle,
  Calculator,
  CalendarClock,
  Heart,
  Layers,
  Scale,
} from "lucide-react";
import { PrintPageButton } from "@/components/shared/print-page-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { HerbImage } from "@/components/herbs/HerbImage";
import { SpecimenLightbox } from "@/components/herbs/specimen-lightbox";
import { EvidenceGrade } from "@/components/herbs/evidence-grade";
import { ProvenanceBadge } from "@/components/herbs/provenance-badge";
import { SuggestHerbEditTrigger } from "@/components/herbs/suggest-herb-edit-trigger";
import {
  SafetyGlance,
  type GlanceInteraction,
} from "@/components/herbs/herb-safety-glance";
import { parseProvenance, isVerified } from "@/lib/types/provenance";
import {
  resolvePregnancyNursingStatus,
  verdictToBoolean,
} from "@/lib/herbs/canonical-safety";
import { isBucketCategory } from "@/lib/herbs/category";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import { cn } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";
import { useSyncExternalStore, useEffect } from "react";
import { toast } from "sonner";
import {
  addToGarden,
  removeFromGarden,
  isInGarden,
  subscribeGarden,
} from "@/lib/garden/local-garden";
import { recordHerbExplored } from "@/lib/garden/streaks";

interface HerbHeroV2Props {
  herb: {
    id: string;
    slug: string;
    name: string;
    scientific_name: string;
    description?: string;
    image_url?: string | null;
    pregnancy_safe: boolean | null;
    nursing_safe: boolean | null;
    pregnancy_safe_oral?: boolean | null;
    pregnancy_safe_topical?: boolean | null;
    nursing_safe_oral?: boolean | null;
    nursing_safe_topical?: boolean | null;
    herb_categories?: { name: string } | null;
    evidence_level?: string | null;
    traditional_uses?: string[] | null;
    contraindications?: string[] | null;
  };
  provenance?: Record<string, unknown> | null;
  /** Status of the PubMed sheet rendered below the hero, if one is shown. */
  pubmedSheetStatus?: string | null;
  /** True when the page renders a hand-written monograph (tabbed view). */
  isManualMonograph?: boolean;
  /** Drug interactions, summarized in the safety panel above the CTA. */
  interactions?: GlanceInteraction[];
  /** Anchor that opens the full interaction list. */
  safetyHref?: string;
  /** Whether the hero should link to the dose calculator (false for lethal/no-dose herbs). */
  showCalculator?: boolean;
}

export function HerbHeroV2({
  herb,
  provenance = null,
  pubmedSheetStatus = null,
  isManualMonograph,
  interactions = [],
  safetyHref = "#safety",
  showCalculator = true,
}: HerbHeroV2Props) {
  const dangerous = isDangerousHerb(herb.slug);
  const allowCalculator = showCalculator && !dangerous;
  const fr = useLocale() === "fr";
  const t = useTranslations();
  // Same external-store read as HerbCard: a lazy useState initializer ran
  // against localStorage during the first client render, which disagrees with
  // the server-rendered "not saved" markup (hydration mismatch). The server
  // snapshot keeps that false, and the client snapshot picks up the real value
  // without a second render.
  const saved = useSyncExternalStore(
    subscribeGarden,
    () => isInGarden(herb.slug),
    () => false
  );

  useEffect(() => {
    recordHerbExplored(herb.slug);
  }, [herb.slug]);

  const handleSave = () => {
    if (saved) {
      removeFromGarden(herb.slug);
      toast.success(
        fr
          ? `${herb.name} retiré de Mon Jardin`
          : `Removed ${herb.name} from My Garden`
      );
    } else {
      addToGarden({
        id: herb.id,
        slug: herb.slug,
        name: herb.name,
        scientific_name: herb.scientific_name,
        image_url: herb.image_url,
      });
      toast.success(
        fr
          ? `${herb.name} enregistré dans Mon Jardin`
          : `Saved ${herb.name} to My Garden`
      );
    }
  };

  const parsedProvenance = parseProvenance(provenance);
  // Cross-check against the PubMed sheet: a herb rendered with an
  // unreviewed sheet must not show "Verified" from the herb row alone, even
  // if its provenance record claims a review. Manual monographs render the
  // tabbed view, not the sheet, so the sheet cannot veto them.
  const sheetNotReviewed =
    isManualMonograph === false &&
    pubmedSheetStatus != null &&
    pubmedSheetStatus !== "reviewed";
  // Keep pregnancy/nursing safety tied to the herb's own provenance check rather
  // than letting an unreviewed PubMed draft below veto primary-source warnings
  // (e.g., White Willow and Black Cohosh are primary_source verified unsafe).
  const verified = isVerified(parsedProvenance);
  // When the sheet vetoes a "Verified" claim, pass the adjusted method for the
  // provenance pill below.
  const badgeProvenance =
    sheetNotReviewed && verified
      ? { ...parsedProvenance, verification_method: "ai_summarized" as const }
      : parsedProvenance;
  // Canonical provenance-gated tri-state resolution shared with SafetyPanel,
  // HerbSchema, and /compare/[slug1]/vs/[slug2].
  const safetyStatus = resolvePregnancyNursingStatus(herb, provenance);
  const pregnancySafe = verdictToBoolean(safetyStatus.pregnancy);
  const nursingSafe = verdictToBoolean(safetyStatus.nursing);
  const pregnancySafeOral = safetyStatus.pregnancyRouteSplit?.oral ?? null;
  const pregnancySafeTopical =
    safetyStatus.pregnancyRouteSplit?.topical ?? null;
  const nursingSafeOral = safetyStatus.nursingRouteSplit?.oral ?? null;
  const nursingSafeTopical = safetyStatus.nursingRouteSplit?.topical ?? null;

  return (
    <div className="glass-panel-hero relative overflow-hidden rounded-3xl">
      <div className="relative flex flex-col gap-5 p-5 sm:gap-6 sm:p-7">
        {/* Identity block: monogram, chips, title. The safety panel below is
            full width on purpose — it is the point of the card. */}
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:gap-6 sm:text-left">
          <div className="relative shrink-0">
            <SpecimenLightbox
              imageUrl={herb.image_url}
              herbName={herb.name}
              scientificName={herb.scientific_name}
              locale={fr ? "fr" : "en"}
            >
              <HerbImage
                name={herb.name}
                imageUrl={herb.image_url}
                sizePx={112}
                loading="eager"
                fetchPriority="high"
                className="size-24 rounded-2xl ring-2 ring-[var(--glass-border)] shadow-[0_8px_24px_-8px_var(--glass-glow)] sm:size-28"
              />
            </SpecimenLightbox>
            {!dangerous && (
              <button
                type="button"
                onClick={handleSave}
                className={cn(
                  "no-print absolute -right-2 -top-2 flex size-11 items-center justify-center rounded-full shadow-md ring-2 ring-card md:backdrop-blur-md transition-transform hover:scale-105",
                  saved
                    ? "bg-rose-600 text-white"
                    : "bg-[var(--glass-bg-strong)] text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400"
                )}
                aria-label={saved ? t("garden.remove") : t("garden.save")}
                aria-pressed={saved}
              >
                <Heart
                  className={cn("size-4", saved && "fill-white")}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              {!dangerous &&
                herb.herb_categories?.name &&
                !isBucketCategory(herb.herb_categories.name) && (
                  <Badge variant="secondary" className="text-xs">
                    {herb.herb_categories.name}
                  </Badge>
                )}
              {dangerous ? (
                <Badge
                  variant="destructive"
                  className="h-auto whitespace-normal text-center text-xs"
                >
                  {t("safetyGlance.toxicPlantBadge")}
                </Badge>
              ) : (
                <div className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                  <EvidenceGrade
                    level={
                      herb.evidence_level &&
                      ["A", "B", "C", "D", "trad"].includes(herb.evidence_level)
                        ? (herb.evidence_level as
                            "A" | "B" | "C" | "D" | "trad")
                        : "trad"
                    }
                  />
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {fr
                      ? "(indication la mieux documentée uniquement)"
                      : "(strongest cited use only)"}
                  </span>
                </div>
              )}
            </div>

            <h1 className="mt-2.5 text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
              {herb.name}
            </h1>
            {/* Half the library is catalogued under its botanical name, so
                this line can repeat the H1 verbatim ("Abies nigra" / "Abies
                nigra"). Print it only when it adds something — same guard as
                the herb card. */}
            {(herb.scientific_name ?? "").trim().toLowerCase() !==
              (herb.name ?? "").trim().toLowerCase() && (
              <p className="mt-1 text-sm italic text-muted-foreground">
                {herb.scientific_name}
              </p>
            )}
            {/* Provenance sits on its own line, below the name.
                It used to share a row with the evidence grade, which put a
                green "Evidence A · Multiple RCTs" pill next to an amber "Not
                human-reviewed" one — two opposite signals read as one
                contradiction. Here one row answers "how good is the
                evidence", the next answers "who checked it". */}
            <div className="mt-2 flex justify-center sm:justify-start">
              {dangerous ? (
                <Badge
                  variant="destructive"
                  className="h-auto whitespace-normal text-center text-xs"
                >
                  {t("safetyGlance.toxicQuarantineStatus")}
                </Badge>
              ) : (
                <ProvenanceBadge provenance={badgeProvenance} />
              )}
            </div>
            {!dangerous && (
              <p className="mt-1.5 max-w-xl text-xs text-muted-foreground">
                {t("herbHero.evidenceScopeNote")}
              </p>
            )}
          </div>
        </div>

        {dangerous ? (
          <section
            aria-labelledby="toxic-quarantine-summary-heading"
            className="space-y-2 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-left"
          >
            <h2
              id="toxic-quarantine-summary-heading"
              className="eyebrow text-destructive"
            >
              {fr
                ? "Résumé de quarantaine toxicologique"
                : "Toxicology Quarantine Summary"}
            </h2>
            <p className="text-sm font-medium text-foreground">
              {fr
                ? "Usage humain : strictement interdit — plante toxique ou potentiellement mortelle."
                : "Human use: strictly prohibited — poisonous or potentially lethal botanical."}
            </p>
            <p className="text-xs font-medium text-destructive">
              {fr
                ? "En cas d'exposition : Centre antipoison (Canada) 1-844-764-7669 · Centre antipoison (É.-U.) 1-800-222-1222 · Urgence 911."
                : "If exposed: Poison Control (US) 1-800-222-1222 · Poison Control (Canada) 1-844-764-7669 · Emergency 911."}
            </p>
          </section>
        ) : (
          <SafetyGlance
            pregnancySafe={pregnancySafe}
            nursingSafe={nursingSafe}
            pregnancySafeOral={pregnancySafeOral}
            pregnancySafeTopical={pregnancySafeTopical}
            nursingSafeOral={nursingSafeOral}
            nursingSafeTopical={nursingSafeTopical}
            contraindications={herb.contraindications}
            interactions={interactions}
            href={safetyHref}
            isDangerous={dangerous}
            herbSlug={herb.slug}
            herbName={herb.name}
          />
        )}

        <div className="no-print flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
          {!dangerous && (
            <Link
              href={`/herb-drug-interactions?herb=${encodeURIComponent(herb.name)}#stack-checker`}
              rel="nofollow"
              className={cn(
                buttonVariants({ size: "sm" }),
                "min-h-11 rounded-full px-4"
              )}
            >
              <Layers className="mr-1 size-3.5" aria-hidden="true" />
              {fr ? "Vérifier avec mon médicament" : "Check with my medication"}
            </Link>
          )}
          {!dangerous && (
            <Link
              href={`/herbalist?herb=${herb.slug}`}
              // 2,198 ?herb= URLs were being crawled as duplicates of /herbalist.
              // The parameter is a client-side preselection, not a different page.
              rel="nofollow"
              className={cn(
                buttonVariants({ size: "sm", variant: "outline" }),
                "min-h-11 rounded-full px-4"
              )}
            >
              <MessageCircle className="mr-1 size-3.5" aria-hidden="true" />
              {t("herbDetail.askHerbalist")}
            </Link>
          )}
          {/* Demoted on purpose and suppressed completely for lethal/no-dose
              plants: still a real button for dosable herbs, never rendered for
              poisons or entries without a quantitative dose. */}
          {allowCalculator && (
            <Link
              href={`/calculator?herb=${herb.slug}`}
              rel="nofollow"
              className={cn(
                buttonVariants({ size: "sm", variant: "outline" }),
                "min-h-11 rounded-full px-4"
              )}
            >
              <Calculator className="mr-1 size-3.5" aria-hidden="true" />
              {t("herbDetail.calculateDose")}
            </Link>
          )}
          {!dangerous && (
            <Link
              href={`/compare?herb=${herb.slug}&name=${encodeURIComponent(herb.name)}`}
              rel="nofollow"
              className={cn(
                buttonVariants({ size: "sm", variant: "outline" }),
                "min-h-11 rounded-full px-4"
              )}
            >
              <Scale className="mr-1 size-3.5" aria-hidden="true" />
              {fr ? "Comparer" : "Compare"}
            </Link>
          )}
          {!dangerous && (
            <Link
              href={`/surgery-planner?herb=${encodeURIComponent(herb.name)}`}
              rel="nofollow"
              className={cn(
                buttonVariants({ size: "sm", variant: "outline" }),
                "min-h-11 rounded-full px-4"
              )}
            >
              <CalendarClock className="mr-1 size-3.5" aria-hidden="true" />
              {fr ? "Liste préopératoire" : "Surgery Checklist"}
            </Link>
          )}
          <PrintPageButton locale={fr ? "fr" : "en"} />
          {!dangerous && (
            <SuggestHerbEditTrigger herbSlug={herb.slug} herbName={herb.name} />
          )}
        </div>
      </div>
    </div>
  );
}
