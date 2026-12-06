"use client";

import { ArrowLeft, Search, ShieldAlert, Sparkles } from "lucide-react";
import { ApothecaryEmptyIllustration } from "@/components/graphics/apothecary-empty-illustration";
import { buttonVariants } from "@/components/ui/button-variants";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/**
 * Client-rendered 404 body so `src/app/[locale]/not-found.tsx` does not
 * serialize ~5 KB of 404 RSC JSX into every 200 OK page's flight payload.
 * Uses plain `<Link>` anchors (never `<Button render>`) so SSR HTML keeps
 * real crawlable `<a href>` links.
 */
export function LocaleNotFoundContent() {
  const t = useTranslations("notFound");

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-12 text-center">
      <div className="glass-panel-hero flex w-full max-w-lg flex-col items-center gap-6 rounded-3xl p-8 sm:p-10">
        <ApothecaryEmptyIllustration variant="not-found" />
        <div className="space-y-2">
          <h1 className="font-serif text-2xl font-medium tracking-tight sm:text-3xl">
            {t("title")}
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("message")}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "min-h-11 gap-2 px-4"
            )}
          >
            <ArrowLeft className="size-4" aria-hidden />
            {t("goHome")}
          </Link>
          <Link
            href="/herbs"
            className={cn(buttonVariants(), "min-h-11 gap-2 px-5")}
          >
            <Search className="size-4" aria-hidden />
            {t("browseHerbs")}
          </Link>
        </div>
        <nav
          aria-label={t("title")}
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-muted-foreground"
        >
          <Link
            href="/herb-drug-interactions"
            className="inline-flex min-h-10 items-center gap-1.5 underline-offset-4 hover:text-foreground hover:underline"
          >
            <ShieldAlert className="size-4" aria-hidden />
            {t("checkInteractions")}
          </Link>
          <Link
            href="/symptoms"
            className="inline-flex min-h-10 items-center gap-1.5 underline-offset-4 hover:text-foreground hover:underline"
          >
            {t("browseSymptoms")}
          </Link>
          <Link
            href="/herbalist"
            className="inline-flex min-h-10 items-center gap-1.5 underline-offset-4 hover:text-foreground hover:underline"
          >
            <Sparkles className="size-4" aria-hidden />
            {t("askHerbalist")}
          </Link>
        </nav>
      </div>
    </div>
  );
}
