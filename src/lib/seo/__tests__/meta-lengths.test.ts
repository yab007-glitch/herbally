import { describe, expect, it } from "vitest";
import enServer from "@/lib/i18n/dictionaries/en/server.json";
import frServer from "@/lib/i18n/dictionaries/fr/server.json";

describe("SEO meta description length guard", () => {
  it("keeps every EN and FR server meta description non-empty and <= 158 chars", () => {
    for (const [locale, dict] of [
      ["en", enServer],
      ["fr", frServer],
    ] as const) {
      const meta = dict.meta as Record<string, string>;
      for (const [key, value] of Object.entries(meta)) {
        if (!key.endsWith("Desc") && key !== "appDescription") continue;
        expect(
          value.trim().length,
          `${locale}.meta.${key} empty`
        ).toBeGreaterThan(20);
        expect(
          value.length,
          `${locale}.meta.${key} exceeds 158 chars (${value.length}): ${value}`
        ).toBeLessThanOrEqual(158);
      }
    }
  });
});
