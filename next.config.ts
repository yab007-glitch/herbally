import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import withBundleAnalyzer from "@next/bundle-analyzer";
import createNextIntlPlugin from "next-intl/plugin";
import herbMergeRedirects from "./data/herb-merge-redirects.json";
import herbSlugRenames from "./data/herb-slug-renames.json";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  // Standalone output is for Docker/self-host only (`node
  // .next/standalone/server.js`). On Vercel it must be OFF: Vercel's build
  // hook expects the default trace layout (.next/*.nft.json), and Next 16.3
  // changed the standalone trace layout, breaking Vercel's onBuildComplete
  // with ENOENT on .next/next-server.js.nft.json. Vercel sets VERCEL=1.
  ...(process.env.VERCEL
    ? {}
    : {
        output: "standalone" as const,
        // Trace from the project dir so `node .next/standalone/server.js` is
        // at a flat, consistent path (matches Dockerfile + Playwright
        // webServer).
        outputFileTracingRoot: process.cwd(),
      }),
  // Don't advertise the runtime/framework in response headers.
  poweredByHeader: false,
  // Build-time static generation is DB-backed (symptom hubs, herb pages,
  // sitemap). Next's default per-page cap is 60s; when Supabase answers slowly
  // a single symptom hub can exceed it, the page is retried, and the whole
  // deploy dies with BUILD_UTILS_SPAWN_1 ("npm run build" exited with 1) —
  // observed 2026-11-02 on commit 75eaee54, where /fr/symptoms/* took >60s and
  // the sitemap exhausted its 40s DB budget. Give each page room to finish
  // instead of failing the deployment; a genuinely broken query still fails,
  // just later. Vercel's build ceiling (45 min) is the outer bound.
  staticPageGenerationTimeout: 180,
  // Cap Next.js in-memory ISR/fetch cache at 32 MB RAM; larger entries persist on the disk cache volume.
  cacheMaxMemorySize: 32 * 1024 * 1024,
  experimental: {
    // Keep external cacheable CSS: live Mobile Lighthouse showed `inlineCss: true`
    // duplicated 205 KB CSS in HTML + __next_f (82 KB -> 552 KB raw HTML),
    // degrading Mobile Perf from 97 (1.1s LCP) to 80 (4.5s LCP).
    optimizePackageImports: ["lucide-react", "react-markdown"],
    // The root layout lives under app/[locale], so unmatched top-level URLs
    // had no layout to render a 404 from. This flag enables
    // src/app/global-not-found.tsx, which Next serves for exactly that case.
    globalNotFound: true,
    serverActions: {
      // Exact origins only. The Quick Tunnel era allowed
      // "*.trycloudflare.com"; anyone can mint a free hostname there, so the
      // wildcard widened the server-action CSRF boundary for no production
      // benefit — the named tunnel always presents herbally.app.
      allowedOrigins: ["herbally.app", "www.herbally.app"],
    },
  },
  images: {
    // Constrain formats/qualities while keeping Next's standard responsive device
    // widths. Trimming 750/828/1200/2048 rejected cached pages and external
    // crawlers with HTTP 400 on /_next/image. Self-hosted Sharp caches resized
    // outputs locally at no per-transform billing fee.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [96, 128, 256, 384],
    qualities: [75],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      // Botanical photographs come from Wikimedia Commons and iNaturalist;
      // every one carries its author and licence in provenance.image and is
      // credited under the figure.
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
      },
      {
        protocol: "https",
        hostname: "*.wikimedia.org",
      },
      {
        protocol: "https",
        hostname: "inaturalist-open-data.s3.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "*.inaturalist.org",
      },
      // Institutional botanical archives (GBIF CC0 / CC BY / CC BY-SA specimens & Pl@ntNet field photos)
      {
        protocol: "https",
        hostname: "collections.nmnh.si.edu",
      },
      {
        protocol: "https",
        hostname: "d2jcv3kl45hlgi.cloudfront.net",
      },
      {
        protocol: "https",
        hostname: "medialib.naturalis.nl",
      },
      {
        protocol: "https",
        hostname: "images.mobot.org",
      },
      {
        protocol: "https",
        hostname: "bs.plantnet.org",
      },
    ],
  },
  compress: true,
  trailingSlash: false,
  // L15 (audit 2026-06-22): the proxy (middleware) matcher excludes static
  // asset extensions, so those responses never received HSTS/X-Frame-Options
  // and could be framed/fetched without the same protections. Apply the same
  // baseline security headers to static assets here at the config level so the
  // protection is uniform regardless of the proxy matcher.
  //
  // Content-Security-Policy is deliberately NOT set here. Two policies on one
  // response are enforced as an intersection, so a config-level policy would
  // silently veto any directive the proxy widens for an ad-eligible document
  // (see src/lib/ads/csp.ts) — ads would fail to load even with the gate on,
  // while every sensitive page still looked correctly locked down. The proxy
  // is the only layer that can decide per request, so it owns the document
  // CSP outright; it covers every document route (its matcher only skips
  // non-document asset paths). CSP is not enforced on non-document responses,
  // so nothing is lost for statics.
  //
  // NOTE (embed framing): X-Frame-Options and CSP frame-ancestors are
  // likewise owned exclusively by src/proxy.ts, which must exempt /embed/*
  // (partner iframes). Config-level headers merge over middleware deletions,
  // so allowlisting there is the only way to un-frame a route.
  async headers() {
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value:
          "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
      },
      {
        key: "Cross-Origin-Opener-Policy",
        value: "same-origin-allow-popups",
      },
      ...(process.env.NODE_ENV === "production"
        ? [
            {
              key: "Strict-Transport-Security",
              value: "max-age=63072000; includeSubDomains; preload",
            },
          ]
        : []),
    ];
    const staticIsolatedHeaders = [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
      {
        key: "Content-Security-Policy",
        value:
          "default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      },
    ];
    return [
      {
        source: "/offline.html",
        headers: [...securityHeaders, ...staticIsolatedHeaders],
      },
      {
        source: "/icon.svg",
        headers: [...securityHeaders, ...staticIsolatedHeaders],
      },
      {
        source: "/google-site-verification.html",
        headers: [...securityHeaders, ...staticIsolatedHeaders],
      },
      {
        // Allow edge/shared caches to serve the generated XML sitemap while keeping
        // updates fresh within an hour.
        source: "/sitemap.xml",
        headers: [
          {
            key: "Cache-Control",
            value:
              "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
          },
          ...securityHeaders,
        ],
      },
      {
        // Embeddable third-party Web Component loader (/embed.js) must be
        // readable across origins and cached cleanly at the edge.
        source: "/embed.js",
        headers: [
          {
            key: "Cross-Origin-Resource-Policy",
            value: "cross-origin",
          },
          {
            key: "Cache-Control",
            value:
              "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
          },
          ...securityHeaders,
        ],
      },
      {
        // Machine-readable discovery and policy files benefit from edge caching.
        source: "/:file(llms\\.txt|llms-full\\.txt|ads\\.txt|opensearch\\.xml)",
        headers: [
          {
            key: "Cache-Control",
            value:
              "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
          },
          ...securityHeaders,
        ],
      },
      {
        source: "/.well-known/security.txt",
        headers: [
          {
            key: "Cache-Control",
            value:
              "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
          },
          ...securityHeaders,
        ],
      },
      {
        // Apply to ALL routes (including static assets). The proxy matcher
        // excludes statics, so next.config headers is the uniform layer.
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  // Preserve deep links from the old home-page chat IA. `/?herb=ginger` and
  // `/?medications=warfarin` style URLs must continue to reach the chat.
  // Bare `/` falls through to the new marketing landing page.
  async redirects() {
    return [
      {
        source: "/",
        has: [{ type: "query", key: "herb" }],
        destination: "/herbalist",
        statusCode: 301,
      },
      {
        source: "/",
        has: [{ type: "query", key: "medications" }],
        destination: "/herbalist",
        statusCode: 301,
      },
      {
        source: "/herbs/ginkgo",
        destination: "/herbs/ginkgo-biloba",
        statusCode: 301,
      },
      {
        source: "/:locale(en|fr)/herbs/ginkgo",
        destination: "/:locale/herbs/ginkgo-biloba",
        statusCode: 301,
      },
      // The interaction hub has lived at /herb-drug-interactions since launch,
      // but "interactions" is the shorter, more guessable URL — people and
      // crawlers try it, and it 404'd. Same for the pair pattern written with
      // the hub as its prefix.
      {
        source: "/interactions",
        destination: "/herb-drug-interactions",
        statusCode: 301,
      },
      {
        source: "/:locale(en|fr)/interactions",
        destination: "/:locale/herb-drug-interactions",
        statusCode: 301,
      },
      {
        source: "/herb-drug-interactions/:herb/:drug",
        destination: "/interactions/:herb/:drug",
        statusCode: 301,
      },
      {
        source: "/:locale(en|fr)/herb-drug-interactions/:herb/:drug",
        destination: "/:locale/interactions/:herb/:drug",
        statusCode: 301,
      },
      // Search Console reported /pharmacist as a 404: it was a real URL people
      // followed, and the herbalist page is what it meant.
      { source: "/pharmacist", destination: "/herbalist", permanent: true },
      {
        source: "/:locale(en|fr)/pharmacist",
        destination: "/:locale/herbalist",
        permanent: true,
      },
      // Guessable URLs that 404'd in the live audit. Each one has an obvious
      // equivalent: /signup is the same form as /register, and /account and
      // /saved are the two names people try for the profile and garden.
      { source: "/signup", destination: "/register", permanent: true },
      {
        source: "/:locale(en|fr)/signup",
        destination: "/:locale/register",
        permanent: true,
      },
      { source: "/account", destination: "/profile", permanent: true },
      {
        source: "/:locale(en|fr)/account",
        destination: "/:locale/profile",
        permanent: true,
      },
      { source: "/saved", destination: "/garden", permanent: true },
      {
        source: "/:locale(en|fr)/saved",
        destination: "/:locale/garden",
        permanent: true,
      },
      { source: "/search", destination: "/herbs", permanent: true },
      {
        source: "/:locale(en|fr)/search",
        destination: "/:locale/herbs",
        permanent: true,
      },
      { source: "/herbs/categories", destination: "/herbs", permanent: true },
      {
        source: "/:locale(en|fr)/herbs/categories",
        destination: "/:locale/herbs",
        permanent: true,
      },
      // Common-name redirects for toxic/monographed plants so guessable links resolve (301) instead of 404.
      ...[
        ["oleander", "nerium-oleander"],
        ["foxglove", "digitalis-purpurea-herb"],
        ["belladonna", "atropa-belladonna-herb"],
        ["deadly-nightshade", "atropa-belladonna-herb"],
        ["hemlock", "conium-maculatum-herb"],
        ["poison-hemlock", "conium-maculatum-herb"],
        ["mandrake", "mandragora-officinarum-herb"],
        ["aconite", "monkshood"],
        ["buchu", "barosma-betulina"],
        ["stone-root", "collinsonia-canadensis-herb"],
        ["wintergreen", "gaulteria-wintergreen"],
        ["rue", "rue-herb"],
        ["mugwort", "mugwort-european"],
        ["chaparral", "gobernadora"],
        ["licorice", "licorice-root"],
        ["yohimbe", "corynanthe-yohimbe"],
        ["ephedra", "ephedra-sinica"],
        ["chasteberry", "vitex"],
        ["white-willow-bark", "white-willow"],
        ["barberry", "berberis-vulgaris"],
        ["motherwort", "motherwort-european"],
        ["guggul", "commiphora-mukul"],
        ["stinging-nettle", "nettle"],
        ["greater-celandine", "chelidonium-majus"],
        ["blue-cohosh", "blue-cohosh-root"],
        ["lobelia", "lobelia-inflata"],
        ["bitter-melon", "bitter-melon-metabolic"],
        ["evening-primrose-oil", "evening-primrose"],
        ["cascara-sagrada", "frangula-purshiana"],
        ["pokeweed", "pokeroot"],
        ["digitalis", "digitalis-purpurea-herb"],
        ["senna", "senna-leaf"],
        ["aloe", "aloe-vera"],
        ["camphor", "cinnamomum-camphora"],
        ["wild-cherry-bark", "prunus-serotina"],
        ["rhubarb-root", "rheum-officinale"],
        ["black-currant", "ribes-nigrum"],
        ["agrimony", "agrimonia-eupatoria-herb"],
        ["arjuna", "arjuna-bark"],
        ["goji-berry", "wolfberry"],
        ["boldo", "boldo-leaf"],
        ["acai-berry", "acai-berry-antioxidant"],
        ["blessed-thistle", "asteraceae-blessed-thistle"],
        ["cramp-bark", "viburnum-opulus-herb"],
        ["damiana", "turnera-aphrodisiaca"],
        ["gentian", "yellow-gentian-root"],
        ["eyebright", "euphrasia-officinalis"],
        ["elecampane", "elecampane-root"],
        ["alfalfa", "medicago-sativa"],
        ["anise", "anise-green"],
        ["cumin", "cuminum-cyminum"],
        ["celery-seed", "apium-graveolens"],
        ["chickweed", "stellaria-media"],
        ["horsetail", "horsetail-equisetum"],
        ["juniper-berry", "juniper-communis"],
        ["angelica", "angelica-root"],
        ["bergamot", "bergamot-orange"],
        ["hibiscus", "hibiscus-sabdariffa"],
        ["guarana", "guarana-seed"],
        ["yellow-dock", "yellow-dock-root"],
        ["panax-ginseng", "ginseng"],
        ["pomegranate", "pomegranate-peel"],
        ["reishi-mushroom", "reishi"],
        ["pennyroyal", "lamiaceae-pennyroyal"],
        ["ma-huang", "ephedra-sinica"],
        ["gaultheria-wintergreen", "gaulteria-wintergreen"],
        ["bladderwrack", "kelp"],
        ["fucus", "kelp"],
        ["beetroot", "beta-vulgaris"],
        ["acerola", "malpighia-emarginata"],
        ["acai", "acai-berry-antioxidant"],
        ["goji", "wolfberry"],
        ["cajeput", "melaleuca-cajuputi"],
        ["quassia", "quassia-wood"],
        ["benzoin", "benzoin-resin"],
        ["centaury", "centaurium-minus-herb"],
        ["pine-bark", "pinus-radiata"],
        ["black-tea", "thea-sinensis"],
        ["ash-leaf", "fraxinus-excelsior-herb"],
        ["english-walnut", "juglans-regia-herb"],
        ["carrot-seed", "daucus-carota-herb"],
        ["baobab", "senegalese-baobab"],
        ["cascara", "frangula-purshiana"],
        ["horehound", "white-horehound-root"],
        ["hyssop", "hyssop-herb"],
        ["lemon-verbena", "aloysia-citriodora"],
        ["rhubarb", "rheum-officinale"],
        ["savory", "summer-savory"],
        ["noni", "noni-tahitian"],
        ["mistletoe", "european-mistletoe"],
        ["linden", "tilia-cordata-herb"],
        ["linden-flower", "tilia-cordata-herb"],
        ["english-ivy", "hedera-helix"],
        ["ivy-leaf", "hedera-helix"],
        ["heartsease", "viola-tricolor-herb"],
        ["wild-pansy", "viola-tricolor-herb"],
        ["sweet-clover", "melilot"],
        ["birch-leaf", "betula-pubescens"],
        ["black-mustard", "brassica-nigra-herb"],
        ["frangula", "rhamnus-frangula"],
        ["buckthorn-bark", "rhamnus-frangula"],
        ["white-kidney-bean", "phaseolus-vulgaris"],
        ["caraway", "carum-carvi-herb"],
        ["ribwort-plantain", "plantago-lanceolata"],
        ["fireweed", "epilobium-angustifolium"],
        ["mouse-ear-hawkweed", "hieracium-pilosella"],
        ["bogbean", "menyanthes-trifoliata"],
        ["fumitory", "fumitory-herb"],
        ["star-anise", "illicium-verum"],
        ["jasmine", "jasminum-officinale"],
        ["jimsonweed", "datura-stramonium"],
        ["autumn-crocus", "colchicum-autumnale-herb"],
        ["lily-of-the-valley", "convallaria-majalis-herb"],
        ["castor-bean", "ricinus-communis"],
        ["nux-vomica", "strychnos-nux-vomica"],
        ["bloodroot", "sanguinaria-canadensis-herb"],
        ["mayapple", "podophyllum-peltatum-herb"],
        ["yew", "taxus-baccata"],
        ["european-yew", "taxus-baccata"],
        ["opium-poppy", "papaver-somniferum"],
        ["rosary-pea", "abrus-precatorius"],
        ["thunder-god-vine", "tripterygium-wilfordii"],
        ["soursop", "annona-muricata"],
        ["graviola", "annona-muricata"],
      ].flatMap(([alias, target]) => [
        {
          source: `/herbs/${alias}`,
          destination: `/herbs/${target}`,
          permanent: true,
        },
        {
          source: `/:locale(en|fr)/herbs/${alias}`,
          destination: `/:locale/herbs/${target}`,
          permanent: true,
        },
      ]),
      // Merged duplicate herbs. Each pair was reviewed (same species, same part
      // or preparation) and the duplicate was unpublished rather than deleted,
      // so the old URL still resolves through a permanent redirect instead of
      // 404ing on a page that has real historical traffic.
      // Corrected species names: the old slug was a misspelling of the accepted
      // name, so the URL moved once the name was fixed. Same permanent-redirect
      // treatment as the merges — the old URL has traffic and should not 404.
      ...(herbSlugRenames.activation === "active"
        ? herbSlugRenames.renames.flatMap(({ from, to }) => [
            { source: from, destination: to, permanent: true },
            { source: `/fr${from}`, destination: `/fr${to}`, permanent: true },
          ])
        : []),
      // Compare pages whose pair contains a merged duplicate. The herb URL
      // itself already 308s to the surviving page, but /compare/<a>/vs/<b>
      // had no redirect and answered 404 — two of them are still in Google's
      // index (Search Console, 2026-11-15). Send the reader to the herb they
      // were comparing rather than to a 404.
      {
        source: "/compare/boneset/vs/samento-amazonian",
        destination: "/herbs/boneset",
        permanent: true,
      },
      {
        source: "/fr/compare/boneset/vs/samento-amazonian",
        destination: "/fr/herbs/boneset",
        permanent: true,
      },
      {
        source: "/compare/ahcc-source/vs/agaricus-blazei",
        destination: "/herbs/agaricus-blazei",
        permanent: true,
      },
      {
        source: "/fr/compare/ahcc-source/vs/agaricus-blazei",
        destination: "/fr/herbs/agaricus-blazei",
        permanent: true,
      },
      ...herbMergeRedirects.flatMap(({ from, to }) => [
        { source: from, destination: to, permanent: true },
        {
          source: `/fr${from}`,
          destination: `/fr${to}`,
          permanent: true,
        },
      ]),
    ];
  },
};

export default bundleAnalyzer(
  withSentryConfig(withNextIntl(nextConfig), {
    org: process.env.SENTRY_ORG || "",
    project: process.env.SENTRY_PROJECT || "",
    authToken: process.env.SENTRY_AUTH_TOKEN,
    // Create a proxy API route to bypass ad-blockers
    tunnelRoute: "/monitoring",
    // Suppress non-CI output
    silent: !process.env.CI,
  })
);
