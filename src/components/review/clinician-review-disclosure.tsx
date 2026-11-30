import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { buttonVariants } from "@/components/ui/button-variants";
import type { EditTargetType } from "@/lib/governance/clinical-edits-constants";
import {
  ClinicianSignOffBanner,
  buildSignOffHref,
} from "./clinician-signoff-banner";

export interface ClinicianReviewDisclosureProps {
  locale: "en" | "fr";
  targetType: EditTargetType;
  herbSlug?: string;
  drugName?: string;
  recordTitle?: string;
  unreviewedCount?: number;
  showBanner?: boolean;
  showDirectLink?: boolean;
}

/**
 * Collapsible disclosure keeping clinician sign-off and editorial review prompts
 * cleanly separated from patient reference flows while preserving direct access.
 */
export function ClinicianReviewDisclosure({
  locale,
  targetType,
  herbSlug,
  drugName,
  recordTitle,
  unreviewedCount,
  showBanner = true,
  showDirectLink = false,
}: ClinicianReviewDisclosureProps) {
  const fr = locale === "fr";
  const signOffHref = buildSignOffHref({ targetType, herbSlug, drugName });

  return (
    <details className="no-print rounded-xl border border-border/70 bg-muted/20 px-4 py-3">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-foreground">
        {fr
          ? "Pour les cliniciens : réviser ou suggérer une correction pour cette fiche"
          : "For clinicians: Review or suggest an edit for this record"}
      </summary>
      <div className="mt-3 space-y-3">
        {showBanner && (
          <ClinicianSignOffBanner
            locale={locale}
            targetType={targetType}
            herbSlug={herbSlug}
            drugName={drugName}
            recordTitle={recordTitle}
            unreviewedCount={unreviewedCount}
            compact
          />
        )}
        {showDirectLink && (
          <div>
            <Link
              href={signOffHref}
              prefetch={false}
              rel="nofollow"
              className={buttonVariants({
                variant: "outline",
                className: "min-h-11",
              })}
            >
              {fr
                ? "Validation clinique / suggérer une correction"
                : "Clinician sign-off / suggest edit"}
            </Link>
          </div>
        )}
      </div>
    </details>
  );
}
