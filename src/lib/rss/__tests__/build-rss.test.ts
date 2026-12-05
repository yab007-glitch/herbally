import { describe, expect, it } from "vitest";
import { buildRssFeed } from "../build-rss";
import { publishedGuides } from "@/lib/guides/guides";

describe("bilingual RSS feeds", () => {
  it("builds valid English RSS with all published guides and core hubs", () => {
    const xml = buildRssFeed("en");
    const guides = publishedGuides();
    expect(xml).toContain("<language>en-ca</language>");
    expect(xml).toContain('href="https://herbally.app/rss.xml"');
    expect(xml).toContain(
      "https://herbally.app/guides/herbs-and-statins-cholesterol-medications"
    );
    expect(xml).toContain("https://herbally.app/compare");
    expect(xml).toContain("https://herbally.app/symptoms");
    expect(xml.toLowerCase()).not.toContain("washout planner");
    expect(xml).not.toContain("contact@herbally.app");

    for (const guide of guides) {
      expect(xml).toContain(`https://herbally.app/guides/${guide.slug}`);
    }
  });

  it("builds valid French RSS with localized /fr URLs and all published guides", () => {
    const xml = buildRssFeed("fr");
    const guides = publishedGuides();
    expect(xml).toContain("<language>fr-ca</language>");
    expect(xml).toContain('href="https://herbally.app/rss-fr.xml"');
    expect(xml).toContain("https://herbally.app/fr/herbs");
    expect(xml).toContain("https://herbally.app/fr/compare");

    for (const guide of guides) {
      expect(xml).toContain(`https://herbally.app/fr/guides/${guide.slug}`);
    }
  });
});
