import type { NextRequest } from "next/server";
import { z } from "zod";
import { NextResponse } from "next/server";
import { logger } from "@/lib/utils/logger";
import { rateLimitLocal, rateLimitKey } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/client-ip";

const OPENFDA_BASE = process.env.OPENFDA_BASE_URL || "https://api.fda.gov";

// Bound upstream latency so a hung OpenFDA request can't stall a serverless
// invocation indefinitely (matching the RxNorm client pattern).
const OPENFDA_TIMEOUT_MS = 8000;

/**
 * Returns true for transient network/DNS errors that are infrastructure
 * issues, not code bugs. These should be logged as warnings, not sent to
 * Sentry — they're expected when the upstream API is unreachable.
 */
function isTransientNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes("enotfound") ||
    msg.includes("econnrefused") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout") ||
    msg.includes("timeout") ||
    msg.includes("fetch failed") ||
    msg.includes("network") ||
    msg.includes("dns")
  );
}

/**
 * Strip OpenFDA Lucene query metacharacters so user input cannot break out of
 * the quoted medicinalproduct term or inject boolean/field clauses.
 */
export function sanitizeOpenFdaTerm(raw: string): string {
  return raw
    .replace(/["\\():[\]{}*?^~!+]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const PUBLIC_CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
};
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const { success } = await rateLimitLocal(
    rateLimitKey("openfda", getClientIP(request as NextRequest)),
    20,
    60_000
  );
  if (!success) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": "60", ...NO_STORE_HEADERS } }
    );
  }
  const schema = z.object({ term: z.string().min(1).max(100) });
  const { searchParams } = new URL(request.url);
  const termRaw = searchParams.get("term");
  const parsed = schema.safeParse({ term: termRaw });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Missing term parameter" },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
  const cleanTerm = sanitizeOpenFdaTerm(parsed.data.term);
  if (!cleanTerm) {
    return NextResponse.json(
      { error: "Invalid term parameter" },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const res = await fetch(
      `${OPENFDA_BASE}/drug/event.json?search=patient.drug.medicinalproduct:${encodeURIComponent(`"${cleanTerm}"`)}&limit=5`,
      {
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(OPENFDA_TIMEOUT_MS),
      }
    );

    if (!res.ok) {
      if (res.status === 404) {
        return NextResponse.json(
          { results: [] },
          { headers: PUBLIC_CACHE_HEADERS }
        );
      }
      logger.warn("openfda_api_upstream_error", { status: res.status });
      return NextResponse.json(
        { results: [], unavailable: true },
        { headers: NO_STORE_HEADERS }
      );
    }

    const data = await res.json();
    // L8 (audit 2026-06-22): don't proxy the full upstream response body
    // verbatim — OpenFDA returns meta/error/skip fields that could leak
    // internal query state or confuse the client. Surface only the results
    // array the UI consumes, coerced to an array.
    const results = Array.isArray(data?.results) ? data.results : [];
    return NextResponse.json({ results }, { headers: PUBLIC_CACHE_HEADERS });
  } catch (error) {
    // Transient network/DNS errors (ENOTFOUND, ECONNREFUSED, timeout) are
    // infrastructure issues, not code bugs — log as a warning and return
    // empty results without triggering Sentry alerts.
    if (isTransientNetworkError(error)) {
      logger.warn("openfda_api_network_error", {
        error: error instanceof Error ? error.message : String(error),
      });
    } else {
      // Unexpected errors (JSON parse, logic errors) should be captured.
      const { captureException } = await import("@sentry/nextjs");
      captureException(error);
      logger.error("openfda_api_error", {
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return NextResponse.json(
      { results: [], unavailable: true },
      { headers: NO_STORE_HEADERS }
    );
  }
}
