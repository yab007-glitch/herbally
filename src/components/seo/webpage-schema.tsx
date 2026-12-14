import { siteUrl } from "@/lib/seo/site-url";

interface WebPageSchemaProps {
  title: string;
  description: string;
  url: string;
  type?: string;
  inLanguage?: string;
  datePublished?: string;
  dateModified?: string;
  author?: string | Record<string, unknown>;
  editor?: Record<string, unknown>;
  breadcrumbs?: { name: string; url: string }[];
}

export function inferLanguageFromUrl(url: string): "en" | "fr" {
  try {
    const pathname = url.startsWith("/")
      ? url.split(/[?#]/)[0]
      : new URL(url).pathname;
    return pathname === "/fr" || pathname.startsWith("/fr/") ? "fr" : "en";
  } catch {
    const path = url.split(/[?#]/)[0];
    return path === "/fr" || path.startsWith("/fr/") ? "fr" : "en";
  }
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
  editor,
  breadcrumbs,
}: WebPageSchemaProps) {
  const base = siteUrl();
  const resolvedLanguage = inLanguage ?? inferLanguageFromUrl(url);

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
    schema.author =
      typeof author === "string"
        ? {
            "@type": "Organization",
            name: author,
          }
        : author;
  }
  if (editor) {
    schema.editor = editor;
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
