"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import { useLocalizedRouter as useRouter } from "@/components/i18n/use-localized-router";
import { MessageCircle, X, Send, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";
import { ADS_LAUNCH_GATE, isAdEligiblePath } from "@/lib/ads/policy";

/** Session flag: the teaser has already been shown this visit. */
const TEASER_SEEN_KEY = "herbally.chat.teaser.seen";
/** localStorage timestamp of the last dismissal. */
const TEASER_DISMISSED_KEY = "herbally.chat.teaser.dismissedAt";
/** How long a dismissal silences the teaser. One day: a "no thanks" is not a
 *  permanent verdict, and a week of silence made the bubble look broken. */
const TEASER_QUIET_MS = 24 * 60 * 60 * 1000;
/** Wait before speaking: long enough not to compete with the page settling. */
const TEASER_DELAY_MS = 2_500;
/** Give up if nobody engages. */
const TEASER_LIFETIME_MS = 15_000;

function readStorage(get: () => string | null): string | null {
  try {
    return get();
  } catch {
    // Storage can throw in private browsing and in some embedded webviews.
    return null;
  }
}

function writeStorage(set: () => void): void {
  try {
    set();
  } catch {
    // Ignore: the teaser simply behaves as if it were never dismissed.
  }
}

/**
 * Floating entry point to the virtual herbalist.
 *
 * The assistant introduces itself once, in a small bubble, on the homepage —
 * it does not open a panel over the page. Arriving at a site and being talked
 * at is the fastest way to make someone leave; a bubble is an invitation the
 * visitor can ignore. Once dismissed it stays quiet for a week, once shown it
 * stays quiet for the rest of the visit, and it never appears on interior
 * pages where the floating button is enough.
 */
export function FloatingChatButton() {
  const t = useTranslations();
  const locale = useLocale();
  const fr = locale === "fr";
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [teaser, setTeaser] = useState(false);
  const [resultActive, setResultActive] = useState(
    () =>
      typeof document !== "undefined" &&
      Boolean(document.querySelector('[data-interaction-result-active="true"]'))
  );
  const [input, setInput] = useState("");
  const [hasOpened, setHasOpened] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const restoreFocusOnCloseRef = useRef(false);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const onResultChange = (event: Event) => {
      const detail = (event as CustomEvent<{ active?: boolean }>).detail;
      const active = Boolean(detail?.active);
      setResultActive(active);
      if (active) {
        setTeaser(false);
        setOpen(false);
      }
    };
    window.addEventListener(
      "herbally:interaction-result-change",
      onResultChange
    );
    return () => {
      window.removeEventListener(
        "herbally:interaction-result-change",
        onResultChange
      );
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onResize = () => {
      if (window.innerWidth < 768) {
        setOpen(false);
        setTeaser(false);
      }
    };
    window.addEventListener("resize", onResize);
    const mq =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(max-width: 767px)")
        : null;
    const onMediaChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setOpen(false);
        setTeaser(false);
      }
    };
    mq?.addEventListener?.("change", onMediaChange);
    return () => {
      window.removeEventListener("resize", onResize);
      mq?.removeEventListener?.("change", onMediaChange);
    };
  }, []);

  const herbSlugMatch = pathname?.match(/^\/(?:fr\/)?herbs\/([^/?#]+)/);
  const currentHerbLabel = herbSlugMatch?.[1]
    ? decodeURIComponent(herbSlugMatch[1])
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : null;

  const quickQuestions = currentHerbLabel
    ? fr
      ? [
          `Quelles sont les interactions médicamenteuses de ${currentHerbLabel} ?`,
          `${currentHerbLabel} : effets secondaires et contre-indications ?`,
          `${currentHerbLabel} est-il sûr pendant la grossesse ou l'allaitement ?`,
        ]
      : [
          `What medications interact with ${currentHerbLabel}?`,
          `What are the side effects and cautions for ${currentHerbLabel}?`,
          `Is ${currentHerbLabel} safe during pregnancy or nursing?`,
        ]
    : [
        t("herbalistPage.widgetQ1"),
        t("herbalistPage.widgetQ2"),
        t("herbalistPage.widgetQ3"),
      ];

  // Homepage only: "/" is the English home, "/fr" the French one.
  const isHome = pathname === "/" || pathname === "/fr";

  useEffect(() => {
    if (!isHome || open || hasOpened || resultActive) return;

    // Wait until the visitor scrolls past the home hero (200px) before showing
    // the teaser on desktop. On mobile the bottom bar already carries the
    // Herbalist tab and the floating launcher is hidden, so never show a
    // floating teaser over mobile results or fixed navigation.
    //
    // ?chat=teaser forces it once, for checking the thing exists without
    // clearing storage.
    const forced =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("chat") === "teaser";
    if (!forced) {
      const dismissedAt = Number(
        readStorage(() => window.localStorage.getItem(TEASER_DISMISSED_KEY))
      );
      if (
        Number.isFinite(dismissedAt) &&
        Date.now() - dismissedAt < TEASER_QUIET_MS
      )
        return;
      if (readStorage(() => window.sessionStorage.getItem(TEASER_SEEN_KEY)))
        return;
    }

    let show: number | undefined;
    const reveal = () => {
      if (
        typeof document !== "undefined" &&
        document.querySelector('[data-interaction-result-active="true"]')
      ) {
        return;
      }
      setTeaser(true);
      writeStorage(() => window.sessionStorage.setItem(TEASER_SEEN_KEY, "1"));
    };
    if (forced || window.scrollY >= 200) {
      show = window.setTimeout(reveal, TEASER_DELAY_MS);
      return () => window.clearTimeout(show);
    }
    const onScroll = () => {
      if (window.scrollY < 200) return;
      window.removeEventListener("scroll", onScroll);
      show = window.setTimeout(reveal, 600);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (show !== undefined) window.clearTimeout(show);
    };
  }, [isHome, open, hasOpened, resultActive]);

  // Stop hovering once it has had its moment; a bubble that never leaves is
  // just a permanent banner.
  useEffect(() => {
    if (!teaser) return;
    const hide = window.setTimeout(() => setTeaser(false), TEASER_LIFETIME_MS);
    return () => window.clearTimeout(hide);
  }, [teaser]);

  const closeDrawer = useCallback((restoreFocus = true) => {
    restoreFocusOnCloseRef.current = restoreFocus;
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) {
      if (restoreFocusOnCloseRef.current) {
        restoreFocusOnCloseRef.current = false;
        launcherRef.current?.focus();
      }
      return;
    }
    if (inputRef.current) {
      inputRef.current.focus();
    }
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const current = document.activeElement as HTMLElement | null;
      const focusInside = Boolean(current && dialog.contains(current));
      if (!focusInside) return;

      if (e.key === "Escape") {
        e.preventDefault();
        closeDrawer(true);
        return;
      }
      if (e.key === "Tab") {
        const focusables = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]):not([aria-disabled="true"]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"]):not([disabled]):not([aria-disabled="true"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (current === first) {
            e.preventDefault();
            last.focus();
          }
        } else if (current === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, [open, closeDrawer]);

  const dismissTeaser = useCallback(() => {
    setTeaser(false);
    writeStorage(() =>
      window.localStorage.setItem(TEASER_DISMISSED_KEY, String(Date.now()))
    );
  }, []);

  function handleSend(text?: string) {
    const q = text || input.trim();
    if (!q) return;
    setOpen(false);
    setTeaser(false);
    setInput("");
    router.push(`/herbalist?q=${encodeURIComponent(q)}`);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") handleSend();
    if (e.key === "Escape") setOpen(false);
  }

  // Ad-bearing documents must not also carry a health-query input. Once the
  // launch gate is on, an ad-eligible herb document (the only page class that
  // can render an ad) drops this launcher entirely, so no document can ever
  // hold an ad unit and a chat input at the same time. Ads and the chat then
  // only ever meet across a real document navigation.
  // While the gate is off this branch is dead: the launcher behaves as before.
  if (ADS_LAUNCH_GATE && isAdEligiblePath(pathname)) return null;

  return (
    <>
      {/* The greeting bubble — desktop only after scrolling past the hero when no active result is shown. */}
      {teaser && !open && !resultActive && (
        <div
          role="status"
          aria-live="polite"
          className="glass-popover fixed bottom-24 right-4 z-40 w-[calc(100vw-2rem)] max-w-[17rem] rounded-2xl rounded-br-md p-4 transition-all duration-300 motion-reduce:transition-none md:bottom-[4.5rem] max-md:hidden no-print"
        >
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Leaf className="size-3.5" aria-hidden="true" />
            </div>
            <p className="text-sm leading-relaxed text-foreground">
              {t("herbalistPage.greeting.bubbleText")}
            </p>
            <button
              type="button"
              onClick={dismissTeaser}
              aria-label={t("herbalistPage.greeting.bubbleDismiss")}
              className="-mr-1 -mt-1 inline-flex min-h-6 min-w-6 items-center justify-center rounded-md p-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2.5 flex justify-end gap-2">
            <button
              type="button"
              onClick={dismissTeaser}
              className="rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              {t("herbalistPage.greeting.bubbleDismiss")}
            </button>
            <Button
              size="sm"
              className="h-7 rounded-md px-2.5 text-xs"
              onClick={() => {
                setTeaser(false);
                setOpen(true);
                setHasOpened(true);
              }}
            >
              {t("herbalistPage.greeting.bubbleOpen")}
            </Button>
          </div>
        </div>
      )}

      {/* Toggle button. Hidden while the greeting bubble is up or an interaction result is active. */}
      {!resultActive && (
        <button
          ref={launcherRef}
          type="button"
          onClick={() => {
            setOpen(!open);
            setTeaser(false);
            if (!hasOpened) setHasOpened(true);
          }}
          className={cn(
            // Desktop-only: on a phone this button sits at bottom-20, which is
            // exactly where the medication field lands on a 664px-tall screen —
            // measured 48×38px of overlap on first paint. The bottom nav already
            // carries a Herbalist tab, so the phone loses nothing.
            "fixed bottom-20 right-4 z-40 flex size-12 items-center justify-center rounded-full shadow-lg transition-all md:bottom-4 max-md:hidden no-print",
            // `hidden` here is a Tailwind class, not the HTML attribute: the
            // utility's `display:flex` would beat the UA `[hidden]` rule.
            teaser && !open && "hidden",
            open
              ? "bg-muted text-foreground rotate-90"
              : "bg-primary bg-[linear-gradient(135deg,rgba(255,255,255,0.22),transparent)] text-primary-foreground ring-1 ring-white/25 shadow-[0_12px_32px_-6px_var(--glass-glow)] hover:scale-105 hover:shadow-xl"
          )}
          aria-label={
            open
              ? t("herbalistPage.widgetClose")
              : t("herbalistPage.widgetOpen")
          }
        >
          {open ? (
            <X className="size-5" aria-hidden="true" />
          ) : (
            <MessageCircle className="size-5" aria-hidden="true" />
          )}
        </button>
      )}

      {/* Chat drawer */}
      {open && !resultActive && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={t("herbalistPage.title")}
          className="glass-popover fixed bottom-36 right-4 z-40 w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl md:bottom-20 max-md:hidden no-print"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Leaf className="size-3.5" aria-hidden="true" />
              </div>
              <span className="text-sm font-medium text-foreground">
                {t("herbalistPage.title")}
              </span>
            </div>
            <button
              type="button"
              onClick={() => closeDrawer(true)}
              aria-label={t("herbalistPage.widgetClose")}
              className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          {/* Quick questions */}
          <div className="space-y-1.5 p-4">
            <p className="text-xs text-muted-foreground">
              {t("home.suggestionsTitle")}
            </p>
            {quickQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="block w-full rounded-lg border border-border px-3 py-2 text-left text-sm text-muted-foreground hover:border-primary/30 hover:text-foreground transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="flex items-center gap-2 border-t border-border px-3 py-3">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("herbalistPage.widgetPlaceholder")}
              aria-label={t("herbalistPage.widgetPlaceholder")}
              className="min-h-10 flex-1 rounded-md bg-transparent px-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <Button
              size="sm"
              onClick={() => handleSend()}
              disabled={!input.trim()}
              aria-label={fr ? "Envoyer le message" : "Send message"}
              className="size-10 p-0 rounded-lg"
            >
              <Send className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
