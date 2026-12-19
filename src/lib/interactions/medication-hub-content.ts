export interface MedicationHubSource {
  label: string;
  url: string;
}

export interface MedicationHubLocaleCopy {
  title: string;
  mechanismOverview: string;
  whatToMonitor: string[];
  pharmacistQuestions: string[];
}

export interface MedicationHubGuidance {
  slugs: readonly string[];
  en: MedicationHubLocaleCopy;
  fr: MedicationHubLocaleCopy;
  sources: readonly MedicationHubSource[];
}

const HUB_ENTRIES: readonly MedicationHubGuidance[] = [
  {
    slugs: [
      "warfarin",
      "anticoagulants-and-antiplatelets",
      "anticoagulants-and-antihypertensives",
      "antiplatelet-medications",
      "antiplatelets-and-nsaids",
      "clopidogrel",
      "warfarin-and-anticoagulants",
      "warfarin-and-antiplatelets",
      "anticoagulants",
    ],
    en: {
      title: "Clinical Context: Anticoagulants & Bleeding Risk",
      mechanismOverview:
        "Botanicals can alter anticoagulant therapy in two distinct ways: pharmacokinetic enzyme/transporter induction or inhibition (such as St. John's wort inducing CYP2C9/CYP3A4 clearance, lowering warfarin levels) and pharmacodynamic additive bleeding risk (garlic, ginkgo, high-dose turmeric, ginger, or dong quai).",
      whatToMonitor: [
        "INR trends (for warfarin) whenever starting, stopping, or changing brand/batch of an herbal extract.",
        "Unexplained bruising, nosebleeds, bleeding gums, dark/tarry stools, or unusually heavy menstrual bleeding.",
        "Hidden botanicals inside multi-ingredient teas, tinctures, or licensed NPN capsules started since your last INR check.",
      ],
      pharmacistQuestions: [
        "Should I schedule an extra INR check if a supplement already started cannot be stopped abruptly?",
        "Are culinary amounts of this herb distinct from the concentrated extract shown on my bottle label?",
        "Do I need to review any of these supplements with my surgical team 7–14 days before a procedure?",
      ],
    },
    fr: {
      title: "Repères cliniques : anticoagulants et risque hémorragique",
      mechanismOverview:
        "Les plantes médicinales influencent les anticoagulants par deux mécanismes : pharmacocinétique (induction ou inhibition enzymatique CYP2C9/CYP3A4, par ex. le millepertuis qui réduit l'effet de la warfarine) et pharmacodynamique (cumul antiplaquettaire avec ail, ginkgo, curcuma concentré, gingembre ou angélique chinoise).",
      whatToMonitor: [
        "Valeurs d'INR (sous warfarine) à l'ajout, à l'arrêt ou lors d'un changement de lot d'un extrait de plantes.",
        "Signes de saignement : ecchymoses inhabituelles, saignements de nez/gencives, selles noires ou menstruations abondantes.",
        "Plantes cachées dans les tisanes composées, teintures ou produits NPN ajoutés depuis votre dernier bilan.",
      ],
      pharmacistQuestions: [
        "Un contrôle d'INR supplémentaire est-il souhaitable si je viens d'amorcer ou d'arrêter ce supplément ?",
        "La dose alimentaire usuelle diffère-t-elle de l'extrait concentré indiqué sur mon flacon NPN ?",
        "Quels suppléments dois-je signaler 7 à 14 jours avant une chirurgie ou intervention dentaire ?",
      ],
    },
    sources: [
      {
        label: "NIH NCCIH — Herb–Drug Interactions",
        url: "https://www.nccih.nih.gov/health/know-science/how-medications-and-supplements-can-interact",
      },
      {
        label: "FDA — Avoiding Drug Interactions",
        url: "https://www.fda.gov/consumers/consumer-updates/avoiding-drug-interactions",
      },
    ],
  },
  {
    slugs: ["apixaban", "rivaroxaban", "dabigatran", "edoxaban"],
    en: {
      title: "Clinical Context: Direct Oral Anticoagulants (DOACs)",
      mechanismOverview:
        "Unlike warfarin, apixaban and rivaroxaban rely heavily on CYP3A4 and P-glycoprotein (P-gp) transport rather than routine INR labs. Strong CYP3A4/P-gp inducers like St. John's wort can substantially reduce DOAC plasma levels, while antiplatelet botanicals compound bleeding risk.",
      whatToMonitor: [
        "Standard INR does not measure DOAC exposure; interaction shifts can happen without routine lab feedback.",
        "Avoid strong CYP3A4/P-gp modulators unless specifically reviewed with your prescribing specialist.",
        "Watch for signs of bruising, blood in urine/stool, or lightheadedness.",
      ],
      pharmacistQuestions: [
        "Does this botanical induce or inhibit CYP3A4 or P-glycoprotein pathways relevant to apixaban/rivaroxaban?",
        "Given there is no routine INR test for my DOAC, what alternative options carry lower bleeding risk?",
      ],
    },
    fr: {
      title: "Repères cliniques : anticoagulants oraux directs (AOD)",
      mechanismOverview:
        "Contrairement à la warfarine, l'apixaban et le rivaroxaban dépendent fortement des voies CYP3A4 et glycoprotéine P (P-gp) sans suivi de routine par INR. Les inducteurs puissants comme le millepertuis abaissent leur concentration sanguine, tandis que les plantes antiplaquettaires augmentent le risque de saignement.",
      whatToMonitor: [
        "L'INR ne reflète pas l'efficacité des AOD : une perte d'effet ou un surrisque peut passer inaperçu en laboratoire.",
        "Évitez les modulateurs majeurs du CYP3A4/P-gp sans avis médical préalable.",
        "Surveillez ecchymoses, sang dans les urines/selles ou étourdissements.",
      ],
      pharmacistQuestions: [
        "Cette plante modifie-t-elle le CYP3A4 ou la P-gp utilisés par mon anticoagulant oral direct ?",
        "En l'absence de test INR de routine, quelles options présentent le plus faible risque de cumul hémorragique ?",
      ],
    },
    sources: [
      {
        label: "NIH PubMed (PMID 32959922) — St. John's Wort & DOACs",
        url: "https://pubmed.ncbi.nlm.nih.gov/32959922/",
      },
      {
        label: "NIH NCCIH — Know the Science: Drug Interactions",
        url: "https://www.nccih.nih.gov/health/know-science/how-medications-and-supplements-can-interact",
      },
    ],
  },
  {
    slugs: [
      "atorvastatin",
      "simvastatin",
      "rosuvastatin",
      "prescription-statins",
    ],
    en: {
      title: "Clinical Context: Statins, CYP3A4 & Liver Safety",
      mechanismOverview:
        "CYP3A4-metabolized statins (especially simvastatin and atorvastatin) are vulnerable to intestinal CYP3A4/OATP inhibition from grapefruit, bitter orange, and goldenseal, increasing systemic statin exposure. Separately, potentially hepatotoxic extracts (concentrated green tea catechins, kava, black cohosh) add overlapping liver-enzyme stress.",
      whatToMonitor: [
        "New or worsening unexplained muscle pain, tenderness, weakness, or dark urine (signs to contact your prescriber).",
        "Concentrated red yeast rice supplements naturally contain monacolin K (chemically identical to lovastatin) and should never be stacked casually onto prescribed statins.",
        "Liver transaminases if combining concentrated extracts tracked in NIH LiverTox.",
      ],
      pharmacistQuestions: [
        "Is my specific statin cleared mainly by CYP3A4, OATP, or CYP2C9, and does this botanical affect that pathway?",
        "Does my supplement formula contain red yeast rice or concentrated green tea extract?",
      ],
    },
    fr: {
      title: "Repères cliniques : statines, CYP3A4 et bilan hépatique",
      mechanismOverview:
        "Les statines métabolisées par le CYP3A4 (surtout simvastatine et atorvastatine) sont sensibles à l'inhibition intestinale du CYP3A4/OATP (pamplemousse, orange amère, hydraste), ce qui accroît leur exposition. Les extraits hépatotoxiques concentrés (catéchines de thé vert, kava, actée à grappes noires) cumulent le stress hépatique.",
      whatToMonitor: [
        "Douleurs musculaires inexpliquées, sensibilité, faiblesse ou urines foncées (signes à signaler rapidement).",
        "Évitez la levure de riz rouge (monacoline K, chimiquement identique à la lovastatine) en plus d'une statine prescrite.",
        "Transaminases hépatiques lors de l'ajout d'extraits concentrés suivis dans NIH LiverTox.",
      ],
      pharmacistQuestions: [
        "Ma statine utilise-t-elle principalement le CYP3A4, les transporteurs OATP ou le CYP2C9 ?",
        "Mon supplément NPN contient-il de la levure de riz rouge ou un extrait concentré de thé vert ?",
      ],
    },
    sources: [
      {
        label: "FDA — Grapefruit Juice and Some Drugs Don't Mix",
        url: "https://www.fda.gov/consumers/consumer-updates/grapefruit-juice-and-some-drugs-dont-mix",
      },
      {
        label: "NIH LiverTox — Herbals and Dietary Supplements",
        url: "https://www.ncbi.nlm.nih.gov/books/NBK547852/",
      },
    ],
  },
  {
    slugs: [
      "antidepressants",
      "ssris-snris-and-maois",
      "tricyclic-antidepressants",
      "sertraline",
      "fluoxetine",
      "citalopram",
      "paroxetine",
      "trazodone",
    ],
    en: {
      title: "Clinical Context: Antidepressants & Serotonin / CYP Overlap",
      mechanismOverview:
        "Serotonergic botanicals (St. John's wort, 5-HTP/Griffonia, SAMe) taken alongside SSRIs, SNRIs, MAOIs, or TCAs can precipitate serotonin toxicity while CYP induction can alter antidepressant plasma levels. Sedative herbs (kava, valerian, passionflower) also compound CNS drowsiness.",
      whatToMonitor: [
        "Agitation, sweating, rapid heart rate, muscle twitching, tremor, or hyperthermia — seek prompt medical evaluation.",
        "Never abruptly stop an antidepressant or St. John's wort simultaneously without prescriber guidance.",
        "Watch for daytime sedation overlap when adding sleep or anxiety extracts.",
      ],
      pharmacistQuestions: [
        "Does this product contain any serotonergic ingredient (St. John's wort, 5-HTP, rhodiola, or tryptophan)?",
        "If I want to transition off an OTC mood supplement, how should timing be coordinated with my prescriber?",
      ],
    },
    fr: {
      title: "Repères cliniques : antidépresseurs, sérotonine et CYP",
      mechanismOverview:
        "Les plantes sérotoninergiques (millepertuis, griffonia/5-HTP) associées aux ISRS, IRSN, IMAO ou tricycliques exposent à un syndrome sérotoninergique et à des variations de concentration sanguine par induction CYP. Les plantes sédatives (kava, valériane, passiflore) majorent la somnolence centrale.",
      whatToMonitor: [
        "Agitation, sueurs, tachycardie, tremblements, secousses musculaires ou fièvre : consultez sans délai.",
        "Ne cessez jamais brutalement un antidépresseur ou le millepertuis sans suivi médical.",
        "Surveillez le cumul de somnolence diurne avec les extraits pour le sommeil ou l'anxiété.",
      ],
      pharmacistQuestions: [
        "Ce produit renferme-t-il un ingrédient sérotoninergique (millepertuis, 5-HTP, rhodiole) ?",
        "Comment coordonner l'arrêt d'un produit en vente libre avec mon prescripteur ?",
      ],
    },
    sources: [
      {
        label: "NIH NCCIH — St. John's Wort and Depression",
        url: "https://www.nccih.nih.gov/health/st-johns-wort-and-depression-in-depth",
      },
      {
        label: "EMA HMPC — Hyperici herba Community Monograph",
        url: "https://www.ema.europa.eu/en/medicines/herbal/hyperici-herba",
      },
    ],
  },
  {
    slugs: [
      "levothyroxine",
      "thyroid-medications",
      "levothyroxine-and-thyroid-medications",
    ],
    en: {
      title: "Clinical Context: Levothyroxine Absorption & Thyroid Lab Assays",
      mechanismOverview:
        "Levothyroxine has a narrow therapeutic index and binds readily in the gut to dietary fiber, minerals (calcium, iron, magnesium), soy isoflavones, and concentrated kelp/iodine extracts. High-dose biotin supplements also distort immunoassay TSH and free T4 blood tests without changing true thyroid status.",
      whatToMonitor: [
        "Keep levothyroxine separated by at least 4 hours from mineral supplements, concentrated fiber (psyllium, flaxseed mucilage), and soy products.",
        "Disclose high-dose biotin (hair/skin/nails formulas) before blood draws — labs often recommend pausing biotin prior to thyroid panels under clinician direction.",
        "Avoid unstandardized iodine/kelp or ashwagandha changes between TSH checks.",
      ],
      pharmacistQuestions: [
        "How many hours apart should I take this supplement or fiber blend from morning levothyroxine?",
        "Does my multivitamin or hair supplement contain biotin that could skew upcoming TSH/T4 lab results?",
      ],
    },
    fr: {
      title: "Repères cliniques : lévothyroxine, absorption et analyses TSH",
      mechanismOverview:
        "La lévothyroxine possède un index thérapeutique étroit : son absorption intestinale diminue en présence de fibres concentrées, minéraux (fer, calcium, magnésium), soja ou algues/iode. De plus, la biotine à forte dose fausse les dosages sanguins de TSH et de T4 libre par immunoessai.",
      whatToMonitor: [
        "Espacez d'au moins 4 heures la prise de lévothyroxine et des minéraux, fibres mucilagineuses (psyllium, lin) ou produits de soja.",
        "Signalez toute prise de biotine (suppléments cheveux/ongles) au laboratoire avant une prise de sang thyroïdienne.",
        "Évitez les variations d'iode/varech ou d'ashwagandha entre deux bilans TSH.",
      ],
      pharmacistQuestions: [
        "Quel intervalle respecter entre ce supplément ou ces fibres et ma lévothyroxine matinale ?",
        "Mon supplément contient-il de la biotine susceptible de fausser mon prochain dosage de TSH ?",
      ],
    },
    sources: [
      {
        label: "FDA Safety Communication — Biotin Interference with Lab Tests",
        url: "https://www.fda.gov/medical-devices/safety-communications/update-fda-warns-biotin-may-interfere-lab-tests-fda-safety-communication",
      },
      {
        label: "Health Canada — LNHPD Monograph Database",
        url: "https://health-products.canada.ca/lnhpd-bdpsnh/index-eng.jsp",
      },
    ],
  },
  {
    slugs: [
      "metformin",
      "antidiabetic-medications",
      "diabetes-medications",
      "insulin",
      "insulin-and-sulfonylureas",
    ],
    en: {
      title: "Clinical Context: Blood Glucose Agents, Berberine & GI Delay",
      mechanismOverview:
        "Glucose-lowering botanicals (berberine, bitter melon, fenugreek, cinnamon extract, gymnema) can add to insulin, sulfonylurea, or metformin glucose lowering. In addition, when patients also use incretin/GLP-1 therapies (such as semaglutide) that slow gastric emptying, concentrated botanical extracts may show altered GI tolerance or absorption timing.",
      whatToMonitor: [
        "Capillary blood glucose / CGM patterns for additive hypoglycemia (sweating, shakiness, dizziness), particularly with sulfonylureas or insulin.",
        "Overlapping GI side effects (nausea, cramping, diarrhea) when stacking berberine or bitter melon onto metformin or GLP-1 therapy.",
        "Renal function and B12 context on long-term metformin therapy before adding multi-herb regimens.",
      ],
      pharmacistQuestions: [
        "Could adding this hypoglycemic herb increase low-blood-sugar risk alongside my current dose?",
        "Does delayed gastric emptying (if I use a GLP-1 medication) affect when I should take soluble fiber or supplements?",
      ],
    },
    fr: {
      title: "Repères cliniques : glycémie, metformine et contexte GLP-1",
      mechanismOverview:
        "Les plantes hypoglycémiantes (berbérine, melon amer, fenugrec, cannelle concentrée, gymnema) peuvent s'additionner à la metformine, à l'insuline ou aux sulfonylurées. Chez les personnes recevant aussi un agoniste du GLP-1 (ex. sémaglutide) qui ralentit la vidange gastrique, l'absorption et la tolérance digestive de certains extraits peuvent varier.",
      whatToMonitor: [
        "Glycémie capillaire ou lecteur en continu pour dépister toute hypoglycémie additive (sueurs, tremblements).",
        "Effets digestifs cumulatifs (nausées, diarrhée) en associant berbérine et metformine ou GLP-1.",
        "Signalez toujours ces plantes avant ajustement posologique de votre traitement antidiabétique.",
      ],
      pharmacistQuestions: [
        "Cette plante risque-t-elle d'accentuer une baisse de glycémie avec mon traitement actuel ?",
        "Comment espacer fibres ou extraits concentrés si je prends également un traitement ralentissant la vidange gastrique ?",
      ],
    },
    sources: [
      {
        label: "NIH NCCIH — Diabetes and Dietary Supplements",
        url: "https://www.nccih.nih.gov/health/diabetes-and-dietary-supplements",
      },
      {
        label: "Health Canada — Natural Health Products Ingredients",
        url: "https://webprod.hc-sc.gc.ca/nhpid-bdipsn/search-rechercheReq.do",
      },
    ],
  },
  {
    slugs: ["lithium", "immunosuppressants-and-lithium"],
    en: {
      title:
        "Clinical Context: Lithium Toxicity & Diuretic / Electrolyte Shifts",
      mechanismOverview:
        "Lithium is excreted almost entirely unchanged by the kidneys in close competition with sodium handling. Diuretic or electrolyte-depleting herbs (horsetail, dandelion leaf, licorice root, high-caffeine botanicals, heavy senna/laxative use) can cause volume depletion, sodium loss, or dehydration that pushes serum lithium into the toxic range.",
      whatToMonitor: [
        "Warning signs of lithium toxicity: coarse hand tremor, persistent nausea/vomiting, diarrhea, confusion, ataxia, or slurred speech.",
        "Avoid all OTC herbal 'water pills' or stimulant laxatives without prescriber and pharmacist approval.",
        "Maintain steady hydration and sodium intake rather than fluctuating herbal cleanse regimens.",
      ],
      pharmacistQuestions: [
        "Does this tea or supplement have mild diuretic, laxative, or potassium/sodium-wasting activity?",
        "Should I obtain an earlier serum lithium check after stopping or modifying any botanical product?",
      ],
    },
    fr: {
      title:
        "Repères cliniques : lithium, diurétiques végétaux et électrolytes",
      mechanismOverview:
        "Le lithium est éliminé quasi exclusivement par le rein en étroite compétition avec le sodium. Toute plante diurétique ou déshydratante (prêle, feuille de pissenlit, réglisse, caféine concentrée, séné laxatif répété) favorise une rétention rénale du lithium et expose à une toxicité rapide.",
      whatToMonitor: [
        "Signes d'alerte : tremblements grossiers, nausées/vomissements persistants, diarrhée, confusion ou trouble de la marche.",
        "Évitez toute tisane « drainante » ou laxative en vente libre sans avis pharmaceutique.",
        "Gardez une hydratation et un apport sodé stables ; évitez les cures « détox ».",
      ],
      pharmacistQuestions: [
        "Cette tisane ou ce produit NPN possède-t-il un effet diurétique ou laxatif susceptible d'élever ma lithiémie ?",
        "Un dosage sanguin du lithium est-il indiqué après l'arrêt ou la modification d'un supplément ?",
      ],
    },
    sources: [
      {
        label: "NIH MedlinePlus — Lithium Drug Information",
        url: "https://medlineplus.gov/druginfo/meds/a681039.html",
      },
      {
        label: "CAPQ Quebec Poison Control (1-800-463-5060)",
        url: "https://www.ciusss-capitalenationale.gouv.qc.ca/antipoison",
      },
    ],
  },
];

const BY_SLUG = new Map<string, MedicationHubGuidance>();
for (const entry of HUB_ENTRIES) {
  for (const slug of entry.slugs) {
    BY_SLUG.set(slug, entry);
  }
}

export function getMedicationHubGuidance(
  drugSlug: string
): MedicationHubGuidance | null {
  return BY_SLUG.get(drugSlug.trim().toLowerCase()) ?? null;
}
