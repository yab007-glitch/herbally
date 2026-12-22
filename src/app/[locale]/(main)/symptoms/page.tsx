import { buildPageMetadata } from "@/lib/i18n/metadata";
import { SymptomSearchClient } from "./symptom-search-client";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { JsonLd } from "@/components/seo/json-ld";
import { siteUrl } from "@/lib/seo/site-url";
import { LocalizedLink } from "@/components/i18n/localized-link";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { ToolsMessagesProvider } from "@/components/i18n/tools-messages-provider";
import { ArrowRight } from "lucide-react";
import { FaqSectionWithSchema } from "@/components/seo/faq-accordion";
import { SYMPTOM_SLUGS } from "@/lib/symptoms/symptom-meta";
import { getEmptySymptomHubs } from "@/lib/symptoms/hub-coverage";
import { BotanicalSpecimenStage } from "@/components/graphics/botanical-specimen-stage";

export const revalidate = 86400;

export const generateMetadata = () =>
  buildPageMetadata({
    titleKey: "herbsBySymptom",
    descKey: "herbsBySymptomDesc",
    path: "/symptoms",
  });

export default async function SymptomsPage() {
  const locale = await getLocale();
  const t = await getTranslations({ locale });
  const prefix = locale === "fr" ? "/fr" : "";

  // Do not link a hub that has no herbs behind it. Those four hubs render an
  // empty state while returning 200, which Google reports as a soft 404 —
  // exactly 8 URLs, 4 hubs x 2 locales. They are already excluded from the
  // sitemap and marked noindex; the leak was that this index linked them
  // anyway, which is how Googlebot kept finding them. They reappear here on
  // their own once herbs match their keywords, since this is a live check.
  const emptyHubs = new Set(await getEmptySymptomHubs());
  const activeSymptomSlugs = SYMPTOM_SLUGS.filter(
    (slug) => !emptyHubs.has(slug)
  );
  const baseUrl = siteUrl();
  const pageUrl = `${baseUrl}${prefix}/symptoms`;
  const fr = locale === "fr";
  const symptomsFaqs = [
    {
      question: fr
        ? "Comment les plantes sont-elles classées par symptôme sur HerbAlly ?"
        : "How does HerbAlly group herbs by symptom?",
      answer: fr
        ? "Chaque page de symptôme filtre les monographies publiées selon leurs usages traditionnels et modernes documentés (Santé Canada BDPSNH, EMA HMPC, NIH NCCIH, PubMed) tout en excluant les plantes toxiques en quarantaine permanente."
        : "Each symptom hub surfaces published monographs referencing documented traditional or clinical uses (Health Canada LNHPD, EMA HMPC, NIH NCCIH, PubMed) while excluding permanently quarantined toxic botanicals.",
    },
    {
      question: fr
        ? "Une plante listée sous un symptôme signifie-t-elle qu'elle est prouvée cliniquement ?"
        : "Does a herb listed under a symptom mean it is clinically proven?",
      answer: fr
        ? "Non. Chaque carte affiche son niveau de preuve (preuves cliniques, modérées, limitées ou usage traditionnel) afin de distinguer clairement les essais humains des utilisations historiques."
        : "No. Every card carries an explicit evidence-level badge (clinical trials, moderate, limited, or traditional use) so you can tell human studies apart from historical herbal use.",
    },
    {
      question: fr
        ? "Dois-je vérifier mes médicaments après avoir trouvé une plante par symptôme ?"
        : "Should I check medication interactions after browsing by symptom?",
      answer: fr
        ? "Oui. Des plantes courantes pour le sommeil, l'anxiété ou les articulations (valériane, millepertuis, curcuma, gingembre, ginkgo) interagissent avec la warfarine, les ISRS, les antidiabétiques et l'anesthésie. Testez votre combinaison dans le vérificateur d'interactions."
        : "Yes. Popular sleep, calm, and joint herbs (valerian, St. John's wort, turmeric, ginger, ginkgo) interact with warfarin, SSRIs, diabetes therapies, and anesthesia. Always run your full combination through the Interaction Checker.",
    },
    {
      question: fr
        ? "Les fiches de symptômes couvrent-elles les précautions de grossesse ?"
        : "Do symptom hubs cover pregnancy precautions?",
      answer: fr
        ? "Chaque fiche signale si la grossesse ou l'allaitement comportent des contre-indications ou un manque de données cliniques humaines, et notre vérificateur dédié (/fr/pregnancy) rassemble ces alertes."
        : "Cards highlight documented pregnancy risks alongside missing clinical data, and our dedicated Pregnancy & Lactation Checker (/pregnancy) summarizes regulator and NIH LactMed alerts in one view.",
    },
  ];

  return (
    <ToolsMessagesProvider locale={locale}>
      <div>
        <WebPageSchema
          type="CollectionPage"
          title={t("symptomsPage.title")}
          description={t("symptomsPage.subtitle")}
          url={pageUrl}
          inLanguage={locale === "fr" ? "fr" : "en"}
        />
        <JsonLd
          id="symptoms-itemlist-schema"
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: t("symptomsPage.title"),
            url: pageUrl,
            numberOfItems: activeSymptomSlugs.length,
            itemListElement: activeSymptomSlugs.map((slug, idx) => ({
              "@type": "ListItem",
              position: idx + 1,
              name: t(`symptomMeta.${slug}.title`),
              url: `${baseUrl}${prefix}/symptoms/${slug}`,
            })),
          }}
        />
        <BreadcrumbListSchema
          items={[
            { name: t("common.home"), url: prefix || "/" },
            { name: t("symptomsPage.title"), url: `${prefix}/symptoms` },
          ]}
        />
        <header className="mb-7 space-y-2">
          <p className="eyebrow">
            {locale === "fr" ? "Explorer par symptôme" : "Explore by symptom"}
          </p>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {t("symptomsPage.title")}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("symptomsPage.subtitle")}
          </p>
        </header>
        <SymptomSearchClient />

        <BotanicalSpecimenStage
          src="/media/hero-symptoms-botanical-atlas.webp"
          alt={
            locale === "fr"
              ? "Planche botanique sur papier coton présentant lavande officinale, menthe poivrée, camomille allemande et mélisse fraîche en lumière naturelle"
              : "Overhead botanical atlas arranged on handmade cotton paper featuring Lavandula angustifolia spikes, peppermint stems, Matricaria chamomilla flowers, and Melissa officinalis leaves in soft daylight"
          }
          caption="Fig. IX — Lavandula angustifolia, Mentha × piperita, Matricaria chamomilla & Melissa officinalis"
          variant="herbarium"
          width={1200}
          height={520}
          sizes="(max-width: 768px) 100vw, 1024px"
          aspectClassName="aspect-[21/9] sm:aspect-[24/7]"
          className="mt-8"
        />

        {/*
        Crawlable index of the symptom hubs. The search UI below the fold is a
        client component rendered as buttons, so the 26 /symptoms/<slug> pages
        had zero incoming internal links and sat orphaned in the sitemap (they
        are a large share of the "crawled - currently not indexed" bucket).
        Server-rendered links fix the discovery problem at its source.
      */}
        <section className="mt-12 border-t pt-8">
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            {t("symptomsPage.allSymptomsHeading")}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            {t("symptomsPage.allSymptomsIntro")}
          </p>
          <ul className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {activeSymptomSlugs.map((slug) => (
              <li key={slug} className="min-w-0">
                <LocalizedLink
                  href={`/symptoms/${slug}`}
                  className="herbarium-card glass-card-interactive group flex min-h-11 items-center justify-between gap-2 px-4 py-3 text-sm font-medium text-foreground hover:text-primary"
                >
                  <span className="truncate">
                    {t(`symptomMeta.${slug}.title`)}
                  </span>
                  <ArrowRight
                    className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </LocalizedLink>
              </li>
            ))}
          </ul>
        </section>

        <FaqSectionWithSchema
          items={symptomsFaqs}
          locale={fr ? "fr" : "en"}
          headingId="symptoms-hub-faq"
          className="mt-10"
        />
      </div>
    </ToolsMessagesProvider>
  );
}
