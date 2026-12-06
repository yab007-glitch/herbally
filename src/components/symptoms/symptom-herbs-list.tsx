"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Heart, Scale } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EvidenceGradeBadgeStatic } from "@/components/herbs/evidence-grade-badge-static";
import type { EvidenceLevel } from "@/components/herbs/evidence-grade";
import { cn } from "@/lib/utils";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import {
  addToGarden,
  getEmptyGardenSlugs,
  getGardenSlugsSnapshot,
  removeFromGarden,
  subscribeGarden,
} from "@/lib/garden/local-garden";

export interface SymptomHerbCardItem {
  slug: string;
  name: string;
  scientific_name: string;
  evidenceLevel: EvidenceLevel;
  evidenceLabel: string;
  matchReason: string;
  alsoListedAs: string | null;
  showPregnancyRisk: boolean;
  shortUses: string[];
  longUses: string[];
  href: string;
  compareHref: string;
}

const GRADE_ORDER: ReadonlyArray<EvidenceLevel> = ["A", "B", "C", "trad", "D"];

export function SymptomHerbsList({
  locale,
  evidencePrefix,
  pregnancyRiskLabel,
  viewDetailsLabel,
  items,
}: {
  locale: "en" | "fr";
  evidencePrefix: string;
  pregnancyRiskLabel: string;
  viewDetailsLabel: string;
  items: ReadonlyArray<SymptomHerbCardItem>;
}) {
  const fr = locale === "fr";
  const gardenSlugs = useSyncExternalStore(
    subscribeGarden,
    getGardenSlugsSnapshot,
    getEmptyGardenSlugs
  );

  const [levelFilter, setLevelFilter] = useState<"all" | EvidenceLevel>("all");
  const [sortBy, setSortBy] = useState<"evidence" | "name">("evidence");

  const availableLevels = useMemo(() => {
    const present = new Set(items.map((item) => item.evidenceLevel));
    return GRADE_ORDER.filter((lvl) => present.has(lvl));
  }, [items]);

  const filteredItems = useMemo(() => {
    const filtered =
      levelFilter === "all"
        ? items
        : items.filter((item) => item.evidenceLevel === levelFilter);
    if (sortBy === "evidence") return filtered;
    return [...filtered].sort((a, b) =>
      a.name.localeCompare(b.name, fr ? "fr" : "en")
    );
  }, [items, levelFilter, sortBy, fr]);

  return (
    <div className="space-y-4">
      <div className="no-print glass-card flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={levelFilter === "all" ? "default" : "outline"}
            aria-pressed={levelFilter === "all"}
            onClick={() => setLevelFilter("all")}
            className="min-h-11 rounded-full px-3 sm:min-h-8"
          >
            {fr ? `Toutes (${items.length})` : `All (${items.length})`}
          </Button>
          {availableLevels.map((lvl) => (
            <Button
              key={lvl}
              type="button"
              size="sm"
              variant={levelFilter === lvl ? "default" : "outline"}
              aria-pressed={levelFilter === lvl}
              onClick={() =>
                setLevelFilter((prev) => (prev === lvl ? "all" : lvl))
              }
              className="min-h-11 rounded-full px-3 sm:min-h-8"
            >
              {lvl === "trad"
                ? fr
                  ? "Trad."
                  : "Trad"
                : `${evidencePrefix} ${lvl}`}
            </Button>
          ))}
          {levelFilter !== "all" && (
            <button
              type="button"
              onClick={() => setLevelFilter("all")}
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              {fr ? "Réinitialiser" : "Reset"}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            {fr ? "Trier :" : "Sort:"}
          </span>
          <Button
            type="button"
            size="sm"
            variant={sortBy === "evidence" ? "secondary" : "outline"}
            aria-pressed={sortBy === "evidence"}
            onClick={() => setSortBy("evidence")}
            className="min-h-11 rounded-full px-3 sm:min-h-8"
          >
            {fr ? "Preuves" : "Evidence"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={sortBy === "name" ? "secondary" : "outline"}
            aria-pressed={sortBy === "name"}
            onClick={() => setSortBy("name")}
            className="min-h-11 rounded-full px-3 sm:min-h-8"
          >
            A–Z
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {filteredItems.map((herb, idx) => {
          const dangerous = isDangerousHerb(herb.slug);
          const saved = !dangerous && gardenSlugs.has(herb.slug);

          return (
            <Card
              key={herb.slug}
              className={cn(
                "herbarium-card glass-card-interactive h-full",
                idx >= 4 && "cv-auto"
              )}
            >
              <CardContent className="flex h-full items-stretch justify-between gap-2 p-4 sm:p-5">
                <Link
                  href={herb.href}
                  prefetch={false}
                  className="group flex min-w-0 flex-1 flex-col"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-serif text-base font-medium text-foreground transition-colors group-hover:text-primary">
                        {herb.name}
                      </h3>
                      <p className="text-sm italic text-muted-foreground">
                        {herb.scientific_name}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {herb.matchReason}
                      </p>
                      {herb.alsoListedAs && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {herb.alsoListedAs}
                        </p>
                      )}
                    </div>
                    <EvidenceGradeBadgeStatic
                      level={herb.evidenceLevel}
                      prefix={evidencePrefix}
                      label={herb.evidenceLabel}
                    />
                  </div>
                  {(herb.showPregnancyRisk || herb.shortUses.length > 0) && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {herb.showPregnancyRisk && (
                        <Badge variant="destructive" className="gap-1 text-xs">
                          <AlertTriangle
                            className="size-3 shrink-0"
                            aria-hidden="true"
                          />
                          {pregnancyRiskLabel}
                        </Badge>
                      )}
                      {herb.shortUses.map((use) => (
                        <Badge key={use} variant="outline" className="text-xs">
                          {use}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {herb.longUses.length > 0 && (
                    <ul className="mt-2.5 space-y-1 text-xs leading-relaxed text-muted-foreground">
                      {herb.longUses.map((use) => (
                        <li key={use} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/70"
                          />
                          <span className="line-clamp-2">{use}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <span className="mt-auto inline-flex items-center gap-1 pt-2.5 text-xs font-medium text-primary">
                    {viewDetailsLabel}{" "}
                    <ArrowRight className="size-3" aria-hidden="true" />
                  </span>
                </Link>

                {!dangerous && (
                  <div className="no-print flex shrink-0 flex-col items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (saved) {
                          removeFromGarden(herb.slug);
                        } else {
                          addToGarden({
                            id: herb.slug,
                            slug: herb.slug,
                            name: herb.name,
                            scientific_name: herb.scientific_name,
                          });
                        }
                      }}
                      aria-label={
                        saved
                          ? fr
                            ? `Retirer ${herb.name} de Mon Jardin`
                            : `Remove ${herb.name} from My Garden`
                          : fr
                            ? `Enregistrer ${herb.name} dans Mon Jardin`
                            : `Save ${herb.name} to My Garden`
                      }
                      aria-pressed={saved}
                      className={cn(
                        "flex size-11 shrink-0 items-center justify-center rounded-full border transition-colors sm:size-10",
                        saved
                          ? "border-rose-600 bg-rose-600 text-white"
                          : "border-transparent text-muted-foreground hover:border-border hover:bg-accent hover:text-rose-600 dark:hover:text-rose-400"
                      )}
                    >
                      <Heart
                        className={cn("size-4", saved && "fill-white")}
                        aria-hidden="true"
                      />
                    </button>
                    <Link
                      href={herb.compareHref}
                      prefetch={false}
                      rel="nofollow"
                      aria-label={
                        fr ? `Comparer ${herb.name}` : `Compare ${herb.name}`
                      }
                      className="flex size-11 shrink-0 items-center justify-center rounded-full border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-accent hover:text-primary sm:size-10"
                    >
                      <Scale className="size-4" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
