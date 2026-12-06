"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/**
 * Compact one-click PMID copy button for clinical reference lists.
 * Keeps `CitationsList` lightweight while letting clinicians copy PubMed IDs cleanly.
 */
export function CopyPmidButton({
  pmid,
  locale = "en",
}: {
  pmid: string;
  locale?: "en" | "fr";
}) {
  const [copied, setCopied] = useState(false);
  const fr = locale === "fr";
  const label = `PMID:${pmid}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(label);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={
        copied
          ? fr
            ? `${label} copié`
            : `Copied ${label}`
          : fr
            ? `Copier ${label}`
            : `Copy ${label}`
      }
      className="no-print ml-1.5 inline-flex min-h-8 items-center gap-1 rounded-full border border-border/70 bg-background/70 px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
    >
      {copied ? (
        <Check className="size-3 text-primary" aria-hidden="true" />
      ) : (
        <Copy className="size-3" aria-hidden="true" />
      )}
      <span>{copied ? (fr ? "Copié" : "Copied") : label}</span>
    </button>
  );
}
