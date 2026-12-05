import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import type { Metadata } from "next";
import { ArrowRight, BookOpen, CheckCircle2, Clock } from "lucide-react";
import { getLocale } from "@/lib/i18n/page-locale";
import { buildAlternateUrls } from "@/lib/i18n/routing";
import { siteUrl } from "@/lib/seo/site-url";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { JsonLd } from "@/components/seo/json-ld";
import {
  publishedGuides,
  type Guide,
  type GuideCopy,
} from "@/lib/guides/guides";
import { SAFETY_GUIDES } from "@/lib/guides/safety-guides";
import { CONDITION_GUIDES } from "@/lib/guides/condition-guides";
import { HERB_SAFETY_GUIDES } from "@/lib/guides/herb-safety-guides";
import { getReviewer } from "@/lib/data/reviewers";
import { buttonVariants } from "@/components/ui/button-variants";

function estimateReadMinutes(copy: GuideCopy): number {
  const words = [
    copy.intro,
    ...copy.sections.flatMap((s) => [s.heading, ...s.paragraphs]),
  ]
    .join(" ")
    .trim()
    .split(/\s+/).length;
  return Math.max(2, Math.round(words / 210));
}

/**
 * Guides hub (SEO brief, Workstream F). `/blog` does not exist in this repo, so
 * the hub is `/guides`.
 */
const COPY = {
  en: {
    eyebrow: "Evidence & safety library",
    title: "Guides",
    metaTitle: "Herbal Safety & Evidence Guides",
    metaDescription:
      "How to read herb evidence, check an interaction safely, decode a Health Canada NPN label, avoid surgery and liver risks, and use herbal products wisely.",
    intro:
      "Longer explanations of the things individual herb sheets can only summarise: how to read an evidence grade, what a checker result really means, how Canadian NPN labels work, and where the clinical limits sit.",
    provenanceNotice:
      "Editorially reviewed by Yasser Bheekun, MLT (OPTMQ · CSMLS) against primary regulatory and clinical monographs (Health Canada, NIH NCCIH, LiverTox, EMA HMPC). Educational information only — not medical advice.",
    startHere: "Start here · Essential guide",
    safetySectionTitle: "Safety, evidence & labels",
    conditionSectionTitle: "Medications & special situations",
    herbSectionTitle: "Drug classes, lactation & key herbs",
    reviewedTag: "Reviewed",
    readMore: "Read the guide",
    minRead: "min read",
    draft: "Draft — not yet reviewed",
    crumbs: ["Home", "Guides"],
    back: "All guides",
  },
  fr: {
    eyebrow: "Bibliothèque preuves & sécurité",
    title: "Guides",
    metaTitle: "Guides sur les plantes et preuves",
    metaDescription:
      "Comment lire les preuves sur les plantes, vérifier une interaction, décoder un NPN de Santé Canada et limiter les risques hépatiques ou opératoires.",
    intro:
      "Des explications approfondies sur ce que les fiches de plantes ne peuvent que résumer : lire un niveau de preuve, interpréter un résultat d’interaction, comprendre les numéros NPN de Santé Canada et cerner les limites cliniques.",
    provenanceNotice:
      "Révision éditoriale par Yasser Bheekun, T.M. (OPTMQ · SCSLM) à partir des monographies officielles (Santé Canada, NIH NCCIH, LiverTox, EMA HMPC). Contenu éducatif — ne remplace pas un avis médical.",
    startHere: "Commencer ici · Guide essentiel",
    safetySectionTitle: "Sécurité, preuves et étiquettes",
    conditionSectionTitle: "Médicaments et situations particulières",
    herbSectionTitle: "Classes de médicaments, allaitement et plantes clés",
    reviewedTag: "Révisé",
    readMore: "Lire le guide",
    minRead: "min de lecture",
    draft: "Brouillon — non révisé",
    crumbs: ["Accueil", "Guides"],
    back: "Tous les guides",
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  const c = COPY[locale];
  const alternates = buildAlternateUrls("/guides", siteUrl());
  return {
    title: c.metaTitle,
    description: c.metaDescription,
    alternates: {
      canonical: alternates[locale],
      languages: {
        en: alternates.en,
        fr: alternates.fr,
        "x-default": alternates["x-default"],
      },
      types: {
        "application/rss+xml": `${siteUrl()}${locale === "fr" ? "/rss-fr.xml" : "/rss.xml"}`,
      },
    },
    // A child page without its own openGraph inherits the root layout's, whose
    // url is the homepage. Restate it so shares point at the guides index.
    openGraph: {
      title: c.metaTitle,
      description: c.metaDescription,
      url: alternates[locale],
      type: "website",
      siteName: "HerbAlly",
      locale: locale === "fr" ? "fr_FR" : "en_US",
      alternateLocale: locale === "fr" ? ["en_US"] : ["fr_FR"],
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: c.metaTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: c.metaTitle,
      description: c.metaDescription,
      images: ["/twitter-image"],
    },
  };
}

function GuideCard({
  guide,
  locale,
  c,
}: {
  guide: Guide;
  locale: "en" | "fr";
  c: (typeof COPY)["en"] | (typeof COPY)["fr"];
}) {
  const g = guide[locale];
  const reviewer = getReviewer(guide.reviewedBy);
  const mins = estimateReadMinutes(g);

  return (
    <li className="h-full">
      <article className="herbarium-card group flex h-full flex-col p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {guide.status === "draft" ? (
            <span className="inline-flex items-center rounded-full border border-amber-400/80 bg-amber-50 px-2.5 py-0.5 font-medium text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
              {c.draft}
            </span>
          ) : reviewer ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/80 bg-emerald-50/90 px-2.5 py-0.5 font-medium text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
              <CheckCircle2 className="size-3" aria-hidden="true" />
              {c.reviewedTag} · {reviewer.name}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Clock className="size-3" aria-hidden="true" />
            {mins} {c.minRead}
          </span>
        </div>

        <h3 className="mt-3 font-serif text-lg font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
          <Link href={`/guides/${guide.slug}`} className="hover:underline">
            {g.title}
          </Link>
        </h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
          {g.intro}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3.5">
          <Link
            href={`/guides/${guide.slug}`}
            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary/80"
          >
            {c.readMore}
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

export default async function GuidesIndexPage() {
  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  const c = COPY[locale];
  const base = siteUrl();
  const prefix = locale === "fr" ? "/fr" : "";

  const featured =
    SAFETY_GUIDES.find((g) => g.slug === "how-to-check-an-interaction") ??
    SAFETY_GUIDES[0];
  const remainingSafety = SAFETY_GUIDES.filter(
    (g) => g.slug !== featured?.slug
  );
  const featuredCopy = featured?.[locale];
  const featuredReviewer = featured ? getReviewer(featured.reviewedBy) : null;
  const allPublishedGuides = publishedGuides();
  const guidesUrl = `${base}${prefix}/guides`;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
      <BreadcrumbListSchema
        items={[
          { name: c.crumbs[0], url: `${base}${prefix}` },
          { name: c.crumbs[1], url: guidesUrl },
        ]}
      />
      <JsonLd
        id="guides-collection-schema"
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: c.metaTitle,
          description: c.metaDescription,
          url: guidesUrl,
          inLanguage: locale,
          isPartOf: { "@id": `${base}/#website` },
          publisher: {
            "@id": `${base}/#organization`,
            "@type": "Organization",
            name: "HerbAlly",
            url: base,
            logo: {
              "@type": "ImageObject",
              url: `${base}/icon-512.png`,
              width: 512,
              height: 512,
            },
          },
          mainEntity: {
            "@type": "ItemList",
            name: c.metaTitle,
            numberOfItems: allPublishedGuides.length,
            itemListElement: allPublishedGuides.map((guide, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: guide[locale].title,
              url: `${base}${prefix}/guides/${guide.slug}`,
            })),
          },
        }}
      />

      <header className="max-w-3xl space-y-3">
        <p className="eyebrow">{c.eyebrow}</p>
        <h1 className="text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          {c.title}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          {c.intro}
        </p>
        <p className="rounded-xl border border-border/80 bg-secondary/45 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          {c.provenanceNotice}
        </p>
      </header>

      {/* Featured editorial guide spotlight */}
      {featured && featuredCopy && (
        <section
          aria-labelledby="featured-guide-heading"
          className="glass-panel-hero mt-8 rounded-2xl p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="eyebrow inline-flex items-center gap-1.5 text-primary">
              <BookOpen className="size-3.5" aria-hidden="true" />
              {c.startHere}
            </span>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {featuredReviewer && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/80 bg-emerald-50/90 px-2.5 py-0.5 font-medium text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <CheckCircle2 className="size-3" aria-hidden="true" />
                  {c.reviewedTag} · {featuredReviewer.name}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Clock className="size-3" aria-hidden="true" />
                {estimateReadMinutes(featuredCopy)} {c.minRead}
              </span>
            </div>
          </div>

          <h2
            id="featured-guide-heading"
            className="mt-3 font-serif text-2xl font-medium tracking-tight text-foreground sm:text-3xl"
          >
            <Link
              href={`/guides/${featured.slug}`}
              className="transition-colors hover:text-primary"
            >
              {featuredCopy.title}
            </Link>
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {featuredCopy.intro}
          </p>
          <div className="mt-5">
            <Link
              href={`/guides/${featured.slug}`}
              className={buttonVariants({ className: "min-h-11 gap-1.5" })}
            >
              {c.readMore}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      {/* Safety, evidence & labels */}
      <section aria-labelledby="safety-guides-heading" className="mt-12">
        <div className="mb-5 flex items-center gap-3">
          <h2
            id="safety-guides-heading"
            className="font-serif text-xl font-medium text-foreground sm:text-2xl"
          >
            {c.safetySectionTitle}
          </h2>
          <div className="rule flex-1" aria-hidden="true" />
        </div>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {remainingSafety.map((guide) => (
            <GuideCard key={guide.slug} guide={guide} locale={locale} c={c} />
          ))}
        </ul>
      </section>

      {/* Medications & special situations */}
      <section aria-labelledby="condition-guides-heading" className="mt-12">
        <div className="mb-5 flex items-center gap-3">
          <h2
            id="condition-guides-heading"
            className="font-serif text-xl font-medium text-foreground sm:text-2xl"
          >
            {c.conditionSectionTitle}
          </h2>
          <div className="rule flex-1" aria-hidden="true" />
        </div>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {CONDITION_GUIDES.map((guide) => (
            <GuideCard key={guide.slug} guide={guide} locale={locale} c={c} />
          ))}
        </ul>
      </section>

      {/* Drug classes, lactation & key herbs */}
      <section aria-labelledby="herb-guides-heading" className="mt-12">
        <div className="mb-5 flex items-center gap-3">
          <h2
            id="herb-guides-heading"
            className="font-serif text-xl font-medium text-foreground sm:text-2xl"
          >
            {c.herbSectionTitle}
          </h2>
          <div className="rule flex-1" aria-hidden="true" />
        </div>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {HERB_SAFETY_GUIDES.map((guide) => (
            <GuideCard key={guide.slug} guide={guide} locale={locale} c={c} />
          ))}
        </ul>
      </section>
    </div>
  );
}
