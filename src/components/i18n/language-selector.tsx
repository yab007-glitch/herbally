"use client";

import { useEffect, useRef, useState } from "react";
import { Globe, Check, Command, Shuffle } from "lucide-react";
import { LANGUAGES } from "@/lib/i18n/config";
import { useTranslations, useLocale } from "next-intl";
import { useSetLocale } from "./use-set-locale";
import { trackEvent } from "@/lib/analytics";
import { useDetectedLocale } from "./use-detected-locale";
import { useLanguageHotkey } from "./use-language-hotkey";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export function LanguageSelector() {
  const t = useTranslations();
  const locale = useLocale();
  const setLocale = useSetLocale();
  const detectedLocale = useDetectedLocale();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Toggle between en ↔ fr with Cmd/Ctrl + Shift + L
  useLanguageHotkey(() => {
    const next: Locale = locale === "en" ? "fr" : "en";
    trackEvent("language_changed", { locale: next, source: "hotkey" });
    setLocale(next);
  });

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }

      if (
        e.key === "ArrowDown" ||
        e.key === "ArrowUp" ||
        e.key === "Home" ||
        e.key === "End"
      ) {
        const menuItems = menuRef.current
          ? Array.from(
              menuRef.current.querySelectorAll<HTMLElement>('[role="menuitem"]')
            )
          : [];
        if (menuItems.length === 0) return;
        e.preventDefault();
        const currentIdx = menuItems.indexOf(
          document.activeElement as HTMLElement
        );
        if (e.key === "Home") {
          menuItems[0].focus();
        } else if (e.key === "End") {
          menuItems[menuItems.length - 1].focus();
        } else if (e.key === "ArrowDown") {
          const nextIdx =
            currentIdx < 0 ? 0 : (currentIdx + 1) % menuItems.length;
          menuItems[nextIdx].focus();
        } else {
          const prevIdx =
            currentIdx < 0
              ? menuItems.length - 1
              : (currentIdx - 1 + menuItems.length) % menuItems.length;
          menuItems[prevIdx].focus();
        }
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      {/* No aria-label on purpose: WCAG 2.5.3 (Label in Name) requires the
          visible locale code to be part of the accessible name, so a voice
          control user can say "click en". The name is composed from the
          visible code plus the screen-reader-only description below. */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            setOpen(true);
            window.requestAnimationFrame(() => {
              const items =
                menuRef.current?.querySelectorAll<HTMLElement>(
                  '[role="menuitem"]'
                );
              if (!items || items.length === 0) return;
              if (e.key === "ArrowUp") items[items.length - 1].focus();
              else items[0].focus();
            });
          }
        }}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls="language-selector-menu"
        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full h-11 min-w-11 px-2.5 hover:bg-muted hover:text-foreground transition-all outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Globe className="size-5" aria-hidden="true" />
        <span className="text-xs font-semibold uppercase tracking-wide hidden sm:inline">
          {locale}
        </span>
        <span className="sr-only">{t("common.changeLanguage")}</span>
      </button>

      {open && (
        <div
          ref={menuRef}
          id="language-selector-menu"
          role="menu"
          className="absolute right-0 top-full z-50 mt-1.5 w-56 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {/* Detected language suggestion */}
          {detectedLocale && detectedLocale !== locale && (
            <div className="px-2 py-2 text-xs text-muted-foreground border-b mb-1">
              <span>{t("common.suggested")}</span>{" "}
              <button
                type="button"
                lang={detectedLocale}
                onClick={() => {
                  trackEvent("language_changed", {
                    locale: detectedLocale,
                    source: "dropdown_suggestion",
                  });
                  setOpen(false);
                  setLocale(detectedLocale);
                }}
                className="text-primary hover:underline font-medium"
              >
                {LANGUAGES.find((l) => l.code === detectedLocale)?.nativeName}
              </button>
            </div>
          )}

          {/* Language options */}
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              role="menuitem"
              onClick={() => {
                trackEvent("language_changed", {
                  locale: lang.code,
                  source: "dropdown",
                });
                setOpen(false);
                setLocale(lang.code);
              }}
              aria-current={lang.code === locale ? "true" : undefined}
              className={cn(
                "flex w-full cursor-pointer items-center rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                lang.code === locale ? "bg-muted/50 font-medium" : ""
              )}
            >
              <span className="mr-2 text-base" aria-hidden="true">
                {lang.flag}
              </span>
              <span className="flex-1" lang={lang.code}>
                {lang.nativeName}
              </span>
              <span className="text-xs text-muted-foreground" lang="en">
                {lang.name}
              </span>
              {lang.code === locale && (
                <Check
                  className="size-4 ml-2 text-primary"
                  aria-hidden="true"
                />
              )}
            </button>
          ))}

          {/* Keyboard hint */}
          <div className="mt-1 border-t px-2 py-1.5">
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Command className="size-3" aria-hidden="true" />
              <span>+</span>
              <Shuffle className="size-3" aria-hidden="true" />
              <span>+</span>
              <kbd className="inline-flex h-4 min-w-4 items-center justify-center rounded border px-1 font-mono text-[10px]">
                L
              </kbd>
              <span className="ml-1">
                {t("common.toggleLanguage") || "Toggle language"}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
