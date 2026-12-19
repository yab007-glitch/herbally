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
import { SYMPTOM_SLUGS } from "@/lib/symptoms/symptom-meta";
import { getEmptySymptomHubs } from "@/lib/symptoms/hub-coverage";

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
      </div>
    </ToolsMessagesProvider>
  );
}
