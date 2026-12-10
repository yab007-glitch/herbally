/**
 * Central EN/FR localization for canonical regulatory, clinical, taxonomic,
 * and archival source names and locale-aware agency URLs.
 */

const FR_SOURCE_NAMES: Readonly<Record<string, string>> = {
  "Health Canada LNHPD": "Santé Canada (BDPSNH)",
  "Health Canada NHP": "Santé Canada (Monographies PSN)",
  "Health Canada": "Santé Canada",
  "Health Canada's Natural Health Products Ingredients Database":
    "Base de données des ingrédients des produits de santé naturels de Santé Canada",
  "European Medicines Agency (HMPC)":
    "Agence européenne des médicaments (EMA HMPC)",
  "European Medicines Agency": "Agence européenne des médicaments",
  "EMA HMPC Monographs": "Monographies EMA HMPC",
  "EMA HMPC": "EMA HMPC",
  EMA: "Agence européenne des médicaments (EMA)",
  "WHO Monographs": "Monographies de l'OMS",
  WHO: "OMS",
  "NIH ODS Fact Sheets": "Fiches NIH ODS",
  "NIH ODS": "NIH ODS",
  "NCCIH (NIH) — Herbs at a Glance":
    "NCCIH (NIH) — Plantes médicinales en bref",
  "NCCIH (NIH)": "NCCIH (NIH)",
  "MedlinePlus (NIH)": "MedlinePlus (NIH)",
  "NCBI Taxonomy": "Taxonomie NCBI",
  "Taiwan FDA": "FDA de Taïwan",
  "Chinese Medicine Regulatory Office (HK)":
    "Bureau de réglementation de la médecine chinoise (Hong Kong)",
  "US Dispensatory 1918": "Dispensaire américain (1918)",
  "US Dispensatory 1894": "Dispensaire américain (1894)",
  "Fernie's Herbal Simples 1897": "Herbal Simples de Fernie (1897)",
  "Primary literature": "Littérature primaire",
};

const FR_SOURCE_NAMES_LOWER: ReadonlyMap<string, string> = new Map(
  Object.entries(FR_SOURCE_NAMES).map(([k, v]) => [k.toLowerCase(), v])
);

/**
 * Localize a canonical agency/source name for display. Returns the original
 * name unchanged in English or when no French translation is registered.
 */
export function localizeSourceName(
  name: string | null | undefined,
  locale: "en" | "fr" = "en"
): string {
  if (typeof name !== "string") return "";
  const trimmed = name.trim();
  if (!trimmed || locale !== "fr") return trimmed;
  return (
    FR_SOURCE_NAMES[trimmed] ??
    FR_SOURCE_NAMES_LOWER.get(trimmed.toLowerCase()) ??
    trimmed
  );
}

/**
 * Rewrite bilingual official agency URLs (Canada.ca, Open Canada, Health Canada
 * NHPID/LNHPD) to their French equivalents when `locale === "fr"`.
 * Non-bilingual URLs (PubMed, EMA PDFs, NIH) are returned untouched.
 */
export function localizeSourceUrl(
  url: string | null | undefined,
  locale: "en" | "fr" = "en"
): string {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed || locale !== "fr") return trimmed;

  if (
    trimmed ===
    "https://www.canada.ca/en/health-canada/services/drugs-health-products/natural-non-prescription.html"
  ) {
    return "https://www.canada.ca/fr/sante-canada/services/medicaments-produits-sante/naturels-sans-ordonnance.html";
  }

  let next = trimmed;
  if (next.includes("/en/health-canada/")) {
    next = next.replace("/en/health-canada/", "/fr/sante-canada/");
  }
  if (next.includes("/data/en/dataset/")) {
    next = next.replace("/data/en/dataset/", "/data/fr/dataset/");
  }
  if (/[?&]lang=eng(?:&|$)/i.test(next)) {
    next = next.replace(/([?&])lang=eng(?=&|$)/i, "$1lang=fra");
  }
  return next;
}
