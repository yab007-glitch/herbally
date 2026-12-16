import {
  OPEN_DATA_HTTP_CACHE_POLICY,
  buildReviewQueueCsv,
} from "@/lib/open-data/builders";
import { getOpenDataSnapshot } from "@/lib/open-data/snapshot";
import { siteUrl } from "@/lib/seo/site-url";

// Snapshot caching is owned centrally by getOpenDataSnapshot() (unstable_cache, 3600s);
// avoid per-route ISR drift across sibling /open-data/* exports.
export const dynamic = "force-dynamic";

function parseCsvLimit(raw: string | null): number {
  if (!raw || !/^\d+$/.test(raw.trim())) {
    return 50;
  }
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed)) return 50;
  return Math.min(200, Math.max(1, parsed));
}

export async function GET(request?: Request) {
  const baseUrl = siteUrl();
  const rawLimit = request?.url
    ? new URL(request.url).searchParams.get("limit")
    : null;
  const limit = parseCsvLimit(rawLimit);

  const snapshot = await getOpenDataSnapshot();
  const csv = buildReviewQueueCsv(snapshot, baseUrl, limit);

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition":
        'inline; filename="herbally-pharmd-review-queue-top50.csv"',
      "Cache-Control": OPEN_DATA_HTTP_CACHE_POLICY.cacheControl,
      "Access-Control-Allow-Origin":
        OPEN_DATA_HTTP_CACHE_POLICY.corsAllowOrigin,
    },
  });
}
