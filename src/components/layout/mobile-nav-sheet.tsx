"use client";

import {
  LocalizedLink as Link,
  isActivePath,
} from "@/components/i18n/localized-link";
import type { ElementType } from "react";
import { Leaf, Globe, Moon, Sun, Monitor, ChevronDown } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { LanguageDrawer } from "@/components/i18n/language-drawer";
import { AccountMenu } from "@/components/auth/account-menu";
import { type Theme } from "@/components/theme/use-theme";
import { useTranslations } from "next-intl";
import { LANGUAGES } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { stripLocalePrefix } from "@/lib/i18n/routing";

export type MobileNavPrimaryLink = {
  href: string;
  labelKey: string;
  icon: ElementType;
};

export type MobileNavToolLink = {
  href: string;
  labelKey?: string;
  labelEn?: string;
  labelFr?: string;
  icon: ElementType;
};

export type MobileNavToolGroup = {
  id: "patient" | "clinicians" | "developers";
  titleEn: string;
  titleFr: string;
  items: readonly MobileNavToolLink[];
};

function isPrimaryActive(pathname: string, href: string): boolean {
  const clean = stripLocalePrefix(pathname);
  if (href === "/herb-drug-interactions") {
    return (
      clean === "/herb-drug-interactions" || clean.startsWith("/interactions")
    );
  }
  return isActivePath(pathname, href, false);
}

function getMobileThemeIcon(theme: Theme) {
  if (theme === "dark") return Moon;
  if (theme === "light") return Sun;
  return Monitor;
}

export function MobileNavSheet({
  open,
  onOpenChange,
  showLangDrawer,
  setShowLangDrawer,
  pathname,
  locale,
  mobileTheme,
  handleMobileThemeChange,
  primaryNavLinks,
  toolGroups,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  showLangDrawer: boolean;
  setShowLangDrawer: (open: boolean) => void;
  pathname: string;
  locale: string;
  mobileTheme: Theme;
  handleMobileThemeChange: (theme: Theme) => void;
  primaryNavLinks: readonly MobileNavPrimaryLink[];
  toolGroups: readonly MobileNavToolGroup[];
}) {
  const t = useTranslations();
  const currentLang = LANGUAGES.find((l) => l.code === locale);
  const patientGroup = toolGroups.find((g) => g.id === "patient");
  const audienceGroups = toolGroups.filter((g) => g.id !== "patient");

  function renderToolLink(tool: MobileNavToolLink) {
    const Icon = tool.icon;
    const isActive = isActivePath(pathname, tool.href, false);
    return (
      <Link
        key={tool.href}
        href={tool.href}
        prefetch={false}
        aria-current={isActive ? "page" : undefined}
        onClick={() => onOpenChange(false)}
        className={cn(
          "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
          isActive
            ? "bg-accent text-accent-foreground font-medium"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
      >
        <Icon className="size-4" aria-hidden="true" />
        {tool.labelKey
          ? t(tool.labelKey)
          : locale === "fr"
            ? tool.labelFr
            : tool.labelEn}
      </Link>
    );
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-72 overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-xl bg-primary bg-[linear-gradient(135deg,rgba(255,255,255,0.24),transparent)] text-primary-foreground shadow-[0_0_16px_-4px_var(--glass-glow)] ring-1 ring-white/25">
                <Leaf className="size-3.5" aria-hidden="true" />
              </div>
              HerbAlly
            </SheetTitle>
          </SheetHeader>
          <nav
            className="flex flex-col gap-1 px-2 pt-6 pb-6"
            aria-label={t("common.navMobile")}
          >
            {primaryNavLinks.map((link) => {
              const Icon = link.icon;
              const isActive = isPrimaryActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  rel={link.href === "/garden" ? "nofollow" : undefined}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onOpenChange(false)}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                    isActive
                      ? "bg-accent text-accent-foreground font-medium"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {t(link.labelKey)}
                </Link>
              );
            })}

            {patientGroup && (
              <div className="mt-2 border-t pt-2">
                <p className="px-3 py-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {locale === "fr"
                    ? patientGroup.titleFr
                    : patientGroup.titleEn}
                </p>
                {patientGroup.items.map(renderToolLink)}
              </div>
            )}

            {audienceGroups.length > 0 && (
              <div className="mt-2 space-y-1 border-t pt-2">
                {audienceGroups.map((group) => (
                  <details key={group.id} className="group">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-lg px-3 py-2 text-xs font-medium uppercase tracking-wider text-muted-foreground hover:bg-muted hover:text-foreground">
                      <span>
                        {locale === "fr" ? group.titleFr : group.titleEn}
                      </span>
                      <ChevronDown
                        className="size-3.5 transition-transform group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="mt-0.5 space-y-0.5 pl-1">
                      {group.items.map(renderToolLink)}
                    </div>
                  </details>
                ))}
              </div>
            )}

            <div className="mt-4 space-y-2 border-t pt-4">
              <div
                className="px-3 py-1"
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("a")) {
                    onOpenChange(false);
                  }
                }}
              >
                <AccountMenu showLabels />
              </div>
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  setShowLangDrawer(true);
                }}
                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Globe className="size-4" aria-hidden="true" />
                <span className="flex-1 text-left">{t("common.language")}</span>
                {currentLang && (
                  <span className="text-xs text-muted-foreground">
                    {currentLang.flag} {currentLang.code.toUpperCase()}
                  </span>
                )}
              </button>

              <div className="flex items-center gap-2 px-3 py-2">
                <span className="text-sm text-muted-foreground">
                  {t("common.theme")}
                </span>
                <div className="ml-auto flex items-center gap-1 rounded-md border p-0.5">
                  {(["light", "dark", "system"] as Theme[]).map((th) => {
                    const Icon = getMobileThemeIcon(th);
                    return (
                      <button
                        key={th}
                        type="button"
                        onClick={() => handleMobileThemeChange(th)}
                        className={cn(
                          "inline-flex size-11 items-center justify-center rounded-sm transition-colors sm:size-9",
                          mobileTheme === th
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted"
                        )}
                        aria-label={t(`common.${th}`)}
                      >
                        <Icon className="size-3.5" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </nav>
        </SheetContent>
      </Sheet>

      <LanguageDrawer
        open={showLangDrawer}
        onOpenChange={setShowLangDrawer}
        hideTrigger
      />
    </>
  );
}
