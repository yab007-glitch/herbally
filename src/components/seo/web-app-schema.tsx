import { siteUrl } from "@/lib/seo/site-url";

interface WebApplicationSchemaProps {
  name: string;
  description: string;
  url: string;
  featureList: readonly string[];
  applicationCategory?: string;
  locale?: "en" | "fr";
}

/**
 * Schema.org WebApplication JSON-LD for HerbAlly's free public tools
 * (Interaction Checker, NPN Decoder, Pre-Surgery Checklist, Adult Monograph Reference, Widgets).
 */
export function WebApplicationSchema({
  name,
  description,
  url,
  featureList,
  applicationCategory = "HealthApplication",
  locale,
}: WebApplicationSchemaProps) {
  const baseUrl = siteUrl();
  const payload = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    description,
    url,
    applicationCategory,
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    inLanguage: locale ?? ["en", "fr"],
    isPartOf: { "@id": `${baseUrl}/#website` },
    featureList: [...featureList],
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "CAD",
    },
    publisher: {
      "@id": `${baseUrl}/#organization`,
      "@type": "Organization",
      name: "HerbAlly",
      url: baseUrl,
      logo: {
        "@type": "ImageObject",
        url: `${baseUrl}/icon-512.png`,
        width: 512,
        height: 512,
      },
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(payload).replace(/</g, "\\u003c"),
      }}
    />
  );
}
