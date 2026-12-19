import {
  OPEN_DATA_HTTP_CACHE_POLICY,
  buildCroissantPayload,
  serializeOpenDataJson,
} from "@/lib/open-data/builders";
import { getOpenDataSnapshot } from "@/lib/open-data/snapshot";
import { siteUrl } from "@/lib/seo/site-url";

// Snapshot caching is owned centrally by getOpenDataSnapshot() (unstable_cache, 3600s);
// avoid per-route ISR drift across sibling /open-data/* exports.
export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = siteUrl();
  const snapshot = await getOpenDataSnapshot();
  const payload = buildCroissantPayload(snapshot, baseUrl);

  return new Response(serializeOpenDataJson(payload), {
    status: 200,
    headers: {
      "Content-Type": "application/ld+json; charset=utf-8",
      "Cache-Control": OPEN_DATA_HTTP_CACHE_POLICY.cacheControl,
      "Access-Control-Allow-Origin":
        OPEN_DATA_HTTP_CACHE_POLICY.corsAllowOrigin,
    },
  });
}
