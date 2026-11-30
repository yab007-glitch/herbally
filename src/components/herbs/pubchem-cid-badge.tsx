import { ExternalLink } from "lucide-react";

const PUBCHEM_CID_RE = /^\d{1,10}$/;

/** Validates that a PubChem CID is strictly 1–10 ASCII digits before building an external link. */
export function parseValidPubChemCid(
  raw: string | number | null | undefined
): string | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  return PUBCHEM_CID_RE.test(trimmed) ? trimmed : null;
}

export function PubChemCidBadge({
  cid,
  locale = "en",
}: {
  cid: string | number | null | undefined;
  locale?: "en" | "fr";
}) {
  const validCid = parseValidPubChemCid(cid);
  if (!validCid) return null;

  const ariaLabel =
    locale === "fr"
      ? `Fiche chimique PubChem CID ${validCid} (s'ouvre dans un nouvel onglet)`
      : `PubChem compound record CID ${validCid} (opens in a new tab)`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={`https://pubchem.ncbi.nlm.nih.gov/compound/${validCid}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={ariaLabel}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-xs font-medium text-emerald-800 transition-colors hover:border-emerald-400 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
      >
        <span>PubChem CID {validCid}</span>
        <ExternalLink className="size-3" aria-hidden="true" />
      </a>
    </div>
  );
}
