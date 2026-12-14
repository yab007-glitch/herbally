import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { logger } from "@/lib/utils/logger";
import {
  rateLimit,
  rateLimitLocal,
  rateLimitKey,
  hashRateLimitKey,
  getRateLimitBackend,
  registerRateLimitStore,
  unregisterRateLimitStore,
  resolveRateLimitStore,
  memoryRateLimitStore,
  upstashRateLimitStore,
  getUpstashCircuitState,
  __resetRateLimitForTests,
  type RateLimitStore,
} from "./rate-limit";

beforeEach(() => {
  __resetRateLimitForTests();
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.RATE_LIMIT_BACKEND;
  delete process.env.RATE_LIMIT_HASH_SECRET;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function enableUpstashEnv() {
  process.env.RATE_LIMIT_BACKEND = "upstash";
  process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
  process.env.RATE_LIMIT_HASH_SECRET = "test-hmac-secret";
}

describe("rate limiting", () => {
  it("allows requests under the limit", async () => {
    const ip = "127.0.0.1";
    for (let i = 0; i < 5; i++) {
      const result = await rateLimit(ip, 10, 60_000);
      expect(result.success).toBe(true);
    }
  });

  it("blocks requests over the limit", async () => {
    const ip = "127.0.0.2";
    for (let i = 0; i < 10; i++) {
      await rateLimit(ip, 10, 60_000);
    }
    const result = await rateLimit(ip, 10, 60_000);
    expect(result.success).toBe(false);
    expect(result.remaining).toBe(0);
  });
});

describe("route scoping", () => {
  it("keeps one route's traffic out of another route's bucket", async () => {
    const ip = "198.51.100.7";
    for (let i = 0; i < 5; i++) {
      await rateLimit(rateLimitKey("interactions-check", ip), 5, 60_000);
    }
    const blocked = await rateLimit(
      rateLimitKey("interactions-check", ip),
      5,
      60_000
    );
    expect(blocked.success).toBe(false);

    const other = await rateLimit(rateLimitKey("health", ip), 30, 60_000);
    expect(other.success).toBe(true);
  });
});

describe("rateLimitLocal", () => {
  it("never touches Upstash fetch even when Upstash env vars are configured", async () => {
    enableUpstashEnv();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const key = rateLimitKey("herbs-view", "203.0.113.42");
    expect((await rateLimitLocal(key, 2, 60_000)).success).toBe(true);
    expect((await rateLimitLocal(key, 2, 60_000)).success).toBe(true);
    const blocked = await rateLimitLocal(key, 2, 60_000);
    expect(blocked.success).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("upstash fixed-window backend", () => {
  it("uses INCR + conditional PEXPIRE (2 cmds on hit 1, 1 cmd on hits 2..N) with HMAC-hashed bucket keys", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:15.000Z"));
    enableUpstashEnv();

    let counter = 0;
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const cmd = JSON.parse(String(init?.body)) as string[];
      if (cmd[0] === "INCR") {
        counter += 1;
        return {
          ok: true,
          status: 200,
          json: async () => ({ result: counter }),
        };
      }
      if (cmd[0] === "PEXPIRE") {
        return { ok: true, status: 200, json: async () => ({ result: 1 }) };
      }
      throw new Error(`Unexpected command: ${cmd[0]}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const rawIp = "203.0.113.9";
    const key = rateLimitKey("chat", rawIp);
    const windowMs = 60_000;
    const expectedBucket = Math.floor(Date.now() / windowMs);
    const expectedRedisKey = `rl:v2:${hashRateLimitKey(key)}:${expectedBucket}`;
    const expectedResetAt = (expectedBucket + 1) * windowMs;

    // Hit 1: INCR (returns 1) + PEXPIRE -> 2 commands
    const hit1 = await rateLimit(key, 3, windowMs);
    expect(hit1).toEqual({
      success: true,
      remaining: 2,
      resetAt: expectedResetAt,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const [url1, init1] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url1).toBe("https://example.upstash.io");
    expect(init1.signal).toBeDefined();
    expect(String(init1.body)).not.toContain(rawIp);
    expect(JSON.parse(String(init1.body))).toEqual(["INCR", expectedRedisKey]);

    const [, init2] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(JSON.parse(String(init2.body))).toEqual([
      "PEXPIRE",
      expectedRedisKey,
      String(windowMs + 1000),
    ]);

    // Hit 2: INCR only (returns 2) -> 1 command
    const hit2 = await rateLimit(key, 3, windowMs);
    expect(hit2).toEqual({
      success: true,
      remaining: 1,
      resetAt: expectedResetAt,
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);

    // Hit 3: INCR only (returns 3) -> 1 command
    const hit3 = await rateLimit(key, 3, windowMs);
    expect(hit3).toEqual({
      success: true,
      remaining: 0,
      resetAt: expectedResetAt,
    });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("caches denied keys in ephemeralCache so repeat 429 floods spend 0 Upstash commands until window reset", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:15.000Z"));
    enableUpstashEnv();

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ result: 11 }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const key = rateLimitKey("chat", "203.0.113.19");
    const windowMs = 60_000;
    const expectedResetAt = (Math.floor(Date.now() / windowMs) + 1) * windowMs;

    // First over-limit hit calls Upstash once and caches the denial
    const denied1 = await rateLimit(key, 10, windowMs);
    expect(denied1).toEqual({
      success: false,
      remaining: 0,
      resetAt: expectedResetAt,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Next 50 repeat hits in the same window do NOT touch fetch at all!
    for (let i = 0; i < 50; i++) {
      const repeat = await rateLimit(key, 10, windowMs);
      expect(repeat).toEqual({
        success: false,
        remaining: 0,
        resetAt: expectedResetAt,
      });
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Once the fixed window resets, Upstash is queried again
    vi.setSystemTime(expectedResetAt + 5);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ result: 2 }),
    });
    const nextWindow = await rateLimit(key, 10, windowMs);
    expect(nextWindow.success).toBe(true);
    expect(nextWindow.remaining).toBe(8);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("opens 15-minute circuit breaker on HTTP 400/429 quota error, logs once, and falls back to memory", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00.000Z"));
    enableUpstashEnv();

    const errorSpy = vi.spyOn(logger, "error").mockImplementation(() => {});
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({
        error: "ERR max requests limit exceeded. Limit: 500000, Usage: 500001.",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const first = await rateLimit("chat:203.0.113.71", 5, 60_000);
    expect(first.success).toBe(true);
    expect(first.remaining).toBe(4);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const state = getUpstashCircuitState();
    expect(state.open).toBe(true);
    expect(state.reason).toBe("quota");
    expect(state.openUntil).toBe(Date.now() + 15 * 60_000);

    // Subsequent calls during the 15-min cooldown must NOT call fetch or re-log
    for (let i = 0; i < 4; i++) {
      expect((await rateLimit("chat:203.0.113.71", 5, 60_000)).success).toBe(
        true
      );
    }
    expect((await rateLimit("chat:203.0.113.71", 5, 60_000)).success).toBe(
      false
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(
      errorSpy.mock.calls.filter(
        ([event]) => event === "rate_limit_upstash_quota_breaker_open"
      )
    ).toHaveLength(1);

    // After 15 minutes, circuit closes and probes Upstash again
    vi.advanceTimersByTime(15 * 60_000 + 1);
    expect(getUpstashCircuitState().open).toBe(false);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ result: 2 }),
    });
    const recovered = await rateLimit("chat:203.0.113.72", 5, 60_000);
    expect(recovered.success).toBe(true);
    expect(recovered.remaining).toBe(3);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("opens 15-minute quota circuit breaker on HTTP 429 as well", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00.000Z"));
    enableUpstashEnv();

    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: "Too many requests" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await rateLimit("chat:203.0.113.73", 5, 60_000);
    expect(res.success).toBe(true);
    expect(getUpstashCircuitState()).toMatchObject({
      open: true,
      reason: "quota",
    });
  });

  it("opens 60-second circuit breaker after 3 consecutive network/timeout errors and recovers afterward", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00.000Z"));
    enableUpstashEnv();

    const errorSpy = vi.spyOn(logger, "error").mockImplementation(() => {});
    const fetchMock = vi
      .fn()
      .mockRejectedValue(new DOMException("Timed out", "TimeoutError"));
    vi.stubGlobal("fetch", fetchMock);

    // 1st error -> fallback to memory, breaker still closed
    const r1 = await rateLimit("198.51.100.88", 5, 60_000);
    expect(r1.success).toBe(true);
    expect(r1.remaining).toBe(4);
    expect(getUpstashCircuitState()).toMatchObject({
      open: false,
      consecutiveErrors: 1,
    });

    // 2nd error -> still closed
    await rateLimit("198.51.100.88", 5, 60_000);
    expect(getUpstashCircuitState()).toMatchObject({
      open: false,
      consecutiveErrors: 2,
    });

    // 3rd consecutive error -> opens 60s breaker, logs once
    await rateLimit("198.51.100.88", 5, 60_000);
    expect(getUpstashCircuitState()).toMatchObject({
      open: true,
      reason: "error",
      openUntil: Date.now() + 60_000,
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);

    // Calls during the 60s cooldown bypass fetch completely
    await rateLimit("198.51.100.88", 5, 60_000);
    await rateLimit("198.51.100.88", 5, 60_000);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(
      errorSpy.mock.calls.filter(
        ([event]) => event === "rate_limit_upstash_error_breaker_open"
      )
    ).toHaveLength(1);

    // After 60s, circuit probes Upstash and resets on success
    vi.advanceTimersByTime(60_001);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ result: 2 }),
    });
    const afterCooldown = await rateLimit("198.51.100.89", 5, 60_000);
    expect(afterCooldown.success).toBe(true);
    expect(afterCooldown.remaining).toBe(3);
    expect(getUpstashCircuitState()).toEqual({
      open: false,
      reason: null,
      openUntil: 0,
      consecutiveErrors: 0,
    });
  });

  it("refuses public HMAC fallback when no server secret is configured", async () => {
    expect(() => hashRateLimitKey("chat:203.0.113.10")).toThrow(
      /secret is not configured/i
    );

    process.env.RATE_LIMIT_BACKEND = "upstash";
    process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await rateLimit("chat:203.0.113.10", 5, 60_000);
    expect(res.success).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("memory limiter hardening & mixed-window cleanup", () => {
  it("preserves 15-minute keys when an unrelated 60-second route triggers cleanup", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00.000Z"));

    const longKey = "newsletter-window:203.0.113.55";
    const shortKey = "health-window:203.0.113.99";

    expect((await rateLimit(longKey, 2, 15 * 60_000)).success).toBe(true);
    expect((await rateLimit(longKey, 2, 15 * 60_000)).success).toBe(true);
    expect((await rateLimit(longKey, 2, 15 * 60_000)).success).toBe(false);

    // Advance 90s (> CLEANUP_INTERVAL and > 60s short window, < 15m long window)
    vi.advanceTimersByTime(90_000);

    // Trigger cleanup via an unrelated 60-second route
    expect((await rateLimit(shortKey, 5, 60_000)).success).toBe(true);

    // 15-minute key must STILL be blocked!
    expect((await rateLimit(longKey, 2, 15 * 60_000)).success).toBe(false);

    // Advance past the 15-minute window -> allowed again
    vi.advanceTimersByTime(14 * 60_000);
    expect((await rateLimit(longKey, 2, 15 * 60_000)).success).toBe(true);
  });

  it("sweeps expired keys before FIFO eviction so bot sprays cannot evict active 24h lockouts", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00.000Z"));

    const dayLockoutKey = "chat-day:203.0.113.200";
    expect((await rateLimitLocal(dayLockoutKey, 1, 86_400_000)).success).toBe(
      true
    );
    expect((await rateLimitLocal(dayLockoutKey, 1, 86_400_000)).success).toBe(
      false
    );

    // Fill the map with 9,999 short 1-second spray keys, then advance 2s
    // (still < 60s CLEANUP_INTERVAL so scheduled cleanup won't have run yet).
    for (let i = 0; i < 9_999; i++) {
      await rateLimitLocal(`spray-short:${i}`, 10, 1_000);
    }
    vi.advanceTimersByTime(2_000);

    // Inserting one more key hits MAX_MEMORY_KEYS (10,000); it MUST purge the
    // expired 1s spray keys instead of FIFO-evicting the oldest key (dayLockoutKey).
    await rateLimitLocal("spray-trigger", 10, 60_000);

    // The 24h lockout key must still be blocked!
    expect((await rateLimitLocal(dayLockoutKey, 1, 86_400_000)).success).toBe(
      false
    );

    // Even if 10,000 active 60s keys are sprayed without expiring, active
    // short-window keys must be evicted before active 24h lockouts.
    for (let i = 0; i < 10_050; i++) {
      await rateLimitLocal(`spray-active:${i}`, 10, 60_000);
    }
    expect((await rateLimitLocal(dayLockoutKey, 1, 86_400_000)).success).toBe(
      false
    );
  });

  it("isolates auth lockout buckets so a >10,000-key general flood can never evict auth limits", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00.000Z"));

    const authKey = "auth-login:203.0.113.55";
    const oauthKey = "linkedin-oauth-callback:203.0.113.56";
    for (let i = 0; i < 10; i++) {
      expect((await rateLimitLocal(authKey, 10, 60_000)).success).toBe(true);
      expect((await rateLimitLocal(oauthKey, 10, 60_000)).success).toBe(true);
    }
    expect((await rateLimitLocal(authKey, 10, 60_000)).success).toBe(false);
    expect((await rateLimitLocal(oauthKey, 10, 60_000)).success).toBe(false);

    // Spray 10,200 general chat/lookup keys to saturate and evict the general map
    for (let i = 0; i < 10_200; i++) {
      await rateLimitLocal(`chat:203.0.113.${i}`, 10, 86_400_000);
    }

    // Brute-force auth and LinkedIn OAuth lockouts must remain completely intact!
    expect((await rateLimitLocal(authKey, 10, 60_000)).success).toBe(false);
    expect((await rateLimitLocal(oauthKey, 10, 60_000)).success).toBe(false);
  });

  it("throttles auth bucket overflow sweeps across sustained >5,000-key floods", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00.000Z"));

    const longAuthKey = "auth-login:198.51.100.77";
    expect((await rateLimitLocal(longAuthKey, 1, 15 * 60_000)).success).toBe(
      true
    );
    expect((await rateLimitLocal(longAuthKey, 1, 15 * 60_000)).success).toBe(
      false
    );

    // Fill authRequestLog with 4,999 short-window keys, expire them, then saturate
    // beyond MAX_AUTH_MEMORY_KEYS (5,000) within the cooldown window.
    for (let i = 0; i < 4_999; i++) {
      await rateLimitLocal(`auth-me:spray-${i}`, 10, 1_000);
    }
    vi.advanceTimersByTime(2_000);

    // First overflow triggers pruneMapExpired (clears expired auth-me sprays);
    // subsequent overflow within 5s cooldown must still preserve the 15m lockout.
    for (let i = 0; i < 5_050; i++) {
      await rateLimitLocal(`auth-me:burst-${i}`, 10, 60_000);
    }
    expect((await rateLimitLocal(longAuthKey, 1, 15 * 60_000)).success).toBe(
      false
    );
  });
});

describe("pluggable RateLimitStore interface & backend selection", () => {
  it("defaults to memoryRateLimitStore without emitting production warning noise", async () => {
    const warnSpy = vi.spyOn(logger, "warn");
    vi.stubEnv("NODE_ENV", "production");
    try {
      expect(getRateLimitBackend()).toBe("memory");
      expect(resolveRateLimitStore().name).toBe("memory");
      expect(resolveRateLimitStore()).toBe(memoryRateLimitStore);

      const res = await rateLimit("health:198.51.100.1", 5, 60_000);
      expect(res).toEqual({ success: true, remaining: 4 });
      expect(warnSpy).not.toHaveBeenCalledWith(
        "rate_limit_memory_in_production",
        expect.anything()
      );
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("normalizes RATE_LIMIT_BACKEND case and whitespace", () => {
    process.env.RATE_LIMIT_BACKEND = "  UpStash ";
    expect(getRateLimitBackend()).toBe("upstash");
    expect(resolveRateLimitStore()).toBe(upstashRateLimitStore);
  });

  it("routes rateLimit() through a registered custom store while keeping rateLimitLocal() in-memory", async () => {
    const customCheck = vi.fn(async () => ({
      success: false,
      remaining: 0,
      resetAt: 9_999_999,
    }));
    const customStore: RateLimitStore = {
      name: "custom-redis",
      check: customCheck,
    };

    registerRateLimitStore(customStore);
    process.env.RATE_LIMIT_BACKEND = "custom-redis";

    const distributed = await rateLimit("chat:203.0.113.5", 10, 60_000);
    expect(distributed).toEqual({
      success: false,
      remaining: 0,
      resetAt: 9_999_999,
    });
    expect(customCheck).toHaveBeenCalledWith("chat:203.0.113.5", 10, 60_000);

    // rateLimitLocal() must always stay strictly in-memory even when custom store is active
    const local = await rateLimitLocal("herbs-view:203.0.113.5", 5, 60_000);
    expect(local.success).toBe(true);
    expect(customCheck).toHaveBeenCalledTimes(1);

    unregisterRateLimitStore("custom-redis");
  });

  it("falls back safely to memoryRateLimitStore and warns once on unknown backend", async () => {
    const warnSpy = vi.spyOn(logger, "warn");
    process.env.RATE_LIMIT_BACKEND = "valkey-unregistered";

    expect(resolveRateLimitStore()).toBe(memoryRateLimitStore);
    const r1 = await rateLimit("auth:203.0.113.9", 3, 60_000);
    const r2 = await rateLimit("auth:203.0.113.9", 3, 60_000);
    expect(r1).toEqual({ success: true, remaining: 2 });
    expect(r2).toEqual({ success: true, remaining: 1 });

    const warnings = warnSpy.mock.calls.filter(
      ([event]) => event === "rate_limit_unknown_backend_fallback"
    );
    expect(warnings).toHaveLength(1);
    expect(warnings[0][1]).toMatchObject({
      requestedBackend: "valkey-unregistered",
      fallbackBackend: "memory",
    });
  });
});
