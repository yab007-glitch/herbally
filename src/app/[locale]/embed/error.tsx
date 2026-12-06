"use client";

import { useEffect } from "react";
import { AlertTriangle, ExternalLink, RotateCcw } from "lucide-react";
import { captureClientException } from "@/lib/sentry/client-deferred";

export default function EmbedErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isFr =
    typeof window !== "undefined" && window.location.pathname.startsWith("/fr");

  useEffect(() => {
    void captureClientException(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="flex min-h-[220px] items-center justify-center p-4 text-center"
    >
      <div className="w-full max-w-sm space-y-3 rounded-2xl border border-border bg-background p-5 shadow-sm">
        <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <AlertTriangle className="size-5" aria-hidden="true" />
        </div>
        <h1 className="text-base font-semibold text-foreground">
          {isFr
            ? "Le vérificateur intégré est temporairement indisponible"
            : "Embedded checker temporarily unavailable"}
        </h1>
        <p className="text-xs text-muted-foreground">
          {isFr
            ? "Réessayez ou ouvrez l'outil complet directement sur HerbAlly."
            : "Try reloading the widget or open the full interaction checker on HerbAlly."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            {isFr ? "Réessayer" : "Try again"}
          </button>
          <a
            href={
              isFr
                ? "https://herbally.app/fr/herb-drug-interactions"
                : "https://herbally.app/herb-drug-interactions"
            }
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            {isFr ? "Ouvrir HerbAlly" : "Open HerbAlly"}
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
