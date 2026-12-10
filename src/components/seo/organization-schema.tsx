import type { Locale } from "@/lib/i18n/config";
import { siteUrl } from "@/lib/seo/site-url";
import { getTranslations } from "next-intl/server";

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
        ],
      },
      {
        "@type": "Person",
        "@id": editorId,
        name: "Yasser Bheekun",
        jobTitle:
          locale === "fr"
            ? "Technologiste médical"
            : "Medical Laboratory Technologist",
        url: `${base}${prefix}/editorial-policy`,
        worksFor: { "@id": organizationId },
        hasCredential: [
          {
            "@type": "EducationalOccupationalCredential",
            credentialCategory: "certification",
            name: "OPTMQ — Ordre professionnel des technologistes médicaux du Québec",
          },
          {
            "@type": "EducationalOccupationalCredential",
            credentialCategory: "certification",
            name: "CSMLS — Canadian Society for Medical Laboratory Science",
          },
        ],
      },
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
