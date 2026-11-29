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

export function AccountMenu({ compact = false }: { compact?: boolean }) {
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
    return compact ? (
      <span
        className="inline-flex h-8 w-8 items-center justify-center"
        aria-hidden
      />
    ) : (
      <span className="inline-flex h-8 w-20" aria-hidden />
    );
  }

  if (!user) {
    return (
      <Link
        href="/login"
        prefetch={false}
        aria-label={t("submit")}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
      >
        <LogIn className="size-4" />
        {!compact && <span className="hidden sm:inline">{t("submit")}</span>}
      </Link>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5",
        compact && "w-full justify-between"
      )}
    >
      <Link
        href="/profile"
        prefetch={false}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
      >
        <User className="size-4" />
        {!compact && <span className="hidden sm:inline">Profile</span>}
      </Link>
      {user.isAdmin && (
        <Link
          href="/admin"
          prefetch={false}
          aria-label="Admin"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        >
          <Shield className="size-4" />
          {!compact && <span className="hidden sm:inline">Admin</span>}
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
        >
          {compact ? (
            <LogOut className="size-4" />
          ) : (
            <User className="size-4" />
          )}
          {!compact && (
            <span className="ml-1.5 hidden sm:inline">{t("logout")}</span>
          )}
        </Button>
      </form>
    </div>
  );
}
