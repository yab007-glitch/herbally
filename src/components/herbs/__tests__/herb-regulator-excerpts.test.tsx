import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { HerbRegulatorExcerpts } from "../herb-regulator-excerpts";
import { herbPageCopy } from "@/lib/i18n/herb-page-copy";

describe("HerbRegulatorExcerpts EMA source alias handling", () => {
  it("renders European Medicines Agency heading & licence for both canonical and short EMA source names", () => {
    const copy = herbPageCopy("en");
    for (const sourceName of [
      "EMA",
      "EMA HMPC",
      "European Medicines Agency (HMPC)",
    ]) {
      const { unmount } = render(
        <HerbRegulatorExcerpts
          herbName="Milk Thistle"
          copy={copy}
          sources={[
            {
              source: sourceName,
              licence: "EMA Legal Notice",
              attribution: null,
              url: "https://www.ema.europa.eu/en/documents/herbal-monograph/final-european-union-herbal-monograph-silybum-marianum-l-gaertn-fructus_en.pdf",
              claims: [
                "Traditional herbal medicinal product for the symptomatic relief of digestive disorders.",
              ],
              safety: ["Hypersensitivity to the active substance."],
              doses: [],
              monograph_date: "2018-06-05",
            },
          ]}
        />
      );
      expect(
        screen.getByText(
          "What the European Medicines Agency says about Milk Thistle"
        )
      ).toBeDefined();
      expect(
        screen.queryByText("What the NIH says about Milk Thistle")
      ).toBeNull();
      unmount();
    }
  });
});
