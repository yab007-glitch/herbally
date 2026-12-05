export const DEFAULT_INDEXNOW_BASE_URL = "https://herbally.app";

export const DEFAULT_DISCOVERY_PATHS = [
  "/llms.txt",
  "/llms-full.txt",
  "/rss.xml",
  "/rss-fr.xml",
  "/open-data/catalog.json",
];

/**
 * Extract unique URLs from XML sitemap `<loc>` elements.
 */
export function parseSitemapUrls(xml) {
  const seen = new Set();
  const urls = [];
  for (const match of xml.matchAll(/<loc>([^<\s]+)<\/loc>/g)) {
    const raw = match[1].replace(/&amp;/g, "&").trim();
    if (raw && !seen.has(raw)) {
      seen.add(raw);
      urls.push(raw);
    }
  }
  return urls;
}

function stripLocalePath(pathname) {
  if (pathname === "/fr") return "/";
  if (pathname.startsWith("/fr/")) return pathname.slice(3);
  return pathname;
}

/**
 * Lower number = submitted earlier in IndexNow batches.
 * Priority: hubs/tools -> guides -> symptoms -> comparisons -> approved interactions/meds -> herbs -> discovery files.
 */
export function urlPriorityTier(url) {
  let pathname = "/";
  try {
    pathname = new URL(url).pathname;
  } catch {
    return 99;
  }
  const normalized = stripLocalePath(pathname);
  if (normalized === "/") return 0;
  if (normalized.startsWith("/guides/")) return 2;
  if (normalized.startsWith("/symptoms/")) return 3;
  if (normalized.startsWith("/compare/")) return 4;
  if (
    normalized.startsWith("/interactions/") ||
    normalized.startsWith("/medications/")
  ) {
    return 5;
  }
  if (normalized.startsWith("/herbs/")) return 6;
  if (
    normalized === "/llms.txt" ||
    normalized === "/llms-full.txt" ||
    normalized === "/rss.xml" ||
    normalized === "/rss-fr.xml" ||
    normalized.startsWith("/open-data/")
  ) {
    return 7;
  }
  return 1;
}

/**
 * Prioritize, deduplicate, filter to canonical host, and batch URLs for IndexNow.
 * Only `/interactions/*` and `/medications/*` URLs already present in `sitemapUrls`
 * are retained (unreviewed `legacy_unreviewed` detail pages are never invented).
 */
export function buildIndexNowUrlBatches(sitemapUrls, opts = {}) {
  const baseUrl = (opts.baseUrl ?? DEFAULT_INDEXNOW_BASE_URL).replace(
    /\/$/,
    ""
  );
  const expectedHost = new URL(baseUrl).host;
  const maxBatchSize = opts.maxBatchSize ?? 5000;
  const extraDiscoveryUrls =
    opts.extraDiscoveryUrls ??
    DEFAULT_DISCOVERY_PATHS.map((p) => `${baseUrl}${p}`);

  const combined = [...sitemapUrls, ...extraDiscoveryUrls];
  const seen = new Set();
  const valid = [];

  for (const raw of combined) {
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      continue;
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") continue;
    if (parsed.host !== expectedHost) continue;
    const clean = parsed.toString();
    if (!seen.has(clean)) {
      seen.add(clean);
      valid.push(clean);
    }
  }

  valid.sort((a, b) => urlPriorityTier(a) - urlPriorityTier(b));

  const batches = [];
  for (let i = 0; i < valid.length; i += maxBatchSize) {
    batches.push(valid.slice(i, i + maxBatchSize));
  }
  return batches;
}
