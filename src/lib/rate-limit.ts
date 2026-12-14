/**
 * Rate limiting with a pluggable store interface.
 *
 * Built-in stores:
 * - memory (default): Per-process sliding window in RAM, 0 external Redis commands.
 *   Safe and exact on HerbAlly's single-container Docker production deployment.
 * - upstash: Multi-instance distributed limiter over Upstash REST, requires
 *   UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.
 *
 * Future Redis-compatible stores (e.g. Valkey/ioredis) can register via
 * `registerRateLimitStore()` without changing route callers.
 *
 * Use `rateLimitLocal()` for telemetry, read-only, and low-risk endpoints (always in-memory).
 * Use `rateLimit()` for abuse-sensitive or cost-bearing endpoints (delegates to resolved store).
 */

import { createHmac } from "crypto";
import { logger } from "@/lib/utils/logger";

export type RateLimitResult = {
  success: boolean;
  remaining: number;
  resetAt?: number;
};

export interface RateLimitStore {
  readonly name: string;
  check(key: string, limit: number, windowMs: number): Promise<RateLimitResult>;
  reset?(): void;
}

export type UpstashCircuitState = {
  open: boolean;
  reason: "quota" | "error" | null;
  openUntil: number;
  consecutiveErrors: number;
};

const DEFAULT_UPSTASH_TIMEOUT_MS = 2500;
const MAX_MEMORY_KEYS = 10_000;
const MAX_AUTH_MEMORY_KEYS = 5_000;
const MAX_BLOCKED_CACHE_KEYS = 10_000;
const OVERFLOW_SWEEP_COOLDOWN_MS = 5_000;
const MAX_EVICTION_PROBE = 64;
const QUOTA_BREAKER_MS = 15 * 60_000; // 15 minutes
const ERROR_BREAKER_MS = 60_000; // 60 seconds
const ERROR_BREAKER_THRESHOLD = 3;

const AUTH_LOCKOUT_KEY_RE = /^(?:auth|admin|linkedin-oauth)[-:]/i;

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
// Separate bucket for authentication & admin brute-force lockouts so general
// traffic / 24h chat sprays cannot displace credential-protection counters.
const authRequestLog = new Map<string, MemoryEntry>();
// Short-circuit cache for keys already denied by Upstash until the active
// fixed window resets — turns repeat 429 floods into 0 Redis commands.
const blockedUntil = new Map<string, number>();

const CLEANUP_INTERVAL = 60_000;
let lastCleanup = Date.now();
let lastOverflowSweep = 0;
let lastAuthOverflowSweepMs = 0;
let unknownBackendWarned = false;

// Upstash circuit breaker state
let circuitOpenUntil = 0;
let circuitReason: "quota" | "error" | null = null;
let consecutiveUpstashErrors = 0;

function pruneMapExpired(map: Map<string, MemoryEntry>, now: number): void {
  for (const [key, entry] of map) {
    const valid = entry.timestamps.filter((t) => now - t < entry.windowMs);
    if (valid.length === 0) {
      map.delete(key);
    } else if (valid.length !== entry.timestamps.length) {
      map.set(key, { timestamps: valid, windowMs: entry.windowMs });
    }
  }
}

function sweepExpiredEntries(now: number): void {
  pruneMapExpired(requestLog, now);
  pruneMapExpired(authRequestLog, now);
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

function evictOneMemoryEntry(
  map: Map<string, MemoryEntry>,
  incomingWindowMs: number,
  now: number
): void {
  // Scan at most MAX_EVICTION_PROBE oldest entries in O(1) bounded work:
  // prefer dropping an expired entry or a short-window spray key (<= incoming
  // window) before touching long-window lockouts (15m auth / 24h chat caps).
  let fallbackKey: string | undefined;
  let inspected = 0;
  for (const [existingKey, entry] of map) {
    if (fallbackKey === undefined) fallbackKey = existingKey;
    const hasActive = entry.timestamps.some((t) => now - t < entry.windowMs);
    if (!hasActive || entry.windowMs <= incomingWindowMs) {
      map.delete(existingKey);
      return;
    }
    inspected += 1;
    if (inspected >= MAX_EVICTION_PROBE) break;
  }
  if (fallbackKey !== undefined) {
    map.delete(fallbackKey);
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
    let inspected = 0;
    for (const [existingKey, expiresAt] of blockedUntil) {
      if (now >= expiresAt) {
        blockedUntil.delete(existingKey);
      }
      inspected += 1;
      if (inspected >= MAX_EVICTION_PROBE) break;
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
  const isAuthKey = AUTH_LOCKOUT_KEY_RE.test(key);
  const logMap = isAuthKey ? authRequestLog : requestLog;
  const maxKeys = isAuthKey ? MAX_AUTH_MEMORY_KEYS : MAX_MEMORY_KEYS;
  const entry = logMap.get(key);
  const valid = (entry?.timestamps ?? []).filter((t) => now - t < windowMs);

  if (valid.length >= limit) {
    const oldestValid = valid[0] ?? now;
    return {
      success: false,
      remaining: 0,
      resetAt: oldestValid + windowMs,
    };
  }

  if (!logMap.has(key) && logMap.size >= maxKeys) {
    // Throttle full overflow sweeps so sustained floods never degrade into O(N^2)
    // map scans per request; fallback eviction probes at most 64 oldest keys.
    if (isAuthKey) {
      if (
        now < lastAuthOverflowSweepMs ||
        now - lastAuthOverflowSweepMs >= OVERFLOW_SWEEP_COOLDOWN_MS
      ) {
        lastAuthOverflowSweepMs = now;
        pruneMapExpired(authRequestLog, now);
      }
    } else if (
      now < lastOverflowSweep ||
      now - lastOverflowSweep >= OVERFLOW_SWEEP_COOLDOWN_MS
    ) {
      lastCleanup = now;
      lastOverflowSweep = now;
      sweepExpiredEntries(now);
    }
    if (logMap.size >= maxKeys) {
      evictOneMemoryEntry(logMap, windowMs, now);
    }
  }

  valid.push(now);
  logMap.set(key, {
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

export const memoryRateLimitStore: RateLimitStore = {
  name: "memory",
  async check(key: string, limit: number, windowMs: number) {
    return memoryRateLimit(key, limit, windowMs);
  },
  reset() {
    requestLog.clear();
    authRequestLog.clear();
    blockedUntil.clear();
    lastCleanup = Date.now();
    lastOverflowSweep = 0;
    lastAuthOverflowSweepMs = 0;
  },
};

export const upstashRateLimitStore: RateLimitStore = {
  name: "upstash",
  async check(key: string, limit: number, windowMs: number) {
    return upstashRateLimit(key, limit, windowMs);
  },
  reset() {
    circuitOpenUntil = 0;
    circuitReason = null;
    consecutiveUpstashErrors = 0;
  },
};

const storeRegistry = new Map<string, RateLimitStore>();

function resetBuiltInStores(): void {
  storeRegistry.clear();
  storeRegistry.set(memoryRateLimitStore.name, memoryRateLimitStore);
  storeRegistry.set(upstashRateLimitStore.name, upstashRateLimitStore);
}

resetBuiltInStores();

/** Normalized active backend name from `RATE_LIMIT_BACKEND` (defaults to `"memory"`). */
export function getRateLimitBackend(): string {
  const raw = (process.env.RATE_LIMIT_BACKEND || "memory").trim().toLowerCase();
  return raw.length > 0 ? raw : "memory";
}

/** Register a pluggable rate-limit store (e.g. a future Redis/Valkey backend). */
export function registerRateLimitStore(store: RateLimitStore): void {
  const name = store.name.trim().toLowerCase();
  if (!name) {
    throw new Error("RateLimitStore name must be non-empty");
  }
  storeRegistry.set(name, store);
}

/** Unregister a non-default rate-limit store by name. */
export function unregisterRateLimitStore(name: string): void {
  const normalized = name.trim().toLowerCase();
  if (normalized === "memory") {
    throw new Error("Cannot unregister built-in 'memory' rate-limit store");
  }
  storeRegistry.delete(normalized);
}

/**
 * Resolve the active `RateLimitStore` by normalized name, falling back to
 * `memoryRateLimitStore` (logging a single warning on unknown backend names).
 */
export function resolveRateLimitStore(backendName?: string): RateLimitStore {
  const normalized = (backendName ?? getRateLimitBackend())
    .trim()
    .toLowerCase();
  const name = normalized.length > 0 ? normalized : "memory";
  const store = storeRegistry.get(name);
  if (store) {
    return store;
  }

  if (!unknownBackendWarned) {
    unknownBackendWarned = true;
    logger.warn("rate_limit_unknown_backend_fallback", {
      requestedBackend: name,
      fallbackBackend: "memory",
    });
  }
  return memoryRateLimitStore;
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
  return memoryRateLimitStore.check(key, limit, windowMs);
}

/**
 * Pluggable rate limit by key (IP, user ID, etc.).
 * Delegates to the configured `RATE_LIMIT_BACKEND` store (`memory` by default).
 */
export async function rateLimit(
  key: string,
  limit: number = 20,
  windowMs: number = 60_000
): Promise<RateLimitResult> {
  return resolveRateLimitStore().check(key, limit, windowMs);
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

/** Test seam: reset all in-memory counters, blocked cache, circuit state, and registered stores. */
export function __resetRateLimitForTests(): void {
  memoryRateLimitStore.reset?.();
  upstashRateLimitStore.reset?.();
  unknownBackendWarned = false;
  resetBuiltInStores();
}
