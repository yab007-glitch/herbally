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
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const copied = status === "copied";

  async function handleCopy() {
    setStatus("idle");
    if (
      typeof navigator === "undefined" ||
      typeof navigator.clipboard?.writeText !== "function"
    ) {
      setStatus("failed");
      window.setTimeout(() => setStatus("idle"), 3000);
      return;
    }
    try {
      await navigator.clipboard.writeText(summaryText);
      setStatus("copied");
      window.setTimeout(() => setStatus("idle"), 2500);
    } catch {
      setStatus("failed");
      window.setTimeout(() => setStatus("idle"), 3000);
    }
  }

  return (
    <div className="no-print inline-flex max-w-full flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={handleCopy}
        className="h-auto min-h-11 max-w-full gap-1.5 whitespace-normal py-2 text-left leading-snug sm:min-h-10"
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
      <span
        role="status"
        aria-live="polite"
        className={
          status === "failed"
            ? "text-xs font-medium text-destructive"
            : "sr-only"
        }
      >
        {status === "copied"
          ? fr
            ? "Résumé clinique copié dans le presse-papiers."
            : "Consultation summary copied to clipboard."
          : status === "failed"
            ? fr
              ? "Échec de la copie — sélectionnez le texte manuellement."
              : "Copy failed — select text manually."
            : ""}
      </span>
    </div>
  );
}
