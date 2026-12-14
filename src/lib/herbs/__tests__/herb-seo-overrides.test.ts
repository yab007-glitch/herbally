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
] as const;

describe("herb SEO overrides (Page-1 zero-CTR snippets)", () => {
  it("defines bilingual overrides for all 11 target GSC breakout slugs", () => {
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

  it("uses safety-first toxicity warning copy for quarantined bloodroot", () => {
    const en = getHerbSeoOverride("sanguinaria-canadensis-herb", "en");
    const fr = getHerbSeoOverride("sanguinaria-canadensis-herb", "fr");

    expect(en?.metaTitle).toMatch(/toxic|warning/i);
    expect(en?.metaDescription).toMatch(/sanguinarine|black salve|unsafe/i);
    expect(fr?.metaTitle).toMatch(/toxicité|danger/i);
    expect(fr?.metaDescription).toMatch(/sanguinarine|black salve|interdit/i);
  });
});
