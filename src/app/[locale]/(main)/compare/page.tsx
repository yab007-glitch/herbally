import type { Metadata } from "next";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { ArrowLeft, Leaf } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { JsonLd } from "@/components/seo/json-ld";
import { CompareBuilderClient } from "@/components/compare/compare-builder-client";
import { HerbsMessagesProvider } from "@/components/i18n/herbs-messages-provider";
import { getAnonClient } from "@/lib/supabase/anonymous";
import {
  formatBrowseAllHerbsLabel,
  getCachedPublishedHerbCount,
} from "@/lib/data/herb-count";
import { siteUrl } from "@/lib/seo/site-url";
import { getLocale } from "@/lib/i18n/page-locale";
import { getTranslations } from "next-intl/server";
import { POPULAR_COMPARISONS } from "./[slug1]/vs/[slug2]/page";
import { getCompareSeoOverride } from "@/lib/compare/compare-seo";
import { FaqSectionWithSchema } from "@/components/seo/faq-accordion";
import { BotanicalSpecimenStage } from "@/components/graphics/botanical-specimen-stage";

/**
 * Hub for the herb-vs-herb comparisons.
 *
 * Twenty-two `/compare/a/vs/b` pages were in the sitemap with no parent page —
 * `/compare` returned 404, so the whole cluster was reachable only if a crawler
 * happened to find a deep link. This hub is the crawl parent and the internal
 * link source for that cluster; without it the pages are orphans.
 */
export const revalidate = 86400;

type NameRow = {
  slug: string;
  name: string;
  name_fr?: string | null;
};

function localizedName(row: NameRow | undefined, fr: boolean): string {
  if (!row) return "";
  if (!fr) return row.name;
  return typeof row.name_fr === "string" && row.name_fr.trim()
    ? row.name_fr.trim()
    : row.name;
}

async function loadNames(fr: boolean): Promise<Map<string, string>> {
  const slugs = Array.from(
    new Set(POPULAR_COMPARISONS.flatMap((c) => [c.slug1, c.slug2]))
  );
  const map = new Map<string, string>();
  const supabase = getAnonClient();
  if (!supabase) return map;
  try {
    const { data } = await supabase
      .from("herbs_public" as never)
      .select("slug,name,name_fr")
      .in("slug", slugs)
      .eq("is_published", true)
      .abortSignal(AbortSignal.timeout(15_000));
    for (const row of (data ?? []) as NameRow[]) {
      map.set(row.slug, localizedName(row, fr));
    }
  } catch {
    // Names are decoration — the links still work without them (see the
    // slug fallback below), so a slow database must not fail the page.
  }
  return map;
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const fr = locale === "fr";
  const baseUrl = siteUrl();
  const path = "/compare";
  const title = fr
    ? "Comparer deux plantes : usages et sécurité"
    : "Compare Herbs: Uses & Safety";
  const description = fr
    ? "Comparaisons détaillées entre plantes médicinales : usages, posologie, grossesse et interactions médicamenteuses, avec les niveaux de preuve."
    : "Side-by-side comparisons of medicinal herbs: uses, dosage, pregnancy safety and drug interactions, with evidence grades for each claim.";
  return {
    title,
    description,
    alternates: {
      canonical: fr ? `${baseUrl}/fr${path}` : `${baseUrl}${path}`,
      languages: {
        en: `${baseUrl}${path}`,
        fr: `${baseUrl}/fr${path}`,
        "x-default": `${baseUrl}${path}`,
      },
      types: {
        "application/rss+xml": `${baseUrl}${fr ? "/rss-fr.xml" : "/rss.xml"}`,
      },
    },
    openGraph: {
      title,
      description,
      url: fr ? `${baseUrl}/fr${path}` : `${baseUrl}${path}`,
      type: "website",
      siteName: "HerbAlly",
      locale: fr ? "fr_CA" : "en_US",
      alternateLocale: fr ? ["en_US"] : ["fr_CA"],
      // A child openGraph object replaces the root one wholesale, so the
      // inherited 1200×630 card has to be restated here or the hub ships an
      // og:title with no og:image.
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/twitter-image"],
    },
  };
}

export default async function CompareHubPage() {
  const locale = await getLocale();
  const fr = locale === "fr";
  const t = await getTranslations({ locale });
  const baseUrl = siteUrl();
  const [names, herbCount] = await Promise.all([
    loadNames(fr),
    getCachedPublishedHerbCount(),
  ]);
  const browseLabel = formatBrowseAllHerbsLabel(herbCount, fr);

  const pairs = POPULAR_COMPARISONS.map(({ slug1, slug2 }) => ({
    slug1,
    slug2,
    name1: names.get(slug1) ?? slug1,
    name2: names.get(slug2) ?? slug2,
  }));

  const namesBySlug = new Map(pairs.map((p) => [p.slug1, p.name1] as const));
  for (const p of pairs) {
    namesBySlug.set(p.slug2, p.name2);
  }

  const featuredWinnerSlugs = [
    ["skullcap", "hops"],
    ["vervain", "valerian"],
    ["curcumin", "turmeric"],
    ["echinacea", "goldenseal"],
    ["marshmallow-leaf", "mallow"],
    ["dandelion", "nettle"],
    ["peppermint", "fennel"],
    ["kelp", "ascophyllum-nodosum"],
    ["ginkgo-biloba", "ashwagandha"],
    ["ashwagandha", "rhodiola"],
    ["turmeric", "ginger"],
    ["berberine", "turmeric"],
  ] as const;

  const featuredWinners = featuredWinnerSlugs
    .map(([slug1, slug2]) => {
      const seo = getCompareSeoOverride(slug1, slug2, fr ? "fr" : "en");
      if (!seo) return null;
      return {
        slug1,
        slug2,
        name1: namesBySlug.get(slug1) ?? slug1,
        name2: namesBySlug.get(slug2) ?? slug2,
        title: seo.metaTitle,
        summary: seo.metaDescription,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const compareHubFaqs = fr
    ? [
        {
          question:
            "Comment fonctionnent les comparaisons de plantes sur HerbAlly ?",
          answer:
            "Chaque comparaison réunit face à face les niveaux de preuve (grades A à D), la posologie adulte de référence, le statut pendant la grossesse et l'allaitement, ainsi que les interactions médicamenteuses connues avec leurs sources scientifiques.",
        },
        {
          question:
            "Pourquoi vérifier les interactions communes entre deux plantes ?",
          answer:
            "Deux plantes populaires pour un même objectif peuvent agir sur les mêmes enzymes hépatiques (CYP3A4, CYP2C9) ou cumuler des effets antiplaquettaires ou sédatifs. Vérifiez toujours votre liste complète avec un pharmacien.",
        },
        {
          question:
            "Si une interaction ou mention grossesse est absente, la plante est-elle sûre ?",
          answer:
            "Non. L'absence de donnée publiée n'équivaut jamais à une preuve d'innocuité. Base éducative (0/655 paires validées par clinicien) — confirmez avec un professionnel de santé ou, au Québec en cas d'exposition toxique, appelez le CAPQ au 1-800-463-5060.",
        },
        {
          question:
            "Puis-je comparer des plantes toxiques mises en quarantaine ?",
          answer:
            "Certaines plantes toxiques sont strictement isolées des comparaisons posologiques et portent des avis d'alerte antipoison (CAPQ 1-800-463-5060 · Canada 1-844-764-7669 · É.-U. 1-800-222-1222) sans calculatrice de dose.",
        },
      ]
    : [
        {
          question: "How do HerbAlly side-by-side herb comparisons work?",
          answer:
            "Each comparison places evidence grades (A–D), adult monograph dose ranges, pregnancy and nursing status, and documented drug interactions side by side with primary source links from NIH NCCIH, EMA HMPC, Health Canada, and PubMed.",
        },
        {
          question:
            "Why check overlapping drug interactions before choosing an herb?",
          answer:
            "Two herbs used for similar goals often differ sharply on CYP450 enzyme induction, bleeding risk, liver warnings, or thyroid interference. Confirm your complete medication and supplement list with a licensed pharmacist.",
        },
        {
          question:
            "If no interaction or pregnancy warning is listed, does that mean safe?",
          answer:
            "No. Missing human data never confirms safety. HerbAlly is an educational reference (0/655 clinician-signed interactions) — always check with your pharmacist or physician, or Quebec CAPQ 1-800-463-5060 / US Poison Control 1-800-222-1222 for toxic exposures.",
        },
        {
          question: "Are toxic quarantined botanicals included in comparisons?",
          answer:
            "High-toxicity quarantined botanicals stay isolated from adult dose comparison workflows and surface emergency poison-control guidance rather than dosing calculators.",
        },
      ];

  const heading = fr ? "Comparer deux plantes" : "Compare two herbs";
  const intro = fr
    ? "Deux plantes qui semblent interchangeables ne le sont pas forcément. Ces comparaisons mettent côte à côte les usages, la posologie, la sécurité pendant la grossesse et les interactions médicamenteuses connues, avec le niveau de preuve derrière chaque affirmation."
    : "Two herbs that look interchangeable often are not. These comparisons put uses, dosage, pregnancy safety and known drug interactions side by side, with the evidence grade behind each claim.";

  return (
    <div className="space-y-8">
      <WebPageSchema
        type="CollectionPage"
        title={heading}
        description={intro}
        url={fr ? `${baseUrl}/fr/compare` : `${baseUrl}/compare`}
      />
      <JsonLd
        id="compare-itemlist-schema"
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: heading,
          numberOfItems: pairs.length,
          itemListElement: pairs.map((pair, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: `${pair.name1} vs ${pair.name2}`,
            url: `${baseUrl}${fr ? "/fr" : ""}/compare/${pair.slug1}/vs/${pair.slug2}`,
          })),
        }}
      />
      <BreadcrumbListSchema
        items={[
          { name: "Home", url: "/" },
          { name: heading, url: "/compare" },
        ]}
      />

      <Breadcrumbs
        items={[
          { name: t("common.breadcrumbHome"), href: "/" },
          { name: heading },
        ]}
      />

      <header className="space-y-3">
        <p className="eyebrow text-primary">
          {fr ? "Analyse comparative" : "Side-by-side monographs"}
        </p>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          {heading}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {intro}
        </p>
      </header>

      {featuredWinners.length > 0 && (
        <section
          aria-labelledby="compare-winners-heading"
          className="space-y-3"
        >
          <div>
            <h2
              id="compare-winners-heading"
              className="font-serif text-xl font-medium text-foreground"
            >
              {fr
                ? "Comparaisons sécurité les plus consultées"
                : "Top Searched Safety Comparisons"}
            </h2>
            <p className="text-xs text-muted-foreground sm:text-sm">
              {fr
                ? "Accès direct aux comparaisons comparant risques CYP, anticoagulants, foie, thyroïde et niveaux de preuve."
                : "Direct links to high-interest pairs comparing CYP pathways, bleeding alerts, liver notes, and clinical evidence."}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {featuredWinners.map((w) => (
              <Link
                key={`${w.slug1}-vs-${w.slug2}`}
                href={`/compare/${w.slug1}/vs/${w.slug2}`}
                prefetch={false}
                className="herbarium-card glass-card-interactive flex min-h-11 flex-col justify-between gap-1.5 rounded-2xl p-4"
              >
                <p className="font-serif text-base font-medium text-foreground">
                  {w.name1} vs {w.name2}
                </p>
                <p className="text-xs font-medium text-primary">{w.title}</p>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {w.summary}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <HerbsMessagesProvider locale={locale}>
        <CompareBuilderClient pairs={pairs} />
      </HerbsMessagesProvider>

      <BotanicalSpecimenStage
        src="/media/hero-compare-botanical-specimens.webp"
        alt={
          locale === "fr"
            ? "Planche comparative en studio montrant curcuma et gingembre tranchés face à des fleurs de passiflore et racines de valériane, séparés par un compas en laiton sur papier coton"
            : "Overhead comparative studio specimen plate showing sliced turmeric and ginger rhizomes opposite passionflower blossoms and dried valerian rootlets separated by a brass divider on cotton paper"
        }
        caption="Fig. VIII — Curcuma longa & Zingiber officinale vs. Passiflora incarnata & Valeriana officinalis"
        variant="studio"
        width={1200}
        height={520}
        sizes="(max-width: 768px) 100vw, 1024px"
        aspectClassName="aspect-[21/9] sm:aspect-[24/7]"
      />

      <FaqSectionWithSchema
        headingId="compare-hub-faq"
        locale={locale}
        items={compareHubFaqs}
      />

      <div className="flex flex-wrap gap-3">
        <Link
          href="/herb-drug-interactions"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="size-3.5" />
          {fr ? "Interactions plante-médicament" : "Herb–drug interactions"}
        </Link>
        <Link
          href="/herbs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <Leaf className="size-3.5" />
          {browseLabel}
        </Link>
      </div>
    </div>
  );
}
