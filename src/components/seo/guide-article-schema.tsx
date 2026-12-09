import { siteUrl } from "@/lib/seo/site-url";

interface GuideArticleSchemaProps {
  headline: string;
  description: string;
  url: string;
  locale: "en" | "fr";
  datePublished: string;
  dateModified: string;
  citationUrls: readonly string[];
}

/**
 * Schema.org Article JSON-LD for HerbAlly editorial safety guides.
 * Attributes authorship to Yasser Bheekun (MLT) and links to the unified
 * Organization / WebSite knowledge graph while omitting clinical `reviewedBy`.
 */
export function GuideArticleSchema({
  headline,
  description,
  url,
  locale,
  datePublished,
  dateModified,
  citationUrls,
}: GuideArticleSchemaProps) {
  const base = siteUrl();
  const prefix = locale === "fr" ? "/fr" : "";
  const cleanCitations = citationUrls.filter((u) => u.trim().length > 0);

  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    headline,
    description,
    url,
    inLanguage: locale,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    image: {
      "@type": "ImageObject",
      url: `${base}/opengraph-image`,
      width: 1200,
      height: 630,
    },
    datePublished,
    dateModified,
    author: {
      "@id": `${base}/#editor-yasser-bheekun`,
      "@type": "Person",
      name: "Yasser Bheekun",
      jobTitle:
        locale === "fr"
          ? "Technologiste médical"
          : "Medical Laboratory Technologist",
      url: `${base}${prefix}/editorial-policy`,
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
    isPartOf: { "@id": `${base}/#website` },
    ...(cleanCitations.length > 0 ? { citation: cleanCitations } : {}),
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
