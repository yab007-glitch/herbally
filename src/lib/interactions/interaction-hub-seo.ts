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
  "green-tea": {
    en: {
      metaTitle: "Green Tea Extract Interactions: Bortezomib & Iron",
      metaDescription:
        "Screen Green Tea (Camellia sinensis) EGCG interactions with bortezomib, nadolol, atorvastatin, warfarin, iron, and concentrated hepatotoxicity.",
    },
    fr: {
      metaTitle: "Thé vert (EGCG) : interactions médicaments",
      metaDescription:
        "Vérifiez les interactions des extraits de thé vert avec bortézomib, nadolol, atorvastatine, warfarine, fer et risques hépatiques.",
    },
  },
  "licorice-root": {
    en: {
      metaTitle: "Licorice Root Interactions: BP Meds & Digoxin",
      metaDescription:
        "Review Glycyrrhiza glabra (licorice) glycyrrhizin cautions with digoxin, loop/thiazide diuretics, antihypertensives, corticosteroids, & warfarin.",
    },
    fr: {
      metaTitle: "Réglisse : interactions digoxine, diurétiques",
      metaDescription:
        "Consultez les interactions de la réglisse (glycyrrhizine) avec digoxine, diurétiques, antihypertenseurs, corticoïdes et warfarine.",
    },
  },
  "citrus-paradisi": {
    en: {
      metaTitle: "Grapefruit (Citrus paradisi) Drug Interactions",
      metaDescription:
        "Check FDA/CMAJ-cited grapefruit CYP3A4 & OATP interactions with simvastatin, atorvastatin, amiodarone, cyclosporine, tacrolimus & clopidogrel.",
    },
    fr: {
      metaTitle: "Pamplemousse : interactions statines et CYP3A4",
      metaDescription:
        "Vérifiez les interactions majeures du pamplemousse (CYP3A4 / OATP) avec simvastatine, amiodarone, cyclosporine, tacrolimus et clopidogrel.",
    },
  },
  ginseng: {
    en: {
      metaTitle: "Panax Ginseng Interactions: Warfarin & Diabetes",
      metaDescription:
        "Review Panax ginseng interactions with warfarin, diabetes medications (insulin/metformin), MAOIs, anticoagulants, and antihypertensives.",
    },
    fr: {
      metaTitle: "Ginseng (Panax) : interactions warfarine, diabète",
      metaDescription:
        "Consultez les interactions du Panax ginseng avec warfarine, insuline, metformine, IMAO et antihypertenseurs, avec références citées.",
    },
  },
  "milk-thistle": {
    en: {
      metaTitle: "Milk Thistle Interactions: CYP2C9 & Losartan",
      metaDescription:
        "Screen Milk Thistle (Silybum marianum / silymarin) interactions with losartan, warfarin, diabetes meds, sirolimus, and hepatic substrates.",
    },
    fr: {
      metaTitle: "Chardon-Marie : interactions losartan, diabète",
      metaDescription:
        "Vérifiez les interactions de la silymarine (chardon-Marie) avec losartan, warfarine, antidiabétiques, sirolimus et substrats CYP2C9.",
    },
  },
  "red-yeast-rice": {
    en: {
      metaTitle: "Red Yeast Rice Interactions: Statins & CYP3A4",
      metaDescription:
        "Monacolin K alert: check Red Yeast Rice interactions with prescription statins (atorvastatin), CYP3A4 inhibitors, grapefruit, & fibrates.",
    },
    fr: {
      metaTitle: "Levure de riz rouge : interactions statines",
      metaDescription:
        "Alerte monacoline K : vérifiez les risques de cumul avec atorvastatine, simvastatine, inhibiteurs du CYP3A4 et fibrates.",
    },
  },
  "senna-leaf": {
    en: {
      metaTitle: "Senna Leaf Interactions: Digoxin & Diuretics",
      metaDescription:
        "Review Sennoside stimulant laxative risks with digoxin, antiarrhythmics, potassium-wasting diuretics, corticosteroids, and oral absorption.",
    },
    fr: {
      metaTitle: "Séné : interactions digoxine et diurétiques",
      metaDescription:
        "Consultez les précautions des sennosides avec digoxine, antiarythmiques, diurétiques hypokaliémiants, corticoïdes et absorption orale.",
    },
  },
  "black-cohosh": {
    en: {
      metaTitle: "Black Cohosh Interactions: Tamoxifen & Liver",
      metaDescription:
        "Check Actaea racemosa (Black Cohosh) liver safety cautions alongside hepatotoxic drugs, tamoxifen, statins, and antihypertensives.",
    },
    fr: {
      metaTitle: "Actée à grappes noires : foie et tamoxifène",
      metaDescription:
        "Vérifiez les précautions hépatiques et médicamenteuses de l'actée à grappes noires avec médicaments hépatotoxiques, tamoxifène et statines.",
    },
  },
  "cbd-analgesic": {
    en: {
      metaTitle: "CBD Drug Interactions: Warfarin, Clobazam & CYP",
      metaDescription:
        "Review FDA/clinical CBD (cannabidiol) CYP2C19/CYP3A4 interactions with clobazam, valproate, warfarin, tacrolimus, and cyclosporine.",
    },
    fr: {
      metaTitle: "CBD (cannabidiol) : interactions warfarine, CYP",
      metaDescription:
        "Consultez les interactions cliniques du CBD (CYP2C19 / CYP3A4) avec clobazam, acide valproïque, warfarine, tacrolimus et cyclosporine.",
    },
  },
  chamomile: {
    en: {
      metaTitle: "Chamomile Drug Interactions: Warfarin & Sedatives",
      metaDescription:
        "Check Matricaria recutita (chamomile) concentrated extract cautions with warfarin, antiplatelets, cyclosporine, and sedatives.",
    },
    fr: {
      metaTitle: "Camomille : interactions warfarine et sédatifs",
      metaDescription:
        "Vérifiez les précautions des extraits concentrés de camomille allemande avec warfarine, antiplaquettaires, cyclosporine et sédatifs.",
    },
  },
  goldenseal: {
    en: {
      metaTitle: "Goldenseal Interactions: Strong CYP3A4/CYP2D6",
      metaDescription:
        "Clinical NIH probe study: Goldenseal (Hydrastis canadensis) strongly inhibits CYP3A4 and CYP2D6—check bosutinib, metformin, and cyclosporine.",
    },
    fr: {
      metaTitle: "Hydraste du Canada : forte inhibition CYP3A4",
      metaDescription:
        "Essai clinique humain : l'hydraste inhibe fortement CYP3A4 et CYP2D6 (prudence bosutinib, cyclosporine, metformine). Sources citées.",
    },
  },
  echinacea: {
    en: {
      metaTitle: "Echinacea Drug Interactions: Transplant & Caffeine",
      metaDescription:
        "Check Echinacea purpurea cautions with immunosuppressants, transplant therapies, hepatotoxic agents, and CYP1A2 substrates such as caffeine.",
    },
    fr: {
      metaTitle: "Échinacée : interactions greffe et médicaments",
      metaDescription:
        "Consultez les précautions d'Echinacea avec immunosuppresseurs, médicaments hépatotoxiques et substrats du CYP1A2, sources à l'appui.",
    },
  },
  "white-willow": {
    en: {
      metaTitle: "White Willow Bark Interactions: Warfarin & NSAIDs",
      metaDescription:
        "Salicin warning: screen White Willow Bark (Salix alba) bleeding and GI interactions with warfarin, aspirin, NSAIDs, and antiplatelets.",
    },
    fr: {
      metaTitle: "Saule blanc : interactions warfarine et AINS",
      metaDescription:
        "Alerte salicine : vérifiez les risques de saignement du saule blanc avec warfarine, aspirine, AINS et antiplaquettaires, sources citées.",
    },
  },
  rhodiola: {
    en: {
      metaTitle: "Rhodiola Drug Interactions: SSRIs, MAOIs, Warfarin",
      metaDescription:
        "Review Rhodiola rosea interactions with SSRIs, SNRIs, MAOIs, warfarin, diabetes and blood pressure drugs, graded with primary clinical sources.",
    },
    fr: {
      metaTitle: "Rhodiole : interactions ISRS, IMAO et warfarine",
      metaDescription:
        "Vérifiez les interactions de la rhodiole (Rhodiola rosea) avec ISRS, IRSN, IMAO, warfarine, antidiabétiques et antihypertenseurs, sources citées.",
    },
  },
  berberine: {
    en: {
      metaTitle: "Berberine Drug Interactions: Cyclosporine, Metformin",
      metaDescription:
        "Check berberine interactions with cyclosporine (severe level elevation), metformin, losartan, and dextromethorphan via CYP3A4/CYP2D6 mechanisms.",
    },
    fr: {
      metaTitle: "Berbérine : interactions cyclosporine, metformine",
      metaDescription:
        "Consultez les interactions de la berbérine avec cyclosporine (risque grave), metformine, losartan et dextrométhorphane via CYP3A4 et CYP2D6.",
    },
  },
  passionflower: {
    en: {
      metaTitle: "Passionflower Interactions: Sedatives, Benzos, Warfarin",
      metaDescription:
        "Review Passiflora incarnata CNS-depression interactions with benzodiazepines, sedative medications, and warfarin, with cited clinical evidence.",
    },
    fr: {
      metaTitle: "Passiflore : interactions sédatifs, benzodiazépines",
      metaDescription:
        "Vérifiez les interactions de la passiflore avec benzodiazépines, dépresseurs du SNC et warfarine, classées par gravité avec références citées.",
    },
  },
  elderberry: {
    en: {
      metaTitle: "Elderberry Drug Interactions: Immunosuppressants",
      metaDescription:
        "Review Sambucus nigra interaction cautions with immunosuppressive medications and diabetes drugs, with graded clinical evidence and PubMed links.",
    },
    fr: {
      metaTitle: "Sureau : interactions immunosuppresseurs et diabète",
      metaDescription:
        "Consultez les précautions du sureau noir (Sambucus nigra) avec immunosuppresseurs et antidiabétiques, preuves cliniques et liens PubMed.",
    },
  },
  kava: {
    en: {
      metaTitle: "Kava Drug Interactions: Liver, Alcohol, Alprazolam",
      metaDescription:
        "Severe hepatotoxicity and CNS alert: screen Kava (Piper methysticum) interactions with acetaminophen, alcohol, alprazolam, sedatives, and levodopa.",
    },
    fr: {
      metaTitle: "Kava : interactions foie, alcool et alprazolam",
      metaDescription:
        "Alerte hépatotoxicité et SNC : vérifiez les interactions graves du kava avec acétaminophène, alcool, alprazolam, sédatifs et lévodopa.",
    },
  },
  "saw-palmetto": {
    en: {
      metaTitle: "Saw Palmetto Interactions: Finasteride, Warfarin",
      metaDescription:
        "Check Serenoa repens (Saw Palmetto) interaction cautions with finasteride, aspirin, warfarin, hormone therapy, and oral contraceptives.",
    },
    fr: {
      metaTitle: "Palmier nain : interactions finastéride, warfarine",
      metaDescription:
        "Vérifiez les interactions du palmier nain (Serenoa repens) avec finastéride, aspirine, warfarine, hormonothérapie et contraceptifs.",
    },
  },
  feverfew: {
    en: {
      metaTitle: "Feverfew Interactions: Warfarin, NSAIDs & CYP3A4",
      metaDescription:
        "Review Tanacetum parthenium (Feverfew) bleeding and enzyme interactions with warfarin, aspirin, ibuprofen, and CYP3A4 substrates.",
    },
    fr: {
      metaTitle: "Grande camomille : interactions warfarine, AINS",
      metaDescription:
        "Consultez les interactions de la grande camomille avec warfarine, aspirine, AINS et substrats CYP3A4, avec références citées.",
    },
  },
  "dong-quai": {
    en: {
      metaTitle: "Dong Quai Interactions: Warfarin, Clopidogrel, HRT",
      metaDescription:
        "Severe bleeding and hormonal alert: review Angelica sinensis (Dong Quai) interactions with warfarin, aspirin, clopidogrel, and estrogen meds.",
    },
    fr: {
      metaTitle: "Angélique chinoise : warfarine et clopidogrel",
      metaDescription:
        "Risque hémorragique et hormonal : vérifiez les interactions d'Angelica sinensis avec warfarine, aspirine, clopidogrel et œstrogènes.",
    },
  },
  astragalus: {
    en: {
      metaTitle: "Astragalus Interactions: Cyclosporine, Lithium",
      metaDescription:
        "Review Astragalus membranaceus interactions with immunosuppressants (cyclosporine, tacrolimus, prednisone) and lithium clearance cautions.",
    },
    fr: {
      metaTitle: "Astragale : interactions cyclosporine, lithium",
      metaDescription:
        "Consultez les précautions de l'astragale avec immunosuppresseurs (cyclosporine, tacrolimus, prednisone) et lithium, sources citées.",
    },
  },
  "devils-claw": {
    en: {
      metaTitle: "Devil's Claw Interactions: Warfarin, Digoxin, NSAIDs",
      metaDescription:
        "Screen Harpagophytum procumbens interactions with warfarin, NSAIDs (ibuprofen), digoxin, beta-blockers, insulin, and sulfonylureas.",
    },
    fr: {
      metaTitle: "Griffe du diable : warfarine, digoxine, AINS",
      metaDescription:
        "Vérifiez les interactions de la griffe du diable avec warfarine, AINS, digoxine, bêtabloquants et antidiabétiques, références citées.",
    },
  },
  boswellia: {
    en: {
      metaTitle: "Boswellia Drug Interactions: Warfarin & NSAIDs",
      metaDescription:
        "Review Boswellia serrata (Indian frankincense) interaction evidence with warfarin, ibuprofen, and NSAIDs alongside primary clinical links.",
    },
    fr: {
      metaTitle: "Boswellia : interactions warfarine et AINS",
      metaDescription:
        "Consultez les interactions documentées du Boswellia serrata avec warfarine, ibuprofène et AINS, avec sources primaires.",
    },
  },
  "lions-mane": {
    en: {
      metaTitle: "Lion's Mane Interactions: Anticoagulants & Diabetes",
      metaDescription:
        "Check Hericium erinaceus (Lion's Mane) cautions with warfarin, aspirin, antiplatelets, metformin, and insulin with cited references.",
    },
    fr: {
      metaTitle: "Hydne hérisson : anticoagulants et diabète",
      metaDescription:
        "Vérifiez les précautions de l'hydne hérisson (crinière de lion) avec warfarine, aspirine, metformine et insuline, sources à l'appui.",
    },
  },
  reishi: {
    en: {
      metaTitle: "Reishi Interactions: Chemo, Prednisone & Thinners",
      metaDescription:
        "Review Ganoderma lucidum (Reishi) interactions with anticoagulants, immunosuppressants, corticosteroids, chemotherapy, and BP medications.",
    },
    fr: {
      metaTitle: "Reishi : interactions chimio, prednisone, cœur",
      metaDescription:
        "Consultez les interactions du reishi avec anticoagulants, immunosuppresseurs, prednisone, chimiothérapie et antihypertenseurs.",
    },
  },
  cordyceps: {
    en: {
      metaTitle: "Cordyceps Interactions: Warfarin, Diabetes, Immune",
      metaDescription:
        "Screen Cordyceps interaction cautions with warfarin, heparin, aspirin, insulin, sulfonylureas, cyclosporine, and prednisone.",
    },
    fr: {
      metaTitle: "Cordyceps : interactions warfarine et diabète",
      metaDescription:
        "Vérifiez les précautions du cordyceps avec warfarine, héparine, aspirine, insuline, cyclosporine et prednisone, sources citées.",
    },
  },
  "holy-basil": {
    en: {
      metaTitle: "Holy Basil (Tulsi) Interactions: Levothyroxine, BP",
      metaDescription:
        "Review Ocimum tenuiflorum interactions with levothyroxine, warfarin, metformin, insulin, antihypertensives, and pentobarbital sedatives.",
    },
    fr: {
      metaTitle: "Basilic sacré (tulsi) : thyroïde et warfarine",
      metaDescription:
        "Consultez les interactions du basilic sacré avec lévothyroxine, warfarine, metformine, insuline, antihypertenseurs et sédatifs.",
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
