"use client";

import { useEffect, useRef, useState } from "react";
import { Moon, Sun, Monitor, Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme, type Theme } from "@/components/theme/use-theme";
import { cn } from "@/lib/utils";

const THEME_OPTIONS: ReadonlyArray<{
  value: Theme;
  labelKey: "light" | "dark" | "system";
  Icon: typeof Sun;
}> = [
  { value: "light", labelKey: "light", Icon: Sun },
  { value: "dark", labelKey: "dark", Icon: Moon },
  { value: "system", labelKey: "system", Icon: Monitor },
];

export function ThemeToggle() {
  const t = useTranslations();
  // M17 (audit 2026-06-22): the theme is read via useSyncExternalStore in
  // useTheme, which keeps the server snapshot deterministic ("system") so the
  // first client render matches the server (no hydration mismatch) and reads
  // the real localStorage value after hydration without a setState-in-effect.
  // suppressHydrationWarning covers the brief window before the client
  // resolves the actual theme.
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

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
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const Icon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls="theme-toggle-menu"
        className="inline-flex shrink-0 items-center justify-center rounded-full size-8 hover:bg-muted hover:text-foreground transition-all outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span suppressHydrationWarning>
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <span className="sr-only">{t("common.toggleTheme")}</span>
      </button>

      {open && (
        <div
          id="theme-toggle-menu"
          role="menu"
          className="absolute right-0 top-full z-50 mt-1.5 w-36 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {THEME_OPTIONS.map(({ value, labelKey, Icon: OptionIcon }) => {
            const selected = theme === value;
            return (
              <button
                key={value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  setTheme(value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full cursor-pointer items-center rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground",
                  selected && "bg-muted/50 font-medium"
                )}
              >
                <OptionIcon className="mr-2 size-4" aria-hidden="true" />
                <span className="flex-1">{t(`common.${labelKey}`)}</span>
                {selected && (
                  <Check className="size-3.5 text-primary" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
