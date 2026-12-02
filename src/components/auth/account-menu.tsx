"use client";

import { useEffect, useState } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { LogIn, LogOut, User, Shield } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import { logout } from "@/lib/actions/auth";
import { clearBrowserCaches } from "@/lib/privacy/storage-inventory";
import { cn } from "@/lib/utils";

type SessionUser = {
  id: string;
  email?: string | null;
  isAdmin?: boolean;
} | null;

export function AccountMenu({
  compact = false,
  showLabels = false,
}: {
  compact?: boolean;
  showLabels?: boolean;
}) {
  const t = useTranslations("auth.login");
  const [user, setUser] = useState<SessionUser | undefined>(undefined);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", {
      credentials: "same-origin",
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data: { user?: SessionUser }) => {
        if (active) setUser(data?.user ?? null);
      })
      .catch(() => active && setUser(null));
    return () => {
      active = false;
    };
  }, []);

  // Not yet resolved: render a neutral placeholder (matches SSR logged-out shell).
  if (user === undefined) {
    return compact && !showLabels ? (
      <span
        className="inline-flex h-8 w-8 items-center justify-center"
        aria-hidden
      />
    ) : (
      <span
        className={cn("inline-flex h-8", showLabels ? "w-full h-11" : "w-20")}
        aria-hidden
      />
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
        <LogIn className="size-4" />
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
        <User className="size-4" />
        {(!compact || showLabels) && (
          <span className={showLabels ? "inline" : "hidden sm:inline"}>
            Profile
          </span>
        )}
      </Link>
      {user.isAdmin && (
        <Link
          href="/admin"
          prefetch={false}
          aria-label="Admin"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            showLabels && "min-h-11 gap-2"
          )}
        >
          <Shield className="size-4" />
          {(!compact || showLabels) && (
            <span className={showLabels ? "inline" : "hidden sm:inline"}>
              Admin
            </span>
          )}
        </Link>
      )}
      <form
        action={async () => {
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
          {compact || showLabels ? (
            <LogOut className="size-4" />
          ) : (
            <User className="size-4" />
          )}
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
