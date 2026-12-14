"use client";

import dynamic from "next/dynamic";
import {
  LocalizedLink as Link,
  isActivePath,
} from "@/components/i18n/localized-link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Leaf,
  Menu,
  MessageCircle,
  Compass,
  Sprout,
  ShieldAlert,
  Calculator,
  Pill,
  ShieldCheck,
  CalendarClock,
  Stethoscope,
  Scale,
  BookOpen,
  FileEdit,
  ChevronDown,
  Code2,
  Database,
  Search,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useTheme } from "@/components/theme/use-theme";
import { LanguageSelector } from "@/components/i18n/language-selector";
import { AccountMenu } from "@/components/auth/account-menu";
import { FirstVisitBanner } from "@/components/i18n/first-visit-banner";
import { LanguageAnnouncement } from "@/components/i18n/language-announcement";
import { useTranslations, useLocale } from "next-intl";
import { cn } from "@/lib/utils";
import { stripLocalePrefix } from "@/lib/i18n/routing";

const MobileNavSheet = dynamic(
  () => import("./mobile-nav-sheet").then((mod) => mod.MobileNavSheet),
  { ssr: false }
);

const CommandPalette = dynamic(
  () => import("./command-palette").then((mod) => mod.CommandPalette),
  { ssr: false }
);

const primaryNavLinks = [
  {
    href: "/herb-drug-interactions",
    labelKey: "nav.interactions",
    icon: ShieldAlert,
  },
  { href: "/herbs", labelKey: "nav.explore", icon: Compass },
  { href: "/herbalist", labelKey: "nav.herbalist", icon: MessageCircle },
  { href: "/garden", labelKey: "nav.garden", icon: Sprout },
] as const;

export type ToolNavGroup = {
  id: "patient" | "clinicians" | "developers";
  titleEn: string;
  titleFr: string;
  items: Array<{
    href: string;
    labelKey?: string;
    labelEn?: string;
    labelFr?: string;
    icon: typeof Calculator;
  }>;
};

export const toolGroups: ToolNavGroup[] = [
  {
    id: "patient",
    titleEn: "Patient Tools",
    titleFr: "Outils patients",
    items: [
      { href: "/medications", labelKey: "nav.medications", icon: Pill },
      { href: "/symptoms", labelKey: "nav.symptoms", icon: Stethoscope },
      { href: "/calculator", labelKey: "nav.calculator", icon: Calculator },
      {
        href: "/surgery-planner",
        labelKey: "nav.surgeryPlanner",
        icon: CalendarClock,
      },
      { href: "/npn-checker", labelKey: "nav.npnChecker", icon: ShieldCheck },
      {
        href: "/compare",
        labelEn: "Compare Herbs",
        labelFr: "Comparer deux plantes",
        icon: Scale,
      },
      {
        href: "/guides",
        labelEn: "Safety Guides",
        labelFr: "Guides de sécurité",
        icon: BookOpen,
      },
    ],
  },
  {
    id: "clinicians",
    titleEn: "For clinicians",
    titleFr: "Pour les cliniciens",
    items: [
      {
        href: "/clinical-review",
        labelEn: "Clinical Review & Sign-Off",
        labelFr: "Révision clinique & validation",
        icon: FileEdit,
      },
      {
        href: "/methodology",
        labelEn: "Methodology & Coverage",
        labelFr: "Méthodologie & Couverture",
        icon: BookOpen,
      },
      {
        href: "/editorial-policy",
        labelEn: "Editorial Policy",
        labelFr: "Politique éditoriale",
        icon: ShieldCheck,
      },
    ],
  },
  {
    id: "developers",
    titleEn: "For developers",
    titleFr: "Pour les développeurs",
    items: [
      {
        href: "/open-data",
        labelEn: "Open Data & API",
        labelFr: "Données ouvertes & API",
        icon: Database,
      },
      {
        href: "/widgets",
        labelEn: "Embed Widget",
        labelFr: "Widget intégrable",
        icon: Code2,
      },
    ],
  },
];

const toolLinks = toolGroups.flatMap((g) => g.items);

function isPrimaryActive(pathname: string, href: string): boolean {
  const clean = stripLocalePrefix(pathname);
  if (href === "/herb-drug-interactions") {
    return (
      clean === "/herb-drug-interactions" || clean.startsWith("/interactions")
    );
  }
  return isActivePath(pathname, href, false);
}

function isToolsActive(pathname: string): boolean {
  const clean = stripLocalePrefix(pathname);
  return toolLinks.some(
    (item) => clean === item.href || clean.startsWith(`${item.href}/`)
  );
}

export function UnifiedNavbar() {
  const [open, setOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [showLangDrawer, setShowLangDrawer] = useState(false);
  const [toolsOpenPath, setToolsOpenPath] = useState<string | null>(null);
  const toolsRef = useRef<HTMLDivElement>(null);
  const toolsTriggerRef = useRef<HTMLButtonElement>(null);
  const toolsMenuRef = useRef<HTMLDivElement>(null);
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const toolsOpen = toolsOpenPath === pathname;

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setToolsOpenPath(null);
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onGlobalKey);
    return () => window.removeEventListener("keydown", onGlobalKey);
  }, []);

  // M17 (audit 2026-06-22): read the persisted theme via useSyncExternalStore
  // (see use-theme.ts). The server snapshot is deterministic ("system") so the
  // first client render matches the server (no hydration mismatch), and the
  // real localStorage value is read after hydration without a setState-in-effect.
  const { theme: mobileTheme, setTheme: handleMobileThemeChange } = useTheme();

  useEffect(() => {
    if (!toolsOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        setToolsOpenPath(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setToolsOpenPath(null);
        toolsTriggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [toolsOpen]);

  return (
    <>
      <LanguageAnnouncement />
      <FirstVisitBanner />
      <header className="glass-nav sticky top-0 z-50 w-full border-b border-[var(--glass-border)]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          {/* Logo */}
          <Link
            href="/"
            prefetch={false}
            className="group inline-flex min-h-11 items-center gap-2.5"
            aria-label={locale === "fr" ? "HerbAlly accueil" : "HerbAlly home"}
          >
            <div className="flex size-8 items-center justify-center rounded-xl bg-primary bg-[linear-gradient(135deg,rgba(255,255,255,0.24),transparent)] text-primary-foreground shadow-[0_0_20px_-4px_var(--glass-glow)] ring-1 ring-white/25 transition-transform duration-200 group-hover:scale-105">
              <Leaf className="size-4" aria-hidden="true" />
            </div>
            <span className="font-display text-[1.125rem] font-semibold tracking-tight text-foreground">
              Herb<span className="gradient-text">Ally</span>
            </span>
          </Link>

          {/* Desktop links */}
          <nav
            className="hidden items-center gap-1 md:flex lg:gap-2"
            aria-label={t("common.navPrimary")}
          >
            {primaryNavLinks.map((link) => {
              const isActive = isPrimaryActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  rel={link.href === "/garden" ? "nofollow" : undefined}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative inline-flex min-h-10 items-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-all",
                    isActive
                      ? "bg-primary/12 font-medium text-foreground ring-1 ring-primary/25 shadow-[inset_0_1px_0_0_var(--glass-highlight)]"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                  )}
                >
                  {t(link.labelKey)}
                </Link>
              );
            })}

            <div className="relative" ref={toolsRef}>
              <button
                ref={toolsTriggerRef}
                type="button"
                aria-expanded={toolsOpen}
                aria-haspopup="menu"
                aria-controls="nav-tools-menu"
                onClick={() =>
                  setToolsOpenPath((prev) =>
                    prev === pathname ? null : pathname
                  )
                }
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    setToolsOpenPath(pathname);
                    const focusLast = e.key === "ArrowUp";
                    window.requestAnimationFrame(() => {
                      const items =
                        toolsMenuRef.current?.querySelectorAll<HTMLElement>(
                          '[role="menuitem"]'
                        );
                      if (!items || items.length === 0) return;
                      (focusLast ? items[items.length - 1] : items[0]).focus();
                    });
                  }
                }}
                className={cn(
                  "inline-flex min-h-10 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  isToolsActive(pathname)
                    ? "bg-primary/12 font-medium text-foreground ring-1 ring-primary/25 shadow-[inset_0_1px_0_0_var(--glass-highlight)]"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                )}
              >
                {t("nav.tools")}
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform duration-200",
                    toolsOpen && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </button>
              <div
                ref={toolsMenuRef}
                id="nav-tools-menu"
                role={toolsOpen ? "menu" : undefined}
                hidden={!toolsOpen}
                aria-hidden={!toolsOpen}
                onKeyDown={(e) => {
                  if (!toolsOpen) return;
                  const items = Array.from(
                    toolsMenuRef.current?.querySelectorAll<HTMLElement>(
                      '[role="menuitem"]'
                    ) ?? []
                  );
                  if (items.length === 0) return;
                  const idx = items.indexOf(
                    document.activeElement as HTMLElement
                  );
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    items[(idx + 1) % items.length].focus();
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    items[(idx - 1 + items.length) % items.length].focus();
                  } else if (e.key === "Home") {
                    e.preventDefault();
                    items[0].focus();
                  } else if (e.key === "End") {
                    e.preventDefault();
                    items[items.length - 1].focus();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    setToolsOpenPath(null);
                    toolsTriggerRef.current?.focus();
                  }
                }}
                className={cn(
                  "glass-popover absolute right-0 top-full z-50 mt-2 max-h-[80vh] w-72 overflow-y-auto rounded-2xl p-1.5 text-popover-foreground lg:left-0 lg:right-auto",
                  !toolsOpen && "hidden"
                )}
              >
                {toolGroups.map((group, idx) => (
                  <div key={group.id}>
                    {idx > 0 && (
                      <div className="mx-2 my-1.5 h-px bg-border/70" />
                    )}
                    <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      {locale === "fr" ? group.titleFr : group.titleEn}
                    </div>
                    {group.items.map((tool) => {
                      const Icon = tool.icon;
                      const active = isActivePath(pathname, tool.href, false);
                      return (
                        <Link
                          key={tool.href}
                          href={tool.href}
                          prefetch={false}
                          role={toolsOpen ? "menuitem" : undefined}
                          tabIndex={toolsOpen ? 0 : -1}
                          onClick={() => setToolsOpenPath(null)}
                          className={cn(
                            "flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors hover:bg-accent/80 hover:text-accent-foreground",
                            active &&
                              "bg-accent font-medium text-accent-foreground"
                          )}
                        >
                          <Icon
                            className="size-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span>
                            {tool.labelKey
                              ? t(tool.labelKey)
                              : locale === "fr"
                                ? tool.labelFr
                                : tool.labelEn}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </nav>

          {/* Right side */}
          <div className="hidden items-center gap-2.5 md:flex">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={commandOpen}
              className="glass-pill inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Search className="size-3.5 text-primary" aria-hidden="true" />
              <span>{locale === "fr" ? "Rechercher" : "Search"}</span>
              <kbd
                aria-hidden="true"
                className="hidden rounded border border-border/80 bg-background/75 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground lg:inline-block"
              >
                ⌘K
              </kbd>
            </button>
            <AccountMenu />
            <LanguageSelector />
            <ThemeToggle />
          </div>

          {/* Mobile triggers */}
          <div className="flex items-center gap-1 md:hidden">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={commandOpen}
              aria-label={locale === "fr" ? "Recherche rapide" : "Quick search"}
              className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Search className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-haspopup="dialog"
              className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
            >
              <Menu className="size-5" aria-hidden="true" />
              <span className="sr-only">{t("common.menu")}</span>
            </button>
          </div>
        </div>
      </header>

      {commandOpen && (
        <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
      )}

      {(open || showLangDrawer) && (
        <MobileNavSheet
          open={open}
          onOpenChange={setOpen}
          showLangDrawer={showLangDrawer}
          setShowLangDrawer={setShowLangDrawer}
          pathname={pathname}
          locale={locale}
          mobileTheme={mobileTheme}
          handleMobileThemeChange={handleMobileThemeChange}
          primaryNavLinks={primaryNavLinks}
          toolGroups={toolGroups}
        />
      )}
    </>
  );
}
