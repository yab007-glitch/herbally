import { describe, expect, it, vi } from "vitest";
import {
  HOST_OUTAGE_CIRCUIT_BREAKER_THRESHOLD,
  HOST_OUTAGE_MIN_URLS,
  probeUrlsWithHostPacing,
  type ProbeUrlResult,
} from "../../../../scripts/verify-open-data-and-sources";

const noopSleep = async () => {};

describe("verify-open-data-and-sources host-wide outage classification", () => {
  it("classifies host-wide network failures as blocked and trips circuit-breaker after 3 consecutive failures", async () => {
    const urls = Array.from(
      { length: 10 },
      (_, idx) =>
        `https://webprod.hc-sc.gc.ca/nhpid-bdipsn/atReq?atid=herb-${idx}`
    );
    const prober = vi.fn(async (): Promise<ProbeUrlResult> => ({
      kind: "broken",
      reason: "fetch failed (ECONNRESET)",
      isNetworkError: true,
    }));

    const res = await probeUrlsWithHostPacing(urls, {
      prober,
      sleepFn: noopSleep,
    });

    expect(HOST_OUTAGE_MIN_URLS).toBe(3);
    expect(HOST_OUTAGE_CIRCUIT_BREAKER_THRESHOLD).toBe(3);
    expect(prober).toHaveBeenCalledTimes(3);
    expect(res.nonPubmedOk).toBe(0);
    expect(res.brokenUrls).toEqual([]);
    expect(res.botBlocked).toHaveLength(10);
    for (const item of res.botBlocked) {
      expect(item.status).toBe(0);
      expect(item.reason).toContain("host-wide fetch failure");
      expect(item.reason).toContain("webprod.hc-sc.gc.ca");
    }
  });

  it("keeps HTTP 404 and 410 responses fatal in brokenUrls even across many URLs on one host", async () => {
    const urls = [
      "https://example.org/a",
      "https://example.org/b",
      "https://example.org/c",
      "https://example.org/d",
    ];
    const prober = vi.fn(async (url: string): Promise<ProbeUrlResult> => ({
      kind: "broken",
      reason: url.endsWith("/d") ? "HTTP 410" : "HTTP 404",
    }));

    const res = await probeUrlsWithHostPacing(urls, {
      prober,
      sleepFn: noopSleep,
    });

    expect(prober).toHaveBeenCalledTimes(4);
    expect(res.botBlocked).toEqual([]);
    expect(res.brokenUrls).toEqual([
      { url: "https://example.org/a", reason: "HTTP 404" },
      { url: "https://example.org/b", reason: "HTTP 404" },
      { url: "https://example.org/c", reason: "HTTP 404" },
      { url: "https://example.org/d", reason: "HTTP 410" },
    ]);
  });

  it("keeps network errors fatal on mixed hosts where at least one URL returns HTTP 200", async () => {
    const urls = [
      "https://mixed.example.org/1",
      "https://mixed.example.org/2",
      "https://mixed.example.org/3",
      "https://mixed.example.org/4",
    ];
    const prober = vi.fn(async (url: string): Promise<ProbeUrlResult> => {
      if (url.endsWith("/1")) {
        return { kind: "ok", status: 200 };
      }
      return {
        kind: "broken",
        reason: "fetch failed",
        isNetworkError: true,
      };
    });

    const res = await probeUrlsWithHostPacing(urls, {
      prober,
      sleepFn: noopSleep,
    });

    expect(prober).toHaveBeenCalledTimes(4);
    expect(res.nonPubmedOk).toBe(1);
    expect(res.botBlocked).toEqual([]);
    expect(res.brokenUrls).toHaveLength(3);
  });

  it("keeps network errors fatal for small hosts below HOST_OUTAGE_MIN_URLS", async () => {
    const urls = ["https://tiny.example.org/1", "https://tiny.example.org/2"];
    const prober = vi.fn(async (): Promise<ProbeUrlResult> => ({
      kind: "broken",
      reason: "fetch failed",
      isNetworkError: true,
    }));

    const res = await probeUrlsWithHostPacing(urls, {
      prober,
      sleepFn: noopSleep,
    });

    expect(prober).toHaveBeenCalledTimes(2);
    expect(res.botBlocked).toEqual([]);
    expect(res.brokenUrls).toHaveLength(2);
  });

  it("continues classifying post-CF-challenge timeouts as status 403 botBlocked", async () => {
    const urls = [
      "https://ods.od.nih.gov/factsheets/ImmuneFunction-HealthProfessional/",
      "https://ods.od.nih.gov/factsheets/VitaminK-HealthProfessional/",
    ];
    const prober = vi.fn(async (url: string): Promise<ProbeUrlResult> => {
      if (url.includes("ImmuneFunction")) {
        return { kind: "blocked", status: 403, cfChallenge: true };
      }
      return {
        kind: "broken",
        reason: "The operation was aborted due to timeout",
        isTimeout: true,
        isNetworkError: true,
      };
    });

    const res = await probeUrlsWithHostPacing(urls, {
      prober,
      sleepFn: noopSleep,
    });

    expect(res.brokenUrls).toEqual([]);
    expect(res.botBlocked).toEqual([
      {
        url: "https://ods.od.nih.gov/factsheets/ImmuneFunction-HealthProfessional/",
        status: 403,
      },
      {
        url: "https://ods.od.nih.gov/factsheets/VitaminK-HealthProfessional/",
        status: 403,
      },
    ]);
  });
});
