"use client";

import { useState, useCallback, useEffect, useRef, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { useLocalizedRouter as useRouter } from "@/components/i18n/use-localized-router";
import { Search, X, Shuffle, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  RecentSearches,
  useSaveSearch,
} from "@/components/herbs/recent-searches";
import { useDebounce } from "@/lib/hooks/use-debounce";
import {
  buildHerbListUrl,
  type HerbReviewFilter,
} from "@/lib/search/herb-list-url";
import { useTranslations } from "next-intl";
import { logger } from "@/lib/utils/logger";

interface SmartSearchProps {
  defaultValue?: string;
  category?: string;
  sort?: string;
  evidence?: string;
  review?: HerbReviewFilter;
}

export function SmartSearch({
  defaultValue = "",
  category,
  sort,
  evidence,
  review,
}: SmartSearchProps) {
  const t = useTranslations();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(defaultValue);
  const [isPending, startTransition] = useTransition();
  // The random-herb button fetches before navigating; without this it
  // gave no feedback at all while the fetch resolved (the same "appeared
  // dead" symptom as the old Surprise Me button).
  const [randomLoading, setRandomLoading] = useState(false);
  const [randomError, setRandomError] = useState(false);
  const saveSearch = useSaveSearch();
  const lastNavigatedQ = useRef<string | null>(null);

  // Debounce the query value using the project's useDebounce hook
  const debouncedQuery = useDebounce(query, 300);

  // The URL query parameter, not the initial prop, is the source of truth.
  // Without this, back/forward navigation and category links leave a stale
  // value in the input, and the debounced effect below compares against a
  // stale defaultValue — the combination that made the first search on a
  // fresh page look like it did nothing.
  const urlQuery = searchParams.get("q") ?? "";

  // Mirror an externally-driven URL change (back/forward, a category link,
  // the X-free clear) back into the input. Adjusting during render is React's
  // documented pattern for state that depends on a prop; doing it in an effect
  // added a cascading render and is rejected by
  // react-hooks/set-state-in-effect.
  const [syncedUrlQuery, setSyncedUrlQuery] = useState(urlQuery);
  if (urlQuery !== syncedUrlQuery) {
    setSyncedUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  // Keep the value the debounced effect compares against aligned with the URL
  // after any navigation, so an externally-driven change does not trigger a
  // redundant router.replace once the debounce settles. Writing a ref is not
  // state, so it cannot cascade a render.
  useEffect(() => {
    lastNavigatedQ.current = urlQuery;
  }, [urlQuery]);

  // Build the canonical search URL for a value. Searching always resets
  // to page 1: previously the current ?page= was preserved, so searching
  // from page 5 could land on an empty or out-of-range page.
  const buildSearchUrl = useCallback(
    (value: string) => {
      const trimmed = value.trim();
      return buildHerbListUrl({
        q: trimmed || undefined,
        category,
        sort,
        evidence,
        review,
        anchor: null,
      });
    },
    [category, sort, evidence, review]
  );

  // Live search: when the debounced value differs from the URL, replace
  // the URL (replace, not push, so typing does not flood history). An
  // empty debounced value clears the search — previously only the X
  // button could clear it, and backspacing to empty did nothing.
  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed === (lastNavigatedQ.current ?? "").trim()) return;
    const url = buildSearchUrl(debouncedQuery);
    lastNavigatedQ.current = trimmed;
    if (trimmed) saveSearch(trimmed);
    startTransition(() => {
      router.replace(url);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) saveSearch(trimmed);
    lastNavigatedQ.current = trimmed;
    const url = buildSearchUrl(query);
    startTransition(() => {
      router.push(url);
    });
  };

  const handleClear = () => {
    setQuery("");
    lastNavigatedQ.current = "";
    const url = buildSearchUrl("");
    startTransition(() => {
      router.push(url);
    });
  };

  const handleRandom = async () => {
    setRandomLoading(true);
    setRandomError(false);
    try {
      const res = await fetch("/api/herbs/random");
      if (res.ok) {
        const data = await res.json();
        if (data?.slug) {
          router.push(`/herbs/${data.slug}`);
        } else {
          setRandomError(true);
        }
      } else {
        // Previously there was no else branch here: a non-OK response
        // (e.g. 429 rate limit, 500) silently reset the button to
        // enabled with no navigation and no message. Surface it.
        logger.error("smart_search_random_herb_failed", {
          status: res.status,
        });
        setRandomError(true);
      }
    } catch (error) {
      logger.error("smart_search_random_herb", {
        error: error instanceof Error ? error.message : String(error),
      });
      setRandomError(true);
    } finally {
      setRandomLoading(false);
    }
  };

  return (
    <div className="herbarium-card space-y-3 p-3.5 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2.5 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="text"
            placeholder={t("search.placeholder")}
            value={query}
            onChange={handleChange}
            className="h-11 rounded-lg pl-10 pr-11 transition-all"
            aria-label={t("search.placeholder")}
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              aria-label={t("common.clearSearch")}
              className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <Button
          type="submit"
          className="h-11 rounded-lg px-5"
          disabled={isPending}
        >
          {isPending && (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          )}
          {isPending ? t("search.searching") : t("search.search")}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11 gap-2 rounded-lg"
          disabled={isPending || randomLoading}
          aria-busy={randomLoading}
          onClick={handleRandom}
        >
          {randomLoading ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Shuffle className="size-4" aria-hidden="true" />
          )}
          {t("search.surpriseMe")}
        </Button>
      </form>
      {randomError && (
        <p role="alert" className="text-sm text-destructive">
          {t("search.randomError")}{" "}
          <button
            type="button"
            className="font-medium underline"
            onClick={handleRandom}
          >
            {t("common.retry")}
          </button>
        </p>
      )}
      <RecentSearches />
    </div>
  );
}
