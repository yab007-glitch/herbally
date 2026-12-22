import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { InternalLinkRail } from "@/components/herbs/internal-link-rail";
import type { LinkHerb } from "@/lib/data/internal-links";
import type { HerbComparisonLink } from "@/lib/data/popular-comparisons";
import type { Guide } from "@/lib/guides/types";
import type { CopyLocale } from "@/lib/i18n/herb-page-copy";

export type CompactRelatedGuide = {
  slug: string;
  title: string;
  metaDescription: string;
};

export type StudiedSymptomHubLink = {
  slug: string;
  label: string;
};

export function HerbRelatedSection({
  locale,
  herbSlug,
  herbName,
  interactions,
  prev,
  next,
  symptomPeers,
  symptomHubs = [],
  relatedHerbs,
  relatedHeading,
  relatedGuides = [],
  popularComparisons = [],
}: {
  locale: CopyLocale;
  herbSlug: string;
  herbName?: string;
  interactions: Array<{
    drug_name: string;
    display_drug_name?: string;
    severity: string;
  }>;
  prev: LinkHerb | null;
  next: LinkHerb | null;
  symptomPeers: LinkHerb[];
  symptomHubs?: StudiedSymptomHubLink[];
  relatedHerbs: Array<{
    name: string;
    name_fr?: string | null;
    slug: string;
    scientific_name: string;
  }>;
  relatedHeading: string;
  relatedGuides?: Array<Guide | CompactRelatedGuide>;
  popularComparisons?: HerbComparisonLink[];
}) {
  return (
    <>
      {symptomHubs.length > 0 && (
        <section
          aria-labelledby="studied-symptoms-heading"
          className="cv-auto pt-4 no-print"
        >
          <h2
            id="studied-symptoms-heading"
            className="mb-3 text-xl font-semibold text-foreground"
          >
            {locale === "fr"
              ? "Domaines de santé étudiés"
              : "Studied symptom hubs"}
          </h2>
          <div className="flex flex-wrap gap-2">
            {symptomHubs.map((hub) => (
              <Link
                key={hub.slug}
                href={`/symptoms/${hub.slug}`}
                className="glass-pill inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                {hub.label}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section
        aria-labelledby="internal-links-heading"
        className="pt-4 no-print"
      >
        <h2 id="internal-links-heading" className="sr-only">
          {locale === "fr"
            ? "Autres plantes et interactions"
            : "More herbs and interactions"}
        </h2>
        <InternalLinkRail
          locale={locale}
          herbSlug={herbSlug}
          interactions={interactions}
          prev={prev}
          next={next}
          peers={symptomPeers}
        />
      </section>

      <section
        aria-labelledby="clinical-hubs-heading"
        className="pt-2 no-print"
      >
        <h2
          id="clinical-hubs-heading"
          className="mb-2.5 text-sm font-medium text-muted-foreground"
        >
          {locale === "fr"
            ? "Outils cliniques et répertoires de médicaments"
            : "Clinical tools & medication hubs"}
        </h2>
        <div className="flex flex-wrap gap-2">
          {[
            {
              href: "/herb-drug-interactions#stack-checker",
              label:
                locale === "fr"
                  ? "Vérificateur multi-plantes"
                  : "Stack Checker",
            },
            {
              href: "/npn-checker",
              label: locale === "fr" ? "Décodeur NPN" : "NPN Decoder",
            },
            {
              href: "/surgery-planner",
              label: locale === "fr" ? "Plan préopératoire" : "Surgery Planner",
            },
            {
              href: "/pregnancy",
              label:
                locale === "fr" ? "Grossesse et plantes" : "Pregnancy Checker",
            },
            {
              href: "/medications/warfarin",
              label: locale === "fr" ? "Hub Warfarine" : "Warfarin Hub",
            },
            {
              href: "/medications/levothyroxine-and-thyroid-medications",
              label: locale === "fr" ? "Lévothyroxine" : "Levothyroxine Hub",
            },
            {
              href: "/guides",
              label: locale === "fr" ? "Guides de sécurité" : "Safety Guides",
            },
            {
              href: "/compare",
              label:
                locale === "fr" ? "Comparer deux plantes" : "Compare Herbs",
            },
          ].map((hub) => (
            <Link
              key={hub.href}
              href={hub.href}
              className="glass-pill inline-flex min-h-11 items-center rounded-full px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary sm:min-h-8"
            >
              {hub.label}
            </Link>
          ))}
        </div>
      </section>

      {relatedGuides.length > 0 && (
        <section
          aria-labelledby="related-guides-heading"
          className="cv-auto pt-4 no-print"
        >
          <h2
            id="related-guides-heading"
            className="mb-3 text-xl font-semibold text-foreground"
          >
            {locale === "fr"
              ? "Guides de sécurité associés"
              : "Related safety guides"}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {relatedGuides.map((guide) => {
              const gCopy =
                "title" in guide
                  ? guide
                  : locale === "fr"
                    ? guide.fr
                    : guide.en;
              return (
                <Link
                  key={guide.slug}
                  href={`/guides/${guide.slug}`}
                  className="herbarium-card glass-card-interactive group block p-4"
                >
                  <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                    {gCopy.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {gCopy.metaDescription}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {popularComparisons.length > 0 && (
        <section
          aria-labelledby="compare-pairs-heading"
          className="cv-auto pt-4 no-print"
        >
          <h2
            id="compare-pairs-heading"
            className="mb-3 text-xl font-semibold text-foreground"
          >
            {locale === "fr"
              ? `Comparaisons côte à côte${herbName ? ` : ${herbName}` : ""}`
              : `Side-by-side comparisons${herbName ? `: ${herbName}` : ""}`}
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {popularComparisons.map((pair) => (
              <Link
                key={`${pair.slug1}-${pair.slug2}`}
                href={`/compare/${pair.slug1}/vs/${pair.slug2}`}
                className="glass-pill inline-flex min-h-11 max-w-full shrink items-center rounded-full px-4 py-2 text-sm font-medium whitespace-normal leading-snug text-foreground hover:text-primary"
              >
                {locale === "fr"
                  ? `${herbName ?? herbSlug} vs ${pair.partnerLabel}`
                  : `${herbName ?? herbSlug} vs ${pair.partnerLabel}`}
              </Link>
            ))}
          </div>
        </section>
      )}

      {relatedHerbs.length > 0 && (
        <section
          aria-labelledby="related-herbs-heading"
          className="cv-auto pt-4 no-print"
        >
          <h2
            id="related-herbs-heading"
            className="mb-4 text-xl font-semibold text-foreground"
          >
            {relatedHeading}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relatedHerbs.map((related) => {
              const displayName =
                locale === "fr" && related.name_fr
                  ? related.name_fr
                  : related.name;
              const showName =
                (displayName ?? "").trim().toLowerCase() !==
                (related.scientific_name ?? "").trim().toLowerCase();
              return (
                <Link
                  key={related.slug}
                  href={`/herbs/${related.slug}`}
                  className="herbarium-card glass-card-interactive group block p-4"
                >
                  <h3 className="font-medium text-foreground group-hover:text-primary transition-colors">
                    {showName ? displayName : related.scientific_name}
                  </h3>
                  {showName && related.scientific_name && (
                    <p className="text-sm italic text-muted-foreground">
                      {related.scientific_name}
                    </p>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
