import { describe, expect, it } from "vitest";
import { localizeSourceName, localizeSourceUrl } from "../localize-source";

describe("localizeSourceName", () => {
  it("leaves source names untouched for English locale", () => {
    expect(localizeSourceName("Health Canada LNHPD", "en")).toBe(
      "Health Canada LNHPD"
    );
    expect(localizeSourceName("European Medicines Agency (HMPC)", "en")).toBe(
      "European Medicines Agency (HMPC)"
    );
  });

  it("maps canonical regulatory and clinical source names to French", () => {
    expect(localizeSourceName("Health Canada LNHPD", "fr")).toBe(
      "Santé Canada (BDPSNH)"
    );
    expect(localizeSourceName("Health Canada NHP", "fr")).toBe(
      "Santé Canada (Monographies PSN)"
    );
    expect(localizeSourceName("Health Canada", "fr")).toBe("Santé Canada");
    expect(localizeSourceName("European Medicines Agency (HMPC)", "fr")).toBe(
      "Agence européenne des médicaments (EMA HMPC)"
    );
    expect(localizeSourceName("WHO Monographs", "fr")).toBe(
      "Monographies de l'OMS"
    );
    expect(localizeSourceName("NIH ODS Fact Sheets", "fr")).toBe(
      "Fiches NIH ODS"
    );
    expect(localizeSourceName("NCCIH (NIH) — Herbs at a Glance", "fr")).toBe(
      "NCCIH (NIH) — Plantes médicinales en bref"
    );
    expect(localizeSourceName("NCCIH (NIH)", "fr")).toBe("NCCIH (NIH)");
  });

  it("passes unknown source names through unchanged", () => {
    expect(localizeSourceName("PubMed", "fr")).toBe("PubMed");
    expect(localizeSourceName("Custom Journal 2024", "fr")).toBe(
      "Custom Journal 2024"
    );
    expect(localizeSourceName("Primary literature", "fr")).toBe(
      "Littérature primaire"
    );
  });

  it("localizes slash-joined and prefixed agency labels without breaking unknown strings", () => {
    expect(localizeSourceName("NCCIH / EMA HMPC / Health Canada", "fr")).toBe(
      "NCCIH / EMA HMPC / Santé Canada"
    );
    expect(
      localizeSourceName(
        "European Medicines Agency (HMPC) — Valerianae radix",
        "fr"
      )
    ).toBe("Agence européenne des médicaments (EMA HMPC) — Valerianae radix");
    expect(
      localizeSourceName(
        "MSK About Herbs — Dong Quai / Health Canada Warning",
        "fr"
      )
    ).toBe("MSK About Herbs — Dong Quai / Avertissement de Santé Canada");
    expect(localizeSourceName("FDA Drug Safety Communication", "fr")).toBe(
      "Avis de sécurité de la FDA"
    );
    expect(
      localizeSourceName(
        "EMA HMPC — Echinaceae angustifoliae radix Monograph",
        "fr"
      )
    ).toBe("EMA HMPC — Echinaceae angustifoliae radix (monographie)");
  });

  it("returns empty string safely for undefined, null, blank, or non-string inputs", () => {
    for (const bad of [
      undefined,
      null,
      "",
      "   ",
      123 as unknown as string,
      {} as unknown as string,
    ]) {
      expect(localizeSourceName(bad, "en")).toBe("");
      expect(localizeSourceName(bad, "fr")).toBe("");
    }
  });
});

describe("localizeSourceUrl", () => {
  it("leaves URLs untouched in English", () => {
    const url =
      "https://webprod.hc-sc.gc.ca/nhpid-bdipsn/atReq?atid=ginger&lang=eng";
    expect(localizeSourceUrl(url, "en")).toBe(url);
  });

  it("rewrites Health Canada, Open Canada, and NHPID URLs to French when locale is fr", () => {
    expect(
      localizeSourceUrl(
        "https://webprod.hc-sc.gc.ca/nhpid-bdipsn/atReq?atid=ginger&lang=eng",
        "fr"
      )
    ).toBe(
      "https://webprod.hc-sc.gc.ca/nhpid-bdipsn/atReq?atid=ginger&lang=fra"
    );

    expect(
      localizeSourceUrl(
        "https://open.canada.ca/data/en/dataset/a5e8f8f6-5e26-4d75-bc76-0a78e66d0250",
        "fr"
      )
    ).toBe(
      "https://open.canada.ca/data/fr/dataset/a5e8f8f6-5e26-4d75-bc76-0a78e66d0250"
    );

    expect(
      localizeSourceUrl(
        "https://www.canada.ca/en/health-canada/services/drugs-health-products/natural-non-prescription.html",
        "fr"
      )
    ).toBe(
      "https://www.canada.ca/fr/sante-canada/services/medicaments-produits-sante/naturels-sans-ordonnance.html"
    );

    expect(
      localizeSourceUrl(
        "https://www.canada.ca/en/health-canada/services/example.html",
        "fr"
      )
    ).toBe("https://www.canada.ca/fr/sante-canada/services/example.html");
  });

  it("does not alter non-Canadian or English-only URLs", () => {
    const emaUrl =
      "https://www.ema.europa.eu/en/documents/herbal-monograph/ginger_en.pdf";
    expect(localizeSourceUrl(emaUrl, "fr")).toBe(emaUrl);
    expect(
      localizeSourceUrl("https://pubmed.ncbi.nlm.nih.gov/12345/", "fr")
    ).toBe("https://pubmed.ncbi.nlm.nih.gov/12345/");
  });

  it("returns empty string safely for undefined, null, blank, or non-string URLs", () => {
    for (const bad of [
      undefined,
      null,
      "",
      "   ",
      123 as unknown as string,
      {} as unknown as string,
    ]) {
      expect(localizeSourceUrl(bad, "en")).toBe("");
      expect(localizeSourceUrl(bad, "fr")).toBe("");
    }
  });
});
