/**
 * Pure normalization helpers for citation JSONB records read from PostgreSQL.
 *
 * Ensures missing, null, or non-string `source` / `pmid` / `url` values never
 * reach UI formatters without safe fallback and type validation.
 */

export interface NormalizedCitation {
  source: string;
  title?: string;
  url?: string;
  year?: number;
  pmid?: string;
}

export type RawCitationInput = {
  source?: unknown;
  title?: unknown;
  url?: unknown;
  year?: unknown;
  pmid?: unknown;
};

/**
 * Resolve a non-empty canonical source label from a citation record. Falls back
 * to inspecting `pmid` and agency/repository URL hosts before returning
 * `"Primary literature"`.
 */
export function inferCitationSource(
  citation: Pick<RawCitationInput, "source" | "pmid" | "url"> | null | undefined
): string {
  if (!citation || typeof citation !== "object") {
    return "Primary literature";
  }

  if (
    typeof citation.source === "string" &&
    citation.source.trim().length > 0
  ) {
    return citation.source.trim();
  }

  const pmid =
    typeof citation.pmid === "string"
      ? citation.pmid.trim()
      : typeof citation.pmid === "number" && Number.isFinite(citation.pmid)
        ? String(citation.pmid).trim()
        : "";
  const url = typeof citation.url === "string" ? citation.url.trim() : "";

  if (
    pmid.length > 0 ||
    /pubmed\.ncbi\.nlm\.nih\.gov|ncbi\.nlm\.nih\.gov\/pubmed/i.test(url)
  ) {
    return "PubMed";
  }
  if (/europepmc\.org/i.test(url)) return "Europe PMC";
  if (/pubchem\.ncbi\.nlm\.nih\.gov/i.test(url)) return "PubChem";
  if (/clinicaltrials\.gov/i.test(url)) return "ClinicalTrials.gov";
  if (/ema\.europa\.eu/i.test(url)) return "European Medicines Agency (HMPC)";
  if (/canada\.ca|hc-sc\.gc\.ca/i.test(url)) return "Health Canada";
  if (/nccih\.nih\.gov/i.test(url)) return "NCCIH (NIH)";
  if (/ods\.od\.nih\.gov/i.test(url)) return "NIH ODS";
  if (/ncbi\.nlm\.nih\.gov\/books\/NBK54/i.test(url)) return "LiverTox";
  if (/who\.int/i.test(url)) return "WHO Monographs";

  return "Primary literature";
}

/**
 * Normalize an untrusted citation JSONB element into a strongly-typed
 * `NormalizedCitation` with a guaranteed non-empty `source`.
 */
export function normalizeCitation(raw: unknown): NormalizedCitation | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as RawCitationInput;
  const title =
    typeof record.title === "string" && record.title.trim().length > 0
      ? record.title.trim()
      : undefined;
  const url =
    typeof record.url === "string" && record.url.trim().length > 0
      ? record.url.trim()
      : undefined;
  const year =
    typeof record.year === "number" && Number.isFinite(record.year)
      ? record.year
      : undefined;
  const pmidRaw =
    typeof record.pmid === "string"
      ? record.pmid.trim()
      : typeof record.pmid === "number" && Number.isFinite(record.pmid)
        ? String(record.pmid).trim()
        : "";
  const pmid = pmidRaw.length > 0 ? pmidRaw : undefined;

  return {
    source: inferCitationSource(record),
    ...(title !== undefined ? { title } : {}),
    ...(url !== undefined ? { url } : {}),
    ...(year !== undefined ? { year } : {}),
    ...(pmid !== undefined ? { pmid } : {}),
  };
}
