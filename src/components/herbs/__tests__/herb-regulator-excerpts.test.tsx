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

  it("renders native French EMA/Health Canada translations open without lang=en while keeping untranslated NCCIH collapsed with English notice", () => {
    const copy = herbPageCopy("fr");
    const { container } = render(
      <HerbRegulatorExcerpts
        herbName="Curcuma"
        copy={copy}
        locale="fr"
        sources={[
          {
            source: "European Medicines Agency (HMPC)",
            licence: "EMA Legal Notice",
            attribution: "EMA HMPC",
            url: "https://www.ema.europa.eu/en/medicines/herbal/curcumae-longae-rhizoma",
            claims: [
              "Traditional herbal medicinal product used to increase bile flow for the relief of symptoms of indigestion.",
            ],
            safety: ["Contraindicated in obstruction of bile duct."],
            doses: [],
            monograph_date: "2018-09-25",
            translations: {
              fr: {
                claims: [
                  "Médicament traditionnel à base de plantes utilisé pour stimuler le flux biliaire afin de soulager les symptômes d'indigestion.",
                ],
                safety: [
                  "Contre-indiqué en cas d'obstruction des voies biliaires.",
                ],
                source_kind: "verified_translation",
              },
            },
          },
          {
            source: "Health Canada",
            licence: "Open Government Licence – Canada",
            attribution: "Health Canada NHPID",
            url: "https://webprod.hc-sc.gc.ca/nhpid-bdipsn/atReq?atid=turmeric&lang=eng",
            claims: ["Used in Herbal Medicine as an anti-inflammatory."],
            safety: [
              "Consult a health care practitioner if you have gallstones.",
            ],
            doses: [],
            monograph_date: "2024-01-01",
            translations: {
              fr: {
                claims: [
                  "Utilisé en phytothérapie comme anti-inflammatoire pour soulager la douleur articulaire.",
                ],
                safety: [
                  "Consulter un praticien de soins de santé en cas de calculs biliaires.",
                ],
                url: "https://webprod.hc-sc.gc.ca/nhpid-bdipsn/atReq?atid=turmeric&lang=fra",
                source_kind: "official_hc_fr",
              },
            },
          },
          {
            source: "NCCIH",
            licence: "public-domain",
            attribution: "NIH NCCIH",
            url: "https://www.nccih.nih.gov/health/turmeric",
            claims: ["Turmeric has been studied for joint discomfort."],
            safety: ["Generally well tolerated in typical oral amounts."],
            doses: [],
            monograph_date: null,
          },
        ]}
      />
    );

    const sections = Array.from(container.querySelectorAll("section"));
    expect(sections).toHaveLength(3);

    // 1. EMA HMPC translated: open directly, no lang="en", no verbatimQuoteNote, verified translation label.
    const emaSection = sections[0]!;
    expect(emaSection.querySelector("details")).toBeNull();
    expect(emaSection.querySelector('[lang="en"]')).toBeNull();
    expect(emaSection.textContent).toContain("stimuler le flux biliaire");
    expect(emaSection.textContent).toContain("obstruction des voies biliaires");
    expect(emaSection.textContent).not.toContain("increase bile flow");
    expect(emaSection.textContent).toContain(
      "Traduction française vérifiée de"
    );
    if (copy.verbatimQuoteNote) {
      expect(emaSection.textContent).not.toContain(copy.verbatimQuoteNote);
    }

    // 2. Health Canada translated (official_hc_fr): open directly, no lang="en", localized &lang=fra URL, official label.
    const hcSection = sections[1]!;
    expect(hcSection.querySelector("details")).toBeNull();
    expect(hcSection.querySelector('[lang="en"]')).toBeNull();
    expect(hcSection.textContent).toContain("soulager la douleur articulaire");
    expect(hcSection.textContent).toContain("Monographie en français —");
    expect(hcSection.querySelector("a")?.getAttribute("href")).toContain(
      "lang=fra"
    );
    if (copy.verbatimQuoteNote) {
      expect(hcSection.textContent).not.toContain(copy.verbatimQuoteNote);
    }

    // 3. Untranslated NCCIH: stays collapsed in <details>, keeps verbatimQuoteNote and lang="en".
    const nccihSection = sections[2]!;
    expect(nccihSection.querySelector("details")).not.toBeNull();
    expect(nccihSection.querySelectorAll('[lang="en"]').length).toBeGreaterThan(
      0
    );
    expect(nccihSection.textContent).toContain("joint discomfort");
    if (copy.verbatimQuoteNote) {
      expect(nccihSection.textContent).toContain(copy.verbatimQuoteNote);
    }
  });

  it("collapses verbose translated excerpts (> 1000 chars) on /fr without lang=en or English warning, and suppresses translated claims for dangerous herbs", () => {
    const copy = herbPageCopy("fr");
    const longFrenchClaim = "A".repeat(1050);

    const { container, rerender } = render(
      <HerbRegulatorExcerpts
        herbName="Valériane"
        copy={copy}
        locale="fr"
        sources={[
          {
            source: "European Medicines Agency (HMPC)",
            licence: "EMA Legal Notice",
            attribution: "EMA HMPC",
            url: "https://www.ema.europa.eu/en/medicines/herbal/valerianae-radix",
            claims: ["Short EN claim"],
            safety: ["Short EN safety"],
            doses: [],
            monograph_date: "2016-02-02",
            translations: {
              fr: {
                claims: [longFrenchClaim],
                safety: ["Éviter la conduite si une somnolence survient."],
                source_kind: "verified_translation",
              },
            },
          },
        ]}
      />
    );

    expect(container.querySelector("details")).not.toBeNull();
    expect(container.querySelector('[lang="en"]')).toBeNull();
    expect(container.textContent).toContain("Afficher l'extrait intégral");
    if (copy.verbatimQuoteNote) {
      expect(container.textContent).not.toContain(copy.verbatimQuoteNote);
    }

    // When isDangerous is true, translated claims must be suppressed while safety remains visible.
    rerender(
      <HerbRegulatorExcerpts
        herbName="Aconit"
        copy={copy}
        locale="fr"
        isDangerous
        sources={[
          {
            source: "Health Canada",
            licence: "OGL",
            attribution: null,
            url: null,
            claims: ["English claim"],
            safety: ["English safety"],
            doses: [],
            monograph_date: null,
            translations: {
              fr: {
                claims: ["Allégation à masquer sur plante toxique."],
                safety: ["Plante hautement toxique : ne pas ingérer."],
                source_kind: "verified_translation",
              },
            },
          },
        ]}
      />
    );
    expect(container.textContent).not.toContain(
      "Allégation à masquer sur plante toxique"
    );
    expect(container.textContent).toContain(
      "Plante hautement toxique : ne pas ingérer."
    );
  });
});
