import { describe, expect, it } from "vitest";
import { HERB_SEO_OVERRIDES, getHerbSeoOverride } from "../herb-seo-overrides";
import {
  fitTitle,
  RENDERED_TITLE_MAX,
  renderedTitleLength,
} from "@/lib/seo/fit-title";
import { truncateDescription } from "@/lib/seo/truncate-description";

const EXPECTED_SLUGS = [
  "sandalwood",
  "damakese-ethiopian",
  "clary-sage",
  "withania-coagulans",
  "sanguinaria-canadensis-herb",
  "melilot",
  "jamaican-bissy",
  "fagara-root",
  "koseret-ethiopian",
  "acapulco",
  "mondia-whitei",
  "mandragora-officinarum-herb",
  "taxus-brevifolia",
  "crotalaria-retusa",
  "ageratum-conyzoides",
  "candida-parapsilosis",
  "indian-kalonji-seed",
  "mahkota-dewa",
  "dalbergia-latifolia",
  "pseudowintera-colorata",
  "orthosiphon-stamineus",
  "juniper-communis",
  "corchorus-olitorius",
  "guiera-senegalensis",
  "detarium-senegalense",
  "tetrapleura-tetraptera",
  "securinega-virosa",
  "syzygium-cumini",
  "vietnamese-coriander",
  "watermint",
  "entada-africana",
  "huanarpo-macho",
  "epilobium-parviflorum",
  "quassia-wood",
  "enoki",
  "piper-cubeba",
  "dandelion",
  "melaleuca-cajuputi",
  "frangula-purshiana",
  "lemon-basil",
  "pea-analgesic",
  "casimiroa-edulis",
  "erythrina-abyssinica",
  "bleeding-heart",
  "uziza-leaf",
  "coffee-senna",
  "endod-ethiopian",
  "cowslip",
  "telfairia-occidentalis",
  "macadamia-nut-oil",
  "ephedra-sinica",
  "kratom",
  "betel-leaf",
  "sceletium",
  "agrocybe-aegerita",
  "chaya",
  "maca",
  "red-maca",
  "mobola-plum",
  "polyalthia-longifolia",
  "mountain-sagebrush",
  "salvia-divinorum",
  "buah-merah",
  "salvia-leucantha",
  "cinnamomum-cassia-presl",
  "wrightia-tinctoria",
  "paullinia-pinnata",
  "schisandra",
  "prosopis-africana",
  "morinda-lucida",
  "alchornea",
  "combretum-micranthum",
  "black-seed",
  "nigella-oil",
  "carissa-african",
  "turmeric",
  "ashwagandha",
  "st-johns-wort",
  "ginkgo-biloba",
  "milk-thistle",
  "valerian",
  "ginger",
  "garlic",
  "ginseng",
  "green-tea",
  "licorice-root",
  "chamomile",
  "lavender",
  "rhodiola",
  "berberine",
  "echinacea",
  "peppermint",
  "hawthorn",
  "black-cohosh",
  "saw-palmetto",
  "feverfew",
  "elderberry",
  "passionflower",
  "kava",
  "goldenseal",
  "dong-quai",
  "astragalus",
  "boswellia",
  "lions-mane",
  "reishi",
  "lemon-balm",
  "nettle",
  "cranberry",
  "cinnamon",
  "fenugreek",
  "moringa",
  "holy-basil",
  "marshmallow-root",
  "slippery-elm",
  "mullein",
  "oregano",
  "rosemary",
  "thyme",
  "sage",
  "evening-primrose",
  "red-clover",
  "cats-claw",
  "bacopa",
  "cordyceps",
  "chaga",
  "chicory",
  "stillingia-root",
  "iberis-amara-herb",
  "liriope-spicata",
  "waltheria-indica",
  "lippia-multiflora",
  "detarium-microcarpum",
  "bridelia-ferruginea",
  "artemisia-californica",
  "crateva-nurvala",
  "securidaca-longipedunculata",
  "devils-claw",
  "pygeum",
  "horsetail-equisetum",
  "uva-ursi",
  "white-willow",
  "meadowsweet",
  "skullcap",
  "hops",
  "turkey-tail",
] as const;

describe("herb SEO overrides (Page-1 zero-CTR snippets)", () => {
  it("defines bilingual overrides for all 145 target GSC breakout slugs", () => {
    expect(Object.keys(HERB_SEO_OVERRIDES).sort()).toEqual(
      [...EXPECTED_SLUGS].sort()
    );
    for (const slug of EXPECTED_SLUGS) {
      expect(getHerbSeoOverride(slug, "en")).not.toBeNull();
      expect(getHerbSeoOverride(slug, "fr")).not.toBeNull();
    }
    expect(getHerbSeoOverride("nonexistent-herb-slug", "en")).toBeNull();
    expect(getHerbSeoOverride("nonexistent-herb-slug", "fr")).toBeNull();
  });

  it("keeps every EN and FR metaTitle <= 60 chars (raw & rendered) without fitTitle clamping", () => {
    for (const slug of EXPECTED_SLUGS) {
      for (const locale of ["en", "fr"] as const) {
        const override = getHerbSeoOverride(slug, locale);
        expect(override, `${slug} [${locale}]`).not.toBeNull();
        if (!override) continue;

        expect(
          override.metaTitle.length,
          `${slug} [${locale}] raw metaTitle length`
        ).toBeLessThanOrEqual(RENDERED_TITLE_MAX);

        expect(
          renderedTitleLength(override.metaTitle),
          `${slug} [${locale}] HTML-escaped metaTitle length`
        ).toBeLessThanOrEqual(RENDERED_TITLE_MAX);

        const fitted = fitTitle([override.metaTitle]);
        const fittedText =
          typeof fitted === "string"
            ? fitted
            : fitted && typeof fitted === "object" && "absolute" in fitted
              ? String(fitted.absolute)
              : "";
        expect(fittedText, `${slug} [${locale}] should not be clamped`).toBe(
          override.metaTitle
        );
      }
    }
  });

  it("keeps every EN and FR metaDescription within [90, 158] chars without truncation", () => {
    for (const slug of EXPECTED_SLUGS) {
      for (const locale of ["en", "fr"] as const) {
        const override = getHerbSeoOverride(slug, locale);
        expect(override, `${slug} [${locale}]`).not.toBeNull();
        if (!override) continue;

        expect(
          override.metaDescription.length,
          `${slug} [${locale}] min description length`
        ).toBeGreaterThanOrEqual(90);

        expect(
          override.metaDescription.length,
          `${slug} [${locale}] max description length`
        ).toBeLessThanOrEqual(158);

        expect(
          truncateDescription(override.metaDescription, 158),
          `${slug} [${locale}] description should pass through untruncated`
        ).toBe(override.metaDescription);
      }
    }
  });

  it("uses safety-first toxicity warning copy for quarantined and non-herb entries", () => {
    const en = getHerbSeoOverride("sanguinaria-canadensis-herb", "en");
    const fr = getHerbSeoOverride("sanguinaria-canadensis-herb", "fr");

    expect(en?.metaTitle).toMatch(/toxic|warning/i);
    expect(en?.metaDescription).toMatch(/sanguinarine|black salve|unsafe/i);
    expect(fr?.metaTitle).toMatch(/toxicité|danger/i);
    expect(fr?.metaDescription).toMatch(/sanguinarine|black salve|interdit/i);

    for (const toxicSlug of [
      "mandragora-officinarum-herb",
      "taxus-brevifolia",
      "crotalaria-retusa",
      "ageratum-conyzoides",
      "ephedra-sinica",
      "kratom",
      "betel-leaf",
      "stillingia-root",
    ]) {
      const enTox = getHerbSeoOverride(toxicSlug, "en");
      const frTox = getHerbSeoOverride(toxicSlug, "fr");
      expect(enTox?.metaTitle).toMatch(/toxic|fatal|poison|hazard|risk/i);
      expect(enTox?.metaDescription).toMatch(/unsafe|never ingest/i);
      expect(frTox?.metaTitle).toMatch(
        /toxique|toxicité|poison|danger|hépatotoxique|risque/i
      );
      expect(frTox?.metaDescription).toMatch(
        /toxique|interdite|dangereux|évité|déconseillé/i
      );
    }

    const candidaEn = getHerbSeoOverride("candida-parapsilosis", "en");
    const candidaFr = getHerbSeoOverride("candida-parapsilosis", "fr");
    expect(candidaEn?.metaTitle).toMatch(/yeast.*not herb/i);
    expect(candidaFr?.metaTitle).toMatch(/levure.*non une plante/i);
  });
});
