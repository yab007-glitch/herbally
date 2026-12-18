import type { CopyLocale } from "@/lib/i18n/herb-page-copy";

export interface InteractionHubSeoOverride {
  metaTitle: string;
  metaDescription: string;
}

/**
 * Curated bilingual SEO titles and meta descriptions for high-impression
 * `/interactions/[herb]` hubs so Google results name specific interacting
 * medications instead of generic "(N Medications)" templates.
 */
export const INTERACTION_HUB_SEO_OVERRIDES: Record<
  string,
  Record<CopyLocale, InteractionHubSeoOverride>
> = {
  "mandragora-officinarum-herb": {
    en: {
      metaTitle: "Mandrake (Mandragora): Toxic Drug Interactions",
      metaDescription:
        "Permanent poison warning: Mandrake contains atropine/scopolamine alkaloids with dangerous anticholinergic, CNS depressant, and TCA interactions.",
    },
    fr: {
      metaTitle: "Mandragore : interactions toxiques et dangers",
      metaDescription:
        "Alerte poison : la mandragore contient des alcaloïdes tropaniques aux interactions graves avec anticholinergiques, dépresseurs du SNC et ATC.",
    },
  },
  hawthorn: {
    en: {
      metaTitle: "Hawthorn Drug Interactions: Digoxin, BP & Nitrates",
      metaDescription:
        "Review documented hawthorn (Crataegus monogyna) interactions with digoxin, beta-blockers, nitrates, antihypertensives, and PDE-5 inhibitors.",
    },
    fr: {
      metaTitle: "Aubépine : interactions digoxine, tension et cœur",
      metaDescription:
        "Vérifiez les interactions documentées de l'aubépine avec la digoxine, les bêtabloquants, les dérivés nitrés, antihypertenseurs et IPDE-5.",
    },
  },
  cayenne: {
    en: {
      metaTitle: "Cayenne Drug Interactions: Warfarin, Aspirin & ACEi",
      metaDescription:
        "Check Cayenne (Capsicum annuum) interaction evidence with warfarin, aspirin, and lisinopril (ACE inhibitor cough), plus primary citations.",
    },
    fr: {
      metaTitle: "Cayenne : interactions warfarine, aspirine et IEC",
      metaDescription:
        "Consultez les interactions du piment de Cayenne avec warfarine, aspirine et lisinopril (IEC), avec mécanismes et références citées.",
    },
  },
  thyme: {
    en: {
      metaTitle: "Thyme Drug Interactions: Blood Thinners & Safety",
      metaDescription:
        "Check documented Thymus vulgaris concentrated extract cautions with anticoagulants and antiplatelet medications, plus primary references.",
    },
    fr: {
      metaTitle: "Thym : interactions anticoagulants et précautions",
      metaDescription:
        "Vérifiez les précautions des extraits concentrés de thym (Thymus vulgaris) avec anticoagulants et antiplaquettaires, sources à l'appui.",
    },
  },
  "coq10-antioxidant": {
    en: {
      metaTitle: "CoQ10 Drug Interactions: Blood Thinners & BP Meds",
      metaDescription:
        "Review Coenzyme Q10 (ubiquinone) interaction evidence with anticoagulants/antiplatelets (warfarin-like antagonism) and antihypertensive drugs.",
    },
    fr: {
      metaTitle: "CoQ10 : interactions anticoagulants et tension",
      metaDescription:
        "Consultez les interactions documentées du coenzyme Q10 avec anticoagulants/antiplaquettaires et médicaments antihypertenseurs, avec sources.",
    },
  },
  ginger: {
    en: {
      metaTitle: "Ginger Drug Interactions: Warfarin, Aspirin & Metformin",
      metaDescription:
        "Screen ginger (Zingiber officinale) interactions with warfarin, aspirin, metformin, insulin, and nifedipine, graded by severity with citations.",
    },
    fr: {
      metaTitle: "Gingembre : interactions warfarine, aspirine, diabète",
      metaDescription:
        "Vérifiez les interactions du gingembre avec warfarine, aspirine, metformine, insuline et nifédipine, avec gravité et sources primaires.",
    },
  },
  turmeric: {
    en: {
      metaTitle: "Turmeric Drug Interactions: Warfarin, Clopidogrel",
      metaDescription:
        "Check turmeric & curcumin interactions with warfarin, clopidogrel, aspirin, tacrolimus, metformin, and sulfasalazine with primary citations.",
    },
    fr: {
      metaTitle: "Curcuma : interactions warfarine, clopidogrel et foie",
      metaDescription:
        "Consultez les interactions du curcuma et de la curcumine avec warfarine, clopidogrel, aspirine, tacrolimus, metformine et sulfasalazine.",
    },
  },
  "st-johns-wort": {
    en: {
      metaTitle: "St. John's Wort Interactions: SSRIs, Blood Thinners",
      metaDescription:
        "Critical CYP3A4 / P-gp inducer: screen St. John's Wort interactions with SSRIs, apixaban, clopidogrel, alprazolam, and narrow-index drugs.",
    },
    fr: {
      metaTitle: "Millepertuis : interactions graves (ISRS, apixaban)",
      metaDescription:
        "Inducteur CYP3A4 / P-gp majeur : vérifiez les interactions du millepertuis avec antidépresseurs ISRS, apixaban, clopidogrel et alprazolam.",
    },
  },
  "ginkgo-biloba": {
    en: {
      metaTitle: "Ginkgo Biloba Drug Interactions: Bleeding & Seizures",
      metaDescription:
        "Screen Ginkgo biloba interactions with anticoagulants, aspirin, clopidogrel, ibuprofen, anticonvulsants, and efavirenz with PubMed sources.",
    },
    fr: {
      metaTitle: "Ginkgo biloba : saignements et interactions graves",
      metaDescription:
        "Vérifiez les interactions du ginkgo biloba avec anticoagulants, aspirine, clopidogrel, ibuprofène, anticonvulsivants et éfavirenz.",
    },
  },
  garlic: {
    en: {
      metaTitle: "Garlic Supplement Interactions: Blood Thinners & HIV",
      metaDescription:
        "Review concentrated garlic supplement interactions with warfarin/apixaban, aspirin, antiplatelets, cyclosporine, and protease inhibitors.",
    },
    fr: {
      metaTitle: "Ail (suppléments) : interactions anticoagulants et VIH",
      metaDescription:
        "Consultez les interactions des extraits d'ail avec warfarine, apixaban, aspirine, cyclosporine et antiviraux, avec références citées.",
    },
  },
  ashwagandha: {
    en: {
      metaTitle: "Ashwagandha Interactions: Thyroid, Diabetes & BP Meds",
      metaDescription:
        "Screen ashwagandha interactions with levothyroxine (thyroid), blood glucose drugs, antihypertensives, immunosuppressants, and sedatives.",
    },
    fr: {
      metaTitle: "Ashwagandha : interactions thyroïde, diabète, tension",
      metaDescription:
        "Vérifiez les interactions de l'ashwagandha avec la lévothyroxine, antidiabétiques, antihypertenseurs, immunosuppresseurs et sédatifs.",
    },
  },
  valerian: {
    en: {
      metaTitle: "Valerian Root Drug Interactions: Alcohol & Sedatives",
      metaDescription:
        "Check valerian (Valeriana officinalis) CNS-depression cautions with alcohol, alprazolam, lorazepam, zolpidem, and surgery anesthetics.",
    },
    fr: {
      metaTitle: "Valériane : interactions alcool, benzodiazépines",
      metaDescription:
        "Consultez les précautions d'association de la valériane avec l'alcool, l'alprazolam, le lorazépam, le zolpidem et l'anesthésie.",
    },
  },
};

export function getInteractionHubSeoOverride(
  slug: string,
  locale: CopyLocale
): InteractionHubSeoOverride | null {
  const entry = INTERACTION_HUB_SEO_OVERRIDES[slug];
  if (!entry) return null;
  return entry[locale] ?? null;
}
