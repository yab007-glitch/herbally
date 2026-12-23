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

  "mandragora-officinarum-herb": {
    en: {
      metaTitle: "Mandrake (Mandragora): Toxic Poison Warning",
      metaDescription:
        "Toxic safety warning: Mandrake (Mandragora officinarum) contains fatal tropane alkaloids (atropine, scopolamine). Unsafe internally — severe poisoning hazard.",
    },
    fr: {
      metaTitle: "Mandragore (Mandragora) : plante toxique mortelle",
      metaDescription:
        "Alerte toxicité : la mandragore (Mandragora officinarum) contient des alcaloïdes tropaniques mortels. Toxique et interdite par voie orale (risque fatal).",
    },
  },

  "taxus-brevifolia": {
    en: {
      metaTitle: "Pacific Yew (Taxus brevifolia): Fatal Taxine Hazard",
      metaDescription:
        "Toxic safety warning: Pacific Yew (Taxus brevifolia) contains lethal taxine cardiotoxins causing sudden cardiac arrest. Never ingest needles, bark, or seeds.",
    },
    fr: {
      metaTitle: "If du Pacifique (Taxus brevifolia) : poison cardiaque",
      metaDescription:
        "Alerte toxicité : l'if du Pacifique (Taxus brevifolia) renferme des taxines cardiotoxiques mortelles (arrêt cardiaque). Plante toxique à ne jamais ingérer.",
    },
  },

  "crotalaria-retusa": {
    en: {
      metaTitle: "Crotalaria retusa (Rattlebox): Toxic Liver Hazard",
      metaDescription:
        "Toxic safety warning: Crotalaria retusa contains hepatotoxic monocrotaline pyrrolizidine alkaloids causing hepatic veno-occlusive disease. Unsafe internally.",
    },
    fr: {
      metaTitle: "Crotalaria retusa : plante toxique et danger hépatique",
      metaDescription:
        "Alerte toxicité : Crotalaria retusa contient des alcaloïdes pyrrolizidiniques (monocrotaline) gravement toxiques pour le foie. Usage interne dangereux.",
    },
  },

  "ageratum-conyzoides": {
    en: {
      metaTitle: "Ageratum conyzoides: PA Liver Toxicity & Cautions",
      metaDescription:
        "Safety warning: Ageratum conyzoides contains hepatotoxic pyrrolizidine alkaloids (lycopsamine) linked to severe liver veno-occlusive harm. Unsafe internally.",
    },
    fr: {
      metaTitle: "Ageratum conyzoides : alcaloïdes hépatotoxiques",
      metaDescription:
        "Alerte sécurité : Ageratum conyzoides contient des alcaloïdes pyrrolizidiniques hépatotoxiques (lycopsamine). Risque hépatique grave ; usage interne évité.",
    },
  },

  "candida-parapsilosis": {
    en: {
      metaTitle: "Candida parapsilosis: Opportunistic Yeast (Not Herb)",
      metaDescription:
        "Reference clarification: Candida parapsilosis is a commensal and opportunistic fungal yeast, not an edible medicinal herb. Check safety and medical context.",
    },
    fr: {
      metaTitle: "Candida parapsilosis : levure fongique (non une plante)",
      metaDescription:
        "Précision scientifique : Candida parapsilosis est une levure fongique opportuniste et non une plante médicinale comestible. Consultez le contexte clinique.",
    },
  },

  "indian-kalonji-seed": {
    en: {
      metaTitle: "Black Seed (Nigella sativa): Uses, Dose & Cautions",
      metaDescription:
        "Nigella sativa (kalonji / black cumin seed): thymoquinone profile, clinical study doses, blood-pressure and warfarin interaction cautions, and PubMed sources.",
    },
    fr: {
      metaTitle: "Nigelle (Nigella sativa) : bienfaits, doses et risques",
      metaDescription:
        "Graine de nigelle (Nigella sativa, cumin noir) : thymoquinone, usages étudiés, précautions hypotension, diabète et anticoagulants avec sources PubMed.",
    },
  },

  "mahkota-dewa": {
    en: {
      metaTitle: "Mahkota Dewa (Phaleria): Pulp vs Toxic Seed Risk",
      metaDescription:
        "Phaleria macrocarpa (Mahkota Dewa): traditional boiled fruit pulp uses, toxic raw seeds and skin hazard, lack of human clinical trials, and safety warnings.",
    },
    fr: {
      metaTitle: "Mahkota Dewa (Phaleria macrocarpa) : graines toxiques",
      metaDescription:
        "Phaleria macrocarpa (Mahkota Dewa) : distinction pulpe préparée vs graines et peau toxiques à l'état cru, absence d'essais cliniques et mises en garde.",
    },
  },

  "dalbergia-latifolia": {
    en: {
      metaTitle: "Indian Rosewood (Dalbergia latifolia): Safety Data",
      metaDescription:
        "Dalbergia latifolia (Indian rosewood): botanical identification, traditional uses, contact-dermatitis allergen cautions, and published safety literature.",
    },
    fr: {
      metaTitle: "Palissandre (Dalbergia latifolia) : usages et sécurité",
      metaDescription:
        "Dalbergia latifolia (palissandre des Indes) : données ethnobotaniques, potentiel allergisant cutané (dermatite de contact) et sources scientifiques.",
    },
  },

  "pseudowintera-colorata": {
    en: {
      metaTitle: "Horopito (Pseudowintera colorata): Uses & Cautions",
      metaDescription:
        "Horopito (Pseudowintera colorata): polygodial sesquiterpene studies, traditional leaf uses, digestive irritation cautions, and PubMed safety citations.",
    },
    fr: {
      metaTitle: "Horopito (Pseudowintera colorata) : usages et risques",
      metaDescription:
        "Horopito (Pseudowintera colorata) : recherches sur le polygodial, usages traditionnels des feuilles, tolérance digestive et sources PubMed vérifiées.",
    },
  },

  "orthosiphon-stamineus": {
    en: {
      metaTitle: "Java Tea (Orthosiphon): Kidney, Lithium & EMA Data",
      metaDescription:
        "Java tea (Orthosiphon stamineus): EU EMA traditional urinary-flushing monograph, potassium, kidney/heart edema warnings, lithium cautions, and sources.",
    },
    fr: {
      metaTitle: "Thé de Java (Orthosiphon) : diurèse, reins et sécurité",
      metaDescription:
        "Thé de Java (Orthosiphon stamineus) : monographie EMA pour l'élimination urinaire, précautions insuffisance rénale ou cardiaque, lithium et sources.",
    },
  },

  "juniper-communis": {
    en: {
      metaTitle: "Juniper Berry (Juniperus communis): EMA & Safety",
      metaDescription:
        "Juniper berry (Juniperus communis): EMA traditional monograph, essential oil kidney irritation limits, pregnancy contraindication, and drug interactions.",
    },
    fr: {
      metaTitle: "Genévrier (Juniperus communis) : reins et grossesse",
      metaDescription:
        "Baies de genévrier (Juniperus communis) : monographie EMA, limites de durée pour les reins, contre-indication pendant la grossesse et interactions.",
    },
  },

  "corchorus-olitorius": {
    en: {
      metaTitle: "Jute Mallow (Corchorus olitorius): Nutrition & Data",
      metaDescription:
        "Corchorus olitorius (ewedu, molokhia, jute mallow): culinary leaf profile, mucilage and polyphenol research, vitamin K warfarin caution, and sources.",
    },
    fr: {
      metaTitle: "Corète (Corchorus olitorius / Molokhia) : sécurité",
      metaDescription:
        "Corète potagère (Corchorus olitorius, molokhia, adémé) : usages culinaires, mucilages, teneur en vitamine K (prudence warfarine) et sources PubMed.",
    },
  },

  "guiera-senegalensis": {
    en: {
      metaTitle: "Guiera senegalensis (Nguer): Evidence & Safety Data",
      metaDescription:
        "Guiera senegalensis (Nguer): West African leaf monographs, preclinical cough and antioxidant studies, human evidence gaps, and liver/pregnancy cautions.",
    },
    fr: {
      metaTitle: "Nguer (Guiera senegalensis) : usages, études et risques",
      metaDescription:
        "Nguer (Guiera senegalensis) : usages traditionnels des feuilles en Afrique de l'Ouest, données précliniques, précautions d'emploi et sources PubMed.",
    },
  },

  "detarium-senegalense": {
    en: {
      metaTitle: "Detarium senegalense (Ditakh): Food vs Seed Risk",
      metaDescription:
        "Detarium senegalense (Ditakh): sweet fruit pulp vs bitter toxic seed/bark distinction, traditional uses, clinical trial gaps, and safety warnings.",
    },
    fr: {
      metaTitle: "Ditakh (Detarium senegalense) : pulpe vs amande toxique",
      metaDescription:
        "Ditakh (Detarium senegalense) : distinction entre pulpe comestible et variété amère ou graines toxiques, données scientifiques et précautions d'emploi.",
    },
  },

  "tetrapleura-tetraptera": {
    en: {
      metaTitle: "Tetrapleura tetraptera (Aidan): Uses & Cautions",
      metaDescription:
        "Tetrapleura tetraptera (Prekese, Aidan fruit): culinary spice uses, saponin and flavonoid research, human trial gaps, and pregnancy safety cautions.",
    },
    fr: {
      metaTitle: "Quatre côtés (Tetrapleura tetraptera) : usages, risques",
      metaDescription:
        "Tetrapleura tetraptera (prekese / quatre côtés) : usages culinaires, composés étudiés, manque d'essais cliniques chez l'humain et précautions.",
    },
  },

  "securinega-virosa": {
    en: {
      metaTitle: "Securinega virosa (Flueggea): Alkaloid & Safety",
      metaDescription:
        "Securinega virosa (Flueggea virosa): indolizidine alkaloid pharmacology, neurotoxicity warnings on securinine extracts, and lack of human clinical trials.",
    },
    fr: {
      metaTitle: "Securinega virosa (Flueggea) : alcaloïdes et risques",
      metaDescription:
        "Securinega virosa (Flueggea virosa) : présence d'alcaloïdes actifs (sécurinine), risque neurotoxique à forte dose, limites des données et précautions.",
    },
  },

  "syzygium-cumini": {
    en: {
      metaTitle: "Java Plum (Syzygium cumini): Blood Sugar & Safety",
      metaDescription:
        "Java plum / Jamblon (Syzygium cumini): seed polyphenol research, hypoglycemia caution with diabetes medications, pregnancy limits, and PubMed citations.",
    },
    fr: {
      metaTitle: "Jamblon (Syzygium cumini) : contre-indications, glycémie",
      metaDescription:
        "Jamblon (Syzygium cumini) : effets hypoglycémiants étudiés, contre-indications, précautions avec les antidiabétiques et l'insuline, et sources PubMed.",
    },
  },

  "vietnamese-coriander": {
    en: {
      metaTitle: "Vietnamese Coriander (Persicaria odorata): Safety",
      metaDescription:
        "Vietnamese coriander (Persicaria odorata / rau ram): culinary leaf uses, essential oil aldehyde compounds, concentrated extract pregnancy cautions.",
    },
    fr: {
      metaTitle: "Rau ram (Persicaria odorata) : usages et grossesse",
      metaDescription:
        "Coriandre vietnamienne (rau ram, Persicaria odorata) : usages culinaires, composants de l'huile essentielle et prudence sur les extraits en grossesse.",
    },
  },

  watermint: {
    en: {
      metaTitle: "Watermint (Mentha aquatica): Uses, Oil & Cautions",
      metaDescription:
        "Watermint (Mentha aquatica): menthofuran-rich essential oil profile, herbal infusion history, liver and pediatric safety cautions, and cited sources.",
    },
    fr: {
      metaTitle: "Menthe aquatique (Mentha aquatica) : usages et risques",
      metaDescription:
        "Menthe aquatique (Mentha aquatica) : composition riche en menthofurane, usages en infusion, précautions hépatiques et pédiatriques, sources citées.",
    },
  },

  "entada-africana": {
    en: {
      metaTitle: "Entada africana: Traditional Bark Uses & Safety",
      metaDescription:
        "Entada africana: West African bark and leaf studies, saponin and flavonoid content, lack of human clinical trials, and liver/pregnancy cautions.",
    },
    fr: {
      metaTitle: "Entada africana : vertus étudiées, écorce et sécurité",
      metaDescription:
        "Entada africana : vertus et usages traditionnels de l'écorce et des feuilles, études précliniques, limites humaines et contre-indications à connaître.",
    },
  },

  "huanarpo-macho": {
    en: {
      metaTitle: "Huanarpo Macho (Jatropha macrantha): Uses & Risks",
      metaDescription:
        "Huanarpo macho (Jatropha macrantha): traditional Andean stem uses, blood-pressure and drug interaction cautions, missing clinical trials, and citations.",
    },
    fr: {
      metaTitle: "Huanarpo Macho (Jatropha macrantha) : usages, limites",
      metaDescription:
        "Huanarpo macho (Jatropha macrantha) : usages traditionnels péruviens, absence d'essais cliniques chez l'humain, précautions cardiovasculaires et sources.",
    },
  },

  "epilobium-parviflorum": {
    en: {
      metaTitle: "Willowherb (Epilobium parviflorum): EMA & Safety",
      metaDescription:
        "Small-flowered willowherb (Epilobium parviflorum): EU EMA traditional lower-urinary monograph, oenothein B studies, BPH diagnostic rule-out & cautions.",
    },
    fr: {
      metaTitle: "Épilobe (Epilobium parviflorum) : prostate et EMA",
      metaDescription:
        "Épilobe à petites fleurs (Epilobium parviflorum) : monographie EMA pour troubles urinaires mineurs, avis médical prostate obligatoire et précautions.",
    },
  },

  "quassia-wood": {
    en: {
      metaTitle: "Quassia Wood (Quassia amara): Bitter Uses & Risks",
      metaDescription:
        "Quassia wood (Quassia amara): quassinoid bitter compounds, gastric irritation cautions, preclinical fertility data, pregnancy warning, and sources.",
    },
    fr: {
      metaTitle: "Bois de quassia (Quassia amara) : amers et sécurité",
      metaDescription:
        "Bois de quassia (Quassia amara) : quassinoïdes amers, précautions gastriques, données précliniques sur la fertilité, grossesse et sources PubMed.",
    },
  },

  enoki: {
    en: {
      metaTitle: "Enoki Mushroom (Flammulina): Food Safety & Evidence",
      metaDescription:
        "Enoki mushroom (Flammulina filiformis): nutritional & polysaccharide studies, Listeria recall cooking requirement (cook thoroughly), and safety notes.",
    },
    fr: {
      metaTitle: "Enoki (Flammulina filiformis) : cuisson et sécurité",
      metaDescription:
        "Champignon enoki (Flammulina filiformis) : polysaccharides étudiés, obligation de cuisson complète (risque Listeria à l'état cru) et précautions.",
    },
  },

  "piper-cubeba": {
    en: {
      metaTitle: "Cubeb Pepper (Piper cubeba): Uses, Kidney & Cautions",
      metaDescription:
        "Cubeb pepper (Piper cubeba): cubebin lignan studies, urinary and digestive mucosa irritation warnings, kidney disease cautions, and PubMed sources.",
    },
    fr: {
      metaTitle: "Poivre cubèbe (Piper cubeba) : reins et interactions",
      metaDescription:
        "Poivre cubèbe (Piper cubeba) : études sur la cubébine, risque d'irritation rénale et digestive, contre-indications et références PubMed vérifiées.",
    },
  },

  dandelion: {
    en: {
      metaTitle: "Dandelion (Taraxacum officinale): Drugs & Cautions",
      metaDescription:
        "Dandelion (Taraxacum officinale): EMA urinary/digestive monograph, diuretic, potassium, lithium, ciprofloxacin and warfarin interaction cautions.",
    },
    fr: {
      metaTitle: "Pissenlit (Taraxacum) : interactions, reins et bile",
      metaDescription:
        "Pissenlit (Taraxacum officinale) : monographie EMA, précautions obstructions biliaires, allergie Astéracées, interactions lithium, diurétiques et quinolones.",
    },
  },

  "melaleuca-cajuputi": {
    en: {
      metaTitle: "Cajeput Oil (Melaleuca cajuputi): Topical & Child Risk",
      metaDescription:
        "Cajeput oil (Melaleuca cajuputi): 1,8-cineole profile, diluted topical uses, strict no-ingestion warning, pediatric bronchospasm risk, and sources.",
    },
    fr: {
      metaTitle: "Cajeput (Melaleuca cajuputi) : huile essentielle, danger",
      metaDescription:
        "Huile essentielle de cajeput (Melaleuca cajuputi) : cinéole 1,8, dilution cutanée stricte, voie orale interdite et risque respiratoire chez l'enfant.",
    },
  },

  "frangula-purshiana": {
    en: {
      metaTitle: "Cascara Sagrada (Frangula purshiana): Laxative Risk",
      metaDescription:
        "Cascara sagrada (Frangula purshiana): EMA short-term anthraquinone laxative monograph (max 1 week), hypokalemia, digoxin/warfarin interactions & cautions.",
    },
    fr: {
      metaTitle: "Cascara (Frangula purshiana) : laxatif et interactions",
      metaDescription:
        "Cascara sagrada (Frangula purshiana) : laxatif stimulant à anthraquinones (EMA, max 7 jours), hypokaliémie, interactions digoxine et contre-indications.",
    },
  },

  "lemon-basil": {
    en: {
      metaTitle: "Lemon Basil (Ocimum × africanum): Estragole & Uses",
      metaDescription:
        "Lemon basil / Kemangi (Ocimum × africanum): culinary herb profile, citral & estragole chemotypes, concentrated essential oil pregnancy cautions.",
    },
    fr: {
      metaTitle: "Basilic citron (Ocimum × africanum) : usages, risques",
      metaDescription:
        "Basilic citron / Kemangi (Ocimum × africanum) : usages culinaires, chémotypes à citral et estragole, prudence sur les huiles essentielles en grossesse.",
    },
  },

  "pea-analgesic": {
    en: {
      metaTitle: "PEA (Palmitoylethanolamide): Uses, Safety & Sources",
      metaDescription:
        "Palmitoylethanolamide (PEA): published endocannabinoid-like lipid research, typical supplemental forms, mild GI tolerability, and drug cautions.",
    },
    fr: {
      metaTitle: "PEA (palmitoyléthanolamide) : usages et sécurité",
      metaDescription:
        "Palmitoyléthanolamide (PEA) : données publiées sur ce médiateur lipidique, usages documentés, tolérance digestive et précautions d'emploi.",
    },
  },

  "casimiroa-edulis": {
    en: {
      metaTitle: "White Sapote (Casimiroa edulis): Uses & Seed Risk",
      metaDescription:
        "White Sapote (Casimiroa edulis): traditional leaf & bark sleep uses, seed alkaloid toxicity warnings, sedation drug cautions, and PubMed sources.",
    },
    fr: {
      metaTitle: "Sapote blanche (Casimiroa edulis) : usages, risques",
      metaDescription:
        "Sapote blanche (Casimiroa edulis) : usages traditionnels des feuilles, toxicité des graines, prudence avec les sédatifs et sources PubMed.",
    },
  },

  "erythrina-abyssinica": {
    en: {
      metaTitle: "Coral Tree (Erythrina abyssinica): Uses & Safety",
      metaDescription:
        "Erythrina abyssinica (Red Hot Poker / Coral Tree): traditional bark & leaf uses, erythrina alkaloid cautions, limited human data, and sources.",
    },
    fr: {
      metaTitle: "Érythrine (Erythrina abyssinica) : usages, dangers",
      metaDescription:
        "Érythrine d'Abyssinie (Erythrina abyssinica) : usages traditionnels de l'écorce, alcaloïdes toxiques, preuves cliniques limitées et précautions.",
    },
  },

  "bleeding-heart": {
    en: {
      metaTitle: "Bleeding Heart (Lamprocapnos): Alkaloid Hazard",
      metaDescription:
        "Bleeding Heart (Lamprocapnos spectabilis): isoquinoline alkaloids carry GI, tremors, and contact dermatitis toxicity hazards. Not for internal use.",
    },
    fr: {
      metaTitle: "Cœur-de-Marie (Lamprocapnos) : alcaloïdes toxiques",
      metaDescription:
        "Cœur-de-Marie (Lamprocapnos spectabilis) : alcaloïdes isoquinoléiques irritants et neurotoxiques. Plante ornementale impropre à l'ingestion.",
    },
  },

  "uziza-leaf": {
    en: {
      metaTitle: "Uziza Leaf (Piper guineense): Uses, Spice & Safety",
      metaDescription:
        "Uziza leaf (Piper guineense / West African black pepper): culinary spice uses, piperine and essential oil content, and medication cautions.",
    },
    fr: {
      metaTitle: "Feuille d'uziza (Piper guineense) : usages, sécurité",
      metaDescription:
        "Feuille d'uziza (Piper guineense / poivre d'Ashanti) : usages culinaires, pipérine, précautions en grossesse et interactions médicamenteuses.",
    },
  },

  "coffee-senna": {
    en: {
      metaTitle: "Coffee Senna (Senna occidentalis): Liver Toxicity",
      metaDescription:
        "Coffee Senna (Senna occidentalis): seed and plant ingestion linked to severe hepatotoxicity and myopathy in PubMed reports. Avoid oral consumption.",
    },
    fr: {
      metaTitle: "Casse fétide (Senna occidentalis) : toxicité grave",
      metaDescription:
        "Casse fétide (Senna occidentalis) : graines liées à des atteintes hépatiques et musculaires graves dans la littérature PubMed. Usage oral déconseillé.",
    },
  },

  "endod-ethiopian": {
    en: {
      metaTitle: "Endod (Phytolacca dodecandra): Saponin Irritation",
      metaDescription:
        "Endod (Phytolacca dodecandra): high-saponin berry used for washing & vector research; severe eye/mucosal irritant and oral toxicity risk.",
    },
    fr: {
      metaTitle: "Endod (Phytolacca dodecandra) : saponines, risques",
      metaDescription:
        "Endod d'Éthiopie (Phytolacca dodecandra) : baies riches en saponines irritantes (yeux/muqueuses) et toxicité orale; usage externe et recherche.",
    },
  },

  cowslip: {
    en: {
      metaTitle: "Cowslip (Primula veris): EMA Monograph & Safety",
      metaDescription:
        "Cowslip (Primula veris): EU EMA traditional expectorant flower monograph, saponin gastritis caution, Primulaceae allergy risk, and references.",
    },
    fr: {
      metaTitle: "Primevère (Primula veris) : monographie EMA, toux",
      metaDescription:
        "Primevère officinale (Primula veris) : monographie EMA traditionnelle (fleurs), précautions gastrite/allergie Primulacées et données publiées.",
    },
  },

  "telfairia-occidentalis": {
    en: {
      metaTitle: "Telfairia occidentalis (Ugu Leaf): Food & Safety",
      metaDescription:
        "Telfairia occidentalis (Fluted Pumpkin / Ugu): traditional leafy vegetable nutrition profile, concentrated extract cautions, and PubMed data.",
    },
    fr: {
      metaTitle: "Courge cannelée (Telfairia occidentalis) : sécurité",
      metaDescription:
        "Courge cannelée / Ugu (Telfairia occidentalis) : légume-feuille traditionnel, profil nutritionnel, prudence sur les extraits concentrés et sources.",
    },
  },

  "macadamia-nut-oil": {
    en: {
      metaTitle: "Macadamia Oil (Macadamia integrifolia): Allergy Info",
      metaDescription:
        "Macadamia nut oil (Macadamia integrifolia): oleic and palmitoleic fatty acid profile, culinary/skin uses, and tree-nut anaphylaxis allergy warning.",
    },
    fr: {
      metaTitle: "Huile de macadamia (M. integrifolia) : allergie",
      metaDescription:
        "Huile de noix de macadamia (Macadamia integrifolia) : acides gras monoinsaturés, usages cutanés/culinaires et avertissement allergie aux noix.",
    },
  },

  "ephedra-sinica": {
    en: {
      metaTitle: "Ephedra (Ephedra sinica): Cardiovascular Risk",
      metaDescription:
        "Toxic botanical warning: Ephedra (ma huang) ephedrine alkaloids risk hypertension, arrhythmia, and stroke. Unsafe for internal supplement use.",
    },
    fr: {
      metaTitle: "Éphédra (Ephedra sinica) : danger cardiaque",
      metaDescription:
        "Alerte toxicologique : les alcaloïdes d'éphédrine exposent à hypertension, arythmies et AVC. Plante en quarantaine toxique impropre à l'usage.",
    },
  },

  kratom: {
    en: {
      metaTitle: "Kratom (Mitragyna speciosa): Liver & Toxic Risk",
      metaDescription:
        "Toxic quarantine warning: Mitragyna speciosa alkaloids risk opioid dependence, seizures, and liver toxicity. Unsafe for oral supplement use.",
    },
    fr: {
      metaTitle: "Kratom (Mitragyna speciosa) : toxicité grave",
      metaDescription:
        "Alerte toxicologique : la mitragynine expose à dépendance, convulsions et atteinte hépatique. Plante en quarantaine toxique impropre à l'usage.",
    },
  },

  "betel-leaf": {
    en: {
      metaTitle: "Betel Leaf (Piper betle): Toxic & Cancer Hazard",
      metaDescription:
        "Toxic quarantine alert: Piper betle chewing preparations carry oral carcinogenic, dependence, and hepatotoxic risks. Unsafe for oral use.",
    },
    fr: {
      metaTitle: "Feuille de bétel (Piper betle) : risque toxique",
      metaDescription:
        "Alerte toxicologique : la feuille de bétel expose à des risques cancérogènes, de dépendance et hépatiques. Usage oral toxique déconseillé.",
    },
  },

  sceletium: {
    en: {
      metaTitle: "Sceletium (Kanna, Mesembryanthemum): SSRI Risks",
      metaDescription:
        "Sceletium tortuosum (Kanna): mesembrine alkaloids, standardized extract studies, serotonin cautions with SSRIs and MAOIs, and PubMed links.",
    },
    fr: {
      metaTitle: "Sceletium tortuosum (Kanna) : effets et ISRS",
      metaDescription:
        "Sceletium tortuosum (Kanna) : alcaloïdes de mésembrine, données sur les extraits, prudence sérotoninergique avec ISRS/IMAO et sources PubMed.",
    },
  },

  "agrocybe-aegerita": {
    en: {
      metaTitle: "Cyclocybe aegerita (Pioppino): Food & Safety",
      metaDescription:
        "Cyclocybe (Agrocybe) aegerita (Pioppino mushroom): culinary nutrition profile, scarce human supplement trial data, and mushroom allergy cautions.",
    },
    fr: {
      metaTitle: "Cyclocybe aegerita (Pholiote) : usages, limites",
      metaDescription:
        "Cyclocybe (Agrocybe) aegerita : champignon comestible (pioppino), données cliniques limitées en supplément et précautions d'allergie.",
    },
  },

  chaya: {
    en: {
      metaTitle: "Chaya (Cnidoscolus aconitifolius): Cook Safely",
      metaDescription:
        "Chaya (Cnidoscolus aconitifolius): leafy vegetable nutrition requiring thorough boiling to neutralize cyanogenic glycosides before eating.",
    },
    fr: {
      metaTitle: "Chaya (Cnidoscolus aconitifolius) : cuisson",
      metaDescription:
        "Chaya (Cnidoscolus aconitifolius) : légume-feuille exigeant une cuisson complète pour éliminer les glycosides cyanogènes avant consommation.",
    },
  },

  maca: {
    en: {
      metaTitle: "Maca Root (Lepidium meyenii): Evidence & Risks",
      metaDescription:
        "Maca (Lepidium meyenii): clinical trial limits, iodine and goitrogen cautions with thyroid medications, hormone-sensitive risk, and citations.",
    },
    fr: {
      metaTitle: "Maca (Lepidium meyenii) : preuves et thyroïde",
      metaDescription:
        "Maca (Lepidium meyenii) : données cliniques, teneur en iode et goitrogènes (prudence thyroïde), précautions hormonodépendantes et sources.",
    },
  },

  "red-maca": {
    en: {
      metaTitle: "Red Maca (Lepidium meyenii): Safety & Thyroid",
      metaDescription:
        "Red Maca (Lepidium meyenii): how it compares with yellow or black maca, hormone-sensitive and thyroid medication cautions, and PubMed sources.",
    },
    fr: {
      metaTitle: "Maca rouge (Lepidium meyenii) : sécurité, avis",
      metaDescription:
        "Maca rouge (Lepidium meyenii) : différences avec maca jaune/noire, prudence thyroïdienne et hormonodépendante, et sources scientifiques.",
    },
  },

  "mobola-plum": {
    en: {
      metaTitle: "Parinari curatellifolia (Mobola Plum): Safety",
      metaDescription:
        "Mobola plum (Parinari curatellifolia): edible fruit vs. traditional bark uses, limited human clinical evidence, pregnancy risk, and citations.",
    },
    fr: {
      metaTitle: "Parinari curatellifolia : vertus et sécurité",
      metaDescription:
        "Parinari curatellifolia (prunier mobola) : usages du fruit et de l'écorce, preuves cliniques limitées, prudence grossesse et sources PubMed.",
    },
  },

  "polyalthia-longifolia": {
    en: {
      metaTitle: "Monoon longifolium (False Ashoka): Bark Safety",
      metaDescription:
        "Polyalthia (Monoon) longifolium: traditional leaf and bark phytochemistry, absence of human dosing trials, pregnancy risk, and PubMed data.",
    },
    fr: {
      metaTitle: "Polyalthia longifolia (Monoon) : usages, avis",
      metaDescription:
        "Polyalthia (Monoon) longifolium : phytochimie traditionnelle des feuilles et écorces, absence d'essais cliniques et prudence grossesse.",
    },
  },

  "mountain-sagebrush": {
    en: {
      metaTitle: "Artemisia frigida (Sagebrush): Thujone & Risks",
      metaDescription:
        "Mountain Sagebrush (Artemisia frigida): thujone and camphor essential oil toxicity limits, pregnancy contraindication, and drug cautions.",
    },
    fr: {
      metaTitle: "Armoise froide (Artemisia frigida) : thujone",
      metaDescription:
        "Armoise froide (Artemisia frigida) : présence de thujone/camphre neurotoxiques, contre-indication grossesse et précautions médicamenteuses.",
    },
  },

  "salvia-divinorum": {
    en: {
      metaTitle: "Salvia divinorum: Salvinorin A & CNS Risks",
      metaDescription:
        "Salvia divinorum: potent kappa-opioid agonist salvinorin A causing acute dissociation, CNS/fall hazards, no verified medical use, and sources.",
    },
    fr: {
      metaTitle: "Salvia divinorum : salvinorine A et risques",
      metaDescription:
        "Salvia divinorum : agoniste kappa-opioïde puissant (salvinorine A), dissociation aiguë, risque SNC, aucun usage médical validé et sources.",
    },
  },

  "buah-merah": {
    en: {
      metaTitle: "Pandanus conoideus (Buah Merah): Oil & Limits",
      metaDescription:
        "Buah Merah (Pandanus conoideus): Papuan carotenoid fruit oil nutrition, unproven cure claims vs. limited clinical trial evidence, and sources.",
    },
    fr: {
      metaTitle: "Pandanus conoideus (Buah Merah) : preuves",
      metaDescription:
        "Buah Merah (Pandanus conoideus) : huile riche en caroténoïdes de Papouasie, allégations non démontrées contre preuves cliniques limitées.",
    },
  },

  "salvia-leucantha": {
    en: {
      metaTitle: "Salvia leucantha (Mexican Sage): Limited Data",
      metaDescription:
        "Salvia leucantha (Mexican bush sage): ornamental garden sage with minimal human pharmacology or safety trial data. Avoid oral dosing.",
    },
    fr: {
      metaTitle: "Salvia leucantha : données limitées, prudence",
      metaDescription:
        "Salvia leucantha (sauge du Mexique) : plante ornementale sans essai clinique humain de sécurité documenté. Prudence en usage oral.",
    },
  },

  "cinnamomum-cassia-presl": {
    en: {
      metaTitle: "Cassia Cinnamon (C. cassia): Coumarin Risk",
      metaDescription:
        "Cinnamomum cassia contains far more coumarin than Ceylon cinnamon: EFSA liver limits, diabetes and warfarin interactions, and PubMed sources.",
    },
    fr: {
      metaTitle: "Cannelle casse (C. cassia) : coumarine, foie",
      metaDescription:
        "Cinnamomum cassia (riche en coumarine) : limites hépatiques EFSA vs cannelle de Ceylan, interactions diabète/warfarine et sources citées.",
    },
  },

  "wrightia-tinctoria": {
    en: {
      metaTitle: "Wrightia tinctoria: Uses, Bark & Safety",
      metaDescription:
        "Wrightia tinctoria (Sweet Indrajao): Ayurvedic bark and leaf history, scarce human clinical trials, pregnancy caution, and PubMed citations.",
    },
    fr: {
      metaTitle: "Wrightia tinctoria : usages, écorce, avis",
      metaDescription:
        "Wrightia tinctoria : usages ayurvédiques traditionnels, essais cliniques humains rares, prudence grossesse et références PubMed vérifiées.",
    },
  },

  "paullinia-pinnata": {
    en: {
      metaTitle: "Paullinia pinnata: Tannins, Uses & Safety",
      metaDescription:
        "Paullinia pinnata: West African leaf and root pharmacology, tannin and saponin GI cautions, pregnancy risk, and verified PubMed citations.",
    },
    fr: {
      metaTitle: "Paullinia pinnata : vertus et précautions",
      metaDescription:
        "Paullinia pinnata : pharmacologie traditionnelle des feuilles et racines, prudence tanins/grossesse, limites cliniques et sources PubMed.",
    },
  },

  schisandra: {
    en: {
      metaTitle: "Schisandra chinensis: CYP3A4 & Transplant Risk",
      metaDescription:
        "Schisandra berry: human CYP3A4 inhibition raising tacrolimus and cyclosporine levels, liver monograph limits, pregnancy risk, and citations.",
    },
    fr: {
      metaTitle: "Schisandra chinensis : CYP3A4 et tacrolimus",
      metaDescription:
        "Baie de schisandra : inhibition clinique du CYP3A4 augmentant tacrolimus et cyclosporine, limites hépatiques et sources PubMed citées.",
    },
  },

  "prosopis-africana": {
    en: {
      metaTitle: "Prosopis africana: Fermented Seed vs. Bark",
      metaDescription:
        "Prosopis africana (African mesquite): traditional fermented seed food vs. unstudied bark extracts, scant human safety data, and references.",
    },
    fr: {
      metaTitle: "Prosopis africana : usages, sécurité, limites",
      metaDescription:
        "Prosopis africana : graines fermentées traditionnelles contre extraits d'écorce peu étudiés chez l'humain, prudence grossesse et sources.",
    },
  },

  "morinda-lucida": {
    en: {
      metaTitle: "Morinda lucida (Brimstone Tree): Bitters Risk",
      metaDescription:
        "Morinda lucida: traditional bitter bark/leaf uses, anthraquinone GI and liver/kidney cautions on concentrated extracts, and PubMed links.",
    },
    fr: {
      metaTitle: "Morinda lucida : amers, foie et précautions",
      metaDescription:
        "Morinda lucida : usages traditionnels d'écorces et feuilles amères, prudence hépatique et rénale sur extraits concentrés et sources PubMed.",
    },
  },

  alchornea: {
    en: {
      metaTitle: "Alchornea cordifolia (Djeka): Uses & Safety",
      metaDescription:
        "Alchornea cordifolia (Djeka / Christmas bush): traditional leaf and root preparations, scarce human clinical trials, pregnancy risk, and links.",
    },
    fr: {
      metaTitle: "Feuilles de djeka (Alchornea) : sécurité, avis",
      metaDescription:
        "Feuilles de djeka (Alchornea cordifolia) : usages traditionnels, preuves cliniques limitées, contre-indication grossesse et risques d'extraits.",
    },
  },

  "combretum-micranthum": {
    en: {
      metaTitle: "Kinkeliba (Combretum micranthum): Tea & Safety",
      metaDescription:
        "Kinkeliba (Combretum micranthum): West African leaf herbal tea overview, mild blood-sugar and diuretic cautions, and PubMed citations.",
    },
    fr: {
      metaTitle: "Kinkeliba (Combretum micranthum) : tisane",
      metaDescription:
        "Kinkeliba (Combretum micranthum) : tisane traditionnelle d'Afrique de l'Ouest, prudence glycémie et diurétiques, et références scientifiques.",
    },
  },

  "black-seed": {
    en: {
      metaTitle: "Black Seed (Nigella sativa): Meds & Cautions",
      metaDescription:
        "Nigella sativa whole seed profile: thymoquinone content, blood-sugar, BP and anticoagulant cautions, pregnancy limits, and PubMed data.",
    },
    fr: {
      metaTitle: "Nigelle (Nigella sativa) : interactions, avis",
      metaDescription:
        "Graine de nigelle (Nigella sativa) : thymoquinone, prudence glycémie, tension et anticoagulants, précautions grossesse et sources PubMed.",
    },
  },

  "nigella-oil": {
    en: {
      metaTitle: "Nigella sativa Oil (Black Seed Oil): Safety",
      metaDescription:
        "Black seed oil (Nigella sativa): concentrated thymoquinone vs. culinary seeds, CYP2D6, glucose and bleeding cautions, and PubMed links.",
    },
    fr: {
      metaTitle: "Huile de nigelle (Nigella sativa) : risques",
      metaDescription:
        "Huile de nigelle : concentration en thymoquinone vs graine, prudence glycémie/anticoagulants/CYP2D6, grossesse et sources PubMed citées.",
    },
  },

  "carissa-african": {
    en: {
      metaTitle: "Carissa edulis: Ripe Fruit vs. Root Safety",
      metaDescription:
        "Carissa edulis: edible ripe berry vs. traditional root extract pharmacology, lack of human dosing safety trials, and verified PubMed links.",
    },
    fr: {
      metaTitle: "Carissa edulis : fruit vs racine et sécurité",
      metaDescription:
        "Carissa edulis : fruits mûrs contre extraits traditionnels de racine, absence d'essais cliniques humains de sécurité et sources PubMed.",
    },
  },

  turmeric: {
    en: {
      metaTitle: "Turmeric (Curcuma longa): Meds, Liver, Bleeding Risks",
      metaDescription:
        "Curcuma longa monograph: curcuminoids evidence, bleeding risks with warfarin or antiplatelets, rare liver injury cautions, and cited PubMed studies.",
    },
    fr: {
      metaTitle: "Curcuma (Curcuma longa) : foie, warfarine, sécurité",
      metaDescription:
        "Fiche Curcuma longa : preuves cliniques, risque hémorragique (warfarine, antiplaquettaires), rares atteintes hépatiques et références PubMed.",
    },
  },

  ashwagandha: {
    en: {
      metaTitle: "Ashwagandha (Withania somnifera): Thyroid, Liver Risks",
      metaDescription:
        "Ashwagandha clinical monograph: stress and sleep evidence, thyroid hormone shifts, sedative and immunosuppressant cautions, rare liver alerts.",
    },
    fr: {
      metaTitle: "Ashwagandha (Withania) : thyroïde, foie et sécurité",
      metaDescription:
        "Monographie ashwagandha : preuves stress et sommeil, prudence thyroïdienne, interactions sédatifs ou immunosuppresseurs, rares signaux hépatiques.",
    },
  },

  "st-johns-wort": {
    en: {
      metaTitle: "St. John's Wort: CYP3A4, SSRI & Drug Risks",
      metaDescription:
        "Hypericum perforatum safety profile: potent CYP3A4 and P-gp induction cutting levels of SSRIs, anticoagulants, birth control, and transplant drugs.",
    },
    fr: {
      metaTitle: "Millepertuis (Hypericum) : CYP3A4, ISRS et dangers",
      metaDescription:
        "Fiche millepertuis : induction majeure CYP3A4 et P-gp réduisant l'efficacité de la pilule, anticoagulants, greffes et risque sérotoninergique ISRS.",
    },
  },

  "ginkgo-biloba": {
    en: {
      metaTitle: "Ginkgo biloba: Memory Evidence, Bleeding, Med Risks",
      metaDescription:
        "Ginkgo biloba safety guide: clinical evidence limits, bleeding interactions with warfarin or NSAIDs, seizure-threshold cautions, and primary sources.",
    },
    fr: {
      metaTitle: "Ginkgo biloba : saignements, preuves et interactions",
      metaDescription:
        "Fiche Ginkgo biloba : bilan des preuves cognitives, risque hémorragique (warfarine, aspirine, AINS), seuil épileptogène et références scientifiques.",
    },
  },

  "milk-thistle": {
    en: {
      metaTitle: "Milk Thistle (Silybum marianum): Liver Evidence, CYP",
      metaDescription:
        "Milk Thistle (silymarin) monograph: liver-disease clinical evidence limits, CYP2C9 and losartan cautions, allergy risks, and cited NIH/PubMed sources.",
    },
    fr: {
      metaTitle: "Chardon-Marie (Silybum) : foie, CYP2C9 et sécurité",
      metaDescription:
        "Monographie chardon-Marie (silymarine) : limites cliniques hépatiques, interactions CYP2C9 et losartan, allergies Astéracées et sources citées.",
    },
  },

  valerian: {
    en: {
      metaTitle: "Valerian Root (Valeriana): Sleep Evidence, Sedatives",
      metaDescription:
        "Valerian root (Valeriana officinalis) sleep monograph: clinical evidence strength, CNS additive sedation with alcohol or benzos, and surgery hold advice.",
    },
    fr: {
      metaTitle: "Valériane (Valeriana) : sommeil, alcool et sédatifs",
      metaDescription:
        "Fiche valériane : preuves cliniques pour le sommeil, risque de sédation avec alcool ou benzodiazépines, arrêt préopératoire et références.",
    },
  },

  ginger: {
    en: {
      metaTitle: "Ginger (Zingiber officinale): Nausea, Blood Thinners",
      metaDescription:
        "Ginger monograph: evidence for pregnancy and chemotherapy nausea, anticoagulant and antiplatelet bleeding cautions, diabetes dosing, and sources.",
    },
    fr: {
      metaTitle: "Gingembre (Zingiber) : nausées, anticoagulants, avis",
      metaDescription:
        "Monographie gingembre : preuves nausées et digestion, prudence avec warfarine, aspirine ou antidiabétiques, limites grossesse et sources citées.",
    },
  },

  garlic: {
    en: {
      metaTitle: "Garlic (Allium sativum): Supplement Risks, Thinners",
      metaDescription:
        "Concentrated garlic supplement profile: blood-pressure and lipid evidence, antiplatelet bleeding, HIV antiviral and cyclosporine reductions, surgery.",
    },
    fr: {
      metaTitle: "Ail (Allium sativum) : suppléments et anticoagulants",
      metaDescription:
        "Compléments d'ail concentrés : bilan cardiovasculaire, risque hémorragique (warfarine, aspirine), baisse antiviraux VIH/cyclosporine et chirurgie.",
    },
  },

  ginseng: {
    en: {
      metaTitle: "Panax Ginseng: Evidence, Warfarin, Diabetes Risks",
      metaDescription:
        "Panax ginseng clinical monograph: fatigue and glycemic data, warfarin INR variability, diabetes hypoglycemia cautions, MAOI alerts, and PubMed sources.",
    },
    fr: {
      metaTitle: "Ginseng (Panax ginseng) : warfarine, glycémie, avis",
      metaDescription:
        "Monographie Panax ginseng : preuves fatigue, variations d'INR sous warfarine, prudence antidiabétiques et IMAO, précautions grossesse et sources.",
    },
  },

  "green-tea": {
    en: {
      metaTitle: "Green Tea (Camellia sinensis): EGCG Liver, Drug Risk",
      metaDescription:
        "Green tea extract monograph: beverage safety vs. high-dose EGCG hepatotoxicity, nadolol/bortezomib antagonism, warfarin vitamin K, iron absorption.",
    },
    fr: {
      metaTitle: "Thé vert (Camellia sinensis) : foie EGCG et risques",
      metaDescription:
        "Extrait de thé vert : infusion vs hépatotoxicité EGCG concentrée, blocage nadolol/bortézomib, vitamine K (warfarine) et absorption du fer.",
    },
  },

  "licorice-root": {
    en: {
      metaTitle: "Licorice Root: Potassium Loss, BP Meds, Digoxin",
      metaDescription:
        "Whole licorice root (Glycyrrhiza glabra) alert: glycyrrhizin pseudohyperaldosteronism, hypokalemia, hypertension, digoxin toxicity, and diuretics.",
    },
    fr: {
      metaTitle: "Réglisse (Glycyrrhiza) : tension, potassium, digoxine",
      metaDescription:
        "Racine de réglisse entière : glycyrrhizine, perte de potassium, hypertension, toxicité digoxine/diurétiques et précautions grossesse.",
    },
  },

  chamomile: {
    en: {
      metaTitle: "Chamomile (Matricaria): Sleep, Allergies, Warfarin",
      metaDescription:
        "German chamomile (Matricaria chamomilla) monograph: gentle tea safety, Asteraceae ragweed allergy risks, concentrated extract warfarin and sedatives.",
    },
    fr: {
      metaTitle: "Camomille (Matricaria) : allergies, warfarine, avis",
      metaDescription:
        "Camomille allemande (Matricaria chamomilla) : usages tisane, allergies Astéracées/ambroisie, prudence extraits avec warfarine et sédatifs.",
    },
  },

  lavender: {
    en: {
      metaTitle: "Lavender (Lavandula): Oral Anxiety Evidence, Risks",
      metaDescription:
        "Lavender monograph: oral silexan vs. aromatherapy and topical essential oil toxicity, sedative additive effects, prepubescent gynecomastia debates.",
    },
    fr: {
      metaTitle: "Lavande (Lavandula) : anxiété orale, huiles, risques",
      metaDescription:
        "Monographie lavande : extrait oral vs toxicité de l'huile essentielle ingérée, prudence avec sédatifs, allergies cutanées et références PubMed.",
    },
  },

  rhodiola: {
    en: {
      metaTitle: "Rhodiola rosea: Fatigue Evidence, SSRI & MAOI Risks",
      metaDescription:
        "Rhodiola rosea monograph: stress-fatigue clinical evidence limits, SSRI/MAOI cautions, CYP2C9 warfarin and glycemic shifts, bipolar mania precautions.",
    },
    fr: {
      metaTitle: "Rhodiole (Rhodiola rosea) : fatigue, ISRS et IMAO",
      metaDescription:
        "Monographie Rhodiola rosea : limites cliniques sur la fatigue, prudence ISRS/IMAO/warfarine, agitation et bipolarité, références citées.",
    },
  },

  berberine: {
    en: {
      metaTitle: "Berberine: Lipids, Glucose Evidence, Pregnancy Risk",
      metaDescription:
        "Berberine monograph: lipid and blood-sugar trials, pregnancy kernicterus contraindication, GI side effects, cyclosporine and CYP/P-gp drug alerts.",
    },
    fr: {
      metaTitle: "Berbérine : glycémie, grossesse et cyclosporine",
      metaDescription:
        "Monographie berbérine : essais lipides et glycémie, contre-indication formelle grossesse/nouveau-né, prudence cyclosporine, metformine et CYP.",
    },
  },

  echinacea: {
    en: {
      metaTitle: "Echinacea (E. purpurea): Cold Trials, Immune Risks",
      metaDescription:
        "Echinacea monograph: upper respiratory clinical trials vs limits, autoimmune and immunosuppressant cautions, allergy risks, NPN checks, and PubMed.",
    },
    fr: {
      metaTitle: "Échinacée (Echinacea) : rhume, immunité et risques",
      metaDescription:
        "Échinacée (Echinacea purpurea) : essais cliniques contre le rhume, prudence immunodépresseurs et maladies auto-immunes, allergies et sources.",
    },
  },

  peppermint: {
    en: {
      metaTitle: "Peppermint (Mentha piperita): IBS, Reflux & Med Risks",
      metaDescription:
        "Peppermint oil & tea monograph: enteric-coated IBS evidence, GERD and acid-reflux worsening, PPI coating timing, infant toxicity, and EMA citations.",
    },
    fr: {
      metaTitle: "Menthe poivrée : SII, reflux, IPP et sécurité",
      metaDescription:
        "Menthe poivrée (Mentha x piperita) : huile gastro-résistante dans le SII, reflux aggravé, dissolution précoce sous IPP, prudence nourrisson et EMA.",
    },
  },

  hawthorn: {
    en: {
      metaTitle: "Hawthorn (Crataegus): Heart Failure, Digoxin & Risks",
      metaDescription:
        "Hawthorn (Crataegus) monograph: heart failure adjunct trials, blood pressure drops, digoxin and beta-blocker potentiation alerts, and NCCIH sources.",
    },
    fr: {
      metaTitle: "Aubépine (Crataegus) : cœur, digoxine et tension",
      metaDescription:
        "Monographie aubépine : essais en insuffisance cardiaque, baisse de tension, prudence avec digoxine et bêtabloquants, limites cliniques et sources.",
    },
  },

  "black-cohosh": {
    en: {
      metaTitle: "Black Cohosh (Actaea): Hot Flashes & Liver Warnings",
      metaDescription:
        "Black cohosh monograph: menopausal hot-flash trial evidence, rare NIH LiverTox hepatotoxicity alerts, breast cancer and tamoxifen cautions, EMA data.",
    },
    fr: {
      metaTitle: "Actée à grappes noires : ménopause et foie",
      metaDescription:
        "Actée noire (Actaea racemosa) : preuves bouffées de chaleur, alertes hépatiques LiverTox et EMA, prudence cancer hormonodépendant et tamoxifène.",
    },
  },

  "saw-palmetto": {
    en: {
      metaTitle: "Saw Palmetto (Serenoa): BPH Trials, PSA & Meds",
      metaDescription:
        "Saw palmetto monograph: large Cochrane and NIH BPH urine-flow findings, hormone-pathway cautions, anticoagulant alerts, and surgery timing notes.",
    },
    fr: {
      metaTitle: "Palmier nain (Serenoa) : prostate HBP et risques",
      metaDescription:
        "Palmier nain (Serenoa repens) : essais négatifs dans l’HBP urinaire, interférence hormonale potentielle, anticoagulants, chirurgie et sources NCCIH.",
    },
  },

  feverfew: {
    en: {
      metaTitle: "Feverfew (Tanacetum): Migraine, NSAIDs & Pregnancy",
      metaDescription:
        "Feverfew monograph: migraine prevention trial data, platelet and NSAID/warfarin bleeding risks, pregnancy avoidance, rebound headaches, and EMA data.",
    },
    fr: {
      metaTitle: "Grande camomille (Feverfew) : migraine et risques",
      metaDescription:
        "Grande camomille (Tanacetum parthenium) : preuves migraine, risque de saignement avec AINS ou warfarine, contre-indication grossesse et sources EMA.",
    },
  },

  elderberry: {
    en: {
      metaTitle: "Elderberry (Sambucus): Cold Studies, Poison & Immune",
      metaDescription:
        "Elderberry monograph: short-term viral symptom trials, cyanogenic raw bark and berry toxicity warnings, immunosuppressant cautions, and NCCIH links.",
    },
    fr: {
      metaTitle: "Sureau noir (Sambucus) : rhume, toxicité crue",
      metaDescription:
        "Sureau noir (Sambucus nigra) : essais respiratoires viraux, toxicité cyanogène des baies et feuilles crues, prudence immunitaire et monographie EMA.",
    },
  },

  passionflower: {
    en: {
      metaTitle: "Passionflower (Passiflora): Anxiety & Sedative Risks",
      metaDescription:
        "Passionflower monograph: limited anxiety and sleep data, additive drowsiness with benzodiazepines and opioids, pregnancy cautions, and EMA monographs.",
    },
    fr: {
      metaTitle: "Passiflore (Passiflora) : anxiété et sédatifs",
      metaDescription:
        "Passiflore (Passiflora incarnata) : usage traditionnel sommeil, sédation accrue avec benzodiazépines et opioïdes, prudence grossesse et EMA HMPC.",
    },
  },

  kava: {
    en: {
      metaTitle: "Kava (Piper methysticum): Liver Toxicity & Drug Risk",
      metaDescription:
        "Kava safety alert: severe NIH LiverTox and Health Canada hepatotoxicity risk; unsafe with alcohol, acetaminophen, sedatives, or liver disease.",
    },
    fr: {
      metaTitle: "Kava (Piper methysticum) : risque hépatique grave",
      metaDescription:
        "Alerte kava : risque documenté d’hépatotoxicité grave (LiverTox et Santé Canada) ; évité avec alcool, acétaminophène, sédatifs et maladie du foie.",
    },
  },

  goldenseal: {
    en: {
      metaTitle: "Goldenseal (Hydrastis): Strong CYP3A4 & CYP2D6 Risks",
      metaDescription:
        "Goldenseal monograph: clinically proven human CYP2D6 and CYP3A4 enzyme inhibition by berberine/hydrastine, prescription spikes, and pregnancy risks.",
    },
    fr: {
      metaTitle: "Hydraste du Canada : blocage CYP3A4 et CYP2D6",
      metaDescription:
        "Hydraste du Canada (Hydrastis) : inhibition humaine prouvée des enzymes CYP2D6 et CYP3A4, hausse de médicaments critiques, grossesse interdite et NIH.",
    },
  },

  "dong-quai": {
    en: {
      metaTitle: "Dong Quai (Angelica sinensis): Warfarin & Bleed Risk",
      metaDescription:
        "Dong quai monograph: weak menopausal evidence, coumarin-linked warfarin INR and DOAC bleeding risks, photosensitivity, and pregnancy contraindications.",
    },
    fr: {
      metaTitle: "Dong quai (Angélique chinoise) : warfarine et risques",
      metaDescription:
        "Dong quai (Angelica sinensis) : preuves limitées en ménopause, hausse du risque hémorragique avec warfarine et AOD, photosensibilité et grossesse.",
    },
  },

  astragalus: {
    en: {
      metaTitle: "Astragalus (A. membranaceus): Immune & Drug Checks",
      metaDescription:
        "Astragalus monograph: immune-modulation claims vs limited human trials, transplant immunosuppressant and lithium cautions, and NCCIH citations.",
    },
    fr: {
      metaTitle: "Astragale (Astragalus) : immunité et médicaments",
      metaDescription:
        "Astragale (Astragalus membranaceus) : limites des essais humains, prudence avec immunosuppresseurs, corticostéroïdes et lithium, et sources NCCIH.",
    },
  },

  boswellia: {
    en: {
      metaTitle: "Boswellia serrata: Joint Trials, NSAIDs & CYP Checks",
      metaDescription:
        "Boswellia serrata monograph: short osteoarthritis trials, GI side effects, CYP/P-gp and anticoagulant or NSAID drug checks, plus quality limits.",
    },
    fr: {
      metaTitle: "Boswellia serrata : articulations, AINS et CYP",
      metaDescription:
        "Boswellia serrata : essais courts sur l’arthrose, tolérance digestive, vérification CYP et prudence avec anticoagulants ou AINS, avec sources.",
    },
  },

  "lions-mane": {
    en: {
      metaTitle: "Lion’s Mane (Hericium): Cognition Data & Med Checks",
      metaDescription:
        "Lion’s mane monograph: small cognition and mood trials vs hype, theoretical glycemic and antiplatelet overlap, hypersensitivity alerts, and PubMed.",
    },
    fr: {
      metaTitle: "Crinière de lion (Hericium) : cognition et risques",
      metaDescription:
        "Crinière de lion (Hericium erinaceus) : petits essais sur la cognition, prudence théorique hypoglycémie et plaquettes, allergies et sources PubMed.",
    },
  },

  reishi: {
    en: {
      metaTitle: "Reishi (Ganoderma lucidum): Chemo, Liver & Bleeds",
      metaDescription:
        "Reishi mushroom monograph: weak oncology trial evidence, rare powdered liver-injury cases, antiplatelet/warfarin bleed cautions, and MSKCC data.",
    },
    fr: {
      metaTitle: "Reishi (Ganoderma lucidum) : foie et anticoagulants",
      metaDescription:
        "Champignon reishi (Ganoderma) : preuves limitées en oncologie, rares atteintes hépatiques signalées sur poudres, prudence saignement et MSKCC.",
    },
  },

  "lemon-balm": {
    en: {
      metaTitle: "Lemon Balm (Melissa): Sleep, Thyroid & Sedatives",
      metaDescription:
        "Lemon balm monograph: small sleep and anxiety trials, sedative additive drowsiness, thyroid medication monitoring, and EMA HMPC safety notes.",
    },
    fr: {
      metaTitle: "Mélisse (Melissa) : sommeil, thyroïde, sédatifs",
      metaDescription:
        "Mélisse officinale : essais sur la nervosité, somnolence avec sédatifs ou alcool, vigilance avec les médicaments thyroïdiens et données EMA.",
    },
  },

  nettle: {
    en: {
      metaTitle: "Stinging Nettle: BPH, Diuretics, Warfarin & Sugar",
      metaDescription:
        "Nettle root vs leaf monograph: urinary symptom trials, vitamin K warfarin checks, blood pressure and diabetes drug overlap, plus EMA limits.",
    },
    fr: {
      metaTitle: "Ortie (Urtica dioica) : prostate et médicaments",
      metaDescription:
        "Ortie racine et feuille : essais urinaires, vitamine K avec la warfarine, surveillance glycémie ou tension avec traitements, et données EMA.",
    },
  },

  cranberry: {
    en: {
      metaTitle: "Cranberry: UTI Trials, Warfarin INR & Kidney Stones",
      metaDescription:
        "Cranberry monograph: Cochrane recurrent UTI evidence vs acute infection care, concentrated extract warfarin INR cautions, and oxalate stone limits.",
    },
    fr: {
      metaTitle: "Canneberge : prévention IVU, warfarine et calculs",
      metaDescription:
        "Canneberge (Vaccinium macrocarpon) : revue Cochrane sur les infections urinaires, vigilance INR sous warfarine et oxalates, avec sources PubMed.",
    },
  },

  cinnamon: {
    en: {
      metaTitle: "Cinnamon: Cassia Coumarin Liver Limits & Glycemia",
      metaDescription:
        "Cinnamon monograph: Ceylon vs cassia coumarin liver safety, modest glycemia data, additive hypoglycemia with diabetes drugs, and NCCIH guidance.",
    },
    fr: {
      metaTitle: "Cannelle : coumarine hépatique et antidiabétiques",
      metaDescription:
        "Cannelle de Ceylan vs casse : limites de coumarine pour le foie, risque hypoglycémique avec antidiabétiques, hépatotoxicité rare et sources NCCIH.",
    },
  },

  fenugreek: {
    en: {
      metaTitle: "Fenugreek: Glycemia, Bleeding, Allergy & Pregnancy",
      metaDescription:
        "Fenugreek seed monograph: lactation and glycemic trials vs uterine pregnancy caution, warfarin bleeding checks, peanut cross-allergy, and NCCIH.",
    },
    fr: {
      metaTitle: "Fenugrec : glycémie, grossesse et anticoagulants",
      metaDescription:
        "Graines de fenugrec : prudence pendant la grossesse, risque hypoglycémique ou hémorragique avec médicaments, allergie arachide et sources NCCIH.",
    },
  },

  moringa: {
    en: {
      metaTitle: "Moringa oleifera: Drug CYP, Thyroid & Root Risk",
      metaDescription:
        "Moringa monograph: weak human clinical trials for leaf powder, toxic root and bark alkaloid avoidance, CYP and levothyroxine checks, and LactMed.",
    },
    fr: {
      metaTitle: "Moringa oleifera : données, thyroïde et racines",
      metaDescription:
        "Moringa : essais humains limités pour la feuille, éviction des racines ou écorces toxiques, prudence lévothyroxine ou hypoglycémie et sources.",
    },
  },

  "holy-basil": {
    en: {
      metaTitle: "Holy Basil (Tulsi): Blood Sugar, Bleeds & Fertility",
      metaDescription:
        "Holy basil (Ocimum tenuiflorum) monograph: preliminary stress and glycemia studies, antiplatelet bleed caution, pregnancy avoidance, and PubMed.",
    },
    fr: {
      metaTitle: "Basilic sacré (Tulsi) : glycémie et grossesse",
      metaDescription:
        "Basilic sacré (Tulsi) : essais préliminaires sur stress et glycémie, prudence saignement ou grossesse et interactions médicamenteuses sourcées.",
    },
  },

  "marshmallow-root": {
    en: {
      metaTitle: "Marshmallow Root: Mucilage, 2-Hour Drug Spacing",
      metaDescription:
        "Marshmallow root (Althaea) monograph: traditional cough and throat soothing, slowed oral medication and lithium absorption, plus EMA spacing advice.",
    },
    fr: {
      metaTitle: "Racine de guimauve : gorge et espacement doses",
      metaDescription:
        "Guimauve (Althaea officinalis) : mucilages adoucissants, freinage possible de l’absorption des comprimés et règle d’espacement de 2 heures EMA.",
    },
  },

  "slippery-elm": {
    en: {
      metaTitle: "Slippery Elm: Mucilage Absorption Spacing & Alerts",
      metaDescription:
        "Slippery elm bark monograph: soothing throat and reflux demulcent, 2-hour pill absorption separation rule, outer-bark caution, and NCCIH sources.",
    },
    fr: {
      metaTitle: "Orme rouge (Ulmus rubra) : reflux et espacement",
      metaDescription:
        "Écorce interne d’orme rouge : mucilages protecteurs, espacement obligatoire de 2 heures avec les médicaments oraux et avertissements NCCIH.",
    },
  },

  mullein: {
    en: {
      metaTitle: "Mullein (Verbascum): Cough Use & Fine-Hair Filter",
      metaDescription:
        "Mullein flower and leaf monograph: traditional bronchial soothing, straining irritating leaf hairs from teas, otitis cautions, and EMA HMPC data.",
    },
    fr: {
      metaTitle: "Molène (Verbascum) : toux, filtration et EMA",
      metaDescription:
        "Fleurs et feuilles de molène (bouillon-blanc) : usage respiratoire traditionnel, filtration des poils irritants en tisane et prudence otite EMA.",
    },
  },

  oregano: {
    en: {
      metaTitle: "Oregano Oil vs Leaf: Warfarin, Lithium & Sugar",
      metaDescription:
        "Oregano monograph: culinary leaf vs concentrated essential oil toxicity, GI burns, warfarin or lithium interaction risks, and pregnancy limits.",
    },
    fr: {
      metaTitle: "Origan : huile essentielle, warfarine et lithium",
      metaDescription:
        "Feuille culinaire vs huile essentielle d’origan concentrée : brûlures digestives, prudence anticoagulants, lithium ou grossesse et données PubMed.",
    },
  },

  rosemary: {
    en: {
      metaTitle: "Rosemary: Essential Oil Hazards, Iron & Diuretics",
      metaDescription:
        "Rosemary monograph: culinary safety vs concentrated camphor seizure toxicity, polyphenol non-heme iron interference, and EMA pregnancy guidance.",
    },
    fr: {
      metaTitle: "Romarin : huile camphrée, fer et grossesse EMA",
      metaDescription:
        "Romarin : usage alimentaire sûr vs toxicité convulsive de l’huile essentielle, frein au fer non héminique et précautions de grossesse EMA HMPC.",
    },
  },

  thyme: {
    en: {
      metaTitle: "Thyme (Thymus): Cough Trials, Clotting & Thyroxine",
      metaDescription:
        "Thyme herb monograph: bronchitis relief combinations vs pure oil toxicity, theoretical thyroid and antiplatelet overlap, allergy and EMA limits.",
    },
    fr: {
      metaTitle: "Thym (Thymus vulgaris) : toux et huile pure",
      metaDescription:
        "Thym : extraits secs respiratoires étudiés vs toxicité de l’huile essentielle pure, prudence allergie Lamiacées, coagulation et données EMA.",
    },
  },

  sage: {
    en: {
      metaTitle: "Sage (Salvia): Thujone Seizures & Lactation Dry-Up",
      metaDescription:
        "Garden sage monograph: thujone neurotoxicity in concentrated oils or prolonged extracts, seizure and pregnancy limits, lactation suppression, EMA.",
    },
    fr: {
      metaTitle: "Sauge officinale : thuyone, épilepsie et allaitement",
      metaDescription:
        "Sauge (Salvia officinalis) : neurotoxicité de la thuyone en extraits ou huile essentielle, prudence épilepsie ou grossesse, et données EMA.",
    },
  },

  "evening-primrose": {
    en: {
      metaTitle: "Evening Primrose Oil: Bleeds & Seizure Threshold",
      metaDescription:
        "Evening primrose oil monograph: limited eczema and breast-pain evidence, antiplatelet bleeding cautions, phenothiazine checks, and NCCIH sources.",
    },
    fr: {
      metaTitle: "Huile d’onagre : saignements et seuil épileptique",
      metaDescription:
        "Huile d’onagre : preuves limitées en dermatologie, prudence avec anticoagulants ou phénothiazines, risque épileptique et sources NCCIH.",
    },
  },

  "red-clover": {
    en: {
      metaTitle: "Red Clover: Phytoestrogens, Tamoxifen & Bleeds",
      metaDescription:
        "Red clover isoflavone monograph: modest menopause data, coumarin and estrogenic caution with tamoxifen, HRT, or warfarin, and NCCIH sources.",
    },
    fr: {
      metaTitle: "Trèfle rouge : phytoœstrogènes et tamoxifène",
      metaDescription:
        "Isoflavones de trèfle rouge : effets modérés à la ménopause, prudence avec tamoxifène, hormonothérapie ou anticoagulants et données NCCIH.",
    },
  },

  "cats-claw": {
    en: {
      metaTitle: "Cat’s Claw (Uncaria): CYP3A4, Autoimmune & Bleeds",
      metaDescription:
        "Cat’s claw (Uncaria tomentosa) monograph: CYP3A4 and blood-pressure drug cautions, autoimmune flare risk, antiplatelet overlap, and NCCIH data.",
    },
    fr: {
      metaTitle: "Griffe du chat : CYP3A4, auto-immunité et saignement",
      metaDescription:
        "Griffe du chat (Uncaria tomentosa) : prudence CYP3A4, maladies auto-immunes, anticoagulants ou hypotension, éviction en grossesse et NCCIH.",
    },
  },

  bacopa: {
    en: {
      metaTitle: "Bacopa monnieri: Cognition Data, Thyroid & Gut",
      metaDescription:
        "Bacopa monograph: small memory trial gains vs cholinergic GI upset, thyroid hormone elevation reports, sedative overlap, and PubMed citations.",
    },
    fr: {
      metaTitle: "Bacopa monnieri : mémoire, thyroïde et digestion",
      metaDescription:
        "Bacopa monnieri : petits essais cognitifs, nausées ou crampes fréquentes, prudence avec hormones thyroïdiennes ou sédatifs et sources PubMed.",
    },
  },

  cordyceps: {
    en: {
      metaTitle: "Cordyceps: Autoimmune, Bleeds & Hypoglycemia Checks",
      metaDescription:
        "Cordyceps monograph: sparse clinical endurance data, immune stimulant cautions with biologics or transplants, bleeding and glucose checks, MSKCC.",
    },
    fr: {
      metaTitle: "Cordyceps : immunité, saignements et glycémie",
      metaDescription:
        "Cordyceps : essais humains limités sur l’endurance, prudence greffe, maladies auto-immunes, anticoagulants ou antidiabétiques et sources MSKCC.",
    },
  },

  chaga: {
    en: {
      metaTitle: "Chaga Mushroom: Oxalate Kidney Risk & Warfarin",
      metaDescription:
        "Chaga (Inonotus obliquus) monograph: high soluble oxalate kidney-stone and nephropathy warnings, warfarin bleed risk, diabetes checks, and MSKCC.",
    },
    fr: {
      metaTitle: "Chaga (Inonotus obliquus) : oxalates et reins",
      metaDescription:
        "Champignon chaga : avertissements d’oxalates et de néphropathie rénale, prudence avec warfarine ou hypoglycémiants, et données MSKCC et PubMed.",
    },
  },

  chicory: {
    en: {
      metaTitle: "Chicory (Cichorium intybus): Uses, Inulin & Allergies",
      metaDescription:
        "Chicory root (Cichorium intybus) monograph: inulin prebiotic digestive uses, Asteraceae/ragweed allergy cautions, bile duct warnings & PubMed data.",
    },
    fr: {
      metaTitle: "Chicorée (Cichorium intybus) : usages, inuline et risques",
      metaDescription:
        "Racine de chicorée (Cichorium intybus) : usages digestifs et inuline, allergie croisée aux Astéracées, prudence biliaire ou grossesse et PubMed.",
    },
  },

  "stillingia-root": {
    en: {
      metaTitle: "Stillingia Root (Stillingia sylvatica): Toxic Warning",
      metaDescription:
        "Danger warning: Stillingia root contains caustic phorbol diterpene esters and is permanently quarantined as unsafe toxicity; never ingest internally.",
    },
    fr: {
      metaTitle: "Racine de Stillingia : plante toxique dangereuse",
      metaDescription:
        "Alerte toxicité : la racine de Stillingia (Stillingia sylvatica) contient des esters caustiques toxiques ; plante dangereuse interdite en usage humain.",
    },
  },

  "iberis-amara-herb": {
    en: {
      metaTitle: "Bitter Candytuft (Iberis amara): Uses & Safety",
      metaDescription:
        "Iberis amara (bitter candytuft) monograph: GI motility research, historical cardiac references, human dosing evidence gaps, and pregnancy cautions.",
    },
    fr: {
      metaTitle: "Iberis amara (ibéride amère) : usages et sécurité",
      metaDescription:
        "Ibéride amère (Iberis amara) : recherches sur la motilité digestive, références historiques, limites des essais cliniques et prudence en grossesse.",
    },
  },

  "liriope-spicata": {
    en: {
      metaTitle: "Liriope spicata (Maidong): Evidence & Safety",
      metaDescription:
        "Liriope spicata (creeping lilyturf / maidong) monograph: traditional tuberous root uses, saponin & polysaccharide research, and pregnancy cautions.",
    },
    fr: {
      metaTitle: "Liriope en épi (Maidong) : usages et précautions",
      metaDescription:
        "Liriope spicata (maidong) : usages traditionnels des tubercules, données sur saponines et polysaccharides, limites humaines et précautions d’emploi.",
    },
  },

  "waltheria-indica": {
    en: {
      metaTitle: "Waltheria indica (Uhaloa): Traditional Uses & Safety",
      metaDescription:
        "Waltheria indica (uhaloa / sleepy morning): tropical traditional uses, anti-inflammatory preclinical studies, missing clinical trials, and safety notes.",
    },
    fr: {
      metaTitle: "Waltheria indica (uhaloa) : usages et précautions",
      metaDescription:
        "Waltheria indica (uhaloa) : usages traditionnels tropicaux, études précliniques, absence d’essais humains et précautions de sécurité citées.",
    },
  },

  "lippia-multiflora": {
    en: {
      metaTitle: "Lippia multiflora (Gambian Tea): Uses & Safety",
      metaDescription:
        "Lippia multiflora (Gambian tea bush): West African herbal infusion uses, preclinical terpene studies, human evidence limits, and pregnancy cautions.",
    },
    fr: {
      metaTitle: "Lippia multiflora : usages traditionnels et sécurité",
      metaDescription:
        "Lippia multiflora (thé de Gambie) : usages traditionnels en infusion, profil aromatique, manque d’essais cliniques chez l’humain et précautions.",
    },
  },

  "detarium-microcarpum": {
    en: {
      metaTitle: "Detarium microcarpum (Tallow Tree): Uses & Safety",
      metaDescription:
        "Detarium microcarpum (sweet detar): fruit nutrition vs traditional bark and root extracts, preclinical research, human evidence gaps & cautions.",
    },
    fr: {
      metaTitle: "Detarium microcarpum : usages traditionnels et sécurité",
      metaDescription:
        "Detarium microcarpum : pulpe alimentaire vs extraits traditionnels d’écorce, études précliniques, manque de données humaines et précautions d’emploi.",
    },
  },

  "bridelia-ferruginea": {
    en: {
      metaTitle: "Bridelia ferruginea: Traditional Uses & Safety",
      metaDescription:
        "Bridelia ferruginea monograph: West African bark uses, preclinical glucose and antimicrobial data, lack of clinical trials, and pregnancy cautions.",
    },
    fr: {
      metaTitle: "Bridelia ferruginea : usages, études et sécurité",
      metaDescription:
        "Bridelia ferruginea : usages traditionnels ouest-africains, données précliniques, absence d’essais cliniques et précautions pendant la grossesse.",
    },
  },

  "artemisia-californica": {
    en: {
      metaTitle: "California Sagebrush (Artemisia): Uses & Cautions",
      metaDescription:
        "Artemisia californica (California sagebrush): traditional topical aroma uses, volatile terpene ketones, internal toxicity risks, and allergy cautions.",
    },
    fr: {
      metaTitle: "Armoise de Californie : usages et précautions",
      metaDescription:
        "Artemisia californica : usages externes traditionnels, cétones terpéniques volatiles, prudence contre l’ingestion concentrée, allergie et grossesse.",
    },
  },

  "crateva-nurvala": {
    en: {
      metaTitle: "Crateva nurvala (Varuna): Urinary Uses & Safety",
      metaDescription:
        "Crateva nurvala (Varuna) monograph: Ayurvedic urinary & stone-support tradition, triterpenoid research, clinical trial limits, and renal cautions.",
    },
    fr: {
      metaTitle: "Crateva nurvala (Varuna) : voies urinaires et sécurité",
      metaDescription:
        "Crateva nurvala (Varuna) : usages ayurvédiques urinaires, études sur les triterpènes, données cliniques limitées et vigilance rénale ou grossesse.",
    },
  },

  "securidaca-longipedunculata": {
    en: {
      metaTitle: "Securidaca longipedunculata: Uses & Toxic Cautions",
      metaDescription:
        "Securidaca longipedunculata (violet tree): methyl salicylate root chemistry, high saponin toxicity risks, and contraindications in pregnancy.",
    },
    fr: {
      metaTitle: "Securidaca longipedunculata : usages et toxicité",
      metaDescription:
        "Securidaca longipedunculata : présence de salicylate de méthyle et de saponines, risques toxiques des extraits concentrés et éviction en grossesse.",
    },
  },

  "devils-claw": {
    en: {
      metaTitle: "Devil’s Claw: Joint Uses, Warfarin & Ulcer Risks",
      metaDescription:
        "Devil’s claw (Harpagophytum procumbens) monograph: EMA HMPC joint pain review, peptic ulcer/gallstone bans, warfarin/NSAID interactions, PubMed.",
    },
    fr: {
      metaTitle: "Griffe du diable : arthrose, warfarine et estomac",
      metaDescription:
        "Griffe du diable (Harpagophytum procumbens) : monographie EMA, contre-indication ulcère gastrique ou calculs biliaires, interactions warfarine.",
    },
  },

  pygeum: {
    en: {
      metaTitle: "Pygeum (Prunus africana): Prostate LUTS & Safety",
      metaDescription:
        "Pygeum (Prunus africana) bark monograph: EMA HMPC urinary symptoms data, GI upset Cautions, urology screening before self-use & CITES sustainability.",
    },
    fr: {
      metaTitle: "Prunier d’Afrique (Pygeum) : prostate et sécurité",
      metaDescription:
        "Écorce de Prunus africana (pygeum) : données EMA HMPC sur les troubles urinaires, effets digestifs, bilan urologique préalable et sources citées.",
    },
  },

  "horsetail-equisetum": {
    en: {
      metaTitle: "Horsetail (Equisetum): Thiaminase, Lithium & EMA",
      metaDescription:
        "Horsetail (Equisetum arvense): EMA diuretic monograph, lithium toxicity & potassium depletion warnings, thiaminase B1 risk, and renal limits.",
    },
    fr: {
      metaTitle: "Prêle (Equisetum arvense) : lithium, reins et EMA",
      metaDescription:
        "Prêle des champs (Equisetum arvense) : monographie EMA, risque de toxicité du lithium ou hypokaliémie, thiaminase B1 et limites rénales citées.",
    },
  },

  "uva-ursi": {
    en: {
      metaTitle: "Uva Ursi (Bearberry): 7-Day Limit & Lithium Risk",
      metaDescription:
        "Uva ursi (Arctostaphylos uva-ursi): EMA 7-day hydroquinone limit for uncomplicated mild UTI symptoms, kidney/liver/pregnancy bans & lithium alerts.",
    },
    fr: {
      metaTitle: "Busserole (raisin d’ours) : limite 7 j et lithium",
      metaDescription:
        "Busserole (Arctostaphylos uva-ursi) : monographie EMA limitant l’usage à 7 jours (hydroquinone), risques rénaux ou hépatiques, grossesse et lithium.",
    },
  },

  "white-willow": {
    en: {
      metaTitle: "White Willow Bark: Salicin, Warfarin & NSAID Risks",
      metaDescription:
        "White willow bark (Salix alba): salicin salicylate pharmacology, ASA/NSAID allergy & Reye’s cautions, warfarin/methotrexate interactions & EMA.",
    },
    fr: {
      metaTitle: "Saule blanc (Salix alba) : salicine et warfarine",
      metaDescription:
        "Écorce de saule blanc (Salix alba) : dérivés salicylés, allergie à l’aspirine ou AINS, interactions warfarine et méthotrexate, monographie EMA.",
    },
  },

  meadowsweet: {
    en: {
      metaTitle: "Meadowsweet (Filipendula): Salicylate & Bleeds",
      metaDescription:
        "Meadowsweet (Filipendula ulmaria): natural salicylate cautions in ASA sensitivity, asthma, ulcer history, warfarin & methotrexate interactions.",
    },
    fr: {
      metaTitle: "Reine-des-prés : salicylates, AINS et saignements",
      metaDescription:
        "Reine-des-prés (Filipendula ulmaria) : vigilance salicylés (asthme, allergie aspirine, ulcère), interactions warfarine ou méthotrexate, EMA HMPC.",
    },
  },

  skullcap: {
    en: {
      metaTitle: "Skullcap (Scutellaria): Sedatives & Purity Risk",
      metaDescription:
        "American skullcap (Scutellaria lateriflora): CNS sedative/benzodiazepine cautions, LiverTox germander-adulteration alerts & sparse trial evidence.",
    },
    fr: {
      metaTitle: "Scutellaire : somnolence, sédatifs et pureté",
      metaDescription:
        "Scutellaire latériflore (Scutellaria lateriflora) : vigilance avec sédatifs et benzodiazépines, alertes de falsification hépatotoxique LiverTox.",
    },
  },

  hops: {
    en: {
      metaTitle: "Hops (Humulus lupulus): Sedation & Estrogen Data",
      metaDescription:
        "Hops (Humulus lupulus): EMA traditional sleep monograph, CNS sedative interactions, 8-prenylnaringenin phytoestrogen notes & allergy cautions.",
    },
    fr: {
      metaTitle: "Houblon (Humulus lupulus) : sédation et précautions",
      metaDescription:
        "Houblon (Humulus lupulus) : monographie EMA pour le sommeil, prudence avec dépresseurs du SNC, phytoœstrogènes et limites en grossesse ou cancer.",
    },
  },

  "turkey-tail": {
    en: {
      metaTitle: "Turkey Tail (Trametes): Immunity & Drug Cautions",
      metaDescription:
        "Turkey tail mushroom (Trametes versicolor / PSK): MSKCC immunology evidence, immunosuppressant, warfarin & diabetes cautions, oncology guidance.",
    },
    fr: {
      metaTitle: "Queue de dinde (Trametes) : immunité et prudence",
      metaDescription:
        "Trametes versicolor (queue de dinde / yun zhi) : données MSKCC sur les polysaccharides PSK, prudence immunosuppresseurs, warfarine et diabète.",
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
