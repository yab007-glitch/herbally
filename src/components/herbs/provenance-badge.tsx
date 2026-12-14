import { useLocale, useTranslations } from "next-intl";
import {
  CheckCircle2,
  Sparkles,
  AlertCircle,
  AlertTriangle,
  FileCheck2,
  Layers,
  FlaskConical,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { partitionSources } from "@/lib/herbs/partition-sources";
import { localizeSourceName } from "@/lib/i18n/localize-source";
import {
  type Provenance,
  isVerified,
  getReviewState,
} from "@/lib/types/provenance";

/**
 * ProvenanceBadge — renders a pill indicating how a herb/monograph was
 * verified. For unverified entries, renders an amber "AI-Generated" badge
 * so users understand the content has not been reviewed against primary
 * sources. Previously returned null for unverified, which silently
 * presented AI-generated medical content as authoritative.
 */
export function ProvenanceBadge({ provenance }: { provenance: Provenance }) {
  const t = useTranslations("provenance");
  const locale = useLocale() === "fr" ? "fr" : "en";
  const method = provenance.verification_method;
  const review = getReviewState(provenance);

  // An explicit review state is the site's strongest claim, so it is checked
  // before anything derived from verification_method. `human_reviewed` only
  // exists when a named person and a date were recorded.
  if (review?.kind === "editorial_checked") {
    return (
      <Badge
        variant="outline"
        className="border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-300"
        title={t("bulkEditorialImportTooltip", {
          reviewer: review.reviewer,
          date: review.date,
        })}
      >
        <AlertCircle className="mr-1 size-3" aria-hidden="true" />
        {t("bulkEditorialImport")}
      </Badge>
    );
  }

  if (review?.kind === "human_reviewed") {
    const isClinical = review.role === "clinical";
    return (
      <Badge
        variant="secondary"
        className="border-green-300 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-300"
        title={t(
          isClinical ? "clinicallyReviewedTooltip" : "humanReviewedTooltip",
          {
            reviewer: review.reviewer,
            date: review.date,
          }
        )}
      >
        <CheckCircle2 className="mr-1 size-3" aria-hidden="true" />
        {t(isClinical ? "clinicallyReviewed" : "humanReviewed")}
      </Badge>
    );
  }

  if (review?.kind === "needs_re_review") {
    return (
      <Badge
        variant="outline"
        className="border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/40 dark:text-amber-300"
        title={t("needsReReviewTooltip")}
      >
        <AlertTriangle className="mr-1 size-3" aria-hidden="true" />
        {t("needsReReview")}
      </Badge>
    );
  }

  // Minerals, animal products, vitamins and isolates sit in the same library but are
  // not plants: there is no binomial to check and no herbarium record to find.
  if (provenance.verification_status === "non_plant") {
    return (
      <Badge
        variant="outline"
        className="border-stone-300 bg-stone-50 text-stone-700 dark:border-stone-700 dark:bg-stone-900/50 dark:text-stone-300"
        title={t("nonPlantTooltip")}
      >
        <FlaskConical className="mr-1 size-3" aria-hidden="true" />
        {t("nonPlant")}
      </Badge>
    );
  }

  // A multi-herb product is not a plant: there is no binomial to check, so the
  // "AI-Generated" label (which reads as a warning about unverified prose) is the
  // wrong signal. Say what it is instead.
  if (provenance.verification_status === "formula") {
    return (
      <Badge
        variant="outline"
        className="border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
        title={t("formulaTooltip")}
      >
        <Layers className="mr-1 size-3" aria-hidden="true" />
        {t("formula")}
      </Badge>
    );
  }

  const { referenceSources, taxonomySources } = partitionSources(
    provenance.verified_sources
  );

  if (isVerified(provenance)) {
    const who = provenance.verified_by;
    const when = provenance.last_verified_at
      ? (() => {
          const parsed = new Date(provenance.last_verified_at);
          return Number.isNaN(parsed.getTime())
            ? null
            : parsed.toISOString().slice(0, 10);
        })()
      : null;
    const tooltip = [
      who ? `${t("reviewedBy")} ${who}` : null,
      when ? `${t("on")} ${when}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    return (
      <Badge
        variant="secondary"
        className="border-green-300 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-950/40 dark:text-green-300"
        title={tooltip || t("verifiedTooltip")}
      >
        <CheckCircle2 className="mr-1 size-3" aria-hidden="true" />
        {t("verified")}
      </Badge>
    );
  }

  if (method === "ai_summarized") {
    const count = referenceSources.length;
    return (
      <Badge
        variant="outline"
        className="border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
        title={t("aiSummarizedTooltip")}
      >
        <Sparkles className="mr-1 size-3" aria-hidden="true" />
        {count > 0
          ? t("aiSummarizedWithSources", { count })
          : t("aiSummarized")}
      </Badge>
    );
  }

  // Cross-checked against regulatory/reference sources or taxonomic registries.
  // Deliberately checked after `ai_summarized` and before `method === "unverified"`,
  // because automated cross-checking populates verification_status="verified" and
  // verified_sources on entries whose editorial verification_method defaults to
  // "unverified". Never renders green CheckCircle2: only genuine human/clinical
  // reviews earn green checkmarks, and reference count uses partitionSources()
  // so hero, byline, and bibliography counts stay identical.
  if (
    provenance.verification_status === "verified" &&
    (referenceSources.length >= 1 ||
      taxonomySources.length >= 1 ||
      provenance.verified_sources.length >= 1 ||
      provenance.verified_source_count >= 1)
  ) {
    if (referenceSources.length >= 1) {
      const count = referenceSources.length;
      return (
        <Badge
          variant="outline"
          className="border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-300"
          title={t("sourceVerifiedTooltip", {
            count,
            sources: referenceSources
              .map((s) => localizeSourceName(s, locale))
              .join(", "),
          })}
        >
          <FileCheck2 className="mr-1 size-3" aria-hidden="true" />
          {t("sourceVerified", { count })}
        </Badge>
      );
    }

    const taxSources =
      taxonomySources.length > 0
        ? taxonomySources
        : provenance.verified_sources;
    const taxCount = taxSources.length || provenance.verified_source_count;
    return (
      <Badge
        variant="outline"
        className="border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
        title={t("identityVerifiedTooltip", {
          count: taxCount,
          sources: taxSources
            .map((s) => localizeSourceName(s, locale))
            .join(", "),
        })}
      >
        <AlertCircle className="mr-1 size-3" aria-hidden="true" />
        {t("taxonomyOnly")}
      </Badge>
    );
  }

  if (method === "unverified") {
    return (
      <Badge
        variant="outline"
        className="border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/40 dark:text-amber-300"
        title={t("unverifiedTooltip")}
      >
        <AlertTriangle className="mr-1 size-3" aria-hidden="true" />
        {t("unverified")}
      </Badge>
    );
  }

  // Manual / primary-source records that fail isVerified() (no reviewer,
  // or an automated reviewer name) must never render "Verified". Label them
  // plainly instead of falling back to a "Source-backed" pill that could
  // still read as an endorsement.
  if (method === "manual" || method === "primary_source") {
    return (
      <Badge
        variant="outline"
        className="border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/40 dark:text-amber-300"
        title={t("notHumanReviewedTooltip")}
      >
        <AlertTriangle className="mr-1 size-3" aria-hidden="true" />
        {t("notHumanReviewed")}
      </Badge>
    );
  }

  // primary_source without a reviewer: render a muted pill so the data
  // shape is preserved but the user understands it's not yet a manual review.
  return (
    <Badge
      variant="outline"
      className="border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300"
      title={t("primarySourceTooltip")}
    >
      <AlertCircle className="mr-1 size-3" aria-hidden="true" />
      {t("primarySource")}
    </Badge>
  );
}
