import {
  DEFAULT_DISCOVERY_PATHS,
  DEFAULT_INDEXNOW_BASE_URL,
  buildIndexNowUrlBatches as buildBatchesUntyped,
  parseSitemapUrls as parseUrlsUntyped,
  urlPriorityTier as urlPriorityTierUntyped,
} from "../../../scripts/indexnow-core.mjs";

export { DEFAULT_DISCOVERY_PATHS, DEFAULT_INDEXNOW_BASE_URL };

export interface IndexNowBatchOptions {
  baseUrl?: string;
  extraDiscoveryUrls?: readonly string[];
  maxBatchSize?: number;
}

export function parseSitemapUrls(xml: string): string[] {
  return parseUrlsUntyped(xml);
}

export function urlPriorityTier(url: string): number {
  return urlPriorityTierUntyped(url);
}

export function buildIndexNowUrlBatches(
  sitemapUrls: readonly string[],
  opts: IndexNowBatchOptions = {}
): string[][] {
  return buildBatchesUntyped([...sitemapUrls], {
    ...opts,
    extraDiscoveryUrls: opts.extraDiscoveryUrls
      ? [...opts.extraDiscoveryUrls]
      : undefined,
  });
}
