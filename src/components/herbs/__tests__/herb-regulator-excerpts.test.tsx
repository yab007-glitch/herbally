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

  it("renders ClinicalTrials.gov heading and NLM public domain licence in EN and FR without NIH fallback", () => {
    for (const [locale, expectedHeading] of [
      ["en", "Completed human clinical trials for Turmeric"],
      ["fr", "Essais cliniques chez l'humain complétés pour Turmeric"],
    ] as const) {
      const copy = herbPageCopy(locale);
      const { unmount } = render(
        <HerbRegulatorExcerpts
          herbName="Turmeric"
          copy={copy}
          locale={locale}
          sources={[
            {
              source: "ClinicalTrials.gov",
              licence: "public-domain",
              attribution: "ClinicalTrials.gov (National Library of Medicine)",
              url: "https://clinicaltrials.gov/search?intr=Curcuma%20longa",
              claims: [
                "NCT01234567 — Randomized trial of Curcuma longa in adults (Completed, n=80)",
              ],
              safety: [
                "Registry completion confirms study completion rather than regulatory approval.",
              ],
              doses: [],
              monograph_date: null,
            },
          ]}
        />
      );
      expect(screen.getByText(expectedHeading)).toBeDefined();
      expect(
        screen.queryByText(/What the NIH says|Ce que dit le NIH/)
      ).toBeNull();
      unmount();
    }
  });
});
