import type { Locale } from "@/lib/i18n/config";
import { siteUrl } from "@/lib/seo/site-url";
import { buildEditorPersonSchema } from "@/lib/seo/editor-person";
import { getTranslations } from "next-intl/server";
import {
  OPEN_DATA_ZENODO_CONCEPT_DOI_URL,
  OPEN_DATA_ZENODO_DOI_URL,
} from "@/lib/open-data/version";

export async function OrganizationSchema({ locale }: { locale: Locale }) {
  const base = siteUrl();
  const prefix = locale === "fr" ? "/fr" : "";
  const searchPath = locale === "fr" ? "/fr/herbs" : "/herbs";
  const t = await getTranslations({ locale, namespace: "seo" });

  const organizationId = `${base}/#organization`;
  const websiteId = `${base}/#website`;
  const logoId = `${base}/#logo`;
  const editorId = `${base}/#editor-yasser-bheekun`;

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: "HerbAlly",
        alternateName: "Herb Ally",
        url: base,
        logo: {
          "@type": "ImageObject",
          "@id": logoId,
          url: `${base}/icon-512.png`,
          contentUrl: `${base}/icon-512.png`,
          width: 512,
          height: 512,
          caption: "HerbAlly",
        },
        image: { "@id": logoId },
        founder: { "@id": editorId },
        publishingPrinciples: `${base}${prefix}/editorial-policy`,
        correctionsPolicy: `${base}${prefix}/clinical-review`,
        ethicsPolicy: `${base}${prefix}/sponsors`,
        contactPoint: {
          "@type": "ContactPoint",
          email: "info@herbally.app",
          contactType: "editorial and corrections",
          availableLanguage: ["en", "fr"],
        },
        sameAs: [
          "https://www.facebook.com/herballyapp",
          "https://www.linkedin.com/company/herbally-app",
          "https://github.com/yab007-glitch/herbally",
          OPEN_DATA_ZENODO_DOI_URL,
          OPEN_DATA_ZENODO_CONCEPT_DOI_URL,
        ],
      },
      buildEditorPersonSchema(locale, base),
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: "HerbAlly",
        alternateName: "Herb Ally",
        url: base,
        inLanguage: locale === "fr" ? "fr-CA" : "en-CA",
        description: t("orgDesc"),
        publisher: { "@id": organizationId },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${base}${searchPath}?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
      }}
    />
  );
}
