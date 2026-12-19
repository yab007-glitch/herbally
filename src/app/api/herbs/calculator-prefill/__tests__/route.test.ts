import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

const maybeSingleMock = vi.fn();

vi.mock("@/lib/supabase/anonymous", () => ({
  getAnonClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: maybeSingleMock,
          }),
        }),
      }),
    }),
  }),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimitLocal: async () => ({ success: true, remaining: 59 }),
  rateLimitKey: (route: string, ip: string) => `${route}:${ip}`,
}));

import { GET } from "../route";

describe("GET /api/herbs/calculator-prefill", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks dangerous herbs before querying Supabase and sets public cache headers", async () => {
    const req = {
      headers: new Headers(),
      nextUrl: new URL(
        "https://herbally.app/api/herbs/calculator-prefill?slug=aconite&locale=en"
      ),
    } as unknown as NextRequest;

    const res = await GET(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("s-maxage=86400");
    const json = await res.json();
    expect(json.status).toBe("dangerous");
    expect(maybeSingleMock).not.toHaveBeenCalled();
  });

  it("returns prefill metadata from herbs_public for verified herbs", async () => {
    maybeSingleMock.mockResolvedValueOnce({
      data: {
        id: "h1",
        slug: "ginger",
        name: "Ginger",
        name_fr: "Gingembre",
        dosage_adult: "500 mg daily",
        dosage_forms: ["capsule"],
        provenance: {
          verification_method: "primary_source",
          verification_status: "verified",
          verified_by: "Editorial Team",
          verified_source_count: 3,
        },
        translations: {},
        is_published: true,
      },
      error: null,
    });

    const req = {
      headers: new Headers(),
      nextUrl: new URL(
        "https://herbally.app/api/herbs/calculator-prefill?slug=ginger&locale=fr"
      ),
    } as unknown as NextRequest;

    const res = await GET(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toMatchObject({
      status: "ok",
      prefill: {
        slug: "ginger",
        herbName: "Gingembre",
        adultDose: "500",
        doseUnit: "mg",
        verified: true,
      },
    });
  });
});
