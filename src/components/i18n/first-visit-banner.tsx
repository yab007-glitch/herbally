"use client";

import { useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSetLocale } from "./use-set-locale";
import { useDetectedLocale } from "./use-detected-locale";
import { X, Globe } from "lucide-react";
import { buttonVariants } from "@/components/ui/button-variants";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

const DISMISS_KEY = "herbally-lang-banner-dismissed";

/**
 * Read the dismiss flag as an external store (the same idiom as use-theme.ts).
 *
 * SSR and the first client render MUST agree, so the server snapshot is `true`
 * (hidden) and the stored value is only read on the client snapshot, i.e. after
 * hydration. Reading sessionStorage during render made the server emit "hidden"
 * while the client's first pass computed "visible", causing hydration #418
 * (HERBALLY-5). Guarded in try/catch for restricted WebViews (HERBALLY-Q).
 */
function subscribe(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSnapshot(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.sessionStorage?.getItem(DISMISS_KEY) === "1";
  } catch {
    return true;
  }
}

function getServerSnapshot(): boolean {
  return true;
}

export function FirstVisitBanner() {
  const locale = useLocale();
  const detected = useDetectedLocale();
  const setLocale = useSetLocale();
  const t = useTranslations();

  const dismissed = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  function markDismissed() {
    try {
      window.sessionStorage?.setItem(DISMISS_KEY, "1");
      // The native storage event only fires in OTHER tabs, so dispatch one here
      // to make this tab's store re-read immediately.
      window.dispatchEvent(new StorageEvent("storage", { key: DISMISS_KEY }));
    } catch {
      // Restricted WebViews / privacy modes may block sessionStorage.
    }
  }

  const visible = !dismissed && detected !== null && detected !== locale;
  if (!visible || !detected) return null;

  const switchToKey =
    detected === "fr" ? "common.switchToFrench" : "common.switchToEnglish";
  const switchTo = t(switchToKey);
  const dismissLabel = t("common.dismiss");

  function handleSwitch() {
    if (!detected) return;
    trackEvent("language_changed", {
      locale: detected,
      source: "first_visit_banner",
    });
    setLocale(detected);
    markDismissed();
  }

  function handleDismiss() {
    markDismissed();
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print glass-popover fixed bottom-20 left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl px-3.5 py-2.5 sm:bottom-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 text-xs sm:text-sm">
          <Globe className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="truncate text-foreground" lang={detected}>
            {detected === "fr" ? "Français disponible" : "English available"}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            lang={detected}
            onClick={handleSwitch}
            className={cn(
              buttonVariants({ size: "sm", variant: "default" }),
              "min-h-11 shrink-0 text-xs"
            )}
          >
            {switchTo}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={dismissLabel}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
