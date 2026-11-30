import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

const revalidatePathMock = vi.fn();
const revalidateTagMock = vi.fn();
const rateLimitMock = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
  revalidateTag: (...args: unknown[]) => revalidateTagMock(...args),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: (...args: unknown[]) => rateLimitMock(...args),
  rateLimitKey: (route: string, ip: string) => `${route}:${ip}`,
}));

import { POST } from "../route";

function makeReq(body: unknown): NextRequest {
  return new Request("https://herbally.app/api/revalidate-pubmed-sheet", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  }) as unknown as NextRequest;
}

describe("POST /api/revalidate-pubmed-sheet", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.REVALIDATE_SECRET = "super-secret-token";
    rateLimitMock.mockResolvedValue({ success: true, remaining: 19 });
  });

  it("returns 429 when rate limited and 503 when REVALIDATE_SECRET is unset", async () => {
    rateLimitMock.mockResolvedValueOnce({ success: false, remaining: 0 });
    const rlRes = await POST(
      makeReq({ slug: "ginger", secret: "super-secret-token" })
    );
    expect(rlRes.status).toBe(429);
    expect(rlRes.headers.get("cache-control")).toBe("private, no-store");

    delete process.env.REVALIDATE_SECRET;
    const unconfRes = await POST(
      makeReq({ slug: "ginger", secret: "super-secret-token" })
    );
    expect(unconfRes.status).toBe(503);
    expect(unconfRes.headers.get("cache-control")).toBe("private, no-store");
  });

  it("rejects bad secrets and invalid slug characters without revalidating", async () => {
    const badSecret = await POST(
      makeReq({ slug: "ginger", secret: "wrong-len" })
    );
    expect(badSecret.status).toBe(401);

    const badSlug = await POST(
      makeReq({ slug: "../admin", secret: "super-secret-token" })
    );
    expect(badSlug.status).toBe(401);
    expect(revalidateTagMock).not.toHaveBeenCalled();
  });

  it("revalidates pubmed-sheet and bundle tags plus localized herb paths", async () => {
    const res = await POST(
      makeReq({ slug: "turmeric", secret: "super-secret-token" })
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(await res.json()).toEqual({ ok: true, slug: "turmeric" });

    expect(revalidateTagMock).toHaveBeenCalledWith("pubmed-sheet-turmeric", {
      expire: 0,
    });
    expect(revalidateTagMock).toHaveBeenCalledWith(
      "herb-page-bundle-turmeric",
      {
        expire: 0,
      }
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/herbs/turmeric");
    expect(revalidatePathMock).toHaveBeenCalledWith("/en/herbs/turmeric");
    expect(revalidatePathMock).toHaveBeenCalledWith("/fr/herbs/turmeric");
  });
});
