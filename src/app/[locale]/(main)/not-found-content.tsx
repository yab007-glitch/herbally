"use client";

import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Home, Search, ShieldAlert, Sparkles } from "lucide-react";
import { ApothecaryEmptyIllustration } from "@/components/graphics/apothecary-empty-illustration";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

export default function NotFoundContent() {
  const t = useTranslations();

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-12 text-center">
      <div className="glass-panel-hero flex w-full max-w-lg flex-col items-center gap-5 rounded-3xl p-8 sm:p-10">
        <ApothecaryEmptyIllustration variant="not-found" />
        <p className="glass-pill rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-primary">
          404
        </p>
        <div className="space-y-2">
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {t("errors.404.title")}
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("errors.404.message")}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className={cn(buttonVariants(), "min-h-11 gap-2 px-5")}
          >
            <Home className="size-4" aria-hidden="true" />
            {t("errors.404.home")}
          </Link>
          <Link
            href="/herbs"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "min-h-11 gap-2 px-4"
            )}
          >
            <Search className="size-4" aria-hidden="true" />
            {t("herbs.browseAll")}
          </Link>
        </div>
        <nav
          aria-label={t("errors.404.title")}
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-muted-foreground"
        >
          <Link
            href="/herb-drug-interactions"
            className="inline-flex min-h-10 items-center gap-1.5 underline-offset-4 hover:text-foreground hover:underline"
          >
            <ShieldAlert className="size-4" aria-hidden="true" />
            {t("notFound.checkInteractions")}
          </Link>
          <Link
            href="/medications"
            className="inline-flex min-h-10 items-center gap-1.5 underline-offset-4 hover:text-foreground hover:underline"
          >
            {t("footer.medications")}
          </Link>
          <Link
            href="/symptoms"
            className="inline-flex min-h-10 items-center gap-1.5 underline-offset-4 hover:text-foreground hover:underline"
          >
            {t("notFound.browseSymptoms")}
          </Link>
          <Link
            href="/herbalist"
            className="inline-flex min-h-10 items-center gap-1.5 underline-offset-4 hover:text-foreground hover:underline"
          >
            <Sparkles className="size-4" aria-hidden="true" />
            {t("notFound.askHerbalist")}
          </Link>
        </nav>
      </div>
    </div>
  );
}
