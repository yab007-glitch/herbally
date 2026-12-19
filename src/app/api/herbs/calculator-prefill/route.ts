import { NextRequest, NextResponse } from "next/server";
import { getAnonClient } from "@/lib/supabase/anonymous";
import {
  canShowDoseCalculator,
  isDangerousHerb,
} from "@/lib/data/dangerous-herbs";
import { canonicalizeHerbSlug } from "@/lib/herbs/canonical-slug";
import { localizeHerb } from "@/lib/utils/localize-herb";
import { buildDosePrefillFromHerb } from "@/lib/utils/dosage-prefill";
import { rateLimitLocal, rateLimitKey } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/client-ip";

const SLUG_RE = /^[a-z0-9-]+$/i;

const CACHE_HEADERS = {
  "Cache-Control":
    "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400",
};

/**
 * GET /api/herbs/calculator-prefill?slug=<slug>&locale=<en|fr>
 *
 * Read-only ISR-backing endpoint for client-side `/calculator?herb=` prefill so
 * `/calculator` SSR HTML remains static/ISR-cacheable (`revalidate = 86400`).
 * Strictly queries sanitized `public.herbs_public` (00104-compliant).
 */
export async function GET(request: NextRequest) {
  const rl = await rateLimitLocal(
    rateLimitKey("calculator-prefill", getClientIP(request)),
    60,
    60_000
  );
  if (!rl.success) {
    return NextResponse.json(
      { status: "rate_limited" },
      {
        status: 429,
        headers: { "Retry-After": "60", "Cache-Control": "no-store" },
      }
    );
  }

  const rawSlug = request.nextUrl.searchParams.get("slug")?.trim() ?? "";
  const locale =
    request.nextUrl.searchParams.get("locale") === "fr" ? "fr" : "en";
  if (!rawSlug || rawSlug.length > 120 || !SLUG_RE.test(rawSlug)) {
    return NextResponse.json(
      { status: "not_found" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const normalizedRaw = rawSlug.toLowerCase();
  const resolvedSlug = canonicalizeHerbSlug(normalizedRaw);

  if (isDangerousHerb(normalizedRaw) || isDangerousHerb(resolvedSlug)) {
    return NextResponse.json(
      {
        status: "dangerous",
        blockedDangerousSlug: isDangerousHerb(resolvedSlug)
          ? resolvedSlug
          : normalizedRaw,
      },
      { headers: CACHE_HEADERS }
    );
  }

  const supabase = getAnonClient();
  if (!supabase) {
    return NextResponse.json(
      { status: "unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { data, error } = await supabase
    .from("herbs_public" as never)
    .select(
      "id,slug,name,name_fr,dosage_adult,dosage_forms,provenance,translations,is_published"
    )
    .eq("slug", resolvedSlug)
    .eq("is_published", true)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { status: "not_found" },
      { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } }
    );
  }

  const localized = localizeHerb(
    data as unknown as Parameters<typeof localizeHerb>[0],
    locale
  );
  const rawNameFr = (data as { name_fr?: string | null }).name_fr;
  const displayName =
    locale === "fr" &&
    localized.name === (data as { name?: string }).name &&
    typeof rawNameFr === "string" &&
    rawNameFr.trim()
      ? rawNameFr.trim()
      : localized.name;

  if (!canShowDoseCalculator(localized.slug, localized.dosage_adult)) {
    return NextResponse.json(
      {
        status: "non_dosable",
        nonDosableHerbName: displayName,
      },
      { headers: CACHE_HEADERS }
    );
  }

  return NextResponse.json(
    {
      status: "ok",
      prefill: buildDosePrefillFromHerb({ ...localized, name: displayName }),
    },
    { headers: CACHE_HEADERS }
  );
}
