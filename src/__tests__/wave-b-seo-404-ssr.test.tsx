import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { InteractionPair } from "@/lib/interactions/pairs";
import { resolveCanonicalDrugSlugFromPairs } from "@/lib/interactions/medications";
import {
  findPopularComparison,
  getPopularComparisonsForHerb,
} from "@/lib/data/popular-comparisons";
import { matchGuidesForMedication } from "@/lib/guides/match-herb-guides";
import { buildRssFeed } from "@/lib/rss/build-rss";
import robots from "@/app/robots";
import {
  filterRecentSitemapEntries,
  parseSitemapEntries,
} from "../../scripts/indexnow-core.mjs";

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/components/i18n/localized-link", () => ({
  LocalizedLink: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { HerbDetailTabs } from "@/components/herbs/herb-detail-tabs";

function makePair(overrides: Partial<InteractionPair>): InteractionPair {
  return {
    id: overrides.id ?? "1",
    herbSlug: overrides.herbSlug ?? "ginger",
    herbName: overrides.herbName ?? "Ginger",
    herbScientificName: overrides.herbScientificName ?? "Zingiber officinale",
    drugName: overrides.drugName ?? "Warfarin (Coumadin)",
    localizedDrugName: overrides.localizedDrugName ?? overrides.drugName,
    drugSlug: overrides.drugSlug ?? "warfarin",
    severity: overrides.severity ?? "severe",
    description: overrides.description ?? "Bleeding risk.",
    mechanism: overrides.mechanism ?? null,
    evidenceLevel: overrides.evidenceLevel ?? "B",
    source: overrides.source ?? "NCCIH",
    sourceUrl: overrides.sourceUrl ?? null,
    evidenceNote: overrides.evidenceNote ?? null,
    updatedAt: overrides.updatedAt ?? "2026-12-01T00:00:00Z",
    hasFr: overrides.hasFr ?? true,
    publicationStatus: overrides.publicationStatus ?? "published",
  };
}

describe("Wave B: 404 recovery, SSR indexability, SEO & caching", () => {
  describe("404 recovery via resolveCanonicalDrugSlugFromPairs", () => {
    const samplePairs: InteractionPair[] = [
      makePair({
        drugName: "Digoxin",
        localizedDrugName: "Digoxine",
        drugSlug: "digoxin",
      }),
      makePair({
        drugName: "Cyclosporine",
        localizedDrugName: "Ciclosporine",
        drugSlug: "cyclosporine",
      }),
      makePair({
        drugName: "Antidepressants (SSRIs)",
        localizedDrugName: "Antidépresseurs (ISRS)",
        drugSlug: "antidepressants",
      }),
      makePair({
        drugName: "Antihypertensives",
        localizedDrugName: "Antihypertenseurs",
        drugSlug: "antihypertensives",
      }),
      makePair({
        drugName: "Hormone replacement therapy",
        localizedDrugName: "Hormonothérapie substitutive",
        drugSlug: "hormone-replacement-therapy",
      }),
      makePair({
        drugName: "Thiazide and loop diuretics",
        localizedDrugName: "Diurétiques hypokaliémiants",
        drugSlug: "thiazide-and-loop-diuretics",
      }),
      makePair({
        drugName: "Sedatives and barbiturates",
        localizedDrugName: "Sédatifs et barbituriques",
        drugSlug: "sedatives-and-barbiturates",
      }),
      makePair({
        drugName: "Warfarin (Coumadin)",
        localizedDrugName: "Warfarine (Coumadin)",
        drugSlug: "warfarin",
      }),
      makePair({
        drugName: "Metformin (Glucophage)",
        localizedDrugName: "Metformine (Glucophage)",
        drugSlug: "metformin",
      }),
      makePair({
        herbSlug: "red-yeast-rice",
        drugName: "Hepatotoxic drugs",
        localizedDrugName: "Médicaments hépatotoxiques",
        drugSlug: "hepatotoxic-drugs",
      }),
    ];

    it.each([
      ["digoxine", "digoxin"],
      ["ciclosporine", "cyclosporine"],
      ["antid%C3%A9presseurs%20(isrs)", "antidepressants"],
      ["antihypertenseurs", "antihypertensives"],
      ["hormonoth%C3%A9rapie%20substitutive", "hormone-replacement-therapy"],
      [
        "diur%C3%A9tiques%20hypokali%C3%A9miants",
        "thiazide-and-loop-diuretics",
      ],
      ["s%C3%A9datifs%20et%20barbituriques", "sedatives-and-barbiturates"],
      ["warfarine%20(coumadin)", "warfarin"],
      ["metformin%20(glucophage)", "metformin"],
      ["hepatotoxic%20drugs", "hepatotoxic-drugs"],
      [
        "diuretics%20(thiazide%20and%20loop%20diuretics)",
        "thiazide-and-loop-diuretics",
      ],
    ])("maps live 404 drug segment %s -> %s", (raw, expected) => {
      expect(resolveCanonicalDrugSlugFromPairs(raw, samplePairs)).toBe(
        expected
      );
    });

    it("returns null for already-canonical slugs and unknown garbage", () => {
      expect(
        resolveCanonicalDrugSlugFromPairs("warfarin", samplePairs)
      ).toBeNull();
      expect(
        resolveCanonicalDrugSlugFromPairs("not-a-real-drug", samplePairs)
      ).toBeNull();
      expect(
        resolveCanonicalDrugSlugFromPairs("%E0%A4%A", samplePairs)
      ).toBeNull();
    });
  });

  describe("SSR indexability of HerbDetailTabs", () => {
    it("renders all 5 monograph tab panels in initial SSR HTML while hiding inactive panels", () => {
      const html = renderToStaticMarkup(
        <HerbDetailTabs
          tabs={[
            { key: "overview", content: <p>OVERVIEW_SSR_MARKER</p> },
            { key: "uses", content: <p>USES_SSR_MARKER</p> },
            { key: "science", content: <p>SCIENCE_SSR_MARKER</p> },
            { key: "dosage", content: <p>DOSAGE_SSR_MARKER</p> },
            { key: "safety", content: <p>SAFETY_SSR_MARKER</p> },
          ]}
        />
      );
      expect(html).toContain("OVERVIEW_SSR_MARKER");
      expect(html).toContain("USES_SSR_MARKER");
      expect(html).toContain("SCIENCE_SSR_MARKER");
      expect(html).toContain("DOSAGE_SSR_MARKER");
      expect(html).toContain("SAFETY_SSR_MARKER");
      expect(html).toContain('id="herb-tab-panel-safety"');
      expect(html).not.toContain("sticky top-14");
    });
  });

  describe("Compare canonicalization & FR partner localization", () => {
    it("identifies canonical vs reversed curated comparisons", () => {
      expect(findPopularComparison("turmeric", "ginger").status).toBe(
        "canonical"
      );
      const reversed = findPopularComparison("ginger", "turmeric");
      expect(reversed.status).toBe("reversed");
      if (reversed.status === "reversed") {
        expect(reversed.pair).toEqual({ slug1: "turmeric", slug2: "ginger" });
      }
      expect(
        findPopularComparison("random-herb-a", "random-herb-b").status
      ).toBe("uncategorized");
    });

    it("localizes partner labels in French including skullcap/hops and newly localized slugs", () => {
      const frLinks = getPopularComparisonsForHerb("turmeric", 4, "fr");
      expect(frLinks.some((l) => l.partnerLabel === "Gingembre")).toBe(true);

      expect(findPopularComparison("skullcap", "hops").status).toBe(
        "canonical"
      );
      expect(findPopularComparison("hops", "skullcap").status).toBe("reversed");

      const skullcapFr = getPopularComparisonsForHerb("skullcap", 4, "fr");
      expect(skullcapFr.some((l) => l.partnerLabel === "Houblon")).toBe(true);

      const hopsFr = getPopularComparisonsForHerb("hops", 8, "fr");
      expect(hopsFr.some((l) => l.partnerLabel === "Scutellaire")).toBe(true);

      const basilFr = getPopularComparisonsForHerb("thai-basil", 4, "fr");
      expect(
        basilFr.some((l) => l.partnerLabel === "Basilic citron (Kemangi)")
      ).toBe(true);
      const kemangiFr = getPopularComparisonsForHerb("kemangi-indo", 4, "fr");
      expect(kemangiFr.some((l) => l.partnerLabel === "Basilic thaï")).toBe(
        true
      );
      const selfhealFr = getPopularComparisonsForHerb("selfheal-herb", 4, "fr");
      expect(selfhealFr.some((l) => l.partnerLabel === "Sauge des prés")).toBe(
        true
      );
      const salviaFr = getPopularComparisonsForHerb(
        "salvia-pratensis",
        4,
        "fr"
      );
      expect(salviaFr.some((l) => l.partnerLabel === "Brunelle commune")).toBe(
        true
      );
      const kelpFr = getPopularComparisonsForHerb("kelp", 4, "fr");
      expect(
        kelpFr.some(
          (l) => l.partnerLabel === "Goémon noir (Ascophyllum nodosum)"
        )
      ).toBe(true);
    });
  });

  describe("Medication guide matching, RSS sorting, robots & IndexNow delta", () => {
    it("matches blood thinner guides for Warfarin", () => {
      const slugs = matchGuidesForMedication("Warfarin (Coumadin)").map(
        (g) => g.slug
      );
      expect(slugs).toContain("herbs-and-blood-thinners");
      expect(slugs).toContain("herbs-to-stop-before-surgery");
    });

    it("sorts RSS items in descending pubDate order", () => {
      const xml = buildRssFeed("en");
      const dates = Array.from(
        xml.matchAll(/<pubDate>([^<]+)<\/pubDate>/g)
      ).map((m) => Date.parse(m[1]));
      expect(dates.length).toBeGreaterThan(5);
      for (let i = 1; i < dates.length; i += 1) {
        expect(dates[i - 1]).toBeGreaterThanOrEqual(dates[i]);
      }
    });

    it("disallows faceted filter queries and private/embed/auth routes in robots.ts", () => {
      const config = robots();
      const firstRule = Array.isArray(config.rules)
        ? config.rules[0]
        : config.rules;
      const disallow = Array.isArray(firstRule.disallow)
        ? firstRule.disallow
        : [];
      for (const pattern of [
        "/*?sort=",
        "/*?evidence=",
        "/*?review=",
        "/*?category=",
        "/embed/",
        "/garden",
        "/login",
        "/register",
      ]) {
        expect(disallow).toContain(pattern);
      }
    });

    it("filters IndexNow entries to hubs + recently modified URLs when sinceHours is set", () => {
      const xml = `<urlset>
        <url><loc>https://herbally.app/</loc><lastmod>2026-01-01T00:00:00Z</lastmod></url>
        <url><loc>https://herbally.app/herbs/recent</loc><lastmod>2026-12-06T10:00:00Z</lastmod></url>
        <url><loc>https://herbally.app/herbs/old</loc><lastmod>2026-01-01T00:00:00Z</lastmod></url>
      </urlset>`;
      const entries = parseSitemapEntries(xml);
      const filtered = filterRecentSitemapEntries(entries, {
        sinceHours: 72,
        now: Date.parse("2026-12-06T12:00:00Z"),
      });
      expect(filtered).toContain("https://herbally.app/");
      expect(filtered).toContain("https://herbally.app/herbs/recent");
      expect(filtered).not.toContain("https://herbally.app/herbs/old");
    });
  });
});
