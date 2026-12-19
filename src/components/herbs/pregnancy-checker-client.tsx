"use client";

import { useMemo, useState } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  AlertOctagon,
  AlertTriangle,
  Baby,
  BookOpen,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button-variants";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type {
  PregnancyBucket,
  PregnancyCheckerItem,
} from "@/lib/herbs/pregnancy-filter";

interface PregnancyCheckerClientProps {
  locale: "en" | "fr";
  items: PregnancyCheckerItem[];
}

const PAGE_LIMIT = 48;

export function PregnancyCheckerClient({
  locale,
  items,
}: PregnancyCheckerClientProps) {
  const fr = locale === "fr";
  const [mode, setMode] = useState<"pregnancy" | "nursing">("pregnancy");
  const [query, setQuery] = useState("");
  const [bucketFilter, setBucketFilter] = useState<PregnancyBucket | "all">(
    "all"
  );

  const counts = useMemo(() => {
    const out: Record<PregnancyBucket, number> = {
      toxic_quarantine: 0,
      avoid: 0,
      insufficient_data: 0,
      verified_caution_noted: 0,
    };
    for (const item of items) {
      const b =
        mode === "pregnancy" ? item.pregnancyBucket : item.nursingBucket;
      out[b] += 1;
    }
    return out;
  }, [items, mode]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const b =
        mode === "pregnancy" ? item.pregnancyBucket : item.nursingBucket;
      if (bucketFilter !== "all" && b !== bucketFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.scientificName.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
      );
    });
  }, [items, mode, query, bucketFilter]);

  const visible = filtered.slice(0, PAGE_LIMIT);

  const badgeForBucket = (b: PregnancyBucket) => {
    if (b === "toxic_quarantine") {
      return {
        label: fr ? "Quarantaine toxique" : "Toxic quarantine",
        cls: "border-destructive/60 bg-destructive/15 text-destructive",
        Icon: AlertOctagon,
      };
    }
    if (b === "avoid") {
      return {
        label: fr ? "À éviter / prudence" : "Avoid / documented caution",
        cls: "border-red-400/70 bg-red-500/10 text-red-800 dark:text-red-300",
        Icon: AlertTriangle,
      };
    }
    if (b === "verified_caution_noted") {
      return {
        label: fr
          ? "Mention vérifiée (confirmer avec clinicien)"
          : "Source-verified note (confirm clinically)",
        cls: "border-emerald-500/50 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200",
        Icon: ShieldCheck,
      };
    }
    return {
      label: fr
        ? "Données insuffisantes (non confirmé sûr)"
        : "Insufficient data (not confirmed safe)",
      cls: "border-amber-400/70 bg-amber-500/10 text-amber-950 dark:text-amber-200",
      Icon: ShieldAlert,
    };
  };

  return (
    <div className="space-y-6">
      <div
        role="alert"
        className="glass-card space-y-2 rounded-2xl border border-amber-400/70 bg-amber-50/70 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
      >
        <p className="font-semibold">
          {fr
            ? "Règle clinique clé : « aucune donnée publiée » NE signifie JAMAIS « sans danger » pendant la grossesse ou l'allaitement."
            : 'Core clinical rule: "no published data" NEVER means "safe" during pregnancy or breastfeeding.'}
        </p>
        <p className="text-xs leading-relaxed">
          {fr
            ? "Les extraits concentrés et gélules NPN diffèrent fortement des usages alimentaires occasionnels. Base éducative (0/655 paires validées par clinicien) — confirmez toute plante avec votre médecin, sage-femme ou pharmacien. En cas d'ingestion toxique au Québec : CAPQ 1-800-463-5060 (Canada 1-844-764-7669 · É.-U. 1-800-222-1222)."
            : "Concentrated NPN extracts differ sharply from culinary tea amounts. Educational screening reference (0/655 clinician-signed pairs) — always confirm with your OB/GYN, midwife, or pharmacist. Poison control emergency: Canada 1-844-764-7669 · Quebec CAPQ 1-800-463-5060 · US 1-800-222-1222."}
        </p>
      </div>

      <div className="herbarium-card space-y-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label={fr ? "Contexte périnatal" : "Perinatal screening mode"}
            className="inline-flex rounded-xl border border-border bg-background p-1"
          >
            {(
              [
                {
                  key: "pregnancy",
                  label: fr ? "Grossesse" : "Pregnancy",
                },
                {
                  key: "nursing",
                  label: fr ? "Allaitement" : "Breastfeeding / Lactation",
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={mode === tab.key}
                onClick={() => setMode(tab.key)}
                className={cn(
                  "min-h-11 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:min-h-10",
                  mode === tab.key
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Baby className="mr-1.5 inline size-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/guides/pregnancy-and-herbal-teas"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "min-h-11 sm:min-h-9",
              })}
            >
              <BookOpen className="mr-1.5 size-3.5" aria-hidden="true" />
              {fr ? "Guide tisanes & grossesse" : "Pregnancy teas guide"}
            </Link>
            <Link
              href="/guides/breastfeeding-and-herbal-supplements"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "min-h-11 sm:min-h-9",
              })}
            >
              <BookOpen className="mr-1.5 size-3.5" aria-hidden="true" />
              {fr ? "Guide allaitement" : "Breastfeeding guide"}
            </Link>
          </div>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              fr
                ? "Rechercher une plante (ex. camomille, gingembre, actée, séné, consoude)..."
                : "Search an herb or Latin binomial (e.g., ginger, chamomile, comfrey, blue cohosh)..."
            }
            aria-label={
              fr
                ? "Rechercher une plante pour grossesse ou allaitement"
                : "Search botanical for pregnancy or breastfeeding"
            }
            className="min-h-11 pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              {
                key: "all",
                label: fr
                  ? `Toutes (${items.length})`
                  : `All (${items.length})`,
              },
              {
                key: "avoid",
                label: fr
                  ? `À éviter (${counts.avoid})`
                  : `Avoid / caution (${counts.avoid})`,
              },
              {
                key: "toxic_quarantine",
                label: fr
                  ? `Toxiques (${counts.toxic_quarantine})`
                  : `Toxic (${counts.toxic_quarantine})`,
              },
              {
                key: "insufficient_data",
                label: fr
                  ? `Données insuffisantes (${counts.insufficient_data})`
                  : `Insufficient data (${counts.insufficient_data})`,
              },
              ...(counts.verified_caution_noted > 0
                ? [
                    {
                      key: "verified_caution_noted" as const,
                      label: fr
                        ? `Vérifiées (${counts.verified_caution_noted})`
                        : `Verified notes (${counts.verified_caution_noted})`,
                    },
                  ]
                : []),
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={bucketFilter === f.key}
              onClick={() => setBucketFilter(f.key)}
              className={cn(
                "min-h-11 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors sm:min-h-9",
                bucketFilter === f.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:border-primary/50"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <p aria-live="polite" className="text-xs text-muted-foreground">
        {fr
          ? `Affichage de ${visible.length} plante(s) sur ${filtered.length} correspondance(s).`
          : `Showing ${visible.length} of ${filtered.length} matching botanicals.`}
      </p>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((item) => {
          const b =
            mode === "pregnancy" ? item.pregnancyBucket : item.nursingBucket;
          const badge = badgeForBucket(b);
          const BadgeIcon = badge.Icon;
          return (
            <li key={item.slug}>
              <Link
                href={`/herbs/${item.slug}`}
                className="herbarium-card glass-card-interactive flex h-full flex-col justify-between gap-2.5 rounded-2xl p-4"
              >
                <div>
                  <p className="font-serif text-base font-medium text-foreground">
                    {item.name}
                  </p>
                  {item.scientificName && (
                    <p className="text-xs italic text-muted-foreground">
                      {item.scientificName}
                    </p>
                  )}
                </div>
                <span
                  className={cn(
                    "inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                    badge.cls
                  )}
                >
                  <BadgeIcon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{badge.label}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
