"use client";

import { useEffect, useState } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { LogIn, LogOut, User, Shield } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import { logout } from "@/lib/actions/auth";
import { writeSessionStack } from "@/lib/garden/regimen-sync";
import { clearBrowserCaches } from "@/lib/privacy/storage-inventory";
import { cn } from "@/lib/utils";

type SessionUser = {
  id: string;
  email?: string | null;
  isAdmin?: boolean;
} | null;

let cachedSessionUser: SessionUser | undefined;

export function AccountMenu({
  compact = false,
  showLabels = false,
}: {
  compact?: boolean;
  showLabels?: boolean;
}) {
  const t = useTranslations("auth.login");
  const fr = useLocale() === "fr";
  const [user, setUser] = useState<SessionUser | undefined>(() =>
    typeof window !== "undefined" ? cachedSessionUser : undefined
  );

  useEffect(() => {
    let active = true;
    const hasAuthCookie =
      typeof document !== "undefined" &&
      /(?:^|;\s*)sb-[^;=]+-auth-token/.test(document.cookie);
    if (!hasAuthCookie) {
      const timer = window.setTimeout(() => {
        if (typeof window !== "undefined") {
          cachedSessionUser = null;
        }
        if (active) setUser(null);
      }, 0);
      return () => {
        active = false;
        window.clearTimeout(timer);
      };
    }

    fetch("/api/auth/me", {
      credentials: "same-origin",
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data: { user?: SessionUser }) => {
        const resolved = data?.user ?? null;
        if (typeof window !== "undefined") {
          cachedSessionUser = resolved;
        }
        if (active) setUser(resolved);
      })
      .catch(() => {
        if (typeof window !== "undefined") {
          cachedSessionUser = null;
        }
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, []);

  // Not yet resolved: render an invisible mirror of the logged-out control so
  // the navbar width/height matches "Sign In" / "Se Connecter" on every locale
  // and viewport with zero horizontal CLS.
  if (user === undefined) {
    if (showLabels) {
      return (
        <span
          className="inline-flex h-11 w-full rounded-md border border-border/50 bg-muted/35"
          aria-hidden="true"
        />
      );
    }
    return (
      <span
        aria-hidden="true"
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "invisible pointer-events-none select-none"
        )}
      >
        <LogIn className="size-4" aria-hidden="true" />
        {!compact && <span className="hidden sm:inline">{t("submit")}</span>}
      </span>
    );
  }

  if (!user) {
    return (
      <Link
        href="/login"
        prefetch={false}
        aria-label={t("submit")}
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          showLabels && "min-h-11 w-full justify-start gap-2.5 px-3"
        )}
      >
        <LogIn className="size-4" aria-hidden="true" />
        {(!compact || showLabels) && (
          <span className={showLabels ? "inline" : "hidden sm:inline"}>
            {t("submit")}
          </span>
        )}
      </Link>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5",
        (compact || showLabels) && "w-full justify-between"
      )}
    >
      <Link
        href="/profile"
        prefetch={false}
        className={cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          showLabels && "min-h-11 gap-2"
        )}
      >
        <User className="size-4" aria-hidden="true" />
        {(!compact || showLabels) && (
          <span className={showLabels ? "inline" : "hidden sm:inline"}>
            {fr ? "Profil" : "Profile"}
          </span>
        )}
      </Link>
      {user.isAdmin && (
        <Link
          href="/admin"
          prefetch={false}
          aria-label={fr ? "Administration" : "Admin"}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            showLabels && "min-h-11 gap-2"
          )}
        >
          <Shield className="size-4" aria-hidden="true" />
          {(!compact || showLabels) && (
            <span className={showLabels ? "inline" : "hidden sm:inline"}>
              {fr ? "Administration" : "Admin"}
            </span>
          )}
        </Link>
      )}
      <form
        action={async () => {
          if (typeof window !== "undefined") {
            cachedSessionUser = null;
          }
          writeSessionStack([], []);
          await clearBrowserCaches();
          await logout();
        }}
        className="inline-flex"
      >
        <Button
          type="submit"
          variant="ghost"
          size="sm"
          aria-label={t("logout")}
          className={showLabels ? "min-h-11" : undefined}
        >
          <LogOut className="size-4" aria-hidden="true" />
          {(!compact || showLabels) && (
            <span
              className={
                showLabels ? "ml-1.5 inline" : "ml-1.5 hidden sm:inline"
              }
            >
              {t("logout")}
            </span>
          )}
        </Button>
      </form>
    </div>
  );
}
