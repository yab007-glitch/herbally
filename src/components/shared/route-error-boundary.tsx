"use client";

import { useEffect } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { captureClientException } from "@/lib/sentry/client-deferred";
import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

interface RouteErrorBoundaryProps {
  titleKey?: string;
  messageKey?: string;
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Shared error boundary for per-route error.tsx files.
 * Uses next-intl translations so French visitors see localized error messages
 * and LocalizedLink preserves active locale on recovery.
 */
export function RouteErrorBoundary({
  titleKey = "somethingWentWrong",
  messageKey = "unexpectedError",
  error,
  reset,
}: RouteErrorBoundaryProps) {
  const t = useTranslations("errors");
  const fr = useLocale() === "fr";

  useEffect(() => {
    void captureClientException(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="flex min-h-[55vh] items-center justify-center px-4 py-12 text-center"
    >
      <div className="glass-panel-hero flex w-full max-w-lg flex-col items-center gap-6 rounded-3xl p-8 sm:p-10">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-destructive/12 text-destructive ring-1 ring-destructive/25">
          <AlertTriangle className="size-8" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-serif text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
            {t(titleKey)}
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t(messageKey)}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => reset()}
            className="min-h-11 gap-2 px-4"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            {t("tryAgain")}
          </Button>
          <Link href="/" className={cn(buttonVariants(), "min-h-11 px-5")}>
            {t("goHome")}
          </Link>
        </div>
        <nav
          aria-label={t(titleKey)}
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground"
        >
          <Link
            href="/herbs"
            className="inline-flex min-h-10 items-center underline-offset-4 hover:text-foreground hover:underline"
          >
            {fr ? "Base des plantes" : "Herb database"}
          </Link>
          <Link
            href="/herb-drug-interactions"
            className="inline-flex min-h-10 items-center underline-offset-4 hover:text-foreground hover:underline"
          >
            {fr ? "Vérifier une interaction" : "Interaction checker"}
          </Link>
        </nav>
      </div>
    </div>
  );
}
