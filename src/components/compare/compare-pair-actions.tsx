"use client";

import { useState, useSyncExternalStore } from "react";
import {
  ArrowLeftRight,
  Check,
  Copy,
  Heart,
  Layers,
  SlidersHorizontal,
} from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { PrintPageButton } from "@/components/shared/print-page-button";
import {
  addToGarden,
  isInGarden,
  removeFromGarden,
  subscribeGarden,
} from "@/lib/garden/local-garden";
import {
  dedupeRegimenTerms,
  readSessionStack,
  writeSessionStack,
} from "@/lib/garden/regimen-sync";
import { findPopularComparison } from "@/lib/data/popular-comparisons";
import { cn } from "@/lib/utils";

export interface ComparePairHerbActionMeta {
  id: string;
  slug: string;
  name: string;
  scientificName: string;
  imageUrl?: string | null;
  isDangerous: boolean;
}

export function ComparePairActions({
  locale,
  herbA,
  herbB,
}: {
  locale: string;
  herbA: ComparePairHerbActionMeta;
  herbB: ComparePairHerbActionMeta;
}) {
  const fr = locale === "fr";
  const [copied, setCopied] = useState(false);

  const savedA = useSyncExternalStore(
    subscribeGarden,
    () => isInGarden(herbA.slug),
    () => false
  );
  const savedB = useSyncExternalStore(
    subscribeGarden,
    () => isInGarden(herbB.slug),
    () => false
  );

  const nonDangerous = [herbA, herbB].filter((h) => !h.isDangerous);

  const handleToggleGarden = (
    herb: ComparePairHerbActionMeta,
    isSaved: boolean
  ) => {
    if (herb.isDangerous) return;
    if (isSaved) {
      removeFromGarden(herb.slug);
    } else {
      addToGarden({
        id: herb.id,
        slug: herb.slug,
        name: herb.name,
        scientific_name: herb.scientificName,
        image_url: herb.imageUrl ?? null,
      });
    }
  };

  const handleScreenBothInStack = () => {
    const current = readSessionStack();
    const mergedHerbs = dedupeRegimenTerms([
      ...nonDangerous.map((h) => h.name),
      ...current.herbs,
    ]);
    writeSessionStack(mergedHerbs, current.drugs);
  };

  const handleCopyLink = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = window.location.href;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(textarea);
        if (ok) {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        }
      } catch {
        // Clipboard unavailable in restricted browser context
      }
    }
  };

  const pillCls =
    "glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/45 hover:bg-accent/70 sm:min-h-10";

  const popularMatch = findPopularComparison(herbA.slug, herbB.slug);
  const showSwapOrder = popularMatch.status !== "canonical";

  return (
    <div
      role="region"
      aria-label={
        fr ? "Actions rapides de comparaison" : "Comparison quick actions"
      }
      className="no-print glass-card flex flex-wrap items-center gap-2 rounded-2xl p-3 sm:p-4"
    >
      {showSwapOrder && (
        <Link
          href={`/compare/${herbB.slug}/vs/${herbA.slug}`}
          rel="nofollow"
          className={pillCls}
        >
          <ArrowLeftRight
            className="size-3.5 text-primary"
            aria-hidden="true"
          />
          <span>{fr ? "Inverser l'ordre" : "Swap order"}</span>
        </Link>
      )}

      <Link
        href={
          herbA.isDangerous
            ? "/compare"
            : `/compare?herb=${herbA.slug}&name=${encodeURIComponent(herbA.name)}`
        }
        rel="nofollow"
        className={pillCls}
      >
        <SlidersHorizontal
          className="size-3.5 text-primary"
          aria-hidden="true"
        />
        <span>{fr ? "Changer de plante" : "Change herbs"}</span>
      </Link>

      {nonDangerous.length > 0 && (
        <Link
          href="/herb-drug-interactions#stack-checker"
          prefetch={false}
          onClick={handleScreenBothInStack}
          className={cn(
            pillCls,
            "border-primary/35 bg-primary/10 text-primary hover:bg-primary/15"
          )}
        >
          <Layers className="size-3.5 shrink-0" aria-hidden="true" />
          <span>
            {nonDangerous.length === 2
              ? fr
                ? "Tester les 2 ensemble"
                : "Screen both in Stack Checker"
              : fr
                ? `Tester ${nonDangerous[0].name}`
                : `Screen ${nonDangerous[0].name}`}
          </span>
        </Link>
      )}

      {!herbA.isDangerous && (
        <button
          type="button"
          onClick={() => handleToggleGarden(herbA, savedA)}
          aria-pressed={savedA}
          className={cn(
            pillCls,
            savedA && "border-primary/45 bg-primary/12 text-primary"
          )}
        >
          <Heart
            className={cn("size-3.5", savedA && "fill-current")}
            aria-hidden="true"
          />
          <span>
            {savedA
              ? fr
                ? `${herbA.name} (Jardin ✓)`
                : `${herbA.name} (Saved)`
              : fr
                ? `Enregistrer ${herbA.name}`
                : `Save ${herbA.name}`}
          </span>
        </button>
      )}

      {!herbB.isDangerous && (
        <button
          type="button"
          onClick={() => handleToggleGarden(herbB, savedB)}
          aria-pressed={savedB}
          className={cn(
            pillCls,
            savedB && "border-primary/45 bg-primary/12 text-primary"
          )}
        >
          <Heart
            className={cn("size-3.5", savedB && "fill-current")}
            aria-hidden="true"
          />
          <span>
            {savedB
              ? fr
                ? `${herbB.name} (Jardin ✓)`
                : `${herbB.name} (Saved)`
              : fr
                ? `Enregistrer ${herbB.name}`
                : `Save ${herbB.name}`}
          </span>
        </button>
      )}

      <button type="button" onClick={handleCopyLink} className={pillCls}>
        {copied ? (
          <Check className="size-3.5 text-primary" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5 text-muted-foreground" aria-hidden="true" />
        )}
        <span>
          {copied
            ? fr
              ? "Lien copié"
              : "Copied link"
            : fr
              ? "Copier le lien"
              : "Copy link"}
        </span>
      </button>
      <PrintPageButton locale={fr ? "fr" : "en"} />
    </div>
  );
}
