import { describe, expect, it } from "vitest";
import { COMPARE_SEO_OVERRIDES, getCompareSeoOverride } from "../compare-seo";
import {
  fitTitle,
  RENDERED_TITLE_MAX,
  renderedTitleLength,
} from "@/lib/seo/fit-title";
import { truncateDescription } from "@/lib/seo/truncate-description";

describe("compare page SEO overrides", () => {
  it("keeps all EN/FR comparison metadata within strict SERP bounds", () => {
    const pairs = Object.keys(COMPARE_SEO_OVERRIDES);
    expect(pairs.length).toBeGreaterThanOrEqual(8);
    for (const pair of pairs) {
      const [slug1, slug2] = pair.split("/vs/");
      for (const locale of ["en", "fr"] as const) {
        const entry = getCompareSeoOverride(slug1, slug2, locale);
        expect(entry, `${pair} [${locale}]`).not.toBeNull();
        if (!entry) continue;

        expect(
          renderedTitleLength(entry.metaTitle),
          `${pair} [${locale}] rendered metaTitle <= ${RENDERED_TITLE_MAX}`
        ).toBeLessThanOrEqual(RENDERED_TITLE_MAX);
        const fitted = fitTitle([entry.metaTitle]);
        const fittedText =
          typeof fitted === "string"
            ? fitted
            : fitted && typeof fitted === "object" && "absolute" in fitted
              ? String(fitted.absolute)
              : "";
        expect(fittedText).toBe(entry.metaTitle);

        expect(
          entry.metaDescription.length,
          `${pair} [${locale}] min description`
        ).toBeGreaterThanOrEqual(90);
        expect(
          entry.metaDescription.length,
          `${pair} [${locale}] max description`
        ).toBeLessThanOrEqual(158);
        expect(truncateDescription(entry.metaDescription, 158)).toBe(
          entry.metaDescription
        );
      }
    }
  });
});
