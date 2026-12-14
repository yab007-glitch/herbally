import {
  OPEN_DATA_RESPONSE_HEADERS,
  buildIntegrityManifestPayload,
  serializeOpenDataJson,
} from "@/lib/open-data/builders";
import { getOpenDataSnapshot } from "@/lib/open-data/snapshot";
import { siteUrl } from "@/lib/seo/site-url";

// Snapshot caching is owned centrally by getOpenDataSnapshot() (unstable_cache, 3600s);
// avoid per-route ISR drift across sibling /open-data/*.json exports.
export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = siteUrl();
  const snapshot = await getOpenDataSnapshot();
  const payload = buildIntegrityManifestPayload(snapshot, baseUrl);

  return new Response(serializeOpenDataJson(payload), {
    headers: OPEN_DATA_RESPONSE_HEADERS,
  });
}
