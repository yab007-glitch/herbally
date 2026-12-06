"use client";

import { useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, Clock, Search, X } from "lucide-react";
import { ApothecaryEmptyIllustration } from "@/components/graphics/apothecary-empty-illustration";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type GuideCategoryId = "safety" | "condition" | "herb";

export interface GuideSummaryItem {
  slug: string;
  category: GuideCategoryId;
  status: "draft" | "published";
  title: string;
  intro: string;
  readMinutes: number;
  reviewerName: string | null;
  isFeatured?: boolean;
}

export interface GuidesBrowserLabels {
  searchPlaceholder: string;
  searchAriaLabel: string;
  clearSearchAria: string;
  allCategory: string;
  safetyCategory: string;
  conditionCategory: string;
  herbCategory: string;
  safetyHeading: string;
  conditionHeading: string;
  herbHeading: string;
  reviewedTag: string;
  draftTag: string;
  minRead: string;
  readMore: string;
  showingCount: string;
  noResults: string;
  clearFilters: string;
}

function GuideSummaryCard({
  item,
  labels,
}: {
  item: GuideSummaryItem;
  labels: GuidesBrowserLabels;
}) {
  return (
    <li className="h-full min-w-0">
      <article className="herbarium-card glass-card-interactive group flex h-full flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {item.status === "draft" ? (
            <span className="inline-flex items-center rounded-full border border-amber-400/80 bg-amber-50 px-2.5 py-0.5 font-medium text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
              {labels.draftTag}
            </span>
          ) : item.reviewerName ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/80 bg-emerald-50/90 px-2.5 py-0.5 font-medium text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
              <CheckCircle2 className="size-3" aria-hidden="true" />
              {labels.reviewedTag} · {item.reviewerName}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Clock className="size-3" aria-hidden="true" />
            {item.readMinutes} {labels.minRead}
          </span>
        </div>

        <h3 className="mt-3 font-serif text-lg font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
          <Link href={`/guides/${item.slug}`} className="hover:underline">
            {item.title}
          </Link>
        </h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
          {item.intro}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3.5">
          <Link
            href={`/guides/${item.slug}`}
            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary/80"
          >
            {labels.readMore}
            <ArrowRight
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </article>
    </li>
  );
}

export function GuidesBrowserClient({
  items,
  labels,
}: {
  items: readonly GuideSummaryItem[];
  labels: GuidesBrowserLabels;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | GuideCategoryId>("all");

  const counts = useMemo(() => {
    const map: Record<"all" | GuideCategoryId, number> = {
      all: items.length,
      safety: 0,
      condition: 0,
      herb: 0,
    };
    for (const item of items) map[item.category] += 1;
    return map;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.intro.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
      );
    });
  }, [items, category, query]);

  const sections: ReadonlyArray<{
    id: GuideCategoryId;
    heading: string;
    headingId: string;
  }> = [
    {
      id: "safety",
      heading: labels.safetyHeading,
      headingId: "safety-guides-heading",
    },
    {
      id: "condition",
      heading: labels.conditionHeading,
      headingId: "condition-guides-heading",
    },
    {
      id: "herb",
      heading: labels.herbHeading,
      headingId: "herb-guides-heading",
    },
  ];

  const chips: ReadonlyArray<{ id: "all" | GuideCategoryId; label: string }> = [
    { id: "all", label: `${labels.allCategory} (${counts.all})` },
    { id: "safety", label: `${labels.safetyCategory} (${counts.safety})` },
    {
      id: "condition",
      label: `${labels.conditionCategory} (${counts.condition})`,
    },
    { id: "herb", label: `${labels.herbCategory} (${counts.herb})` },
  ];

  const isFiltered = category !== "all" || query.trim().length > 0;

  return (
    <div className="mt-10 space-y-10">
      {/* Search & Category Filter Toolbar */}
      <div className="herbarium-card space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={labels.searchPlaceholder}
              aria-label={labels.searchAriaLabel}
              className="h-11 rounded-full pl-9 pr-10"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={labels.clearSearchAria}
                className="absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <p
            role="status"
            aria-live="polite"
            className="shrink-0 text-xs font-medium text-muted-foreground"
          >
            {labels.showingCount
              .replace("{shown}", String(filtered.length))
              .replace("{total}", String(items.length))}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {chips.map((chip) => {
            const active = category === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(chip.id)}
                className={cn(
                  "inline-flex min-h-10 max-w-full items-center rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-normal leading-snug transition-all",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-[0_4px_14px_-4px_var(--glass-glow)]"
                    : "glass-pill text-muted-foreground hover:text-foreground"
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="herbarium-card p-8 text-center"
        >
          <ApothecaryEmptyIllustration
            variant="search"
            className="mx-auto mb-2 size-24"
          />
          <p className="text-sm text-muted-foreground">{labels.noResults}</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
            className="mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-5 py-2 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            {labels.clearFilters}
          </button>
        </div>
      ) : isFiltered ? (
        <section aria-labelledby="filtered-guides-heading">
          <h2 id="filtered-guides-heading" className="sr-only">
            {labels.showingCount.includes("sur")
              ? "Guides filtrés"
              : "Filtered guides"}
          </h2>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((item) => (
              <GuideSummaryCard key={item.slug} item={item} labels={labels} />
            ))}
          </ul>
        </section>
      ) : (
        <div className="space-y-12">
          {sections.map((section) => {
            const sectionItems = filtered.filter(
              (item) => item.category === section.id && !item.isFeatured
            );
            if (sectionItems.length === 0) return null;
            return (
              <section key={section.id} aria-labelledby={section.headingId}>
                <div className="mb-5 flex items-center gap-3">
                  <h2
                    id={section.headingId}
                    className="font-serif text-xl font-medium text-foreground sm:text-2xl"
                  >
                    {section.heading}
                  </h2>
                  <div className="rule flex-1" aria-hidden="true" />
                </div>
                <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {sectionItems.map((item) => (
                    <GuideSummaryCard
                      key={item.slug}
                      item={item}
                      labels={labels}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
