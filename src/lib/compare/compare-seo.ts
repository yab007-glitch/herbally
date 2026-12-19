import type { CopyLocale } from "@/lib/i18n/herb-page-copy";

export interface CompareSeoOverride {
  metaTitle: string;
  metaDescription: string;
}

/**
 * Targeted bilingual SEO metadata for top GSC-visible `/compare/[slug1]/vs/[slug2]` pairs,
 * emphasizing safety, calming/active profiles, and drug-interaction differences.
 */
export const COMPARE_SEO_OVERRIDES: Record<
  string,
  Record<CopyLocale, CompareSeoOverride>
> = {
  "skullcap/vs/hops": {
    en: {
      metaTitle: "Skullcap vs Hops: Sleep, Liver & Safety Comparison",
      metaDescription:
        "Compare Scutellaria lateriflora (skullcap) vs Humulus lupulus (hops): traditional sedative uses, hepatotoxicity/estrogenic cautions & drug interactions.",
    },
    fr: {
      metaTitle: "Scutellaire vs Houblon : sommeil et sécurité",
      metaDescription:
        "Comparer scutellaire (Scutellaria lateriflora) et houblon (Humulus lupulus) : sommeil, prudence hépatique, phytoestrogènes et interactions.",
    },
  },
  "vervain/vs/valerian": {
    en: {
      metaTitle: "Vervain vs Valerian: Calming Uses, Risks & Meds",
      metaDescription:
        "Compare Vervain (Verbena officinalis) vs Valerian (Valeriana officinalis): sleep evidence, EMA safety notes, sedative & liver cautions with sources.",
    },
    fr: {
      metaTitle: "Verveine vs Valériane : sommeil et interactions",
      metaDescription:
        "Comparer verveine officinale et valériane : données sur le sommeil, monographies EMA, prudence avec sédatifs, alcool et grossesse.",
    },
  },
  "curcumin/vs/turmeric": {
    en: {
      metaTitle: "Curcumin vs Turmeric: Dose, Absorption & Blood Meds",
      metaDescription:
        "Curcumin extract vs whole turmeric root (Curcuma longa): bioavailability differences, liver/gallbladder alerts, and warfarin/antiplatelet risks.",
    },
    fr: {
      metaTitle: "Curcumine vs Curcuma : dose et anticoagulants",
      metaDescription:
        "Extrait de curcumine contre curcuma entier : biodisponibilité, risques biliaires/hépatiques et interactions avec warfarine et antiplaquettaires.",
    },
  },
  "echinacea/vs/goldenseal": {
    en: {
      metaTitle: "Echinacea vs Goldenseal: Uses & CYP Interactions",
      metaDescription:
        "Compare Echinacea purpurea vs Hydrastis canadensis (goldenseal): immune research limits, strong CYP3A4/CYP2D6 drug interactions, and pregnancy risk.",
    },
    fr: {
      metaTitle: "Échinacée vs Hydraste : immunité et CYP3A4",
      metaDescription:
        "Comparer échinacée et hydraste du Canada : limites des preuves, inhibition CYP3A4/CYP2D6 de la berbérine et contre-indications grossesse.",
    },
  },
  "marshmallow-leaf/vs/mallow": {
    en: {
      metaTitle: "Marshmallow Leaf vs Mallow: Mucilage & Drug Spacing",
      metaDescription:
        "Compare Althaea officinalis (marshmallow) vs Malva sylvestris (mallow): EMA soothing mucilage monographs and oral medication absorption spacing.",
    },
    fr: {
      metaTitle: "Guimauve vs Mauve : mucilages et prise séparée",
      metaDescription:
        "Comparer feuille de guimauve et mauve (Malva sylvestris) : mucilages EMA, gorge irritée et espacement recommandé avec les médicaments oraux.",
    },
  },
  "dandelion/vs/nettle": {
    en: {
      metaTitle: "Dandelion vs Nettle: Diuretic Effects & Potassium",
      metaDescription:
        "Compare Taraxacum officinale (dandelion) vs Urtica dioica (nettle): EMA urinary monographs, potassium/electrolyte alerts, and lithium interactions.",
    },
    fr: {
      metaTitle: "Pissenlit vs Ortie : effet diurétique et lithium",
      metaDescription:
        "Comparer pissenlit et ortie (EMA) : drainage urinaire, précautions rénales/potassium, contre-indications biliaires et interactions avec le lithium.",
    },
  },
  "peppermint/vs/fennel": {
    en: {
      metaTitle: "Peppermint vs Fennel: Digestion & Reflux Cautions",
      metaDescription:
        "Compare Mentha piperita (peppermint) vs Foeniculum vulgare (fennel): IBS/bloating data, GERD/reflux worsening, estragole oil & infant cautions.",
    },
    fr: {
      metaTitle: "Menthe poivrée vs Fenouil : digestion et reflux",
      metaDescription:
        "Comparer menthe poivrée et fenouil : usages digestifs EMA, risque de reflux gastro-œsophagien, estragole et précautions pédiatriques.",
    },
  },
  "kelp/vs/ascophyllum-nodosum": {
    en: {
      metaTitle: "Kelp vs Ascophyllum nodosum: Iodine & Thyroid Meds",
      metaDescription:
        "Compare kelp species vs Ascophyllum nodosum (knotted wrack): variable iodine toxicity risk, heavy-metal testing, and levothyroxine interactions.",
    },
    fr: {
      metaTitle: "Varech vs Ascophyllum nodosum : iode et thyroïde",
      metaDescription:
        "Comparer varech et Ascophyllum nodosum : teneur variable en iode, métaux lourds et interactions avec les médicaments thyroïdiens.",
    },
  },
  "ginkgo-biloba/vs/ashwagandha": {
    en: {
      metaTitle: "Ginkgo Biloba vs Ashwagandha: Safety & Meds",
      metaDescription:
        "Compare Ginkgo biloba vs Ashwagandha (Withania somnifera): bleeding vs. thyroid/sedative interaction profiles, evidence grades, and sources.",
    },
    fr: {
      metaTitle: "Ginkgo biloba vs Ashwagandha : risques, choix",
      metaDescription:
        "Comparer ginkgo biloba et ashwagandha : risque de saignement contre prudence thyroïdienne et sédative, niveaux de preuve et sources.",
    },
  },
  "white-willow/vs/devils-claw": {
    en: {
      metaTitle: "White Willow vs Devils Claw: Bleeding & Stomach",
      metaDescription:
        "Compare Salix alba (salicin) vs Harpagophytum procumbens (Devil's claw): GI irritation, blood-thinner and warfarin cautions, and references.",
    },
    fr: {
      metaTitle: "Saule blanc vs Griffe du diable : sécurité",
      metaDescription:
        "Comparer saule blanc (salicine) et griffe du diable (Harpagophytum) : tolérance gastrique, interactions anticoagulants/AINS et sources.",
    },
  },
  "blue-vervain/vs/valerian": {
    en: {
      metaTitle: "Blue Vervain vs Valerian: Calm, Sedatives & Safety",
      metaDescription:
        "Compare Verbena hastata (Blue Vervain) vs Valeriana officinalis (Valerian): clinical sleep data gap, iron/sedative cautions, and references.",
    },
    fr: {
      metaTitle: "Verveine bleue vs Valériane : sommeil, sécurité",
      metaDescription:
        "Comparer verveine bleue et valériane : données cliniques sur le sommeil, précautions avec sédatifs, alcool et absorption du fer.",
    },
  },
  "rosemary/vs/moroccan-rosemary": {
    en: {
      metaTitle: "Rosemary vs Moroccan Rosemary: Chemotypes & Risk",
      metaDescription:
        "Compare Salvia rosmarinus culinary herb vs high-camphor/cineole Moroccan rosemary oil: seizure thresholds, pregnancy cautions, and drug limits.",
    },
    fr: {
      metaTitle: "Romarin vs Romarin du Maroc : chémotypes, avis",
      metaDescription:
        "Comparer romarin officinal et romarin du Maroc : teneur en camphre/cinéole, seuil épileptogène, prudence grossesse et interactions.",
    },
  },
  "ashwagandha/vs/rhodiola": {
    en: {
      metaTitle: "Ashwagandha vs Rhodiola: Thyroid, Sleep & Meds",
      metaDescription:
        "Compare Ashwagandha vs Rhodiola rosea: calming/thyroid/liver alerts vs. stimulating SSRI/MAOI cautions, evidence levels, and interactions.",
    },
    fr: {
      metaTitle: "Ashwagandha vs Rhodiole : thyroïde et humeur",
      metaDescription:
        "Comparer ashwagandha et rhodiole : prudence thyroïdienne et hépatique contre interactions sérotoninergiques et stimulantes, avec sources.",
    },
  },
  "turmeric/vs/ginger": {
    en: {
      metaTitle: "Turmeric vs Ginger: Bleeding, Bile & Med Risks",
      metaDescription:
        "Compare Curcuma longa (turmeric) vs Zingiber officinale (ginger): gallbladder alerts, warfarin/antiplatelet cautions, dosing, and sources.",
    },
    fr: {
      metaTitle: "Curcuma vs Gingembre : saignement et bile",
      metaDescription:
        "Comparer curcuma et gingembre : précautions biliaires et hépatiques, interactions avec anticoagulants/antiplaquettaires et sources.",
    },
  },
};

export function getCompareSeoOverride(
  slug1: string,
  slug2: string,
  locale: CopyLocale
): CompareSeoOverride | null {
  const entry = COMPARE_SEO_OVERRIDES[`${slug1}/vs/${slug2}`];
  if (!entry) return null;
  return entry[locale] ?? null;
}
