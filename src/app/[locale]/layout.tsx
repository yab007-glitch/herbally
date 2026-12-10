import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { DeferredToaster } from "@/components/ui/deferred-toaster";
import { OrganizationSchema } from "@/components/seo/organization-schema";
import { SWRegistration } from "@/components/shared/service-worker-registration";
import { SkipToContent } from "@/components/shared/skip-to-content";
import { WebVitals } from "@/components/analytics/web-vitals";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { AdDocumentGuard } from "@/components/ads/ad-document-guard";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import { isLocale } from "@/lib/i18n/page-locale";
import { locale as rootLocale } from "next/root-params";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "optional",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

/**
 * Editorial serif for headings only. Fraunces carries a little old-style
 * character without tipping into novelty, which is what makes the pages
 * read as a printed herbal. Scoped weights + optional display avoid Slow-4G LCP delay.
 */
const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "optional",
  preload: false,
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#edf6f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0b141c" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  // The URL is the single source of truth: the proxy maps it onto the
  // `[locale]` segment, and we read that root param here. No request header.
  const rawLocale = await rootLocale();
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "meta" });
  const title = t("homeTitle");
  const description = t("appDescription");
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? "https://herbally.app"
  ).replace(/\/$/, "");

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: title,
      template: `%s | HerbAlly`,
    },
    description,
    authors: [{ name: "Yasser Bheekun, MLT" }],
    creator: "HerbAlly",
    publisher: "HerbAlly",
    alternates: {
      types: {
        "application/rss+xml": locale === "fr" ? "/rss-fr.xml" : "/rss.xml",
      },
    },
    // AdSense ownership verification. This is a meta tag, not the AdSense
    // loader: it loads no script, makes no request, and shows no ad. The hard
    // launch gate (src/lib/ads/policy.ts) still controls all of that. Adding
    // it lets Google verify the site while the account is under review —
    // without it, the review had no ownership signal at all.
    other: {
      "google-adsense-account": "ca-pub-1901058826905247",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      type: "website",
      siteName: "HerbAlly",
      title,
      description,
      url: locale === "fr" ? `${baseUrl}/fr` : baseUrl,
      locale: locale === "fr" ? "fr_FR" : "en_US",
      alternateLocale: locale === "fr" ? ["en_US"] : ["fr_FR"],
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt:
            locale === "fr"
              ? "HerbAlly — Votre guide fiable sur les plantes médicinales"
              : "HerbAlly - Your Trusted Guide to Medicinal Herbs",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/twitter-image"],
    },
  };
}

/**
 * The root layout lives under `[locale]`, so every rendered page has a locale
 * segment. `generateStaticParams` tells Next which values to prerender; the
 * proxy only ever produces `en` or `fr`, but validating here means an unknown
 * segment is a 404 rather than a silently English page.
 */
export async function generateStaticParams() {
  return [{ locale: "en" }, { locale: "fr" }];
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await rootLocale();
  if (!isLocale(locale)) {
    setRequestLocale(DEFAULT_LOCALE);
    notFound();
  }

  // Enables static rendering for next-intl: message resolution reads this
  // value instead of falling back to a request API.
  setRequestLocale(locale);

  const VercelAnalytics = process.env.VERCEL
    ? (await import("@vercel/analytics/next")).Analytics
    : null;

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} antialiased`}
    >
      <head>
        <OrganizationSchema locale={locale} />
        <link
          rel="search"
          type="application/opensearchdescription+xml"
          title="HerbAlly"
          href="/opensearch.xml"
        />
      </head>
      <body className="bg-background text-foreground">
        <LocaleProvider locale={locale}>
          <SkipToContent />
          {children}
          <DeferredToaster />
          {/* Document boundary for ad-bearing pages. Mounted for every
              document so a provider script can never ride a client-side route
              change into a health tool. Inert while the launch gate is off. */}
          <AdDocumentGuard />
        </LocaleProvider>
        <SWRegistration />
        <WebVitals />
        {/* Vercel-only: /_vercel/insights 404s on self-hosted builds and
            logs a failed request on every page view. */}
        {VercelAnalytics ? <VercelAnalytics /> : null}
      </body>
    </html>
  );
}
