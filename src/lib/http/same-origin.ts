import { NextResponse } from "next/server";

const NO_STORE_HEADERS = { "Cache-Control": "private, no-store" } as const;

function resolveAllowedOrigins(request: Request): Set<string> {
  const allowed = new Set<string>([
    "https://herbally.app",
    "https://www.herbally.app",
  ]);
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    try {
      allowed.add(new URL(configured).origin);
    } catch {
      // Ignore malformed env var
    }
  }
  if (request.url) {
    try {
      allowed.add(new URL(request.url).origin);
    } catch {
      // Ignore synthetic request URLs in unit tests
    }
  }
  return allowed;
}

/**
 * Enforce browser same-origin policy on state-changing API routes.
 *
 * Allows non-browser / server-to-server callers that omit both `Origin` and
 * `Sec-Fetch-Site`, while blocking cross-site browser requests (`Sec-Fetch-Site:
 * cross-site` or mismatched `Origin` header).
 */
export function assertSameOrigin(request: Request): NextResponse | null {
  const secFetchSite = request.headers?.get?.("sec-fetch-site")?.toLowerCase();
  if (secFetchSite === "cross-site") {
    return NextResponse.json(
      { error: "Cross-origin requests are not allowed" },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const origin = request.headers?.get?.("origin")?.trim();
  if (!origin) return null;

  let originNormalized: string;
  try {
    originNormalized = new URL(origin).origin;
  } catch {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const allowed = resolveAllowedOrigins(request);
  if (allowed.has(originNormalized)) return null;

  if (process.env.NODE_ENV !== "production") {
    const hostname = new URL(originNormalized).hostname;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return null;
    }
  }

  return NextResponse.json(
    { error: "Cross-origin requests are not allowed" },
    { status: 403, headers: NO_STORE_HEADERS }
  );
}
