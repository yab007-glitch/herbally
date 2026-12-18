import { describe, expect, it } from "vitest";
import {
  INTERACTION_HUB_SEO_OVERRIDES,
  getInteractionHubSeoOverride,
} from "../interaction-hub-seo";
import {
  fitTitle,
  RENDERED_TITLE_MAX,
  renderedTitleLength,
} from "@/lib/seo/fit-title";
import { truncateDescription } from "@/lib/seo/truncate-description";

describe("interaction hub SEO overrides", () => {
  it("provides valid bilingual metadata within rendered limits for all 12 hubs", () => {
    const slugs = Object.keys(INTERACTION_HUB_SEO_OVERRIDES);
    expect(slugs.length).toBeGreaterThanOrEqual(12);
    for (const slug of slugs) {
      for (const locale of ["en", "fr"] as const) {
        const entry = getInteractionHubSeoOverride(slug, locale);
        expect(entry, `${slug} [${locale}]`).not.toBeNull();
        if (!entry) continue;

        expect(
          renderedTitleLength(entry.metaTitle),
          `${slug} [${locale}] rendered metaTitle <= ${RENDERED_TITLE_MAX}`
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
          `${slug} [${locale}] min description`
        ).toBeGreaterThanOrEqual(90);
        expect(
          entry.metaDescription.length,
          `${slug} [${locale}] max description`
        ).toBeLessThanOrEqual(158);
        expect(truncateDescription(entry.metaDescription, 158)).toBe(
          entry.metaDescription
        );
      }
    }
  });
});
