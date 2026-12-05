import { siteUrl } from "@/lib/seo/site-url";

interface WebPageSchemaProps {
  title: string;
  description: string;
  url: string;
  type?: string;
  inLanguage?: string;
  datePublished?: string;
  dateModified?: string;
  author?: string;
  breadcrumbs?: { name: string; url: string }[];
}

export function WebPageSchema({
  title,
  description,
  url,
  type = "WebPage",
  inLanguage,
  datePublished,
  dateModified,
  author,
  breadcrumbs,
}: WebPageSchemaProps) {
  const base = siteUrl();
  const resolvedLanguage = inLanguage ?? (url.includes("/fr") ? "fr" : "en");

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": type,
    name: title,
    description,
    url,
    inLanguage: resolvedLanguage,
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
  };

  if (datePublished) {
    schema.datePublished = datePublished;
  }
  if (dateModified) {
    schema.dateModified = dateModified;
  }
  if (author) {
    schema.author = {
      "@type": "Organization",
      name: author,
    };
  }

  if (breadcrumbs && breadcrumbs.length > 0) {
    schema.breadcrumb = {
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: crumb.url,
      })),
    };
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
      }}
    />
  );
}
