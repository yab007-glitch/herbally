import type { Metadata } from "next";
import { getLocale } from "./page-locale";
import { getTranslations } from "next-intl/server";
import { buildAlternateUrls } from "./routing";
import { fitTitle } from "@/lib/seo/fit-title";
import type { Locale } from "./config";

const BASE_URL = (
  process.env.NEXT_PUBLIC_APP_URL ?? "https://herbally.app"
).replace(/\/$/, "");

/** The "website" flavour of Next's Open Graph type, which this helper builds. */
type WebsiteOpenGraph = Extract<
  NonNullable<Metadata["openGraph"]>,
  { type: "website" }
>;

/**
 * Per-page Open Graph fields. Merged *over* the shared defaults in
 * `buildPageMetadata`, so a page that supplies its own `openGraph` keeps
 * `og:image` and `og:locale` unless it overrides those keys explicitly.
 */
export type PageOpenGraph = Partial<Omit<WebsiteOpenGraph, "type">> & {
  type?: "website";
};

export interface PageMetaOptions {
  /** Translation key under the `meta` namespace, e.g. "herbsDatabase". */
  titleKey: string;
  /** Translation key under `meta` for the description. Defaults to appDescription. */
  descKey?: string;
  /** Path without locale prefix, e.g. "/herbs" or "/". */
  path: string;
  /**
   * Keep the page out of the index. Use for account-scoped surfaces whose
   * signed-out state is an empty shell: they add nothing to search results and
   * spend crawl budget that belongs to the herb pages.
   */
  noindex?: boolean;
  /**
   * Extra Open Graph fields for this page. Merged over the defaults so
   * overriding title/description cannot drop og:image or og:locale.
   */
  openGraph?: PageOpenGraph;
}

/**
 * Build locale-aware page metadata. Title/description come from the `meta`
 * dictionary in the current locale (read from the `[locale]` root param), and
 * canonical/hreflang alternates are generated from the public path.
 */
export async function buildPageMetadata({
  titleKey,
  descKey,
  path,
  noindex,
  openGraph: openGraphOverrides,
}: PageMetaOptions): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "meta" });
  const title = t(titleKey);
  const description = descKey ? t(descKey) : t("appDescription");
  const alternates = buildAlternateUrls(path, BASE_URL);

  // Next does not deep-merge a page's openGraph with the layout's: whatever a
  // page returns replaces the inherited object wholesale. These are therefore
  // the complete defaults every page needs, and page-level overrides are
  // spread on top of them rather than replacing them.
  const sharedOpenGraph: WebsiteOpenGraph = {
    title,
    description,
    url: alternates[locale],
    type: "website",
    siteName: "HerbAlly",
    locale: locale === "fr" ? "fr_FR" : "en_US",
    alternateLocale: locale === "fr" ? ["en_US"] : ["fr_FR"],
    images: [
      {
        url: `${BASE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt:
          locale === "fr"
            ? "HerbAlly — Référence sur les plantes médicinales et interactions"
            : "HerbAlly - Evidence-Graded Medicinal Herbs & Drug Interactions",
      },
    ],
  };

  return {
    // The root layout appends " | HerbAlly"; when the localized title is long
    // enough that the suffix pushes the rendered <title> past 60 characters,
    // ship it absolute so search results do not truncate the useful part.
    title: fitTitle([title]),
    description,
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
    alternates: {
      canonical: alternates[locale],
      languages: {
        en: alternates.en,
        fr: alternates.fr,
        "x-default": alternates["x-default"],
      },
      types: {
        "application/rss+xml": `${BASE_URL}${locale === "fr" ? "/rss-fr.xml" : "/rss.xml"}`,
      },
    },
    openGraph: { ...sharedOpenGraph, ...openGraphOverrides },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${BASE_URL}/twitter-image`],
    },
  };
}

export { BASE_URL };
export type { Locale };
