import type { VerifiedContext } from "./context/types";
import { pairPath } from "@/lib/interactions/pair-url";

const PMID_EXACT_RE = /^\d{5,9}$/;
const DOI_IN_TEXT_RE = /\b(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)\b/g;

function addPmidsFromText(raw: string | null | undefined, out: Set<string>) {
  if (!raw) return;
  for (const match of raw.matchAll(
    /(?:pubmed\.ncbi\.nlm\.nih\.gov\/|PMID[:\s#]*)(\d{5,9})/gi
  )) {
    out.add(match[1]);
  }
}

export function collectAllowedPmids(
  verifiedContext?: VerifiedContext | null
): Set<string> {
  const allowed = new Set<string>();
  if (!verifiedContext) return allowed;
  for (const herb of verifiedContext.herbs) {
    for (const pmid of herb.information_sheet?.pmids ?? []) {
      const clean = String(pmid).trim();
      if (/^\d{5,9}$/.test(clean)) allowed.add(clean);
    }
    for (const ixLine of herb.drug_interactions ?? []) {
      addPmidsFromText(ixLine, allowed);
    }
  }
  for (const ix of verifiedContext.interactions ?? []) {
    addPmidsFromText(ix.source_url, allowed);
    addPmidsFromText(ix.evidence, allowed);
    addPmidsFromText(ix.recommendation, allowed);
    addPmidsFromText(ix.mechanism, allowed);
  }
  return allowed;
}

export function collectAllowedDois(
  verifiedContext?: VerifiedContext | null
): Set<string> {
  const allowed = new Set<string>();
  if (!verifiedContext) return allowed;
  const scan = (raw: string | null | undefined) => {
    if (!raw) return;
    for (const match of raw.matchAll(DOI_IN_TEXT_RE)) {
      allowed.add(match[1].replace(/[.,;)]+$/, "").toLowerCase());
    }
  };
  for (const herb of verifiedContext.herbs) {
    for (const u of herb.regulatory?.urls ?? []) scan(u);
    for (const m of herb.monographs ?? []) scan(m.url);
    scan(herb.information_sheet?.summary);
    scan(herb.information_sheet?.safety);
    scan(herb.information_sheet?.drug_interactions);
  }
  for (const ix of verifiedContext.interactions ?? []) {
    scan(ix.source_url);
    scan(ix.evidence);
    scan(ix.recommendation);
  }
  return allowed;
}

/**
 * Strip LLM-invented PMIDs, PubMed URLs, PMC IDs, and DOIs whose identifier was
 * NOT retrieved from the verified HerbAlly database context, preventing
 * hallucinated primary research links from rendering as authoritative citations.
 */
export function sanitizeUnverifiedPmids(
  text: string,
  allowedPmids: ReadonlySet<string>,
  locale: "en" | "fr",
  allowedDois: ReadonlySet<string> = new Set()
): string {
  const replacement =
    locale === "fr"
      ? "[référence PubMed non confirmée en base — à vérifier]"
      : "[unverified PubMed reference — confirm on PubMed]";

  let out = text.replace(
    /https?:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/(\d{5,9})\/?/gi,
    (match, pmid: string) => (allowedPmids.has(pmid) ? match : replacement)
  );

  out = out.replace(
    /\b(?:PMID|PubMed\s*ID)\s*(?:[:#]\s*|\s+)(\d{5,9})\b/gi,
    (match, pmid: string) => (allowedPmids.has(pmid) ? match : replacement)
  );

  out = out.replace(
    /https?:\/\/(?:pmc\.ncbi\.nlm\.nih\.gov|www\.ncbi\.nlm\.nih\.gov\/pmc)\/articles\/PMC(\d{4,9})\/?/gi,
    () => replacement
  );

  out = out.replace(/\bPMC\s*[-]?\s*(\d{4,9})\b/gi, () => replacement);

  out = out.replace(
    /https?:\/\/(?:dx\.)?doi\.org\/(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)/gi,
    (match, doi: string) =>
      allowedDois.has(doi.replace(/[.,;)]+$/, "").toLowerCase())
        ? match
        : replacement
  );

  out = out.replace(
    /\b(?:doi[:\s]*)?(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)\b/gi,
    (match, doi: string) => {
      const normalized = doi.replace(/[.,;)]+$/, "").toLowerCase();
      if (allowedDois.has(normalized)) return match;
      return replacement;
    }
  );

  return out;
}

/**
 * Deterministically append database-grounded HerbAlly profile, regulator,
 * interaction pair, and stored PubMed links after non-blocked database-backed
 * responses.
 */
export function buildVerifiedSourcesFooter(
  verifiedContext: VerifiedContext | null | undefined,
  locale: "en" | "fr"
): string {
  if (!verifiedContext || verifiedContext.source !== "database") return "";
  if (
    verifiedContext.herbs.length === 0 &&
    verifiedContext.interactions.length === 0
  ) {
    return "";
  }

  const lines: string[] = [];
  const prefix = locale === "fr" ? "/fr" : "";
  const heading =
    locale === "fr"
      ? "### Sources de la base HerbAlly consultées"
      : "### HerbAlly Database Records Referenced";

  for (const herb of verifiedContext.herbs.slice(0, 4)) {
    const parts: string[] = [];
    if (herb.slug) {
      parts.push(`[HerbAlly: ${herb.name}](${prefix}/herbs/${herb.slug})`);
    } else {
      parts.push(herb.name);
    }
    const regUrl = herb.regulatory?.urls?.[0];
    if (regUrl) {
      parts.push(`[${herb.regulatory?.source || "Regulator"}](${regUrl})`);
    }
    for (const m of herb.monographs.slice(0, 2)) {
      if (m.url) parts.push(`[${m.source}](${m.url})`);
    }
    const pmids = (herb.information_sheet?.pmids ?? [])
      .filter((p) => PMID_EXACT_RE.test(String(p).trim()))
      .slice(0, 3);
    if (pmids.length > 0) {
      parts.push(
        ...pmids.map((raw) => {
          const clean = String(raw).trim();
          return `[PMID ${clean}](https://pubmed.ncbi.nlm.nih.gov/${clean}/)`;
        })
      );
    }
    lines.push(`- ${parts.join(" · ")}`);
  }

  const seenPairs = new Set<string>();
  for (const ix of verifiedContext.interactions.slice(0, 5)) {
    const parts: string[] = [];
    if (ix.herb_slug) {
      const href = `${prefix}${pairPath(ix.herb_slug, ix.drug_name)}`;
      if (seenPairs.has(href)) continue;
      seenPairs.add(href);
      parts.push(
        `[${ix.herb_name} + ${ix.drug_name} (${ix.severity})](${href})`
      );
    } else {
      parts.push(`${ix.herb_name} + ${ix.drug_name} (${ix.severity})`);
    }
    if (ix.source_url && /^https?:\/\//i.test(ix.source_url)) {
      parts.push(`[${ix.evidence || "Source"}](${ix.source_url})`);
    }
    lines.push(`- ${parts.join(" · ")}`);
  }

  if (lines.length === 0) return "";
  const note =
    locale === "fr"
      ? "*Liens ci-dessus extraits directement de la base HerbAlly (séparés du texte de synthèse généré par l'IA).*"
      : "*Links above are retrieved directly from HerbAlly database records, separate from AI-generated prose.*";

  return `\n\n---\n${heading}\n${lines.join("\n")}\n${note}`;
}
