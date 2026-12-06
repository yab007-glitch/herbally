import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { LinkHerb } from "@/lib/data/internal-links";
import { pairPath } from "@/lib/interactions/pair-url";
import { herbPageCopy } from "@/lib/i18n/herb-page-copy";

const COPY = {
  en: {
    interactionsTitle: "Interactions on this page",
    neighbours: "Previous and next in the herb index",
    previous: "Previous",
    next: "Next",
    peers: "Herbs with related uses",
  },
  fr: {
    interactionsTitle: "Interactions sur cette page",
    neighbours: "Précédent et suivant dans l'index",
    previous: "Précédent",
    next: "Suivant",
    peers: "Plantes aux usages proches",
  },
} as const;

/**
 * Internal links off a herb page.
 *
 * Three rails, because one was not enough and zero is what the site had:
 * the pairs that already belong to this herb, the A–Z neighbours (structure,
 * always present), and herbs sharing a symptom keyword (relevance that
 * actually varies across the library).
 */
export function InternalLinkRail({
  locale,
  herbSlug,
  interactions,
  prev,
  next,
  peers,
}: {
  locale: "en" | "fr";
  herbSlug: string;
  interactions: {
    drug_name: string;
    display_drug_name?: string;
    severity: string;
  }[];
  prev: LinkHerb | null;
  next: LinkHerb | null;
  peers: LinkHerb[];
}) {
  const c = COPY[locale];
  // Severity is stored as an English key ("mild"); print the label the reader's
  // language uses instead of the key.
  const severity = herbPageCopy(locale).severity;
  const pairs = interactions.slice(0, 6);
  const hasNeighbours = Boolean(prev || next);

  if (pairs.length === 0 && !hasNeighbours && peers.length === 0) return null;

  return (
    <div className="space-y-8">
      {pairs.length > 0 && (
        <section aria-labelledby="pair-links-heading">
          <h2 id="pair-links-heading" className="eyebrow mb-3">
            {c.interactionsTitle}
          </h2>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {pairs.map((pair) => (
              <li key={pair.drug_name}>
                <Link
                  href={pairPath(herbSlug, pair.drug_name)}
                  className="herbarium-card glass-card-interactive flex min-h-11 items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm text-foreground hover:text-primary"
                >
                  <span>{pair.display_drug_name || pair.drug_name}</span>
                  <span className="text-xs capitalize text-muted-foreground">
                    {severity[pair.severity] ?? pair.severity}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {peers.length > 0 && (
        <section aria-labelledby="peer-links-heading">
          <h2 id="peer-links-heading" className="eyebrow mb-3">
            {c.peers}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {peers.map((peer) => {
              const peerName =
                locale === "fr" && peer.name_fr ? peer.name_fr : peer.name;
              return (
                <li key={peer.slug}>
                  <Link
                    href={`/herbs/${peer.slug}`}
                    className="glass-pill inline-flex min-h-10 max-w-full items-center rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-normal leading-snug text-foreground hover:text-primary"
                  >
                    {peerName}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {hasNeighbours && (
        <nav
          aria-label={c.neighbours}
          className="flex items-stretch justify-between gap-3 border-t border-border pt-4"
        >
          {prev ? (
            <Link
              href={`/herbs/${prev.slug}`}
              rel="prev"
              className="herbarium-card glass-card-interactive group flex min-w-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wide">
                  {c.previous}
                </span>
                <span className="block truncate font-medium text-foreground">
                  {locale === "fr" && prev.name_fr ? prev.name_fr : prev.name}
                </span>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              href={`/herbs/${next.slug}`}
              rel="next"
              className="herbarium-card glass-card-interactive group flex min-w-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-right text-sm text-muted-foreground hover:text-foreground"
            >
              <span className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wide">
                  {c.next}
                </span>
                <span className="block truncate font-medium text-foreground">
                  {locale === "fr" && next.name_fr ? next.name_fr : next.name}
                </span>
              </span>
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
