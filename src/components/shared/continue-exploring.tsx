import { unstable_cache } from "next/cache";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  ArrowRight,
  BookOpen,
  Leaf,
  Pill,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import { getAnonClient } from "@/lib/supabase/anonymous";
import {
  formatBrowseAllHerbsLabel,
  getCachedPublishedHerbCount,
} from "@/lib/data/herb-count";
import { getLocale } from "@/lib/i18n/page-locale";

/**
 * End-of-page navigation for the tool routes (`/calculator`, `/herbalist`).
 *
 * Both are the site's highest-traffic landing pages and both dead-ended: a
 * visitor who arrived from a search for "herbal dosage calculator" had the
 * navigation bar and nothing else specific to click. The calculator page
 * carried 27 of 283 weekly visitors and linked to no herb, no interaction page
 * and no symptom page, which is a direct contributor to a 77% bounce rate.
 *
 * Popularity comes from `view_count`, which is coarse but real. A slow or
 * unreachable database must never fail the tool page, so a failed query
 * degrades to just the three cluster links.
 */

type PopularHerb = {
  slug: string;
  name: string;
  name_fr?: string | null;
};

function localizedName(row: PopularHerb, fr: boolean): string {
  if (!fr) return row.name;
  return typeof row.name_fr === "string" && row.name_fr.trim()
    ? row.name_fr.trim()
    : row.name;
}

/**
 * Curated, not `view_count`-ordered. The counter is polluted by crawler hits on
 * random slugs — the raw top twelve began with `cay-xao-tam-phan` — so ordering
 * by it would present an obscure herb as the site's most-read. These are the
 * herbs people actually look up, which is what this rail is for.
 */
const POPULAR_SLUGS = [
  "turmeric",
  "ginger",
  "garlic",
  "st-johns-wort",
  "ashwagandha",
  "ginkgo-biloba",
  "milk-thistle",
  "echinacea",
  "chamomile",
  "valerian",
  "hawthorn",
  "cinnamon",
];

async function fetchPopularUncached(
  fr: boolean
): Promise<{ slug: string; name: string }[]> {
  const supabase = getAnonClient();
  if (!supabase) return [];
  try {
    const { data } = await supabase
      .from("herbs_public" as never)
      .select("slug,name,name_fr")
      .in("slug", POPULAR_SLUGS)
      .eq("is_published", true)
      .abortSignal(AbortSignal.timeout(15_000));
    const bySlug = new Map(
      ((data ?? []) as PopularHerb[]).map((h) => [h.slug, localizedName(h, fr)])
    );
    // Curated order, not the database's return order.
    return POPULAR_SLUGS.filter((slug) => bySlug.has(slug)).map((slug) => ({
      slug,
      name: bySlug.get(slug) as string,
    }));
  } catch {
    return [];
  }
}

const getCachedPopular = unstable_cache(
  async (fr: boolean) => fetchPopularUncached(fr),
  ["continue-exploring-popular-v1"],
  { revalidate: 86400, tags: ["herbs-popular"] }
);

async function loadPopular(
  fr: boolean
): Promise<{ slug: string; name: string }[]> {
  try {
    return await getCachedPopular(fr);
  } catch {
    return fetchPopularUncached(fr);
  }
}

export async function ContinueExploring() {
  const locale = await getLocale();
  const fr = locale === "fr";
  const [popular, herbCount] = await Promise.all([
    loadPopular(fr),
    getCachedPublishedHerbCount(),
  ]);
  const browseLabel = formatBrowseAllHerbsLabel(herbCount, fr);

  const clusters = [
    {
      href: "/herb-drug-interactions",
      icon: ShieldAlert,
      label: fr ? "Vérifier une interaction" : "Check an interaction",
      hint: fr
        ? "Une plante et un médicament, avec les sources"
        : "One herb, one medicine, with the sources",
    },
    {
      href: "/symptoms",
      icon: Stethoscope,
      label: fr ? "Trouver une plante par symptôme" : "Find a herb by symptom",
      hint: fr
        ? "Anxiété, sommeil, digestion, douleur"
        : "Anxiety, sleep, digestion, pain",
    },
    {
      href: "/herbs",
      icon: Leaf,
      label: browseLabel,
      hint: fr ? "Fiches, posologie, sécurité" : "Profiles, dosage, safety",
    },
  ];

  const hubLinks = [
    {
      href: "/medications",
      icon: Pill,
      label: fr ? "Médicaments courants" : "Medication hubs",
    },
    {
      href: "/guides",
      icon: BookOpen,
      label: fr ? "Guides cliniques" : "Safety guides",
    },
    {
      href: "/npn-checker",
      icon: ShieldAlert,
      label: fr ? "Vérificateur NPN" : "NPN Checker",
    },
    {
      href: "/compare",
      icon: Leaf,
      label: fr ? "Comparer deux plantes" : "Compare herbs",
    },
  ];

  return (
    <section aria-labelledby="continue-exploring" className="space-y-5">
      <div className="flex items-center gap-3">
        <h2
          id="continue-exploring"
          className="font-serif text-xl font-medium text-foreground"
        >
          {fr ? "Continuer l'exploration" : "Continue exploring"}
        </h2>
        <div className="rule flex-1" aria-hidden="true" />
      </div>

      <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {clusters.map(({ href, icon: Icon, label, hint }) => (
          <li key={href}>
            <Link
              href={href}
              className="herbarium-card group flex h-full flex-col justify-between gap-2 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 sm:p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15 transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <ArrowRight
                    className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </div>
                <span className="mt-3 block font-serif text-base font-medium text-foreground transition-colors group-hover:text-primary">
                  {label}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                  {hint}
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-2">
        <span className="eyebrow text-muted-foreground">
          {fr ? "Hubs de référence :" : "Reference hubs:"}
        </span>
        {hubLinks.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border/80 bg-card/70 px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-accent hover:text-primary"
          >
            <Icon className="size-3.5 text-primary" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </div>

      {popular.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="eyebrow text-muted-foreground">
            {fr ? "Les plantes les plus consultées" : "Most-read herbs"}
          </h3>
          <ul className="flex flex-wrap gap-2">
            {popular.map((herb) => (
              <li key={herb.slug}>
                <Link
                  href={`/herbs/${herb.slug}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-accent hover:text-primary"
                >
                  {herb.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
