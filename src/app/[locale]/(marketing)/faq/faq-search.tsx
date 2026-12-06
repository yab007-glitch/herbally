"use client";

import { useState, useMemo } from "react";
import { Search, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ApothecaryEmptyIllustration } from "@/components/graphics/apothecary-empty-illustration";
import {
  Leaf,
  Shield,
  AlertTriangle,
  Calculator,
  MessageCircle,
  Stethoscope,
} from "lucide-react";
import { useTranslations } from "next-intl";

const categoryIcons: Record<string, typeof Leaf> = {
  aboutHerbAlly: Leaf,
  herbSafety: Shield,
  drugInteractions: AlertTriangle,
  dosageUsage: Calculator,
  virtualHerbalist: MessageCircle,
  sourcesEvidence: Stethoscope,
};

interface FAQItem {
  q: string;
  a: string;
}

interface FAQCategory {
  title: string;
  catKey: string;
  questions: FAQItem[];
}

export function FaqSearch({ categories }: { categories: FAQCategory[] }) {
  const t = useTranslations();
  const [query, setQuery] = useState("");

  const filteredCategories = useMemo(() => {
    if (!query.trim()) return categories;
    const q = query.toLowerCase();
    return categories
      .map((cat) => ({
        ...cat,
        questions: cat.questions.filter(
          (item) =>
            item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q)
        ),
      }))
      .filter((cat) => cat.questions.length > 0);
  }, [query, categories]);

  const totalResults = filteredCategories.reduce(
    (sum, cat) => sum + cat.questions.length,
    0
  );

  return (
    <>
      {/* Search bar */}
      <div className="relative mx-auto mb-8 max-w-md">
        <label htmlFor="faq-search-input" className="sr-only">
          {t("faqContent.searchPlaceholder")}
        </label>
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          id="faq-search-input"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={t("faqContent.searchPlaceholder")}
          placeholder={t("faqContent.searchPlaceholder")}
          className="h-11 w-full rounded-full border border-[var(--glass-border-outer)] bg-[var(--glass-bg)] pl-10 pr-11 text-sm text-foreground placeholder:text-muted-foreground shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] transition-colors focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label={t("faqContent.clearSearch")}
            className="absolute right-1.5 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {query && (
        <p
          role="status"
          aria-live="polite"
          className="mb-6 text-center text-sm text-muted-foreground"
        >
          {t("faqContent." + (totalResults !== 1 ? "results" : "result"), {
            count: totalResults,
          })}
        </p>
      )}

      {filteredCategories.length === 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="herbarium-card p-8 text-center"
        >
          <ApothecaryEmptyIllustration
            variant="search"
            className="mx-auto mb-3 size-24"
          />
          <p className="text-sm text-muted-foreground">
            {t("faqContent.noResultsFound")}
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="glass-pill mt-4 inline-flex min-h-11 items-center rounded-full px-5 py-2 text-xs font-medium text-foreground hover:text-primary"
          >
            {t("faqContent.clearSearch")}
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {filteredCategories.map((category) => {
            const CategoryIcon = categoryIcons[category.catKey] || Leaf;
            return (
              <section key={category.catKey}>
                <div className="mb-4 flex items-center gap-3">
                  <CategoryIcon
                    className="size-6 text-primary"
                    aria-hidden="true"
                  />
                  <h2 className="font-serif text-2xl font-medium text-foreground">
                    {category.title}
                  </h2>
                </div>
                <div className="space-y-4">
                  {category.questions.map((faq, i) => (
                    <Card key={i} className="herbarium-card">
                      <CardContent className="p-5 sm:p-6">
                        <h3 className="font-semibold text-foreground">
                          {faq.q}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                          {faq.a}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
