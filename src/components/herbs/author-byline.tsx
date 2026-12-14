import { LocalizedLink as Link } from "@/components/i18n/localized-link";

/**
 * The accountability line under a herb page.
 *
 * Health content is judged on who stands behind it. The site's real author is
 * one named person with a health-science credential — that is a genuine trust
 * signal, and it was previously thrown away on a byline reading "HerbAlly
 * Editorial Team".
 *
 * It deliberately does NOT claim clinical review. Where no licensed clinician
 * has reviewed a page, the label says so; inventing a reviewer would destroy
 * the exact trust this line exists to build.
 */
export function AuthorByline({
  locale,
  lastReviewed,
  lastUpdated,
  isReviewed = true,
  isManualMonograph = false,
  sourceCount = 0,
  reviewerName,
  reviewerCredentials,
  reviewerCredentialsFr,
  herbSlug,
  isDangerous = false,
}: {
  locale: "en" | "fr";
  lastReviewed?: string | null;
  lastUpdated?: string | null;
  /** False for entries without a manual/clinical review so bylines do not overclaim. */
  isReviewed?: boolean;
  isManualMonograph?: boolean;
  sourceCount?: number;
  reviewerName?: string | null;
  reviewerCredentials?: string | null;
  reviewerCredentialsFr?: string | null;
  herbSlug?: string | null;
  isDangerous?: boolean;
}) {
  const effectiveCredentials =
    locale === "fr"
      ? (reviewerCredentialsFr ??
        (reviewerCredentials === "MLT, OPTMQ · CSMLS"
          ? "T.M., OPTMQ · SCSLM"
          : reviewerCredentials))
      : reviewerCredentials;
  const reviewerSuffix =
    isReviewed && reviewerName
      ? `${reviewerName}${effectiveCredentials ? ` (${effectiveCredentials})` : ""}`
      : null;

  const formatSafeDate = (raw?: string | null) => {
    const parsed = raw ? new Date(raw) : null;
    if (
      !parsed ||
      Number.isNaN(parsed.getTime()) ||
      // eslint-disable-next-line react-hooks/purity
      parsed.getTime() > Date.now()
    ) {
      return null;
    }
    return parsed.toLocaleDateString(locale === "fr" ? "fr-CA" : "en-CA", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "America/Toronto",
    });
  };

  const reviewedDate = isReviewed ? formatSafeDate(lastReviewed) : null;
  const updatedDate = formatSafeDate(
    lastUpdated ?? (!isReviewed ? lastReviewed : null)
  );

  const copy =
    locale === "fr"
      ? {
          sourceCheck: isDangerous
            ? sourceCount > 0
              ? `Fiche toxicologique : ${sourceCount} ${sourceCount === 1 ? "source vérifiée" : "sources vérifiées"}`
              : "Fiche toxicologique : en attente"
            : sourceCount > 0
              ? `Sources vérifiées : ${sourceCount}`
              : "Sources vérifiées : en attente",
          editorialStatus: isDangerous
            ? "Quarantaine toxique permanente"
            : isManualMonograph
              ? "Monographie éditoriale structurée"
              : "Compilation éditoriale",
          clinicalStatus: isReviewed
            ? reviewerSuffix
              ? `Révision clinique · ${reviewerSuffix}`
              : "Révision clinique au dossier"
            : "Non révisé par un clinicien",
          policy: "Politique éditoriale",
          updated: "Dernière mise à jour",
          reviewedOn: "Révision clinique le",
        }
      : {
          sourceCheck: isDangerous
            ? sourceCount > 0
              ? `Toxicology record: ${sourceCount} ${sourceCount === 1 ? "source" : "sources"} checked`
              : "Toxicology record: Pending"
            : sourceCount > 0
              ? `Source check: ${sourceCount} ${sourceCount === 1 ? "source" : "sources"}`
              : "Source check: Pending",
          editorialStatus: isDangerous
            ? "Permanent toxic quarantine"
            : isManualMonograph
              ? "Curated monograph (Editorial compilation)"
              : "Editorial compilation",
          clinicalStatus: isReviewed
            ? reviewerSuffix
              ? `Clinically reviewed by ${reviewerSuffix}`
              : "Clinically reviewed"
            : "Not clinically reviewed",
          policy: "Editorial policy",
          updated: "Last updated",
          reviewedOn: "Clinically reviewed",
        };

  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 border-y border-border py-4 text-[13px] text-muted-foreground">
      <span>{copy.sourceCheck}</span>
      <span aria-hidden="true">·</span>
      <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200">
        {copy.editorialStatus}
      </span>
      <span
        className={
          isReviewed
            ? "inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
            : "inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200"
        }
      >
        {copy.clinicalStatus}
      </span>
      {!isDangerous && (
        <>
          {!isReviewed && (
            <>
              <span aria-hidden="true">·</span>
              <Link
                href="/editorial-policy"
                className="underline underline-offset-2 hover:text-foreground"
              >
                {locale === "fr"
                  ? "Compilé par Yasser Bheekun, T.M. (OPTMQ · SCSLM) — curation éditoriale, sans validation clinique"
                  : "Curated by Yasser Bheekun, MLT (OPTMQ · CSMLS) — editorial check, not clinical sign-off"}
              </Link>
            </>
          )}
          <span aria-hidden="true">·</span>
          <Link
            href="/editorial-policy"
            className="underline underline-offset-2 hover:text-foreground"
          >
            {copy.policy}
          </Link>
        </>
      )}
      {updatedDate && (
        <>
          <span aria-hidden="true">·</span>
          <span>
            {copy.updated}: {updatedDate}
          </span>
        </>
      )}
      {reviewedDate && (
        <>
          <span aria-hidden="true">·</span>
          <span>
            {copy.reviewedOn}: {reviewedDate}
          </span>
        </>
      )}
      {herbSlug && !isDangerous && (
        <>
          <span aria-hidden="true">·</span>
          <Link
            href={`/clinical-review?targetType=herb&slug=${herbSlug}`}
            rel="nofollow"
            className="underline underline-offset-2 hover:text-foreground"
          >
            {locale === "fr" ? "Suggérer une modification" : "Suggest an edit"}
          </Link>
          {!isReviewed && (
            <>
              <span aria-hidden="true">·</span>
              <Link
                href={`/clinical-review?intent=signoff&targetType=herb&slug=${herbSlug}`}
                rel="nofollow"
                className="font-medium text-primary underline underline-offset-2 hover:text-primary/80"
              >
                {locale === "fr"
                  ? "Clinicien ? Valider cette fiche"
                  : "Clinician? Sign off"}
              </Link>
            </>
          )}
        </>
      )}
    </div>
  );
}
