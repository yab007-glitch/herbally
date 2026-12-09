import { type NextRequest, NextResponse } from "next/server";
import {
  LINKEDIN_SESSION_COOKIE,
  LINKEDIN_STATE_COOKIE,
  reviewerCookieOptions,
} from "@/lib/auth/linkedin-oidc";
import { rateLimitLocal, rateLimitKey } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/client-ip";
import { assertSameOrigin } from "@/lib/http/same-origin";

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function POST(request?: NextRequest) {
  if (request) {
    const blocked = assertSameOrigin(request);
    if (blocked) return blocked;

    const rl = await rateLimitLocal(
      rateLimitKey("linkedin-logout", getClientIP(request)),
      20,
      60_000
    );
    if (!rl.success) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429, headers: { ...NO_STORE, "Retry-After": "60" } }
      );
    }
  }

  const res = NextResponse.json(
    { ok: true },
    { status: 200, headers: NO_STORE }
  );
  res.cookies.set(LINKEDIN_SESSION_COOKIE, "", reviewerCookieOptions(0));
  res.cookies.set(LINKEDIN_STATE_COOKIE, "", reviewerCookieOptions(0));
  return res;
}
