"use client";

import { useState, useEffect, useCallback } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Clock, ArrowRight } from "lucide-react";
import { getExploredHerbs } from "@/lib/garden/streaks";
import { useTranslations } from "next-intl";

export function RecentlyViewed() {
  const t = useTranslations();
  const [herbs, setHerbs] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);

  const load = useCallback(() => {
    setMounted(true);
    setHerbs(getExploredHerbs().slice(0, 4));
  }, []);

  useEffect(() => {
    // Use requestAnimationFrame to defer state updates
    const id = requestAnimationFrame(load);
    return () => cancelAnimationFrame(id);
  }, [load]);

  if (!mounted || herbs.length === 0) return null;

  return (
    <div className="mb-6">
      <div className="mb-2 flex items-center gap-2">
        <Clock className="size-3.5 text-muted-foreground" aria-hidden="true" />
        <span className="text-xs font-medium text-muted-foreground">
          {t("common.recentlyViewed")}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {herbs.map((slug) => {
          const readableName = slug
            .split("-")
            .filter(Boolean)
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
          return (
            <Link
              key={slug}
              href={`/herbs/${slug}`}
              className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground sm:min-h-9"
            >
              <span>{readableName}</span>
              <ArrowRight className="size-3" aria-hidden="true" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
