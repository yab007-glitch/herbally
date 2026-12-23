import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import type { Metadata } from "next";
import { ArrowRight, BookOpen, CheckCircle2, Clock } from "lucide-react";
import { getLocale } from "@/lib/i18n/page-locale";
import { buildAlternateUrls } from "@/lib/i18n/routing";
import { siteUrl } from "@/lib/seo/site-url";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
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
import {
  DRUG_CLASS_SAFETY_GUIDES,
  LIVER_DETOX_SAFETY_GUIDES,
} from "@/lib/guides/clinical-safety-guides";
import {
  ADVANCED_DRUG_CLASS_GUIDES,
  FOUNDATIONAL_SAFETY_GUIDES,
} from "@/lib/guides/advanced-safety-guides";
import { QUEBEC_CANADA_SAFETY_GUIDES } from "@/lib/guides/quebec-canada-guides";
import { getReviewer } from "@/lib/data/reviewers";
import { FaqSectionWithSchema } from "@/components/seo/faq-accordion";
import { NewsletterSignup } from "@/components/marketing/newsletter-signup";
import { buttonVariants } from "@/components/ui/button-variants";
import {
  GuidesBrowserClient,
  type GuideCategoryId,
  type GuideSummaryItem,
} from "@/components/guides/guides-browser-client";
import { BotanicalSpecimenStage } from "@/components/graphics/botanical-specimen-stage";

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
    reviewedTag: "Editorial review",
    readMore: "Read the guide",
    minRead: "min read",
    draft: "Draft — not yet reviewed",
    crumbs: ["Home", "Guides"],
    searchPlaceholder: "Search guides by herb, medication, or topic...",
    searchAriaLabel: "Search guides",
    clearSearchAria: "Clear guide search",
    allCategory: "All guides",
    safetyCategory: "Safety & labels",
    conditionCategory: "Medications & conditions",
    herbCategory: "Drug classes & herbs",
    showingCount: "Showing {shown} of {total} guides",
    noResults: "No guides matched your filter.",
    clearFilters: "Clear filters",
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
    reviewedTag: "Révision éditoriale",
    readMore: "Lire le guide",
    minRead: "min de lecture",
    draft: "Brouillon — non révisé",
    crumbs: ["Accueil", "Guides"],
    searchPlaceholder: "Filtrer les guides par plante, médicament ou sujet...",
    searchAriaLabel: "Filtrer les guides",
    clearSearchAria: "Effacer la recherche",
    allCategory: "Tous",
    safetyCategory: "Sécurité & étiquettes",
    conditionCategory: "Médicaments & situations",
    herbCategory: "Classes & plantes clés",
    showingCount: "{shown} guides affichés sur {total}",
    noResults: "Aucun guide ne correspond à votre filtre.",
    clearFilters: "Réinitialiser les filtres",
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
    openGraph: {
      title: c.metaTitle,
      description: c.metaDescription,
      url: alternates[locale],
      type: "website",
      siteName: "HerbAlly",
      locale: locale === "fr" ? "fr_CA" : "en_US",
      alternateLocale: locale === "fr" ? ["en_US"] : ["fr_CA"],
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

function serializeGuideItem(
  guide: Guide,
  category: GuideCategoryId,
  locale: "en" | "fr",
  isFeatured = false
): GuideSummaryItem {
  const copy = guide[locale];
  const reviewer = getReviewer(guide.reviewedBy);
  return {
    slug: guide.slug,
    category,
    status: guide.status,
    title: copy.title,
    intro: copy.intro,
    readMinutes: estimateReadMinutes(copy),
    reviewerName: reviewer?.name ?? null,
    isFeatured,
  };
}

export default async function GuidesIndexPage() {
  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  const c = COPY[locale];
  const base = siteUrl();
  const prefix = locale === "fr" ? "/fr" : "";

  const featured =
    SAFETY_GUIDES.find((g) => g.slug === "how-to-check-an-interaction") ??
    SAFETY_GUIDES[0];
  const featuredCopy = featured?.[locale];
  const featuredReviewer = featured ? getReviewer(featured.reviewedBy) : null;
  const allPublishedGuides = publishedGuides();
  const guidesUrl = `${base}${prefix}/guides`;

  const browserItems: GuideSummaryItem[] = [
    ...SAFETY_GUIDES.map((g) =>
      serializeGuideItem(g, "safety", locale, g.slug === featured?.slug)
    ),
    ...FOUNDATIONAL_SAFETY_GUIDES.map((g) =>
      serializeGuideItem(g, "safety", locale)
    ),
    ...QUEBEC_CANADA_SAFETY_GUIDES.filter(
      (g) =>
        g.slug === "quebec-npn-and-pharmacist-consultations" ||
        g.slug === "polypharmacy-seniors-herbs-and-deprescribing-quebec" ||
        g.slug === "biotin-horsetail-lab-test-interference-safety"
    ).map((g) => serializeGuideItem(g, "safety", locale)),
    ...CONDITION_GUIDES.map((g) => serializeGuideItem(g, "condition", locale)),
    ...LIVER_DETOX_SAFETY_GUIDES.map((g) =>
      serializeGuideItem(g, "condition", locale)
    ),
    ...QUEBEC_CANADA_SAFETY_GUIDES.filter(
      (g) =>
        g.slug === "menopause-herbs-black-cohosh-and-red-clover" ||
        g.slug === "migraine-herbs-feverfew-and-butterbur"
    ).map((g) => serializeGuideItem(g, "condition", locale)),
    ...QUEBEC_CANADA_SAFETY_GUIDES.filter(
      (g) => g.slug === "iron-calcium-magnesium-herbs-absorption-spacing"
    ).map((g) => serializeGuideItem(g, "condition", locale)),
    ...QUEBEC_CANADA_SAFETY_GUIDES.filter(
      (g) =>
        g.slug === "urinary-tract-herbs-cranberry-d-mannose-uva-ursi-safety" ||
        g.slug === "prostate-bph-herbs-saw-palmetto-nettle-pygeum-safety"
    ).map((g) => serializeGuideItem(g, "condition", locale)),
    ...HERB_SAFETY_GUIDES.map((g) => serializeGuideItem(g, "herb", locale)),
    ...DRUG_CLASS_SAFETY_GUIDES.map((g) =>
      serializeGuideItem(g, "herb", locale)
    ),
    ...ADVANCED_DRUG_CLASS_GUIDES.map((g) =>
      serializeGuideItem(g, "herb", locale)
    ),
    ...QUEBEC_CANADA_SAFETY_GUIDES.filter(
      (g) =>
        g.slug === "concentrated-green-tea-egcg-and-iron-liver-safety" ||
        g.slug === "seasonal-cold-flu-herbs-echinacea-elderberry-quebec" ||
        g.slug === "digestive-herbs-peppermint-ginger-senna-laxative-safety" ||
        g.slug ===
          "adaptogens-and-medicinal-mushrooms-reishi-chaga-lions-mane-safety" ||
        g.slug === "joint-arthritis-herbs-boswellia-devils-claw-turmeric-safety"
    ).map((g) => serializeGuideItem(g, "herb", locale)),
  ];

  const guidesHubFaqs =
    locale === "fr"
      ? [
          {
            question: "Qui rédige et vérifie les guides de sécurité HerbAlly ?",
            answer:
              "Les guides sont compilés à partir de monographies réglementaires (Santé Canada BDPSNH, EMA HMPC, NIH NCCIH, NIH LiverTox, PubMed) et révisés sur le plan éditorial par Yasser Bheekun, T.M. (OPTMQ · SCSLM). Ils servent d'outil éducatif avant une discussion avec votre pharmacien.",
          },
          {
            question:
              "Ces guides remplacent-ils une ordonnance ou l'avis d'un pharmacien ?",
            answer:
              "Non. Chaque guide met en évidence les mécanismes enzymatiques (CYP450 / P-gp), les contre-indications périnatales ou opératoires et les alertes toxiques afin de préparer de meilleures questions pour votre pharmacien (OPQ) ou prescripteur.",
          },
          {
            question:
              "Pourquoi distinguer tisane culinaire et extrait standardisé NPN ?",
            answer:
              "Les gélules et teintures concentrées peuvent multiplier l'exposition en molécules actives (comme l'EGCG du thé vert ou la curcumine avec pipérine) et interagir différemment d'une simple tasse de tisane.",
          },
        ]
      : [
          {
            question:
              "Who compiles and checks HerbAlly's botanical safety guides?",
            answer:
              "All 45 guides are compiled from official monographs and biomedical literature (Health Canada LNHPD, EMA HMPC, NIH NCCIH, NIH LiverTox, PubMed) and editorially checked by Yasser Bheekun, MLT (OPTMQ · CSMLS). They are educational aids, not independent clinician sign-off or medical advice.",
          },
          {
            question:
              "How should I use these guides with my pharmacist or prescriber?",
            answer:
              "Use the drug-class guides alongside your prescription list before starting or stopping a product — especially before surgery, during pregnancy/lactation, or when taking blood thinners, antidepressants, statins, GLP-1 therapy, or thyroid medication.",
          },
          {
            question:
              "Do herbal tea infusions carry the same risks as concentrated capsules?",
            answer:
              "Often no. Standardized capsules and tinctures deliver much higher active compounds (such as concentrated EGCG or piperine-enhanced curcumin) and more frequently alter liver enzymes or platelet aggregation.",
          },
        ];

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

      <Breadcrumbs
        items={[{ name: c.crumbs[0], href: "/" }, { name: c.crumbs[1] }]}
      />

      <header className="max-w-3xl space-y-3">
        <p className="eyebrow">{c.eyebrow}</p>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          {c.title}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          {c.intro}
        </p>
        <p className="glass-callout rounded-xl px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          {c.provenanceNotice}
        </p>
      </header>

      <BotanicalSpecimenStage
        src="/media/hero-guides-herbarium.webp"
        alt={
          locale === "fr"
            ? "Feuillet d'herbier en papier coton avec spécimens séchés de Melissa officinalis, inflorescences de Valeriana et loupe en laiton"
            : "Archival herbarium folio on cotton paper showing pressed Melissa officinalis lemon balm leaves, Valeriana blossoms, and a brass magnifier"
        }
        caption="Fig. III — Melissa officinalis & Valeriana officinalis · Herbarium"
        width={1200}
        height={520}
        sizes="(max-width: 768px) 100vw, 1024px"
        aspectClassName="aspect-[21/9] sm:aspect-[24/7]"
        className="mt-6"
      />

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

      {/* Interactive Guides Discovery Grid */}
      <GuidesBrowserClient
        items={browserItems}
        labels={{
          searchPlaceholder: c.searchPlaceholder,
          searchAriaLabel: c.searchAriaLabel,
          clearSearchAria: c.clearSearchAria,
          allCategory: c.allCategory,
          safetyCategory: c.safetyCategory,
          conditionCategory: c.conditionCategory,
          herbCategory: c.herbCategory,
          safetyHeading: c.safetySectionTitle,
          conditionHeading: c.conditionSectionTitle,
          herbHeading: c.herbSectionTitle,
          reviewedTag: c.reviewedTag,
          draftTag: c.draft,
          minRead: c.minRead,
          readMore: c.readMore,
          showingCount: c.showingCount,
          noResults: c.noResults,
          clearFilters: c.clearFilters,
        }}
      />

      <div className="mt-10 space-y-8">
        <FaqSectionWithSchema
          headingId="guides-hub-faq"
          locale={locale}
          items={guidesHubFaqs}
        />
        <NewsletterSignup locale={locale} />
      </div>
    </div>
  );
}
