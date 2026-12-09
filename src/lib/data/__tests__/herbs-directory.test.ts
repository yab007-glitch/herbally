import { beforeEach, describe, expect, it, vi } from "vitest";

const getAnonClientMock = vi.fn();
const getCachedPublishedHerbCountMock = vi.fn();

vi.mock("@/lib/supabase/anonymous", () => ({
  getAnonClient: () => getAnonClientMock(),
}));

vi.mock("@/lib/data/herb-count", () => ({
  getCachedPublishedHerbCount: () => getCachedPublishedHerbCountMock(),
}));

import {
  DIRECTORY_TTL_SECONDS,
  fetchFilteredDirectoryPage,
} from "../herbs-directory";

describe("herbs-directory caching helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCachedPublishedHerbCountMock.mockResolvedValue(3122);
  });

  it("uses a 1-hour (3600s) cache TTL", () => {
    expect(DIRECTORY_TTL_SECONDS).toBe(3600);
  });

  it("paginates and filters cleanly while using the cached exact count for unfiltered pages", async () => {
    const calls: Array<{ method: string; args: unknown[] }> = [];
    const chain = {
      select: (...args: unknown[]) => {
        calls.push({ method: "select", args });
        return chain;
      },
      eq: (...args: unknown[]) => {
        calls.push({ method: "eq", args });
        return chain;
      },
      in: (...args: unknown[]) => {
        calls.push({ method: "in", args });
        return chain;
      },
      order: (...args: unknown[]) => {
        calls.push({ method: "order", args });
        return chain;
      },
      range: (...args: unknown[]) => {
        calls.push({ method: "range", args });
        return Promise.resolve({
          data: [
            {
              id: "h-1",
              slug: "turmeric",
              name: "Turmeric",
              scientific_name: "Curcuma longa",
              description: "Warm rhizome.",
              traditional_uses: ["Digestion", "Joints"],
              pregnancy_safe: false,
              nursing_safe: true,
              image_url: null,
              evidence_level: "A",
              provenance: null,
              translations: {
                fr: { name: "Curcuma", description: "Rhizome." },
              },
              herb_categories: { name: "Spices" },
            },
          ],
          count: 3000,
          error: null,
        });
      },
    };
    getAnonClientMock.mockReturnValue({ from: () => chain });

    // Unfiltered page 3 in French -> range(40, 59), exact count from cached count
    const unfiltered = await fetchFilteredDirectoryPage(
      "fr",
      3,
      "",
      "name",
      "",
      ""
    );
    expect(unfiltered.total).toBe(3122);
    expect(unfiltered.herbs).toHaveLength(1);
    expect(unfiltered.herbs[0].name).toBe("Curcuma");
    expect(calls).toContainEqual({ method: "range", args: [40, 59] });
    expect(getCachedPublishedHerbCountMock).toHaveBeenCalledTimes(1);

    // Filtered by category + clinical evidence + clinician review -> skips global exactCount
    calls.length = 0;
    const filtered = await fetchFilteredDirectoryPage(
      "en",
      2,
      "cat-spices",
      "evidence",
      "clinical",
      "clinically_reviewed"
    );
    expect(filtered.total).toBe(3000);
    expect(calls).toContainEqual({
      method: "eq",
      args: ["category_id", "cat-spices"],
    });
    expect(calls).toContainEqual({
      method: "in",
      args: ["evidence_level", ["A", "B", "C"]],
    });
    expect(calls).toContainEqual({
      method: "eq",
      args: ["provenance->>review_status", "human_reviewed"],
    });
    expect(calls).toContainEqual({
      method: "order",
      args: ["evidence_level", { ascending: true }],
    });
    expect(calls).toContainEqual({ method: "range", args: [20, 39] });
    expect(getCachedPublishedHerbCountMock).toHaveBeenCalledTimes(1);
  });

  it("throws on PostgREST errors (including PGRST103) so unstable_cache never caches failures", async () => {
    const chain = {
      select: () => chain,
      eq: () => chain,
      order: () => chain,
      range: () =>
        Promise.resolve({
          data: null,
          count: null,
          error: {
            code: "PGRST103",
            message: "Requested range not satisfiable",
          },
        }),
    };
    getAnonClientMock.mockReturnValue({ from: () => chain });

    await expect(
      fetchFilteredDirectoryPage("en", 999, "", "name", "", "")
    ).rejects.toThrow(/Requested range not satisfiable/i);
  });
});
