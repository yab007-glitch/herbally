import type { CopyLocale } from "@/lib/i18n/herb-page-copy";

export interface HerbSeoOverride {
  metaTitle: string;
  metaDescription: string;
}

/**
 * Targeted, clinically honest bilingual SEO title and meta description
 * overrides for high-impression, ~0%-CTR page-1/page-2 GSC breakout herb pages.
 *
 * Every `metaTitle` fits within `RENDERED_TITLE_MAX` (60 chars after HTML
 * entity escaping via `renderedTitleLength`) so `fitTitle()` never clamps it,
 * and every `metaDescription` stays within `[90, 155]` characters so search
 * engines render complete sentences without mid-thought truncation.
 */
export const HERB_SEO_OVERRIDES: Record<
  string,
  Record<CopyLocale, HerbSeoOverride>
> = {
  sandalwood: {
    en: {
      metaTitle: "Sandalwood (Santalum album): Uses, Safety & Oil Risks",
      metaDescription:
        "Sandalwood (Santalum album): traditional topical & aromatic uses, limited human evidence, essential oil safety risks, pregnancy cautions & PubMed sources.",
    },
    fr: {
      metaTitle: "Santal (Santalum album) : usages, huile et sécurité",
      metaDescription:
        "Santal (Santalum album) : usages traditionnels cutanés et aromatiques, preuves cliniques limitées, risques de l'huile essentielle, grossesse et sources.",
    },
  },

  "damakese-ethiopian": {
    en: {
      metaTitle: "Damakese (Ocimum lamiifolium) in English: Uses & Safety",
      metaDescription:
        "Damakese in English is Ocimum lamiifolium (Ethiopian basil). Review traditional uses, preclinical anti-inflammatory data, toxicity studies & cautions.",
    },
    fr: {
      metaTitle: "Damakese (Ocimum lamiifolium) : usages et sécurité",
      metaDescription:
        "Damakese (Ocimum lamiifolium, basilic d'Éthiopie) : usages traditionnels, données précliniques de toxicité, précautions de sécurité et sources PubMed.",
    },
  },

  "clary-sage": {
    en: {
      metaTitle: "Clary Sage (Salvia sclarea): Oil Benefits, Uses & Safety",
      metaDescription:
        "Clary sage (Salvia sclarea) oil benefits, linalyl acetate & linalool profile, preliminary human studies, essential oil precautions & PubMed references.",
    },
    fr: {
      metaTitle: "Sauge sclarée (Salvia sclarea) : huile, usages et risques",
      metaDescription:
        "Sauge sclarée (Salvia sclarea) : bienfaits étudiés de l'huile essentielle, acétate de linalyle, études préliminaires, grossesse et sources PubMed.",
    },
  },

  "withania-coagulans": {
    en: {
      metaTitle: "Withania coagulans (Paneer Doda): Evidence & Safety",
      metaDescription:
        "Withania coagulans (Paneer Doda): withanolide research, traditional Ayurvedic uses, limited human trial evidence, blood-sugar & drug interaction cautions.",
    },
    fr: {
      metaTitle: "Withania coagulans (Paneer Doda) : preuves et sécurité",
      metaDescription:
        "Withania coagulans (Paneer Doda) : recherches sur les withanolides, usages ayurvédiques, preuves humaines limitées, glycémie et interactions.",
    },
  },

  "sanguinaria-canadensis-herb": {
    en: {
      metaTitle: "Bloodroot (Sanguinaria canadensis): Toxic Safety Warning",
      metaDescription:
        "Safety warning: Bloodroot (Sanguinaria canadensis) contains caustic sanguinarine. FDA warns against black salve tissue necrosis; unsafe for internal use.",
    },
    fr: {
      metaTitle: "Sanguinaire (Sanguinaria canadensis) : toxicité et danger",
      metaDescription:
        "Alerte toxicité : la sanguinaire (Sanguinaria canadensis) contient de la sanguinarine caustique. Risque de nécrose (black salve) ; usage interne interdit.",
    },
  },

  melilot: {
    en: {
      metaTitle: "Sweet Clover (Melilotus officinalis): Coumarin & Safety",
      metaDescription:
        "Sweet clover (melilot, Melilotus officinalis): EMA monograph for minor venous symptoms, coumarin liver toxicity & dicoumarol bleeding risks, interactions.",
    },
    fr: {
      metaTitle: "Mélilot (Melilotus officinalis) : coumarine et sécurité",
      metaDescription:
        "Mélilot officinal (Melilotus officinalis) : usages veineux (monographie EMA), risques hépatiques et hémorragiques de la coumarine, contre-indications.",
    },
  },

  "jamaican-bissy": {
    en: {
      metaTitle: "Jamaican Bissy (Kola Nut): Caffeine, Uses & Safety",
      metaDescription:
        "Jamaican Bissy (Cola acuminata, kola nut): natural caffeine stimulant uses for temporary fatigue, heart & blood-pressure cautions, and drug interactions.",
    },
    fr: {
      metaTitle: "Bissy / Noix de kola (Cola acuminata) : caféine et risques",
      metaDescription:
        "Jamaican Bissy (noix de kola, Cola acuminata) : stimulant naturel riche en caféine, fatigue passagère, précautions cardiaques, grossesse et interactions.",
    },
  },

  "fagara-root": {
    en: {
      metaTitle: "Fagara Root (Zanthoxylum zanthoxyloides): Uses and Safety",
      metaDescription:
        "Fagara root (Zanthoxylum zanthoxyloides, Senegal prickly ash): traditional uses, alkaloid & sickle-cell research, pregnancy safety, and PubMed sources.",
    },
    fr: {
      metaTitle: "Fagara (Zanthoxylum zanthoxyloides) : bienfaits et risques",
      metaDescription:
        "Racine de fagara (Zanthoxylum zanthoxyloides) : usages traditionnels, alcaloïdes, données de recherche, précautions de sécurité et sources PubMed.",
    },
  },

  "koseret-ethiopian": {
    en: {
      metaTitle: "Koseret (Lippia adoensis) in English: Uses and Safety",
      metaDescription:
        "Koseret in English (Lippia adoensis, Ethiopian oregano): culinary and traditional herbal uses, essential oil antimicrobial data, cautions, and PubMed sources.",
    },
    fr: {
      metaTitle: "Koseret Éthiopien (Lippia adoensis) : usages et sécurité",
      metaDescription:
        "Koseret éthiopien (Lippia adoensis) : usages culinaires et traditionnels, données sur son huile essentielle, précautions d'emploi et sources PubMed.",
    },
  },

  acapulco: {
    en: {
      metaTitle: "Acapulco (Senna alata / Cassia alata): Uses and Safety",
      metaDescription:
        "Acapulco (Senna alata, Cassia alata, candle bush): topical antifungal uses, stimulant-laxative anthraquinone risks, pregnancy warnings, and PubMed sources.",
    },
    fr: {
      metaTitle: "Séné dartrier (Senna alata, Cassia alata) : usages, risques",
      metaDescription:
        "Séné dartrier (Senna alata / Cassia alata, Acapulco) : usages cutanés traditionnels, risques liés aux anthraquinones, grossesse et sources PubMed.",
    },
  },

  "mondia-whitei": {
    en: {
      metaTitle: "Mondia whitei (Mulondo Root): Benefits, Uses and Safety",
      metaDescription:
        "Mondia whitei (Mulondo, White's ginger): traditional vitality uses, preclinical spermatogenic and aphrodisiac studies, toxicity cautions, and PubMed sources.",
    },
    fr: {
      metaTitle: "Mondia whitei (Mulondo) : bienfaits, usages et sécurité",
      metaDescription:
        "Mondia whitei (Mulondo, gingembre blanc africain) : usages traditionnels, données précliniques, précautions de sécurité et références PubMed vérifiées.",
    },
  },
};

export function getHerbSeoOverride(
  slug: string,
  locale: CopyLocale
): HerbSeoOverride | null {
  const entry = HERB_SEO_OVERRIDES[slug];
  if (!entry) return null;
  return entry[locale] ?? null;
}
