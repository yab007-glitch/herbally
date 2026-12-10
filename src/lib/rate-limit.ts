/**
 * Rate limiting with configurable backend.
 *
 * Backends:
 * - memory: Default, works locally and on single-container deployments (per-instance, 0 Redis commands)
 * - upstash: Multi-instance distributed limiter, requires UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
 *
 * Use `rateLimitLocal()` for telemetry, read-only, and low-risk endpoints (always in-memory, 0 Upstash commands).
 * Use `rateLimit()` for abuse-sensitive or cost-bearing endpoints (distributed when RATE_LIMIT_BACKEND=upstash).
 */

import { createHmac } from "crypto";
import { logger } from "@/lib/utils/logger";

export type RateLimitResult = {
  success: boolean;
  remaining: number;
  resetAt?: number;
};

export type UpstashCircuitState = {
  open: boolean;
  reason: "quota" | "error" | null;
  openUntil: number;
  consecutiveErrors: number;
};

const DEFAULT_UPSTASH_TIMEOUT_MS = 2500;
const MAX_MEMORY_KEYS = 10_000;
const MAX_BLOCKED_CACHE_KEYS = 10_000;
const QUOTA_BREAKER_MS = 15 * 60_000; // 15 minutes
const ERROR_BREAKER_MS = 60_000; // 60 seconds
const ERROR_BREAKER_THRESHOLD = 3;

const QUOTA_ERROR_RE =
  /quota|max\s+requests|limit\s+exceeded|rate\s+limit|daily\s+request\s+limit/i;

/**
 * Namespaced limiter key.
 */
export function rateLimitKey(route: string, ip: string): string {
  return `${route}:${ip}`;
}

function getRateLimitHashSecret(): string | null {
  const secret = (
    process.env.RATE_LIMIT_HASH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ""
  ).trim();
  return secret.length > 0 ? secret : null;
}

/**
 * Keyed HMAC-SHA256 digest of a rate-limit identifier so literal client IPs
 * are not stored in external Redis keys. Requires a configured server secret.
 */
export function hashRateLimitKey(rawKey: string): string {
  const secret = getRateLimitHashSecret();
  if (!secret) {
    throw new Error("Rate limit hash secret is not configured");
  }
  return createHmac("sha256", secret).update(rawKey).digest("hex").slice(0, 32);
}

// Memory-based rate limiter (default & fallback)
interface MemoryEntry {
  timestamps: number[];
  windowMs: number;
}

const requestLog = new Map<string, MemoryEntry>();
// Short-circuit cache for keys already denied by Upstash until the active
// fixed window resets — turns repeat 429 floods into 0 Redis commands.
const blockedUntil = new Map<string, number>();

const CLEANUP_INTERVAL = 60_000;
let lastCleanup = Date.now();
let memoryBackendWarned = false;

// Upstash circuit breaker state
let circuitOpenUntil = 0;
let circuitReason: "quota" | "error" | null = null;
let consecutiveUpstashErrors = 0;

function sweepExpiredEntries(now: number): void {
  for (const [key, entry] of requestLog) {
    const valid = entry.timestamps.filter((t) => now - t < entry.windowMs);
    if (valid.length === 0) {
      requestLog.delete(key);
    } else if (valid.length !== entry.timestamps.length) {
      requestLog.set(key, { timestamps: valid, windowMs: entry.windowMs });
    }
  }
  for (const [cacheKey, expiresAt] of blockedUntil) {
    if (now >= expiresAt) {
      blockedUntil.delete(cacheKey);
    }
  }
}

function cleanup(now: number): void {
  if (now < lastCleanup) {
    lastCleanup = now;
  } else if (now - lastCleanup < CLEANUP_INTERVAL) {
    return;
  } else {
    lastCleanup = now;
  }
  sweepExpiredEntries(now);
}

function evictOneMemoryEntry(incomingWindowMs: number): void {
  // Prefer evicting the oldest entry whose window is <= the incoming window
  // (e.g., short 60s bot-spray keys) before touching active long-window
  // lockouts (15m auth / 24h chat caps).
  let fallbackKey: string | undefined;
  for (const [existingKey, entry] of requestLog) {
    if (fallbackKey === undefined) fallbackKey = existingKey;
    if (entry.windowMs <= incomingWindowMs) {
      requestLog.delete(existingKey);
      return;
    }
  }
  if (fallbackKey !== undefined) {
    requestLog.delete(fallbackKey);
  }
}

function recordBlockedKey(
  cacheKey: string,
  resetAt: number,
  now: number
): void {
  if (
    !blockedUntil.has(cacheKey) &&
    blockedUntil.size >= MAX_BLOCKED_CACHE_KEYS
  ) {
    for (const [existingKey, expiresAt] of blockedUntil) {
      if (now >= expiresAt) {
        blockedUntil.delete(existingKey);
      }
    }
    if (blockedUntil.size >= MAX_BLOCKED_CACHE_KEYS) {
      const oldestKey = blockedUntil.keys().next().value;
      if (oldestKey !== undefined) blockedUntil.delete(oldestKey);
    }
  }
  blockedUntil.set(cacheKey, resetAt);
}

function memoryRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  cleanup(now);
  const entry = requestLog.get(key);
  const valid = (entry?.timestamps ?? []).filter((t) => now - t < windowMs);

  if (valid.length >= limit) {
    const oldestValid = valid[0] ?? now;
    return {
      success: false,
      remaining: 0,
      resetAt: oldestValid + windowMs,
    };
  }

  if (!requestLog.has(key) && requestLog.size >= MAX_MEMORY_KEYS) {
    // Always sweep expired entries before evicting active keys so short-lived
    // bot sprays cannot flush active 15m/24h lockouts from memory.
    lastCleanup = now;
    sweepExpiredEntries(now);
    if (requestLog.size >= MAX_MEMORY_KEYS) {
      evictOneMemoryEntry(windowMs);
    }
  }

  valid.push(now);
  requestLog.set(key, {
    timestamps: valid,
    windowMs: Math.max(entry?.windowMs ?? 0, windowMs),
  });
  return { success: true, remaining: limit - valid.length };
}

type UpstashCommandResult =
  | { ok: true; result: unknown }
  | { ok: false; quota: boolean; status?: number; error: string };

async function sendUpstashCommand(
  url: string,
  token: string,
  command: string[],
  timeoutMs: number
): Promise<UpstashCommandResult> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      let errorDetail = "";
      try {
        if (typeof response.json === "function") {
          const errPayload = (await response.json()) as { error?: unknown };
          if (typeof errPayload?.error === "string") {
            errorDetail = errPayload.error;
          }
        } else if (typeof response.text === "function") {
          errorDetail = await response.text();
        }
      } catch {
        // Ignore unparseable error bodies
      }
      const isQuota =
        response.status === 400 ||
        response.status === 429 ||
        QUOTA_ERROR_RE.test(errorDetail);
      return {
        ok: false,
        quota: isQuota,
        status: response.status,
        error: errorDetail || `HTTP ${response.status}`,
      };
    }

    const payload = (await response.json()) as {
      result?: unknown;
      error?: string;
    };
    if (payload.error) {
      return {
        ok: false,
        quota: QUOTA_ERROR_RE.test(payload.error),
        status: response.status,
        error: payload.error,
      };
    }
    return { ok: true, result: payload.result };
  } catch (error) {
    return {
      ok: false,
      quota: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function handleUpstashFailure(
  failure: Extract<UpstashCommandResult, { ok: false }>,
  now: number
): void {
  const wasOpen = now < circuitOpenUntil;

  if (failure.quota) {
    circuitOpenUntil = now + QUOTA_BREAKER_MS;
    circuitReason = "quota";
    consecutiveUpstashErrors = 0;
    if (!wasOpen) {
      logger.error("rate_limit_upstash_quota_breaker_open", {
        status: failure.status,
        cooldownMs: QUOTA_BREAKER_MS,
        error: failure.error,
      });
    }
    return;
  }

  consecutiveUpstashErrors += 1;
  if (consecutiveUpstashErrors >= ERROR_BREAKER_THRESHOLD) {
    circuitOpenUntil = now + ERROR_BREAKER_MS;
    circuitReason = "error";
    if (!wasOpen) {
      logger.error("rate_limit_upstash_error_breaker_open", {
        status: failure.status,
        consecutiveErrors: consecutiveUpstashErrors,
        cooldownMs: ERROR_BREAKER_MS,
        error: failure.error,
      });
    }
  } else {
    logger.error("rate_limit_upstash_error", {
      status: failure.status,
      consecutiveErrors: consecutiveUpstashErrors,
      error: failure.error,
    });
  }
}

// Upstash Redis fixed-window rate limiter:
// - 1 billable command (`INCR`) on hits 2..N
// - 2 billable commands (`INCR` + `PEXPIRE`) on hit 1 of a window
// - 0 billable commands on repeat 429 floods (via `blockedUntil` cache)
// - 0 billable commands & 0 latency while circuit breaker is open
async function upstashRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const now = Date.now();
  const blockCacheKey = `${key}:${windowMs}`;
  const cachedBlockedUntil = blockedUntil.get(blockCacheKey);
  if (cachedBlockedUntil !== undefined) {
    if (now < cachedBlockedUntil) {
      return { success: false, remaining: 0, resetAt: cachedBlockedUntil };
    }
    blockedUntil.delete(blockCacheKey);
  }

  if (now < circuitOpenUntil) {
    return memoryRateLimit(key, limit, windowMs);
  }

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    logger.warn("rate_limit_upstash_missing_credentials", {
      backend: "upstash",
    });
    return memoryRateLimit(key, limit, windowMs);
  }

  if (!getRateLimitHashSecret()) {
    logger.error("rate_limit_upstash_missing_hash_secret", {
      backend: "upstash",
    });
    return memoryRateLimit(key, limit, windowMs);
  }

  const bucket = Math.floor(now / windowMs);
  const resetAt = (bucket + 1) * windowMs;
  const redisKey = `rl:v2:${hashRateLimitKey(key)}:${bucket}`;
  const rawTimeout = Number(process.env.RATE_LIMIT_UPSTASH_TIMEOUT_MS);
  const timeoutMs =
    Number.isFinite(rawTimeout) && rawTimeout > 0
      ? rawTimeout
      : DEFAULT_UPSTASH_TIMEOUT_MS;

  const incrRes = await sendUpstashCommand(
    url,
    token,
    ["INCR", redisKey],
    timeoutMs
  );

  if (!incrRes.ok) {
    handleUpstashFailure(incrRes, now);
    return memoryRateLimit(key, limit, windowMs);
  }

  const count = Number(incrRes.result);
  if (!Number.isFinite(count) || count < 1) {
    handleUpstashFailure(
      { ok: false, quota: false, error: "unexpected_incr_result" },
      now
    );
    return memoryRateLimit(key, limit, windowMs);
  }

  // Healthy Upstash response: reset consecutive error counter and breaker state.
  consecutiveUpstashErrors = 0;
  circuitOpenUntil = 0;
  circuitReason = null;

  // Only set TTL on the very first increment of a window bucket (saves 1 command
  // on hits 2..N compared to unconditional EXPIRE/Lua).
  if (count === 1) {
    const expireRes = await sendUpstashCommand(
      url,
      token,
      ["PEXPIRE", redisKey, String(windowMs + 1000)],
      timeoutMs
    );
    if (!expireRes.ok && expireRes.quota) {
      handleUpstashFailure(expireRes, now);
    }
  }

  if (count > limit) {
    recordBlockedKey(blockCacheKey, resetAt, now);
    return { success: false, remaining: 0, resetAt };
  }

  return {
    success: true,
    remaining: Math.max(0, limit - count),
    resetAt,
  };
}

/**
 * In-memory-only rate limiter (0 external Redis commands).
 * Use for telemetry, read-only lookups, and low-risk endpoints where
 * per-instance throttling is sufficient.
 */
export async function rateLimitLocal(
  key: string,
  limit: number = 20,
  windowMs: number = 60_000
): Promise<RateLimitResult> {
  return memoryRateLimit(key, limit, windowMs);
}

/**
 * Distributed-capable rate limit by key (IP, user ID, etc.).
 * Uses Upstash Redis when `RATE_LIMIT_BACKEND=upstash`, otherwise in-memory.
 */
export async function rateLimit(
  key: string,
  limit: number = 20,
  windowMs: number = 60_000
): Promise<RateLimitResult> {
  const backend = process.env.RATE_LIMIT_BACKEND || "memory";

  if (backend === "upstash") {
    return upstashRateLimit(key, limit, windowMs);
  }

  if (
    process.env.NODE_ENV === "production" &&
    backend === "memory" &&
    !memoryBackendWarned
  ) {
    memoryBackendWarned = true;
    logger.warn("rate_limit_memory_in_production", {
      message:
        "Memory rate limiter is active in production. Single-container deployments run cleanly on memory; multi-instance deployments can set RATE_LIMIT_BACKEND=upstash with UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.",
    });
  }

  return memoryRateLimit(key, limit, windowMs);
}

export function rateLimitSync(
  ip: string,
  limit: number = 20,
  windowMs: number = 60_000
): RateLimitResult {
  return memoryRateLimit(ip, limit, windowMs);
}

/** Inspect the Upstash circuit breaker state (monitoring & tests). */
export function getUpstashCircuitState(): UpstashCircuitState {
  const now = Date.now();
  const open = now < circuitOpenUntil;
  return {
    open,
    reason: open ? circuitReason : null,
    openUntil: open ? circuitOpenUntil : 0,
    consecutiveErrors: consecutiveUpstashErrors,
  };
}

/** Test seam: reset all in-memory counters, blocked cache, and circuit state. */
export function __resetRateLimitForTests(): void {
  requestLog.clear();
  blockedUntil.clear();
  lastCleanup = Date.now();
  memoryBackendWarned = false;
  circuitOpenUntil = 0;
  circuitReason = null;
  consecutiveUpstashErrors = 0;
}
