import { NextResponse, type NextRequest } from "next/server";
import { getAnonClient } from "@/lib/supabase/anonymous";
import { logger } from "@/lib/utils/logger";
import {
  getRateLimitBackend,
  rateLimitLocal,
  rateLimitKey,
} from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/client-ip";

// The health check is consumed by uptime monitors and must never be cached:
// a stale "healthy" body would hide an outage, and a cached 503 would outlive
// the recovery. This is an explicit contract, not an accident of dynamic
// rendering.
export const dynamic = "force-dynamic";

const OLLAMA_PROBE_TTL_MS = 5 * 60_000;

type Check = {
  status: string;
  latency?: number;
  error?: string;
};

/**
 * Non-blocking cached AI-provider probe with in-flight deduplication.
 *
 * Returns the latest cached AI probe immediately (defaulting to healthy before
 * the first probe settles) so `/api/health` never blocks Docker HEALTHCHECK
 * (5s timeout) or uptime probes on external Ollama Cloud latency.
 */
let aiProbeCache: { result: Check; expiresAt: number } | null = null;
let aiProbeInFlight: Promise<Check> | null = null;

function refreshAiProbeInBackground(): void {
  if (aiProbeInFlight) return;

  const ollamaKey = process.env.OLLAMA_CLOUD_API_KEY?.trim();
  const ollamaBaseUrl = (
    process.env.OLLAMA_CLOUD_URL || "https://ollama.com/v1"
  ).trim();

  if (!ollamaKey) {
    aiProbeCache = {
      result: { status: "unconfigured", error: "API key not set" },
      expiresAt: Date.now() + OLLAMA_PROBE_TTL_MS,
    };
    return;
  }

  aiProbeInFlight = (async (): Promise<Check> => {
    let result: Check;
    try {
      const aiStart = Date.now();
      const aiResponse = await fetch(`${ollamaBaseUrl}/models`, {
        headers: { Authorization: `Bearer ${ollamaKey}` },
        signal: AbortSignal.timeout(3000),
        cache: "no-store",
      });
      const aiLatency = Date.now() - aiStart;

      result = aiResponse.ok
        ? { status: "healthy", latency: aiLatency }
        : {
            status: "degraded",
            latency: aiLatency,
            error: `API returned ${aiResponse.status}`,
          };
    } catch {
      result = { status: "degraded", error: "Connection failed" };
    }
    aiProbeCache = { result, expiresAt: Date.now() + OLLAMA_PROBE_TTL_MS };
    return result;
  })().finally(() => {
    aiProbeInFlight = null;
  });
}

function getAiProbeStatusNonBlocking(): Check {
  const now = Date.now();
  if (!aiProbeCache || aiProbeCache.expiresAt <= now) {
    // Extend stale entry while background refresh runs so concurrent calls don't stampede
    if (!aiProbeCache) {
      aiProbeCache = {
        result: { status: "healthy" },
        expiresAt: now + OLLAMA_PROBE_TTL_MS,
      };
    }
    refreshAiProbeInBackground();
  }
  return aiProbeCache.result;
}

function isLocalLoopbackHealthcheck(request: NextRequest): boolean {
  const host = (request.headers.get("host") ?? "").toLowerCase();
  const hasProxyHeader =
    Boolean(request.headers.get("cf-connecting-ip")) ||
    Boolean(request.headers.get("x-forwarded-for")) ||
    Boolean(request.headers.get("x-real-ip"));
  if (hasProxyHeader) return false;
  return (
    host === "127.0.0.1" ||
    host.startsWith("127.0.0.1:") ||
    host === "localhost" ||
    host.startsWith("localhost:") ||
    host === "[::1]" ||
    host.startsWith("[::1]:")
  );
}

export async function GET(request: NextRequest) {
  // Rate limit external health probes while exempting Docker's local loopback
  // HEALTHCHECK (127.0.0.1:3000/api/health) so external traffic cannot share
  // the `"unknown"` bucket and self-DoS container health status.
  if (!isLocalLoopbackHealthcheck(request)) {
    const { success } = await rateLimitLocal(
      rateLimitKey("health", getClientIP(request)),
      30,
      60_000
    );
    if (!success) {
      return NextResponse.json(
        { error: "Too many requests" },
        {
          status: 429,
          headers: { "Retry-After": "60", "Cache-Control": "no-store" },
        }
      );
    }
  }
  const checks: Record<string, Check> = {};

  // Check database connection via cookie-free anon client
  try {
    const supabase = getAnonClient();
    if (!supabase) {
      checks.database = {
        status: "unhealthy",
        error: "Supabase client unavailable",
      };
    } else {
      const dbStart = Date.now();
      const query = supabase.from("herbs").select("id").limit(1);
      const { error } =
        typeof (query as { abortSignal?: unknown }).abortSignal === "function"
          ? await (
              query as unknown as {
                abortSignal: (
                  signal: AbortSignal
                ) => Promise<{ error: unknown }>;
              }
            ).abortSignal(AbortSignal.timeout(3000))
          : await query;
      const dbLatency = Date.now() - dbStart;

      if (error) {
        checks.database = {
          status: "unhealthy",
          error: "Database query failed",
        };
      } else {
        checks.database = { status: "healthy", latency: dbLatency };
      }
    }
  } catch {
    checks.database = {
      status: "unhealthy",
      error: "Database connection failed",
    };
  }

  // Core environment variables gate the endpoint: without Supabase the site
  // cannot render DB-backed pages at all. The AI key is reported through
  // `checks.ai` instead — an unconfigured AI feature is not site downtime.
  const hasCoreEnv =
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  checks.environment = {
    status: hasCoreEnv ? "healthy" : "unhealthy",
    error: hasCoreEnv ? undefined : "Required variables are not set",
  };

  // Non-blocking informational check — never stalls `/api/health` latency
  checks.ai = getAiProbeStatusNonBlocking();

  // Check Stripe configuration
  checks.stripe = {
    status: process.env.STRIPE_SECRET_KEY ? "healthy" : "unconfigured",
  };

  // Check rate limiting backend (generic status only)
  const rateLimitBackend = getRateLimitBackend();
  const rateLimitConfigured =
    rateLimitBackend === "upstash"
      ? !!(
          process.env.UPSTASH_REDIS_REST_URL &&
          process.env.UPSTASH_REDIS_REST_TOKEN
        )
      : true;

  checks.rateLimit = {
    status: rateLimitConfigured ? "healthy" : "degraded",
    error: rateLimitConfigured ? undefined : "Backend not fully configured",
  };

  // Overall status
  const anyUnhealthy = Object.values(checks).some(
    (c) => c.status === "unhealthy"
  );

  const status = anyUnhealthy ? "unhealthy" : "healthy";

  if (status === "unhealthy") {
    logger.error("health_check_unhealthy", { checks });
  }

  // Public response: expose ONLY aggregate status + version. The detailed
  // `checks` (per-service latency, env presence, AI/Stripe config state) are
  // recon gold for an attacker and must not be exposed publicly. They are
  // logged server-side for operators instead.
  return NextResponse.json(
    {
      status,
      version: process.env.npm_package_version || "0.1.0",
      timestamp: new Date().toISOString(),
    },
    {
      status: status === "unhealthy" ? 503 : 200,
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}
