import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";

const getUserMock = vi.fn();
const upsertMock = vi.fn();
const deleteEqMock = vi.fn();
const guestUpsertMock = vi.fn();
const guestDeleteEqMock = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: () => getUserMock() },
    from: () => ({
      upsert: (row: unknown, opts: unknown) => upsertMock(row, opts),
      delete: () => ({
        eq: () => ({
          eq: () => deleteEqMock(),
        }),
      }),
    }),
  }),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({
      upsert: (row: unknown, opts: unknown) => guestUpsertMock(row, opts),
      delete: () => ({
        eq: () => ({
          eq: () => guestDeleteEqMock(),
        }),
      }),
    }),
  }),
}));

const getGuestIdMock = vi.fn();
const readGuestIdMock = vi.fn();

vi.mock("@/lib/actions/guest-id", () => ({
  getGuestId: (...args: unknown[]) => getGuestIdMock(...args),
  readGuestId: (...args: unknown[]) => readGuestIdMock(...args),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: async () => ({ success: true, remaining: 29 }),
  rateLimitLocal: async () => ({ success: true, remaining: 29 }),
  rateLimitKey: (route: string, ip: string) => `${route}:${ip}`,
}));

import { GET, POST, DELETE } from "../route";

function makePost(body: unknown): NextRequest {
  const text = JSON.stringify(body);
  return {
    headers: new Headers({ "content-type": "application/json" }),
    text: async () => text,
    json: async () => body,
  } as unknown as NextRequest;
}

function makeDelete(slug: string): NextRequest {
  return {
    url: `https://herbally.app/api/garden?slug=${encodeURIComponent(slug)}`,
    headers: new Headers(),
  } as unknown as NextRequest;
}

describe("/api/garden write acknowledgments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getGuestIdMock.mockResolvedValue("guest-123");
    readGuestIdMock.mockResolvedValue(null);
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } } });
  });

  it("POST returns 500 with saved:0 and savedSlugs:[] when batched upsert fails", async () => {
    upsertMock.mockResolvedValue({ error: { message: "db error" } });
    const res = await POST(
      makePost({
        herbs: [
          {
            slug: "ginger",
            name: "Ginger",
            scientific_name: "Zingiber officinale",
          },
        ],
      })
    );
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.saved).toBe(0);
    expect(body.savedSlugs).toEqual([]);
    expect(body.errors).toEqual(["ginger"]);
  });

  it("POST batches multi-herb upserts into one call and validates slug/image_url", async () => {
    upsertMock.mockResolvedValueOnce({ error: null });

    const res = await POST(
      makePost({
        herbs: [
          {
            slug: "ginger",
            name: "Ginger",
            scientific_name: "Zingiber officinale",
          },
          {
            slug: "turmeric",
            name: "Turmeric",
            scientific_name: "Curcuma longa",
            image_url: "https://example.org/turmeric.jpg",
          },
        ],
      })
    );
    expect(res.status).toBe(200);
    expect(upsertMock).toHaveBeenCalledTimes(1);
    const body = await res.json();
    expect(body).toEqual({
      saved: 2,
      savedSlugs: ["ginger", "turmeric"],
      errors: [],
    });

    const badImg = await POST(
      makePost({
        herbs: [
          {
            slug: "ginger",
            name: "Ginger",
            scientific_name: "Zingiber officinale",
            image_url: "http://insecure.example/x.jpg",
          },
        ],
      })
    );
    expect(badImg.status).toBe(400);
  });

  it("DELETE returns 500 on failure and 200 {removed:true, slug} on success", async () => {
    deleteEqMock.mockResolvedValueOnce({ error: { message: "db error" } });
    const failRes = await DELETE(makeDelete("ginger"));
    expect(failRes.status).toBe(500);

    deleteEqMock.mockResolvedValueOnce({ error: null });
    const okRes = await DELETE(makeDelete("ginger"));
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("cache-control")).toBe("private, no-store");
    expect(await okRes.json()).toEqual({ removed: true, slug: "ginger" });
  });

  it("POST rejects quarantined dangerous herbs with 400 and skips upsert", async () => {
    const res = await POST(
      makePost({
        herbs: [
          {
            slug: "monkshood",
            name: "Monkshood",
            scientific_name: "Aconitum napellus",
          },
        ],
      })
    );
    expect(res.status).toBe(400);
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it("anonymous GET uses readGuestId without minting a guest cookie via getGuestId", async () => {
    getUserMock.mockResolvedValueOnce({ data: { user: null } });
    readGuestIdMock.mockResolvedValueOnce(null);

    const res = await GET({
      url: "https://herbally.app/api/garden",
      headers: new Headers(),
    } as unknown as NextRequest);

    expect(res.status).toBe(200);
    expect(readGuestIdMock).toHaveBeenCalledTimes(1);
    expect(getGuestIdMock).not.toHaveBeenCalled();
    expect(await res.json()).toEqual({ herbs: [] });
  });
});
