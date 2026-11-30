"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface CopyInteractionSummaryButtonProps {
  locale: "en" | "fr";
  summaryText: string;
}

export function CopyInteractionSummaryButton({
  locale,
  summaryText,
}: CopyInteractionSummaryButtonProps) {
  const fr = locale === "fr";
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    setCopied(false);
    if (
      typeof navigator === "undefined" ||
      typeof navigator.clipboard?.writeText !== "function"
    ) {
      return;
    }
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
      // Clipboard API unavailable in restricted contexts
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={handleCopy}
        className="no-print min-h-11 gap-1.5 sm:min-h-10"
      >
        {copied ? (
          <Check
            className="size-4 text-emerald-700 dark:text-emerald-400"
            aria-hidden="true"
          />
        ) : (
          <Copy className="size-4" aria-hidden="true" />
        )}
        <span>
          {copied
            ? fr
              ? "Résumé copié"
              : "Summary copied"
            : fr
              ? "Copier le résumé clinique"
              : "Copy consultation summary"}
        </span>
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied
          ? fr
            ? "Résumé clinique copié dans le presse-papiers."
            : "Consultation summary copied to clipboard."
          : ""}
      </span>
    </>
  );
}
