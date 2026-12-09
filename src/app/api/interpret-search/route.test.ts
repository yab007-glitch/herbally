import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { warn, rateLimitMock, rateLimitLocalMock } = vi.hoisted(() => ({
  warn: vi.fn(),
  rateLimitMock: vi.fn(async () => ({ success: true })),
  rateLimitLocalMock: vi.fn(async () => ({ success: true })),
}));
vi.mock("@/lib/utils/logger", () => ({ logger: { warn, error: vi.fn() } }));
vi.mock("@/lib/rate-limit", () => ({
  rateLimit: rateLimitMock,
  rateLimitLocal: rateLimitLocalMock,
}));
vi.mock("@/lib/utils/client-ip", () => ({ getClientIP: () => "test" }));
vi.mock("@/lib/ai/ollama-cloud-client", () => ({
  getOllamaCloudApiKey: () => "test-key",
  getOllamaCloudBaseUrl: () => "https://example.test",
  getOllamaCloudModel: () => "test-model",
}));
import { POST } from "./route";

describe("symptom search privacy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rateLimitMock.mockResolvedValue({ success: true });
    rateLimitLocalMock.mockResolvedValue({ success: true });
  });

  it("short-circuits <= 2-word queries and red-flag symptoms BEFORE consuming daily distributed rateLimit", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    try {
      const shortRes = await POST(
        new NextRequest("https://example.test/api/interpret-search", {
          method: "POST",
          body: JSON.stringify({ query: "milk thistle" }),
          headers: { "Content-Type": "application/json" },
        })
      );
      expect(shortRes.status).toBe(200);
      expect(await shortRes.json()).toEqual({ keywords: ["milk thistle"] });
      expect(rateLimitLocalMock).toHaveBeenCalledTimes(1);
      expect(rateLimitMock).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();

      const redFlagRes = await POST(
        new NextRequest("https://example.test/api/interpret-search", {
          method: "POST",
          body: JSON.stringify({
            query: "severe chest pain and trouble breathing",
          }),
          headers: { "Content-Type": "application/json" },
        })
      );
      expect(redFlagRes.status).toBe(200);
      expect((await redFlagRes.json()).redFlag).toBe(true);
      expect(rateLimitLocalMock).toHaveBeenCalledTimes(2);
      expect(rateLimitMock).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("enforces daily distributed rateLimit right before calling Ollama Cloud on multi-word queries", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    rateLimitMock.mockResolvedValueOnce({ success: false });
    try {
      const res = await POST(
        new NextRequest("https://example.test/api/interpret-search", {
          method: "POST",
          body: JSON.stringify({
            query: "trouble falling asleep and mild evening restlessness",
          }),
          headers: { "Content-Type": "application/json" },
        })
      );
      expect(res.status).toBe(429);
      expect(rateLimitLocalMock).toHaveBeenCalledTimes(1);
      expect(rateLimitMock).toHaveBeenCalledWith(
        "test:interpret:day",
        200,
        86_400_000
      );
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("does not log sensitive query text on upstream timeout", async () => {
    const query = "private symptom text testing";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new DOMException("timeout", "TimeoutError");
      })
    );
    try {
      const response = await POST(
        new NextRequest("https://example.test/api/interpret-search", {
          method: "POST",
          body: JSON.stringify({ query }),
          headers: { "Content-Type": "application/json" },
        })
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ keywords: [query] });
      expect(warn).toHaveBeenCalled();
      expect(JSON.stringify(warn.mock.calls)).not.toContain(query);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("does not log arbitrary error messages that may contain user input", async () => {
    const query = "private symptom text testing";
    const logger = await import("@/lib/utils/logger");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error(query);
      })
    );
    try {
      const response = await POST(
        new NextRequest("https://example.test/api/interpret-search", {
          method: "POST",
          body: JSON.stringify({ query }),
          headers: { "Content-Type": "application/json" },
        })
      );
      expect(response.status).toBe(200);
      expect(
        JSON.stringify(vi.mocked(logger.logger.error).mock.calls)
      ).not.toContain(query);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("blocks red-flag emergency symptom queries before calling upstream AI", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    try {
      const response = await POST(
        new NextRequest("https://example.test/api/interpret-search", {
          method: "POST",
          body: JSON.stringify({
            query: "severe chest pain and trouble breathing",
          }),
          headers: { "Content-Type": "application/json" },
        })
      );
      expect(response.status).toBe(200);
      const json = await response.json();
      expect(json.redFlag).toBe(true);
      expect(json.category).toBe("cardiac_respiratory");
      expect(json.keywords).toEqual([]);
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("returns empty keywords array rather than [''] when catch fallback has blank query", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("upstream failure");
      })
    );
    try {
      const response = await POST(
        new NextRequest("https://example.test/api/interpret-search", {
          method: "POST",
          body: JSON.stringify({ query: "   " }),
          headers: { "Content-Type": "application/json" },
        })
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ keywords: [] });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
