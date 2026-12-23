import { localizeSourceName } from "@/lib/i18n/localize-source";
import type { InteractionSeverity } from "./pairs";

/**
 * Display helpers for interaction citations and matched medication names.
 */

const EXPLICIT_TRUNCATION_RE = /(?:\.{3}|…)$/;

const SEVERITY_LABELS: Record<
  "en" | "fr",
  Record<InteractionSeverity, string>
> = {
  en: {
    mild: "Mild",
    moderate: "Moderate",
    severe: "Severe",
    contraindicated: "Contraindicated",
  },
  fr: {
    mild: "Léger",
    moderate: "Modéré",
    severe: "Grave",
    contraindicated: "Contre-indiqué",
  },
};

/**
 * Localize interaction severity codes for EN and FR UI and exported briefs.
 */
export function formatInteractionSeverity(
  severity: InteractionSeverity,
  locale: "en" | "fr" = "en"
): string {
  return SEVERITY_LABELS[locale][severity] ?? severity;
}

function extractPubMedId(url: string | null | undefined): string | null {
  if (!url) return null;
  const match = url.match(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)/i);
  return match ? match[1] : null;
}

/**
 * Format a primary citation label without displaying mid-word database-truncated
 * PubMed titles (such as 90-character cutoffs ending in "Aggregatio", "de", or "warfa").
 */
export function formatCitationLabel(
  source: string | null | undefined,
  sourceUrl?: string | null,
  locale: "en" | "fr" = "en"
): string {
  const trimmed = source?.trim() ?? "";
  const pmid = extractPubMedId(sourceUrl);

  if (!trimmed) {
    if (pmid) return `PubMed (PMID ${pmid})`;
    return (
      sourceUrl?.trim() ||
      (locale === "fr" ? "Source primaire" : "Primary source")
    );
  }

  const pubmedMatch = trimmed.match(/^(PubMed\s*[—–-]\s*[^:]+):\s*(.+)$/i);
  if (pubmedMatch) {
    const prefix = pubmedMatch[1].trim();
    const title = pubmedMatch[2].trim();
    const hasTerminalPunctuation = /[.?!)\]]$/.test(title);
    const looksTruncated =
      EXPLICIT_TRUNCATION_RE.test(title) ||
      (!hasTerminalPunctuation && title.length >= 85);

    if (looksTruncated) {
      return pmid ? `${prefix} (PMID ${pmid})` : prefix;
    }
  }

  return localizeSourceName(trimmed, locale) || trimmed;
}

function normalizeTokens(value: string): string[] {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Avoid redundant medication text such as "Sertraline (Zoloft) (sertraline)"
 * when the user's entered term is already present inside the canonical display name.
 */
export function formatMatchedDrugDisplay(
  drugName: string,
  drugInput?: string | null
): { primary: string; inputNote: string | null } {
  const primary = drugName.trim();
  const rawInput = drugInput?.trim() ?? "";
  if (!rawInput) return { primary, inputNote: null };

  const primaryTokens = normalizeTokens(primary);
  const inputTokens = normalizeTokens(rawInput);
  if (inputTokens.length === 0) return { primary, inputNote: null };

  const primarySet = new Set(primaryTokens);
  const allTokensPresent = inputTokens.every((token) => primarySet.has(token));
  if (allTokensPresent) {
    return { primary, inputNote: null };
  }

  return { primary, inputNote: rawInput };
}
