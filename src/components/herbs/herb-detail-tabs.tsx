"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { HerbOverviewPanel } from "@/components/herbs/herb-overview-panel";
import { HerbUsesPanel } from "@/components/herbs/herb-uses-panel";
import { HerbSciencePanel } from "@/components/herbs/herb-science-panel";
import { HerbDosagePanel } from "@/components/herbs/herb-dosage-panel";
import { HerbSafetyPanel } from "@/components/herbs/herb-safety-panel";
import { PrintSafetyFooter } from "@/components/shared/print-safety-footer";
import type { Monograph } from "@/lib/data/monographs";
import type { CopyLocale } from "@/lib/i18n/herb-page-copy";

const tabConfig = [
  { key: "overview", labelKey: "herbTabs.overview" },
  { key: "uses", labelKey: "herbTabs.uses" },
  { key: "science", labelKey: "herbTabs.science" },
  { key: "dosage", labelKey: "herbTabs.dosage" },
  { key: "safety", labelKey: "herbTabs.safety" },
] as const;

type TabKey = (typeof tabConfig)[number]["key"];

export interface TabItem {
  key: TabKey;
  content: React.ReactNode;
}

export interface MonographTabData {
  herb: {
    slug: string;
    description: string;
    provenance: Record<string, unknown> | null;
    traditional_uses: string[] | null;
    modern_uses: string[] | null;
    active_compounds: string[] | null;
    pubchem_cid?: string | null;
    dosage_forms: string[] | null;
    dosage_adult: string | null;
    preparation_notes: string | null;
    pregnancy_safe: boolean | null;
    nursing_safe: boolean | null;
    pregnancy_safe_oral?: boolean | null;
    pregnancy_safe_topical?: boolean | null;
    nursing_safe_oral?: boolean | null;
    nursing_safe_topical?: boolean | null;
    contraindications: string[] | null;
    side_effects: string[] | null;
  };
  monograph: {
    slug: string;
    summary: string;
    mechanism: string;
    claims: Monograph["claims"];
    safetyNotes?: string[];
  };
  isClinicallyReviewed: boolean;
  lastReviewed?: string;
  reviewedBy?: string;
  regulatorName: string | null;
  interactionCount: number;
  severityCounts: {
    contraindicated: number;
    severe: number;
    moderate: number;
    mild: number;
  };
  locale: CopyLocale;
  isEnglishFallback?: boolean;
}

interface HerbDetailTabsProps {
  tabs?: TabItem[];
  data?: MonographTabData;
}

function isTabKey(value: string): value is TabKey {
  return tabConfig.some((tab) => tab.key === value);
}

export function HerbDetailTabs({ tabs, data }: HerbDetailTabsProps) {
  const t = useTranslations();
  const [active, setActive] = useState<TabKey | null>("overview");
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  /**
   * Deep links: `#safety` (from the hero's safety summary, or from a shared
   * link) must open that tab. Without this the hash did nothing on the tabbed
   * layout, because the safety content only exists once its tab is active.
   */
  useEffect(() => {
    const syncFromHash = () => {
      const key = window.location.hash.replace(/^#/, "");
      if (!isTabKey(key)) return;
      setActive(key);
      // The panel mounts after this render; scroll once it exists.
      requestAnimationFrame(() => {
        rootRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      });
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  const selectTab = useCallback((key: TabKey) => {
    setActive(key);
    // Keep the URL shareable/back-button friendly without a server round trip.
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${key}`);
    }
  }, []);

  const renderDataPanel = (key: TabKey): React.ReactNode => {
    if (!data) return null;
    switch (key) {
      case "overview":
        return (
          <HerbOverviewPanel
            herb={data.herb}
            monograph={{
              ...data.monograph,
              safetyNotes: data.monograph.safetyNotes ?? [],
              drugInteractions: [],
              pregnancyCategory: "insufficient",
              keyCitations: [],
            }}
            lastReviewed={data.lastReviewed}
            reviewedBy={data.reviewedBy}
            isClinicallyReviewed={data.isClinicallyReviewed}
            locale={data.locale}
            isEnglishFallback={data.isEnglishFallback}
          />
        );
      case "uses":
        return <HerbUsesPanel herb={data.herb} />;
      case "science":
        return (
          <HerbSciencePanel
            herb={data.herb}
            monograph={{
              ...data.monograph,
              safetyNotes: data.monograph.safetyNotes ?? [],
              drugInteractions: [],
              pregnancyCategory: "insufficient",
              keyCitations: [],
            }}
            locale={data.locale}
            isEnglishFallback={data.isEnglishFallback}
          />
        );
      case "dosage":
        return (
          <HerbDosagePanel
            herb={data.herb}
            regulatorName={data.regulatorName}
          />
        );
      case "safety":
        return (
          <HerbSafetyPanel
            herb={data.herb}
            safetyNotes={data.monograph.safetyNotes}
            interactionCount={data.interactionCount}
            severityCounts={data.severityCounts}
            showInteractions={false}
            locale={data.locale}
            isEnglishFallback={data.isEnglishFallback}
          />
        );
    }
  };

  return (
    <div ref={rootRef} className="scroll-mt-24">
      {/* Desktop: WAI-ARIA tab bar (non-sticky so it never collides with HerbJumpNav) */}
      <div className="no-print hidden sm:block">
        <div className="herbarium-card rounded-2xl px-3 py-2">
          <div
            role="tablist"
            aria-label={t("herbTabs.overview")}
            className="flex gap-1.5 overflow-x-auto scrollbar-hide"
          >
            {tabConfig.map((tab, idx) => {
              const selected = active === tab.key;
              return (
                <button
                  key={tab.key}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`herb-tab-${tab.key}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`herb-tab-panel-${tab.key}`}
                  tabIndex={selected || (active === null && idx === 0) ? 0 : -1}
                  onClick={() => selectTab(tab.key)}
                  onKeyDown={(e) => {
                    let nextIdx: number | null = null;
                    if (e.key === "ArrowRight") {
                      nextIdx = (idx + 1) % tabConfig.length;
                    } else if (e.key === "ArrowLeft") {
                      nextIdx = (idx - 1 + tabConfig.length) % tabConfig.length;
                    } else if (e.key === "Home") {
                      nextIdx = 0;
                    } else if (e.key === "End") {
                      nextIdx = tabConfig.length - 1;
                    }
                    if (nextIdx !== null) {
                      e.preventDefault();
                      const nextTab = tabConfig[nextIdx];
                      selectTab(nextTab.key);
                      tabRefs.current[nextIdx]?.focus();
                    }
                  }}
                  className={cn(
                    "relative min-h-11 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-all",
                    selected
                      ? "bg-primary text-primary-foreground shadow-[0_6px_18px_-6px_var(--glass-glow)]"
                      : "text-muted-foreground hover:bg-accent/70 hover:text-foreground"
                  )}
                >
                  {t(tab.labelKey)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Unified SSR-indexable panels: all 5 panels are rendered in the initial
          DOM (so crawlers and print media read every section) while inactive
          panels stay collapsed visually via CSS, and mobile accordion triggers
          sit directly above their own panel instead of detaching below all 5. */}
      <div className="mt-4 space-y-2.5 sm:mt-6 sm:space-y-0">
        {tabConfig.map((tab) => {
          const isOpen = active === tab.key;
          const panelId = `herb-tab-panel-${tab.key}`;
          const content = data
            ? renderDataPanel(tab.key)
            : tabs?.find((item) => item.key === tab.key)?.content;
          if (!content) return null;

          return (
            <div key={tab.key} className="sm:contents">
              <div className="glass-card rounded-2xl sm:hidden no-print">
                <button
                  type="button"
                  onClick={() => {
                    if (isOpen) {
                      setActive(null);
                    } else {
                      selectTab(tab.key);
                    }
                  }}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="flex min-h-11 w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-foreground"
                >
                  {t(tab.labelKey)}
                  <ChevronDown
                    className={cn(
                      "size-4 text-muted-foreground transition-transform",
                      isOpen && "rotate-180"
                    )}
                    aria-hidden="true"
                  />
                </button>
              </div>
              <div
                id={panelId}
                role="tabpanel"
                aria-labelledby={`herb-tab-${tab.key}`}
                hidden={!isOpen}
                className={cn(
                  isOpen
                    ? "block pt-3 animate-message-in sm:pt-0"
                    : "hidden print:block print:pt-6"
                )}
              >
                {content}
              </div>
            </div>
          );
        })}
        {data && (
          <div className="print-only">
            <PrintSafetyFooter locale={data.locale === "fr" ? "fr" : "en"} />
          </div>
        )}
      </div>
    </div>
  );
}
