import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { createHash, timingSafeEqual } from "crypto";
import { z } from "zod";
import { rateLimit, rateLimitKey } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/client-ip";
import { logger } from "@/lib/utils/logger";
import { readJsonBodyWithLimit } from "@/lib/http/read-json-body";

/**
 * On-demand revalidation of herb detail pages after a data-only correction.
 *
 * The herb row is held in `unstable_cache` for 72 h under the tags
 * `herb-<slug>` and `herb-meta-<slug>`, and that Data Cache outlives a deploy.
 * A fix written straight to the database therefore stays invisible on any page
 * whose entry is still warm. Bulk corrections (e.g. removing French label text
 * from the English cautions field) call this endpoint with the affected slugs.
 *
 * Secured by REVALIDATE_SECRET, rate-limited, and capped at 200 slugs per call
 * so one request cannot be used to invalidate the whole catalogue.
 */
const SAFE_SLUG_RE = /^[a-z0-9-]+$/;

const Body = z.object({
  slugs: z
    .array(z.string().min(1).max(200).regex(SAFE_SLUG_RE))
    .min(1)
    .max(200),
  secret: z.string(),
});

const NO_STORE_HEADERS = { "Cache-Control": "private, no-store" };

function jsonNoStore(body: unknown, init?: ResponseInit) {
  return NextResponse.json(body, {
    ...init,
    headers: { ...NO_STORE_HEADERS, ...(init?.headers ?? {}) },
  });
}

export async function POST(request: NextRequest) {
  const { success } = await rateLimit(
    rateLimitKey("revalidate-herb", getClientIP(request)),
    5,
    60_000
  );
  if (!success) {
    return jsonNoStore(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) {
    logger.error("revalidate_secret_not_configured");
    return jsonNoStore(
      { error: "Revalidation is not configured" },
      { status: 503 }
    );
  }

  const bodyResult = await readJsonBodyWithLimit(request, 32 * 1024);
  if (!bodyResult.ok) {
    return jsonNoStore(
      {
        error:
          bodyResult.reason === "too_large"
            ? "Request body too large"
            : "Invalid request body",
      },
      { status: bodyResult.reason === "too_large" ? 413 : 400 }
    );
  }
  const raw = bodyResult.data;

  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return jsonNoStore({ error: "Unauthorized" }, { status: 401 });
  }
  // Constant-time comparison over fixed-length SHA-256 digests prevents secret length leakage.
  const a = createHash("sha256").update(parsed.data.secret).digest();
  const b = createHash("sha256").update(secret).digest();
  if (!timingSafeEqual(a, b)) {
    return jsonNoStore({ error: "Unauthorized" }, { status: 401 });
  }

  const slugs = [...new Set(parsed.data.slugs)];
  for (const slug of slugs) {
    // Next 16: `{ expire: 0 }` forces immediate invalidation so the very next
    // request refills from Postgres instead of serving stale SWR to the CDN.
    revalidateTag(`herb-${slug}`, { expire: 0 });
    revalidateTag(`herb-meta-${slug}`, { expire: 0 });
    // generateMetadata reads the herb row from the page bundle, and the bundle
    // also carries the FAQ, monograph and regulator rows. Purging the per-slug
    // bundle tag is what makes a data-only correction land in all of them
    // (entries written before the per-slug tag existed still expire on TTL).
    revalidateTag(`herb-page-bundle-${slug}`, { expire: 0 });
    revalidateTag(`herb-faqs-${slug}`, { expire: 0 });
    // The regulator, sources, monograph, pubmed, and related caches wrap the
    // bundle under separate per-slug tags and outlive bundle purges unless
    // invalidated alongside it.
    revalidateTag(`herb-regulatory-evidence-${slug}`, { expire: 0 });
    revalidateTag(`sources-${slug}`, { expire: 0 });
    revalidateTag(`monograph-${slug}`, { expire: 0 });
    revalidateTag(`pubmed-sheet-${slug}`, { expire: 0 });
    revalidateTag(`related-herbs-${slug}`, { expire: 0 });
    // The Full Route Cache (the prerendered HTML) is keyed by path, not tag,
    // and proxy.ts rewrites unprefixed English URLs onto `/en/...`.
    revalidatePath(`/herbs/${slug}`);
    revalidatePath(`/en/herbs/${slug}`);
    revalidatePath(`/fr/herbs/${slug}`);
    revalidatePath(`/interactions/${slug}`);
    revalidatePath(`/en/interactions/${slug}`);
    revalidatePath(`/fr/interactions/${slug}`);
  }

  // Localized cross-herb hubs and comparison pages also surface herb metadata.
  for (const prefix of ["", "/en", "/fr"]) {
    revalidatePath(`${prefix}/herbs`);
    revalidatePath(`${prefix}/compare`, "layout");
    revalidatePath(`${prefix}/symptoms`, "layout");
  }

  // The sitemap is a separately cached route (`revalidate = 3600`). Any
  // correction that changes which herbs or pages are listable must refresh it
  // too, or a degraded copy keeps being served for up to an hour.
  revalidatePath("/sitemap.xml");

  return jsonNoStore({ ok: true, revalidated: slugs.length });
}
