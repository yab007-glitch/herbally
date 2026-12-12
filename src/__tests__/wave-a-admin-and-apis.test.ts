import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
const getAdminAccessMock = vi.fn();
const createAdminClientMock = vi.fn();
const rateLimitMock = vi.fn(async (..._args: unknown[]) => ({
  success: true,
  remaining: 29,
}));
const getAnonClientMock = vi.fn();

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
  redirect: vi.fn(),
}));

vi.mock("@/lib/auth/admin-guard", () => ({
  getAdminAccess: () => getAdminAccessMock(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => createAdminClientMock(),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: (...args: unknown[]) => rateLimitMock(...args),
  rateLimitLocal: (...args: unknown[]) => rateLimitMock(...args),
  rateLimitKey: (route: string, ip: string) => `${route}:${ip}`,
  getRateLimitBackend: () =>
    (process.env.RATE_LIMIT_BACKEND || "memory").trim().toLowerCase() ||
    "memory",
}));

vi.mock("@/lib/supabase/anonymous", () => ({
  getAnonClient: () => getAnonClientMock(),
}));

describe("Wave A admin guards & API hardening", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAdminAccessMock.mockResolvedValue({ status: "unauthorized" });
  });

  it("blocks unauthorized access to every admin page before calling createAdminClient()", async () => {
    const { default: AdminOverviewPage } =
      await import("@/app/[locale]/admin/page");
    const { default: AdminUsersPage } =
      await import("@/app/[locale]/admin/users/page");
    const { default: AdminHerbsPage } =
      await import("@/app/[locale]/admin/herbs/page");
    const { default: AdminInteractionsPage } =
      await import("@/app/[locale]/admin/interactions/page");
    const { default: AdminPubmedReviewPage } =
      await import("@/app/[locale]/admin/pubmed-review/page");
    const { default: NewHerbPage } =
      await import("@/app/[locale]/admin/herbs/new/page");

    await expect(AdminOverviewPage()).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(AdminUsersPage()).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(
      AdminHerbsPage({ searchParams: Promise.resolve({}) })
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(AdminInteractionsPage()).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(
      AdminPubmedReviewPage({ searchParams: Promise.resolve({}) })
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(NewHerbPage()).rejects.toThrow("NEXT_NOT_FOUND");

    expect(createAdminClientMock).not.toHaveBeenCalled();
  });

  it("sets Cache-Control: no-store on /api/herbs/search when ?locale= is omitted and public s-maxage when explicit", async () => {
    const emptyChain = {
      select: () => emptyChain,
      eq: () => emptyChain,
      overlaps: () => emptyChain,
      or: () => emptyChain,
      limit: () => Promise.resolve({ data: [], error: null }),
    };
    getAnonClientMock.mockReturnValue({ from: () => emptyChain });

    const { GET } = await import("@/app/api/herbs/search/route");

    const noLocaleRes = await GET(
      new NextRequest("https://herbally.app/api/herbs/search?q=turmeric", {
        headers: { "x-locale": "fr" },
      })
    );
    expect(noLocaleRes.headers.get("Cache-Control")).toBe("no-store");

    const explicitLocaleRes = await GET(
      new NextRequest(
        "https://herbally.app/api/herbs/search?q=turmeric&locale=fr"
      )
    );
    expect(explicitLocaleRes.headers.get("Cache-Control")).toContain(
      "public, s-maxage=300"
    );
    expect(explicitLocaleRes.headers.get("Vary")).toBeNull();
  });

  it("exempts Docker loopback /api/health checks from the public IP rate limit bucket", async () => {
    const healthChain = {
      select: () => healthChain,
      limit: () => healthChain,
      abortSignal: () => Promise.resolve({ error: null }),
    };
    getAnonClientMock.mockReturnValue({ from: () => healthChain });

    const { GET } = await import("@/app/api/health/route");

    const loopbackReq = new NextRequest("http://127.0.0.1:3000/api/health", {
      headers: { host: "127.0.0.1:3000" },
    });
    const res = await GET(loopbackReq);
    expect([200, 503]).toContain(res.status);
    expect(rateLimitMock).not.toHaveBeenCalled();

    const proxiedReq = new NextRequest("https://herbally.app/api/health", {
      headers: {
        host: "127.0.0.1:3000",
        "cf-connecting-ip": "203.0.113.10",
      },
    });
    await GET(proxiedReq);
    expect(rateLimitMock).toHaveBeenCalledTimes(1);
  });
});
