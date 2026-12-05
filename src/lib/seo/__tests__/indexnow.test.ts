import { describe, expect, it } from "vitest";
import { buildIndexNowUrlBatches, parseSitemapUrls } from "@/lib/seo/indexnow";

describe("IndexNow sitemap parser and batch builder", () => {
  it("parses <loc> URLs cleanly without duplicates", () => {
    const xml = `<?xml version="1.0"?>
      <urlset>
        <url><loc>https://herbally.app/</loc></url>
        <url><loc>https://herbally.app/guides/herbs-and-blood-thinners</loc></url>
        <url><loc>https://herbally.app/</loc></url>
      </urlset>`;
    expect(parseSitemapUrls(xml)).toEqual([
      "https://herbally.app/",
      "https://herbally.app/guides/herbs-and-blood-thinners",
    ]);
  });

  it("prioritizes homepage, hubs, guides, symptoms, comparisons ahead of long-tail herbs and filters foreign hosts", () => {
    const batches = buildIndexNowUrlBatches(
      [
        "https://herbally.app/herbs/ginger",
        "https://herbally.app/compare/turmeric/vs/ginger",
        "https://herbally.app/symptoms/sleep",
        "https://herbally.app/guides/herbs-and-blood-thinners",
        "https://herbally.app/",
        "https://evil.example/phishing",
      ],
      { maxBatchSize: 5 }
    );

    const flat = batches.flat();
    expect(flat).not.toContain("https://evil.example/phishing");
    expect(flat).not.toContain(
      "https://herbally.app/interactions/ginger/warfarin"
    );
    expect(flat[0]).toBe("https://herbally.app/");
    expect(
      flat.indexOf("https://herbally.app/guides/herbs-and-blood-thinners")
    ).toBeLessThan(
      flat.indexOf("https://herbally.app/compare/turmeric/vs/ginger")
    );
    expect(
      flat.indexOf("https://herbally.app/compare/turmeric/vs/ginger")
    ).toBeLessThan(flat.indexOf("https://herbally.app/herbs/ginger"));
    expect(flat).toContain("https://herbally.app/rss-fr.xml");
    expect(batches[0].length).toBeLessThanOrEqual(5);
  });
});
