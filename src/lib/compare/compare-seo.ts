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
  "berberine/vs/turmeric": {
    en: {
      metaTitle: "Berberine vs Turmeric: CYP3A4, Blood Sugar & Bile",
      metaDescription:
        "Compare berberine vs turmeric (Curcuma longa): CYP3A4/P-gp inhibition, metformin/hypoglycemia vs. warfarin bleeding cautions, and evidence.",
    },
    fr: {
      metaTitle: "Berbérine vs Curcuma : CYP3A4, sucre et bile",
      metaDescription:
        "Comparer berbérine et curcuma : inhibition CYP3A4/P-gp, prudence hypoglycémie/metformine vs saignement/warfarine, avec sources primaires.",
    },
  },
  "berberine/vs/cinnamon": {
    en: {
      metaTitle: "Berberine vs Cinnamon: Glucose, Coumarin & CYP",
      metaDescription:
        "Compare berberine vs Cassia/Ceylon cinnamon: CYP2D6/3A4 vs. coumarin liver limits, antidiabetic overlap, and pregnancy contraindications.",
    },
    fr: {
      metaTitle: "Berbérine vs Cannelle : glycémie et foie",
      metaDescription:
        "Comparer berbérine et cannelle (Cassia vs Ceylan) : limites hépatiques de la coumarine, interactions CYP et cumul hypoglycémiant.",
    },
  },
  "chamomile/vs/valerian": {
    en: {
      metaTitle: "Chamomile vs Valerian: Sleep, Allergy & Sedatives",
      metaDescription:
        "Compare Matricaria recutita (chamomile) vs Valeriana officinalis (valerian): ragweed/warfarin notes vs. CNS sedative and liver cautions.",
    },
    fr: {
      metaTitle: "Camomille vs Valériane : sommeil et sécurité",
      metaDescription:
        "Comparer camomille allemande et valériane : allergie aux astéracées et warfarine contre somnolence et précautions sédatives EMA.",
    },
  },
  "garlic/vs/ginger": {
    en: {
      metaTitle: "Garlic vs Ginger: Platelets, Surgery & Meds",
      metaDescription:
        "Compare Allium sativum (garlic) vs Zingiber officinale (ginger): additive antiplatelet bleeding alerts, CYP induction, and surgical washout.",
    },
    fr: {
      metaTitle: "Ail vs Gingembre : saignement et chirurgie",
      metaDescription:
        "Comparer ail et gingembre : cumul antiplaquettaire, arrêt préopératoire 7 à 14 jours, interactions CYP et anticoagulants.",
    },
  },
  "echinacea/vs/elderberry": {
    en: {
      metaTitle: "Echinacea vs Elderberry: Immune & Drug Notes",
      metaDescription:
        "Compare Echinacea purpurea vs Sambucus nigra (elderberry): CYP3A4/immunosuppressant cautions, raw berry risks, and trial evidence limits.",
    },
    fr: {
      metaTitle: "Échinacée vs Sureau : immunité et sécurité",
      metaDescription:
        "Comparer échinacée et sureau noir : précautions immunosuppresseurs et CYP3A4, baies crues toxiques et limites des essais cliniques.",
    },
  },
  "milk-thistle/vs/dandelion": {
    en: {
      metaTitle: "Milk Thistle vs Dandelion: Bile, Diuresis & Meds",
      metaDescription:
        "Compare Silybum marianum (milk thistle) vs Taraxacum officinale: CYP2C9/P-gp vs. diuretic potassium/lithium alerts and biliary limits.",
    },
    fr: {
      metaTitle: "Chardon-Marie vs Pissenlit : foie et lithium",
      metaDescription:
        "Comparer chardon-Marie (silymarine) et pissenlit : interactions CYP2C9 contre drainage diurétique, prudence biliaire et lithium.",
    },
  },
  "passionflower/vs/valerian": {
    en: {
      metaTitle: "Passionflower vs Valerian: Calm, GABA & Sedatives",
      metaDescription:
        "Compare Passiflora incarnata vs Valeriana officinalis: EMA mild-calm uses, benzodiazepine/alcohol additive sedation, and pregnancy limits.",
    },
    fr: {
      metaTitle: "Passiflore vs Valériane : calme et sédatifs",
      metaDescription:
        "Comparer passiflore et valériane : usages EMA pour l'anxiété légère, cumul avec benzodiazépines/alcool et conduite automobile.",
    },
  },
  "lemon-balm/vs/valerian": {
    en: {
      metaTitle: "Lemon Balm vs Valerian: Calm, Thyroid & Sleep",
      metaDescription:
        "Compare Melissa officinalis (lemon balm) vs valerian: mild digestive/calm data, levothyroxine/thyroid cautions, and CNS sedative overlap.",
    },
    fr: {
      metaTitle: "Mélisse vs Valériane : thyroïde et sommeil",
      metaDescription:
        "Comparer mélisse et valériane : données digestives et calme, prudence avec la lévothyroxine, sédatifs et grossesse.",
    },
  },
  "black-cohosh/vs/red-clover": {
    en: {
      metaTitle: "Black Cohosh vs Red Clover: Liver & Hormones",
      metaDescription:
        "Compare Actaea racemosa vs Trifolium pratense: hepatotoxicity/statin monitoring vs. phytoestrogen tamoxifen and anticoagulant alerts.",
    },
    fr: {
      metaTitle: "Actée noire vs Trèfle rouge : foie et tamoxifène",
      metaDescription:
        "Comparer actée à grappes noires et trèfle rouge : toxicité hépatique rare contre phytoestrogènes, tamoxifène et anticoagulants.",
    },
  },
  "st-johns-wort/vs/kava": {
    en: {
      metaTitle: "St. John's Wort vs Kava: CYP Induction vs Liver",
      metaDescription:
        "Compare Hypericum perforatum vs Piper methysticum: dangerous CYP3A4/serotonin drug failures vs. severe hepatotoxicity and CNS alerts.",
    },
    fr: {
      metaTitle: "Millepertuis vs Kava : CYP3A4 contre foie",
      metaDescription:
        "Comparer millepertuis et kava : échecs médicamenteux CYP3A4 et syndrome sérotoninergique contre hépatotoxicité sévère du kava.",
    },
  },
  "lions-mane/vs/reishi": {
    en: {
      metaTitle: "Lion's Mane vs Reishi: Focus, Platelets & Immune",
      metaDescription:
        "Compare Hericium erinaceus vs Ganoderma lucidum: limited human cognition data vs. antiplatelet bleeding, blood pressure & liver reports.",
    },
    fr: {
      metaTitle: "Hydne hérisson vs Reishi : preuves et risques",
      metaDescription:
        "Comparer crinière de lion et reishi : limites des études cognitives contre saignement antiplaquettaire et atteintes hépatiques rares.",
    },
  },
  "boswellia/vs/turmeric": {
    en: {
      metaTitle: "Boswellia vs Turmeric: Joint Trials & Blood Meds",
      metaDescription:
        "Compare Boswellia serrata vs Curcuma longa: osteoarthritis research grades, CYP/P-gp inhibition, bile alerts, and anticoagulant cautions.",
    },
    fr: {
      metaTitle: "Boswellia vs Curcuma : articulations et bile",
      metaDescription:
        "Comparer boswellia et curcuma : niveaux de preuve articulaires, inhibition enzymatique, contre-indications biliaires et warfarine.",
    },
  },
  "ginkgo-biloba/vs/ginseng": {
    en: {
      metaTitle: "Ginkgo Biloba vs Ginseng: Bleeding, BP & INR",
      metaDescription:
        "Compare Ginkgo biloba vs Panax ginseng: antiplatelet bleeding and seizure cautions vs. warfarin INR drop, glucose and hypertension risks.",
    },
    fr: {
      metaTitle: "Ginkgo vs Ginseng : saignement, tension et INR",
      metaDescription:
        "Comparer ginkgo biloba et ginseng Panax : risque hémorragique contre baisse de l'INR sous warfarine, glycémie et pression artérielle.",
    },
  },
  "green-tea/vs/turmeric": {
    en: {
      metaTitle: "Green Tea vs Turmeric: Liver, Iron & CYP Alerts",
      metaDescription:
        "Compare EGCG green tea extracts vs turmeric/curcumin: LiverTox fasting catechin hepatotoxicity, iron/nadolol blocking, and bile cautions.",
    },
    fr: {
      metaTitle: "Thé vert vs Curcuma : foie, fer et médicaments",
      metaDescription:
        "Comparer extrait de thé vert (EGCG) et curcuma : hépatotoxicité à jeun (LiverTox), blocage du fer/nadolol et risques anticoagulants.",
    },
  },
  "hops/vs/valerian": {
    en: {
      metaTitle: "Hops vs Valerian: Sleep, Estrogens & Sedatives",
      metaDescription:
        "Compare Humulus lupulus (hops) vs Valeriana officinalis: combined EMA sleep monograph notes, phytoestrogen hormone cautions, and sedatives.",
    },
    fr: {
      metaTitle: "Houblon vs Valériane : sommeil et phytoestrogènes",
      metaDescription:
        "Comparer houblon et valériane : données EMA sur le sommeil, précautions hormonales des phytoestrogènes et cumul sédatif.",
    },
  },
  "saffron/vs/st-johns-wort": {
    en: {
      metaTitle: "Saffron vs St. John's Wort: Mood & SSRI Risks",
      metaDescription:
        "Compare Crocus sativus (saffron) vs St. John's wort: fewer CYP failures vs. severe SSRI serotonin toxicity and pill/DOAC inactivation.",
    },
    fr: {
      metaTitle: "Safran vs Millepertuis : humeur et interactions",
      metaDescription:
        "Comparer safran et millepertuis : moins d'induction CYP pour le safran contre risque majeur de syndrome sérotoninergique et échec contraceptif.",
    },
  },
  "lavender/vs/chamomile": {
    en: {
      metaTitle: "Lavender vs Chamomile: Calm, Allergy & Warfarin",
      metaDescription:
        "Compare Lavandula angustifolia vs Matricaria chamomilla: oral silexan vs. herbal tea, Asteraceae allergies, sedatives, and warfarin extract notes.",
    },
    fr: {
      metaTitle: "Lavande vs Camomille : calme, allergie, sécurité",
      metaDescription:
        "Comparer lavande et camomille : extrait oral vs tisane, allergies Astéracées/ambroisie, sédation additive et prudence extraits avec warfarine.",
    },
  },
  "turmeric/vs/ashwagandha": {
    en: {
      metaTitle: "Turmeric vs Ashwagandha: Bile, Thyroid & Liver",
      metaDescription:
        "Compare Curcuma longa vs Withania somnifera: gallbladder/warfarin alerts vs. thyroid hormone shifts, rare hepatotoxicity, and immunosuppressants.",
    },
    fr: {
      metaTitle: "Curcuma vs Ashwagandha : foie, thyroïde, avis",
      metaDescription:
        "Comparer curcuma et ashwagandha : prudence biliaire/warfarine contre variations thyroïdiennes, rares signaux hépatiques et immunosuppresseurs.",
    },
  },
  "st-johns-wort/vs/nettle": {
    en: {
      metaTitle: "St. John's Wort vs Nettle: CYP3A4 vs Diuretic",
      metaDescription:
        "Compare Hypericum perforatum vs Urtica dioica: severe CYP3A4/SSRI drug failures vs. mild diuretic/lithium and blood-pressure cautions.",
    },
    fr: {
      metaTitle: "Millepertuis vs Ortie : CYP3A4 contre diurèse",
      metaDescription:
        "Comparer millepertuis et ortie : induction majeure CYP3A4/P-gp contre léger effet diurétique (prudence lithium et antihypertenseurs).",
    },
  },
  "garlic/vs/hawthorn": {
    en: {
      metaTitle: "Garlic vs Hawthorn: BP, Digoxin & Platelets",
      metaDescription:
        "Compare Allium sativum vs Crataegus monogyna: antiplatelet bleeding and HIV CYP reductions vs. digoxin and beta-blocker cardiac monitoring.",
    },
    fr: {
      metaTitle: "Ail vs Aubépine : cœur, digoxine et saignement",
      metaDescription:
        "Comparer ail et aubépine : risque hémorragique antiplaquettaire contre surveillance digoxine, bêtabloquants et tension artérielle.",
    },
  },
  "lions-mane/vs/bacopa": {
    en: {
      metaTitle: "Lion's Mane vs Bacopa: Focus Evidence & Meds",
      metaDescription:
        "Compare Hericium erinaceus vs Bacopa monnieri: cognitive trial limits, preclinical cholinergic/CYP enzyme data, thyroid, and bleeding notes.",
    },
    fr: {
      metaTitle: "Hydne hérisson vs Bacopa : mémoire et CYP",
      metaDescription:
        "Comparer crinière de lion et bacopa : limites cliniques cognitives, données enzymatiques CYP précliniques et précautions thyroïde.",
    },
  },
  "reishi/vs/cordyceps": {
    en: {
      metaTitle: "Reishi vs Cordyceps: Immune, Chemo & Blood Meds",
      metaDescription:
        "Compare Ganoderma lucidum vs Cordyceps: immunosuppressant/corticosteroid cautions, anticoagulant bleeding, glycemic lowering, and oncology notes.",
    },
    fr: {
      metaTitle: "Reishi vs Cordyceps : immunité, chimio, sang",
      metaDescription:
        "Comparer reishi et cordyceps : prudence immunosuppresseurs et corticoïdes, risque hémorragique, glycémie et précautions en oncologie.",
    },
  },
  "ashwagandha/vs/holy-basil": {
    en: {
      metaTitle: "Ashwagandha vs Holy Basil: Stress, Thyroid & Sugar",
      metaDescription:
        "Compare Withania somnifera vs Ocimum tenuiflorum (tulsi): thyroid/liver alerts vs. blood-sugar, sedative, and anticoagulant precautions.",
    },
    fr: {
      metaTitle: "Ashwagandha vs Basilic sacré : stress, thyroïde",
      metaDescription:
        "Comparer ashwagandha et basilic sacré (tulsi) : prudence thyroïdienne et hépatique contre interactions glycémie, sédatifs et warfarine.",
    },
  },
  "ashwagandha/vs/maca": {
    en: {
      metaTitle: "Ashwagandha vs Maca: Energy, Thyroid & Liver",
      metaDescription:
        "Compare Withania somnifera vs Lepidium meyenii (maca): sedation/thyroid/liver cautions vs. mild endocrine hormone and BP/PSA check notes.",
    },
    fr: {
      metaTitle: "Ashwagandha vs Maca : énergie et thyroïde",
      metaDescription:
        "Comparer ashwagandha et maca : précautions sédation, thyroïde et foie contre profil endocrinien du maca, avec sources primaires citées.",
    },
  },
  "ashwagandha/vs/lions-mane": {
    en: {
      metaTitle: "Ashwagandha vs Lion's Mane: Stress, Brain & Meds",
      metaDescription:
        "Compare Ashwagandha vs Lion's Mane: stress/thyroid/liver cautions vs. early cognitive data, antiplatelet and diabetes drug checks.",
    },
    fr: {
      metaTitle: "Ashwagandha vs Hydne hérisson : stress, focus",
      metaDescription:
        "Comparer ashwagandha et crinière de lion : prudence thyroïde/foie contre données cognitives préliminaires et suivi diabète/anticoagulants.",
    },
  },
  "rhodiola/vs/ginseng": {
    en: {
      metaTitle: "Rhodiola vs Panax Ginseng: Fatigue, SSRI & INR",
      metaDescription:
        "Compare Rhodiola rosea vs Panax ginseng: SSRI/MAOI stimulant cautions vs. warfarin INR shifts, insulin hypoglycemia, and hypertension notes.",
    },
    fr: {
      metaTitle: "Rhodiole vs Ginseng Panax : fatigue, ISRS, INR",
      metaDescription:
        "Comparer rhodiole et ginseng Panax : prudence ISRS/IMAO contre variations d'INR (warfarine), hypoglycémie et agitation.",
    },
  },
  "ginkgo-biloba/vs/bacopa": {
    en: {
      metaTitle: "Ginkgo Biloba vs Bacopa: Cognition & Bleeding",
      metaDescription:
        "Compare Ginkgo biloba vs Bacopa monnieri: antiplatelet bleeding and seizure-threshold warnings vs. GI/thyroid and enzyme study evidence.",
    },
    fr: {
      metaTitle: "Ginkgo vs Bacopa : mémoire et saignements",
      metaDescription:
        "Comparer ginkgo biloba et bacopa : risque hémorragique et seuil épileptogène contre tolérance digestive, thyroïde et études précliniques.",
    },
  },
  "boswellia/vs/devils-claw": {
    en: {
      metaTitle: "Boswellia vs Devils Claw: Joints, GI & Thinners",
      metaDescription:
        "Compare Boswellia serrata vs Harpagophytum procumbens: NSAID/warfarin bleeding and ulcer warnings, cardiac arrhythmia notes, and references.",
    },
    fr: {
      metaTitle: "Boswellia vs Griffe du diable : articulations",
      metaDescription:
        "Comparer boswellia et griffe du diable : tolérance gastrique, prudence AINS et warfarine, contre-indications ulcère et sources.",
    },
  },
  "kava/vs/valerian": {
    en: {
      metaTitle: "Kava vs Valerian: Severe Liver & Sedation Risks",
      metaDescription:
        "Compare Piper methysticum (kava) vs Valeriana officinalis: acute hepatotoxicity and alprazolam warnings vs. milder CNS anesthesia holds.",
    },
    fr: {
      metaTitle: "Kava vs Valériane : risques foie et sédation",
      metaDescription:
        "Comparer kava et valériane : alerte hépatotoxicité grave et alcool/benzodiazépines du kava contre prudence sédative et arrêt préopératoire.",
    },
  },
  "berberine/vs/fenugreek": {
    en: {
      metaTitle: "Berberine vs Fenugreek: Sugar, CYP & Pregnancy",
      metaDescription:
        "Compare berberine vs Trigonella foenum-graecum: cyclosporine CYP3A4/P-gp spikes vs. insulin hypoglycemia, warfarin, and pregnancy alerts.",
    },
    fr: {
      metaTitle: "Berbérine vs Fenugrec : glycémie, grossesse",
      metaDescription:
        "Comparer berbérine et fenugrec : hausse grave de cyclosporine (CYP3A4) contre cumul antidiabétiques, warfarine et grossesse.",
    },
  },
  "milk-thistle/vs/artichoke": {
    en: {
      metaTitle: "Milk Thistle vs Artichoke: Bile, CYP & Allergies",
      metaDescription:
        "Compare Silybum marianum vs Cynara scolymus: Asteraceae cross-allergy, bile-duct obstruction alerts, CYP2C9 losartan checks, and EMA sources.",
    },
    fr: {
      metaTitle: "Chardon-Marie vs Artichaut : bile et CYP2C9",
      metaDescription:
        "Comparer chardon-Marie et artichaut : allergies Astéracées, calcul ou obstruction biliaire, CYP2C9 (losartan) et monographies EMA.",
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
