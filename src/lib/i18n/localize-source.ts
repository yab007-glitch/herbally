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
  "Health Canada Warning": "Avertissement de Santé Canada",
  "US FDA": "FDA américaine",
  "FDA Drug Safety Communication": "Avis de sécurité de la FDA",
  "FDA Epidiolex Label": "Notice FDA Epidiolex",
};

const FR_SOURCE_NAMES_LOWER: ReadonlyMap<string, string> = new Map(
  Object.entries(FR_SOURCE_NAMES).map(([k, v]) => [k.toLowerCase(), v])
);

const FR_AGENCY_PREFIX_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> =
  [
    [
      /^European Medicines Agency \(HMPC\)(\s*[—–\-:]\s*)/i,
      "Agence européenne des médicaments (EMA HMPC)$1",
    ],
    [
      /^European Medicines Agency(\s*[—–\-:]\s*)/i,
      "Agence européenne des médicaments$1",
    ],
    [/^Health Canada LNHPD(\s*[—–\-:]\s*)/i, "Santé Canada (BDPSNH)$1"],
    [/^Health Canada NHP(\s*[—–\-:]\s*)/i, "Santé Canada (Monographies PSN)$1"],
    [/^Health Canada(\s*[—–\-:]\s*)/i, "Santé Canada$1"],
    [/^WHO Monographs(\s*[—–\-:]\s*)/i, "Monographies de l'OMS$1"],
    [/^Primary literature(\s*[—–\-:]\s*)/i, "Littérature primaire$1"],
  ];

function localizeSourceSegmentFr(segment: string): string {
  const exact =
    FR_SOURCE_NAMES[segment] ??
    FR_SOURCE_NAMES_LOWER.get(segment.toLowerCase());
  if (exact) return exact;

  let next = segment;
  for (const [pattern, replacement] of FR_AGENCY_PREFIX_REPLACEMENTS) {
    if (pattern.test(next)) {
      next = next.replace(pattern, replacement);
      break;
    }
  }
  next = next.replace(
    /\bHealth Canada Warning\b/gi,
    "Avertissement de Santé Canada"
  );
  next = next.replace(/\bHealth Canada\b/g, "Santé Canada");
  next = next.replace(/\bUS FDA\b/g, "FDA américaine");
  next = next.replace(/\sMonograph$/i, " (monographie)");
  return next;
}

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

  const exact =
    FR_SOURCE_NAMES[trimmed] ??
    FR_SOURCE_NAMES_LOWER.get(trimmed.toLowerCase());
  if (exact) return exact;

  if (trimmed.includes(" / ")) {
    return trimmed
      .split(" / ")
      .map((part) => localizeSourceSegmentFr(part.trim()))
      .join(" / ");
  }

  return localizeSourceSegmentFr(trimmed);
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
