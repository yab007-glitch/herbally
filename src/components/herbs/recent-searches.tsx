"use client";

import { useState, useEffect } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Clock, X } from "lucide-react";
import { useTranslations } from "next-intl";

const MAX_RECENT = 5;
const STORAGE_KEY = "herbally-recent-searches";

function readStoredSearches(): string[] {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed)
      ? parsed.filter((s): s is string => typeof s === "string")
      : [];
  } catch {
    return [];
  }
}

export function RecentSearches() {
  const [searches, setSearches] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);
  const t = useTranslations();

  useEffect(() => {
    const loadSearches = () => {
      setSearches(readStoredSearches());
      setMounted(true);
    };

    const timer = setTimeout(loadSearches, 0);
    return () => clearTimeout(timer);
  }, []);

  const clearSearch = (term: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = searches.filter((s) => s !== term);
    setSearches(updated);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Restricted WebViews / private mode may block storage.
    }
  };

  const clearAll = () => {
    setSearches([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage failures.
    }
  };

  if (!mounted || searches.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="size-4" aria-hidden="true" />
          <span>{t("recentSearches.title")}</span>
        </div>
        <button
          type="button"
          onClick={clearAll}
          className="inline-flex min-h-11 items-center rounded-md px-2 text-xs text-muted-foreground transition-colors hover:text-foreground sm:min-h-8"
        >
          {t("recentSearches.clearAll")}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {searches.map((term) => (
          <div
            key={term}
            className="glass-pill inline-flex items-center rounded-full pr-1 text-xs font-medium transition-colors"
          >
            <Link
              href={`/herbs?q=${encodeURIComponent(term)}`}
              rel="nofollow"
              className="inline-flex min-h-11 items-center pl-3.5 pr-1.5 text-foreground hover:text-primary sm:min-h-8"
            >
              {term}
            </Link>
            <button
              type="button"
              onClick={(e) => clearSearch(term, e)}
              aria-label={`${t("common.dismiss")} ${term}`}
              className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted-foreground/15 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-7"
            >
              <X className="size-3.5 sm:size-3" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// Hook for saving searches
export function useSaveSearch() {
  return (query: string) => {
    const trimmed = query.trim();
    // Live search calls this on every debounced pause, so a two-letter
    // fragment is usually a half-typed word, not a search.
    if (trimmed.length < 3) return;

    const existing = readStoredSearches();

    // Drop the prefixes of the same typing run. Typing "aloe" with pauses used
    // to leave "a", "al" and "alo" beside it, which is how the list filled
    // with fragments instead of searches.
    const kept = existing.filter(
      (s) => s !== trimmed && !trimmed.startsWith(s) && !s.startsWith(trimmed)
    );

    const updated = [trimmed, ...kept].slice(0, MAX_RECENT);

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Restricted WebViews / private mode may block storage.
    }
  };
}
