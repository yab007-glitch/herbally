import { ExternalLink, BookOpen, FileText, Globe } from "lucide-react";
import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";
import { getReviewer } from "@/lib/data/reviewers";
import {
  localizeSourceName,
  localizeSourceUrl,
} from "@/lib/i18n/localize-source";
import { inferCitationSource } from "@/lib/herbs/normalize-citations";
import { useLocale, useTranslations } from "next-intl";
import { CopyPmidButton } from "@/components/herbs/copy-pmid-button";

interface Citation {
  source?: string | null;
  title?: string | null;
  url?: string | null;
  year?: number | null;
  pmid?: string | number | null;
}

interface CitationsListProps {
  citations: Citation[];
  className?: string;
}

const sourceIcons: Record<string, React.ReactNode> = {
  WHO: <Globe className="size-3" />,
  PubMed: <FileText className="size-3" />,
  "Commission E": <BookOpen className="size-3" />,
  NCCIH: <Globe className="size-3" />,
  EMA: <Globe className="size-3" />,
  default: <BookOpen className="size-3" />,
};

function extractPmid(citation: Citation): string | null {
  if (
    typeof citation.pmid === "string" ||
    (typeof citation.pmid === "number" && Number.isFinite(citation.pmid))
  ) {
    const trimmed = String(citation.pmid).trim();
    if (/^\d{4,10}$/.test(trimmed)) {
      return trimmed;
    }
  }
  if (typeof citation.url === "string") {
    const match = citation.url.match(
      /pubmed\.ncbi\.nlm\.nih\.gov\/(\d{4,10})/i
    );
    if (match) return match[1];
  }
  return null;
}

const CITATIONS_COLLAPSE_THRESHOLD = 6;

export function CitationsList({ citations, className }: CitationsListProps) {
  const t = useTranslations();
  const locale = useLocale() === "fr" ? "fr" : "en";

  const safeCitations = Array.isArray(citations)
    ? citations.filter((c): c is Citation =>
        Boolean(c && typeof c === "object")
      )
    : [];

  if (safeCitations.length === 0) {
    return (
      <div className={cn("text-sm text-muted-foreground italic", className)}>
        {t("citations.pending")}
      </div>
    );
  }

  const renderItem = (citation: Citation, index: number) => {
    const resolvedSource = inferCitationSource(citation);
    const icon = sourceIcons[resolvedSource] || sourceIcons.default;
    const displaySource =
      localizeSourceName(resolvedSource, locale) || resolvedSource;
    const pmid = extractPmid(citation);
    const cleanUrl =
      typeof citation.url === "string" && citation.url.trim().length > 0
        ? citation.url.trim()
        : null;
    const hasUrl = Boolean(cleanUrl || pmid);
    const rawUrl =
      cleanUrl || (pmid ? `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` : null);
    const linkUrl = rawUrl ? localizeSourceUrl(rawUrl, locale) : null;

    return (
      <li key={index} className="flex items-start gap-2 text-sm">
        <span className="mt-0.5 shrink-0 text-muted-foreground">{icon}</span>
        <div className="flex-1">
          <span className="font-medium">{displaySource}</span>
          {typeof citation.title === "string" && citation.title.trim() && (
            <> · {citation.title}</>
          )}
          {typeof citation.year === "number" &&
            Number.isFinite(citation.year) && (
              <span className="text-muted-foreground"> ({citation.year})</span>
            )}
          {hasUrl && linkUrl && (
            <a
              href={linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("citations.viewSourceLabel", {
                source: displaySource,
              })}
              className="ml-1 inline-flex items-center gap-0.5 text-primary underline-offset-4 hover:underline"
            >
              {/* Visible text, not an icon alone: three icon-only links in
                  this list were the page's only axe `link-name` failures,
                  and "Source" also tells a sighted reader what the arrow
                  opens. */}
              <span className="text-xs">{t("citations.viewSource")}</span>
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          )}
          {pmid && <CopyPmidButton pmid={pmid} locale={locale} />}
        </div>
      </li>
    );
  };

  const initialItems = safeCitations.slice(0, CITATIONS_COLLAPSE_THRESHOLD);
  const overflowItems = safeCitations.slice(CITATIONS_COLLAPSE_THRESHOLD);

  return (
    <div className={cn("space-y-2.5", className)}>
      <ul className="space-y-2">{initialItems.map(renderItem)}</ul>
      {overflowItems.length > 0 && (
        <details className="group rounded-xl border border-border/70 bg-muted/20 px-3.5 py-2">
          <summary className="flex min-h-11 cursor-pointer items-center text-xs font-semibold text-primary hover:underline sm:min-h-9">
            {locale === "fr"
              ? `Afficher les ${overflowItems.length} références supplémentaires`
              : `Show ${overflowItems.length} more references`}
          </summary>
          <ul className="mt-2 space-y-2">
            {overflowItems.map((c, idx) =>
              renderItem(c, idx + CITATIONS_COLLAPSE_THRESHOLD)
            )}
          </ul>
        </details>
      )}
    </div>
  );
}

// Component for a single inline citation
export function InlineCitation({
  source,
  url,
  pmid,
}: Omit<Citation, "year" | "title">) {
  const locale = useLocale() === "fr" ? "fr" : "en";
  const resolvedSource = inferCitationSource({ source, url, pmid });
  const displaySource =
    localizeSourceName(resolvedSource, locale) || resolvedSource;
  const cleanPmid =
    typeof pmid === "string"
      ? pmid.trim()
      : typeof pmid === "number" && Number.isFinite(pmid)
        ? String(pmid).trim()
        : "";
  const cleanUrl =
    typeof url === "string" && url.trim().length > 0 ? url.trim() : null;
  const rawUrl =
    cleanUrl ||
    (cleanPmid ? `https://pubmed.ncbi.nlm.nih.gov/${cleanPmid}/` : null);
  const linkUrl = rawUrl ? localizeSourceUrl(rawUrl, locale) : null;

  if (!linkUrl) {
    return <span className="text-muted-foreground">[{displaySource}]</span>;
  }

  return (
    <a
      href={linkUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-0.5 text-xs text-primary hover:underline"
    >
      [{displaySource}]
      <ExternalLink className="size-3" />
    </a>
  );
}

// Component for source attribution block
interface SourceAttributionProps {
  reviewedBy?: string;
  reviewerCredentials?: string;
  lastReviewed?: string;
  sources?: string[];
  className?: string;
}

export function SourceAttribution({
  reviewedBy,
  reviewerCredentials,
  lastReviewed,
  sources,
  className,
}: SourceAttributionProps) {
  const t = useTranslations();
  const locale = useLocale() === "fr" ? "fr" : "en";
  const safeReviewedBy =
    typeof reviewedBy === "string" && reviewedBy.trim().length > 0
      ? reviewedBy.trim()
      : undefined;
  const safeCredentials =
    typeof reviewerCredentials === "string" &&
    reviewerCredentials.trim().length > 0
      ? reviewerCredentials.trim()
      : undefined;
  const safeLastReviewed =
    typeof lastReviewed === "string" && lastReviewed.trim().length > 0
      ? lastReviewed.trim()
      : undefined;
  const safeSources = Array.isArray(sources)
    ? sources.filter(
        (s): s is string => typeof s === "string" && s.trim().length > 0
      )
    : [];
  const reviewer = getReviewer(safeReviewedBy);

  // Nothing to attribute: a herb with no reviewer, no review date and no
  // source list used to render the bordered wrapper on its own — an empty
  // 832×34 box under the citations on every such page. An empty container is
  // a bug, not a placeholder.
  const hasContent = Boolean(
    safeReviewedBy || safeLastReviewed || safeSources.length
  );
  if (!hasContent) return null;

  return (
    <div className={cn("rounded-lg border bg-muted/50 p-4 text-sm", className)}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {safeReviewedBy &&
          (reviewer ? (
            <div className="min-w-0">
              <span className="text-muted-foreground">
                {t("citations.reviewedBy")}
              </span>
              <a
                href={reviewer.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-foreground hover:text-primary hover:underline"
              >
                {reviewer.name}
              </a>
              <span className="text-muted-foreground">
                {" "}
                —{" "}
                {locale === "fr"
                  ? (reviewer.credentialsFr ?? reviewer.credentials)
                  : reviewer.credentials}
              </span>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="size-3" />
                  {locale === "fr"
                    ? (reviewer.affiliationFr ?? reviewer.affiliation)
                    : reviewer.affiliation}
                </span>
                {reviewer.researchUrl && (
                  <a
                    href={reviewer.researchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    <ExternalLink className="size-3" />
                    {t("citations.researchProfile")}
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div>
              <span className="text-muted-foreground">
                {t("citations.reviewedBy")}
              </span>
              <span className="font-medium">{safeReviewedBy}</span>
              {safeCredentials && (
                <span className="text-muted-foreground">
                  , {safeCredentials}
                </span>
              )}
            </div>
          ))}
        {safeLastReviewed && (
          <div>
            <span className="text-muted-foreground">
              {t("citations.lastUpdated")}
            </span>
            <span className="font-medium">{safeLastReviewed}</span>
          </div>
        )}
      </div>

      {safeSources.length > 0 && (
        <div className="mt-2 pt-2 border-t">
          <span className="text-muted-foreground">
            {t("citations.sources")}
          </span>
          <span className="text-muted-foreground">
            {safeSources.map((s) => localizeSourceName(s, locale)).join(" · ")}
          </span>
        </div>
      )}
    </div>
  );
}
