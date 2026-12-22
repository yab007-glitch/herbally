import type { CopyLocale } from "@/lib/i18n/herb-page-copy";

export interface MedicationSeoOverride {
  metaTitle: string;
  metaDescription: string;
}

/**
 * Curated bilingual SEO titles and meta descriptions for the top-16
 * high-impression `/medications/[drug]` reverse-lookup hubs. Each `metaTitle`
 * fits cleanly inside 60 rendered characters (after HTML entity escaping via
 * `renderedTitleLength`) and names exact interacting herbs so SERPs show
 * specific botanical signals instead of generic boilerplate.
 */
export const MEDICATION_SEO_OVERRIDES: Record<
  string,
  Record<CopyLocale, MedicationSeoOverride>
> = {
  warfarin: {
    en: {
      metaTitle: "Warfarin Herb Interactions: 58 Botanicals & INR Risk",
      metaDescription:
        "Screen 58 herbs interacting with warfarin (Coumadin), including St. John’s wort, ginkgo, turmeric, garlic & ginger. INR bleed/clot signals and citations.",
    },
    fr: {
      metaTitle: "Warfarine (Coumadin) : 58 plantes à vérifier (INR)",
      metaDescription:
        "Consultez 58 plantes interagissant avec la warfarine : millepertuis, ginkgo, curcuma, ail et gingembre. Risques hémorragiques, INR et sources primaires.",
    },
  },
  "anticoagulants-and-antiplatelets": {
    en: {
      metaTitle: "Blood Thinners & Herbs: 37 Bleeding Interactions",
      metaDescription:
        "Review 37 herbs interacting with anticoagulants & antiplatelets (DOACs, warfarin, aspirin), from St. John’s wort and ginkgo to ginger, with cited sources.",
    },
    fr: {
      metaTitle: "Anticoagulants et plantes : 37 interactions (saignement)",
      metaDescription:
        "Vérifiez 37 plantes liées aux anticoagulants et antiplaquettaires (AOD, warfarine, aspirine) : millepertuis, ginkgo, gingembre et sources citées.",
    },
  },
  digoxin: {
    en: {
      metaTitle: "Digoxin Herb Interactions: 34 Cardiac Cautions",
      metaDescription:
        "Inspect 34 botanicals flagged with digoxin (Lanoxin), including St. John’s wort (P-gp drop), hawthorn, licorice root, senna & squill cardiac glycosides.",
    },
    fr: {
      metaTitle: "Digoxine et plantes médicinales : 34 interactions",
      metaDescription:
        "Vérifiez 34 plantes signalées avec la digoxine : millepertuis (baisse P-gp), aubépine, réglisse, séné et plantes à hétérosides cardiotoniques, citées.",
    },
  },
  metformin: {
    en: {
      metaTitle: "Metformin Herb Interactions: 22 Glucose & CYP Alerts",
      metaDescription:
        "Check 22 herbs documented with metformin (Glucophage), including berberine, bitter melon, fenugreek, gymnema & black seed. Additive hypoglycemia checks.",
    },
    fr: {
      metaTitle: "Metformine (Glucophage) : 22 plantes et glycémie",
      metaDescription:
        "Consultez 22 plantes documentées avec la metformine : berbérine, melon amer, fenugrec, gymnema et nigelle. Prudence d’hypoglycémie et références citées.",
    },
  },
  "antidiabetic-medications": {
    en: {
      metaTitle: "Diabetes Meds & Herbs: 20 Hypoglycemia Interactions",
      metaDescription:
        "Screen 20 herbs affecting insulin & diabetes drugs: American ginseng, ashwagandha, berberine, chaga & fenugreek, graded with primary sources.",
    },
    fr: {
      metaTitle: "Antidiabétiques et plantes : 20 interactions glycémiques",
      metaDescription:
        "Vérifiez 20 plantes interagissant avec l’insuline et les antidiabétiques : ginseng, ashwagandha, berbérine, chaga et fenugrec, avec gravité et sources.",
    },
  },
  cyclosporine: {
    en: {
      metaTitle: "Cyclosporine Herb Interactions: Transplant Rejection",
      metaDescription:
        "Review 20 critical herb interactions with cyclosporine: St. John’s wort (CYP3A4/P-gp graft rejection risk), berberine, echinacea & grapefruit citations.",
    },
    fr: {
      metaTitle: "Ciclosporine et plantes : 20 risques CYP3A4 / greffe",
      metaDescription:
        "Consultez 20 interactions critiques avec la ciclosporine : millepertuis (baisse des taux et rejet), berbérine, échinacée et pamplemousse, sources citées.",
    },
  },
  lithium: {
    en: {
      metaTitle: "Lithium Herb Interactions: 17 Toxicity & Diuretic Risks",
      metaDescription:
        "Check 17 herbs interacting with lithium: horsetail, dandelion, uva ursi & diuretic botanicals that alter renal lithium clearance, with primary sources.",
    },
    fr: {
      metaTitle: "Lithium et plantes médicinales : 17 risques toxiques",
      metaDescription:
        "Vérifiez 17 plantes interagissant avec le lithium : prêle, pissenlit, busserole et plantes diurétiques modifiant l’élimination rénale, sources primaires.",
    },
  },
  aspirin: {
    en: {
      metaTitle: "Aspirin Herb Interactions: 16 Antiplatelet Bleeds",
      metaDescription:
        "Review 16 botanicals flagged with aspirin (ASA), including white willow (salicin), meadowsweet, ginkgo, curcumin, chamomile, cayenne & clove bleed risks.",
    },
    fr: {
      metaTitle: "Aspirine et plantes médicinales : 16 risques hémorragiques",
      metaDescription:
        "Consultez 16 plantes signalées avec l’aspirine : saule blanc, reine-des-prés, ginkgo, curcumine, camomille, cayenne et clou de girofle, sources citées.",
    },
  },
  antihypertensives: {
    en: {
      metaTitle: "Blood Pressure Meds & Herbs: 15 Interaction Signals",
      metaDescription:
        "Check 15 herbs affecting blood pressure medications: licorice root (pseudoaldosteronism), ephedra, hawthorn, ashwagandha & CoQ10, with cited evidence.",
    },
    fr: {
      metaTitle: "Antihypertenseurs et plantes : 15 interactions tension",
      metaDescription:
        "Vérifiez 15 plantes agissant sur les antihypertenseurs : réglisse, éphédra, aubépine, ashwagandha et CoQ10. Hausse ou baisse tensionnelle et sources.",
    },
  },
  diuretics: {
    en: {
      metaTitle: "Diuretics Herb Interactions: 15 Potassium & Fluid",
      metaDescription:
        "Review 15 herbs interacting with loop & thiazide diuretics (furosemide, HCTZ): licorice, aloe, senna & horsetail potassium depletion alerts, cited.",
    },
    fr: {
      metaTitle: "Diurétiques et plantes : 15 interactions et potassium",
      metaDescription:
        "Consultez 15 plantes interagissant avec les diurétiques (furosémide, HCTZ) : réglisse, aloès, séné et prêle (risque d’hypokaliémie), avec sources.",
    },
  },
  immunosuppressants: {
    en: {
      metaTitle: "Immunosuppressants & Herbs: 15 Graft & CYP3A4 Risks",
      metaDescription:
        "Inspect 15 herbs flagged with immunosuppressants: St. John’s wort, echinacea, astragalus, cat’s claw, andrographis & ashwagandha, with citations.",
    },
    fr: {
      metaTitle: "Immunosuppresseurs et plantes : 15 risques de greffe",
      metaDescription:
        "Vérifiez 15 plantes signalées sous immunosuppresseurs : millepertuis, échinacée, astragale, griffe du chat et ashwagandha. Prudence greffe et sources.",
    },
  },
  "sedatives-and-cns-depressants": {
    en: {
      metaTitle: "Sedatives & Herbs: 14 CNS & Breathing Interactions",
      metaDescription:
        "Screen 14 botanicals compounding sedatives, benzodiazepines & sleep aids: kava, valerian, skullcap, hops, ashwagandha, chamomile & bacopa, with citations.",
    },
    fr: {
      metaTitle: "Sédatifs et plantes : 14 interactions de somnolence",
      metaDescription:
        "Consultez 14 plantes majorant la sédation des benzodiazépines et hypnotiques : kava, valériane, scutellaire, houblon, camomille et ashwagandha.",
    },
  },
  corticosteroids: {
    en: {
      metaTitle: "Corticosteroids & Herbs: 13 Prednisone Interactions",
      metaDescription:
        "Check 13 herbs affecting prednisone & corticosteroids: licorice (electrolyte loss), senna, aloe, echinacea & immune-stimulating botanicals, cited.",
    },
    fr: {
      metaTitle: "Corticostéroïdes (Prednisone) : 13 interactions",
      metaDescription:
        "Vérifiez 13 plantes interagissant avec prednisone et corticoïdes : réglisse (fuite de potassium), séné, aloès et plantes immunostimulantes, sources.",
    },
  },
  acetaminophen: {
    en: {
      metaTitle: "Acetaminophen & Herbs: 11 Liver & Glutathione Risks",
      metaDescription:
        "Review 11 botanicals with acetaminophen (Tylenol) hepatotoxicity cautions: comfrey, germander, chaparral, greater celandine, kava & concentrated green tea.",
    },
    fr: {
      metaTitle: "Acétaminophène (Tylenol) : 11 risques hépatiques",
      metaDescription:
        "Consultez 11 plantes présentant des alertes hépatiques avec l’acétaminophène : consoude, germandrée, chaparral, kava et extraits de thé vert, citées.",
    },
  },
  tacrolimus: {
    en: {
      metaTitle: "Tacrolimus Herb Interactions: 11 CYP3A4 & Graft Risks",
      metaDescription:
        "Screen 11 herbs altering tacrolimus blood levels via CYP3A4/P-gp or immune signaling: St. John’s wort, turmeric, echinacea, schisandra & CBD, cited.",
    },
    fr: {
      metaTitle: "Tacrolimus et plantes : 11 risques CYP3A4 / greffe",
      metaDescription:
        "Vérifiez 11 plantes modifiant les taux de tacrolimus (CYP3A4/P-gp) ou l’immunité : millepertuis, curcuma, échinacée, schisandra et CBD, sources citées.",
    },
  },
  levothyroxine: {
    en: {
      metaTitle: "Levothyroxine & Herbs: 10 Thyroid & Spacing Alerts",
      metaDescription:
        "Check 10 herbs affecting levothyroxine (Synthroid): ashwagandha thyroid hormone alerts, bladderwrack/kelp iodine, soy & mineral absorption spacing.",
    },
    fr: {
      metaTitle: "Lévothyroxine (Synthroid) : 10 plantes et thyroïde",
      metaDescription:
        "Consultez 10 plantes affectant la lévothyroxine : ashwagandha, fucus riche en iode, basilic sacré et espacement des minéraux, avec sources citées.",
    },
  },
};

export function getMedicationSeoOverride(
  slug: string,
  locale: CopyLocale
): MedicationSeoOverride | null {
  const entry = MEDICATION_SEO_OVERRIDES[slug];
  if (!entry) return null;
  return entry[locale] ?? null;
}
