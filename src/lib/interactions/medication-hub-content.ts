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
  {
    slugs: ["digoxin", "oral-medications-and-digoxin"],
    en: {
      title: "Clinical Context: Digoxin Narrow Margin, Potassium & P-gp",
      mechanismOverview:
        "Digoxin has a narrow therapeutic window tightly sensitive to both intestinal/renal P-glycoprotein transport and serum potassium/calcium balance. Potassium-wasting botanicals (non-DGL licorice root, stimulant senna/cascara laxatives) increase digoxin toxicity risk, while St. John's wort lowers serum digoxin levels via P-gp induction and hawthorn adds pharmacodynamic cautions.",
      whatToMonitor: [
        "Early toxicity signs: nausea, appetite loss, yellow-green visual halos, unusual fatigue, or palpitations.",
        "Serum potassium and digoxin concentrations if taking licorice, laxative teas, hawthorn, or P-gp modulators.",
        "Also verify lab immunoassay interference cautions (e.g., hawthorn or chan su cross-reactivity reports).",
      ],
      pharmacistQuestions: [
        "Could this herbal tea or laxative alter potassium or P-glycoprotein transport around my digoxin dose?",
        "Should I report hawthorn or botanical extracts to the laboratory before my next serum digoxin level?",
      ],
    },
    fr: {
      title: "Repères cliniques : digoxine, potassium et glycoprotéine P",
      mechanismOverview:
        "La digoxine possède une marge thérapeutique étroite très sensible à la glycoprotéine P et au taux de potassium sanguin. Les plantes hypokaliémiantes (réglisse entière, séné ou cascara répétés) exposent à une toxicité digitalique, le millepertuis diminue l'absorption de digoxine par induction P-gp et l'aubépine impose une surveillance cardiaque.",
      whatToMonitor: [
        "Signes d'alerte : nausées, perte d'appétit, troubles visuels jaune-vert, fatigue inhabituelle ou palpitations.",
        "Kaliémie et digoxinémie lors de la prise ou de l'arrêt de plantes laxatives, réglisse, aubépine ou millepertuis.",
        "Signaler toute prise d'aubépine au laboratoire avant un dosage sanguin de digoxine.",
      ],
      pharmacistQuestions: [
        "Cette plante ou tisane laxative risque-t-elle de faire baisser mon potassium sous digoxine ?",
        "Un contrôle de digoxinémie ou d'ionogramme est-il requis après arrêt ou introduction de ce produit ?",
      ],
    },
    sources: [
      {
        label: "NIH MedlinePlus — Digoxin Drug Information",
        url: "https://medlineplus.gov/druginfo/meds/a682301.html",
      },
      {
        label: "NIH NCCIH — Herb–Drug Interactions & Using Supplements Wisely",
        url: "https://www.nccih.nih.gov/health/using-dietary-supplements-wisely",
      },
    ],
  },
  {
    slugs: ["cyclosporine", "tacrolimus", "immunosuppressants"],
    en: {
      title:
        "Clinical Context: Calcineurin Inhibitors & Immunosuppressant Alerts",
      mechanismOverview:
        "Cyclosporine and tacrolimus depend on narrow CYP3A4 and P-glycoprotein steady-state blood levels to prevent organ transplant rejection and limit nephrotoxicity. CYP3A4/P-gp inducers (St. John's wort) have documented transplant rejection cases, while inhibitors (grapefruit, berberine, goldenseal, concentrated resveratrol/cannabidiol) spike blood levels and toxicity; immunostimulatory herbs (echinacea, astragalus) raise theoretical antagonism concerns.",
      whatToMonitor: [
        "Do NOT start any St. John's wort, grapefruit/pomelo extract, berberine, goldenseal, or CBD product without transplant team clearance.",
        "Watch trough drug levels, creatinine, blood pressure, or tremors whenever diet/supplement formulations change.",
        "Verify exact extract composition in multivitamins, energy blends, or NPN weight-loss capsules.",
      ],
      pharmacistQuestions: [
        "Has my transplant pharmacist screened every ingredient in this supplement for CYP3A4/P-gp interference?",
        "Will I need extra cyclosporine or tacrolimus trough monitoring if I take or discontinue this botanical?",
      ],
    },
    fr: {
      title:
        "Repères cliniques : cyclosporine, tacrolimus et immunosuppresseurs",
      mechanismOverview:
        "La cyclosporine et le tacrolimus exigent des concentrations sanguines stables régulées par le CYP3A4 et la P-gp pour prévenir le rejet de greffe sans néphrotoxicité. Les inducteurs (millepertuis) peuvent faire chuter le taux sanguin jusqu'au rejet, tandis que le pamplemousse, la berbérine, l'hydraste ou le CBD exposent au surdosage.",
      whatToMonitor: [
        "Ne prenez JAMAIS de millepertuis, pamplemousse, berbérine, hydraste ou CBD sans validation de l'équipe de greffe.",
        "Surveillez créatinine, pression artérielle, tremblements et creux sanguins lors de tout changement.",
        "Vérifiez les mélanges polyvalents (thé vert concentré, capsules énergie ou immunitaire).",
      ],
      pharmacistQuestions: [
        "Le pharmacien de ma clinique de greffe a-t-il vérifié chaque ingrédient sur le CYP3A4 et la P-gp ?",
        "Un dosage rapproché du tacrolimus ou de la cyclosporine est-il nécessaire en cas d'ajustement ?",
      ],
    },
    sources: [
      {
        label: "NIH MedlinePlus — Cyclosporine Drug Information",
        url: "https://medlineplus.gov/druginfo/meds/a601207.html",
      },
      {
        label: "NIH MedlinePlus — Tacrolimus Drug Information",
        url: "https://medlineplus.gov/druginfo/meds/a601117.html",
      },
    ],
  },
  {
    slugs: [
      "aspirin",
      "acetaminophen",
      "acetaminophen-and-hepatotoxic-drugs",
      "ibuprofen",
      "ibuprofen-and-nsaids",
      "nsaids",
    ],
    en: {
      title:
        "Clinical Context: Analgesics, NSAIDs & Liver / Bleeding Safety Overlap",
      mechanismOverview:
        "OTC and prescription analgesics split across two distinct botanical risks: aspirin and NSAIDs (ibuprofen, naproxen) face additive GI irritation and platelet inhibition when paired with salicin herbs (white willow, meadowsweet), ginkgo, concentrated garlic, ginger, or turmeric; acetaminophen shares hepatic metabolic stress with hepatotoxic botanicals such as kava, concentrated EGCG green tea extract, or comfrey/chapparal toxins.",
      whatToMonitor: [
        "Right upper quadrant abdominal pain, dark urine, jaundice, or unexplained fatigue when combining acetaminophen with hepatotoxic supplements.",
        "Stomach pain, heartburn, black stools, or prolonged bruising with NSAID/aspirin and antiplatelet herbs.",
        "Always check total acetaminophen daily dose alongside combination cold/flu supplements.",
      ],
      pharmacistQuestions: [
        "Does this botanical carry liver-injury cautions alongside daily acetaminophen or hepatotoxic medications?",
        "Could salicin-containing or antiplatelet herbs raise my stomach ulcer or bleeding risk with NSAIDs or aspirin?",
      ],
    },
    fr: {
      title:
        "Repères cliniques : acétaminophène, aspirine, AINS et risques hépatiques/hémorragiques",
      mechanismOverview:
        "Les analgésiques présentent deux risques botaniques distincts : l'aspirine et les AINS (ibuprofène, naproxène) cumulent l'irritation gastrique et le risque hémorragique avec les salicylés végétaux (saule blanc, reine-des-prés), ginkgo, ail, gingembre ou curcuma ; l'acétaminophène ajoute une charge hépatique avec le kava ou les extraits concentrés de thé vert (EGCG).",
      whatToMonitor: [
        "Douleur abdominale haute, urine foncée, jaunisse ou fatigue marquée sous acétaminophène et suppléments.",
        "Brûlures d'estomac, selles noires ou saignements prolongés avec aspirine/AINS et plantes antiplaquettaires.",
        "Vérifiez la dose totale d'acétaminophène si vous utilisez aussi des remèdes contre le rhume.",
      ],
      pharmacistQuestions: [
        "Ce supplément comporte-t-il un risque hépatique cumulatif avec l'acétaminophène ?",
        "Ces plantes salicylées ou antiplaquettaires majorent-elles le risque digestif ou de saignement avec mes AINS ?",
      ],
    },
    sources: [
      {
        label: "NIH MedlinePlus — Acetaminophen Drug Information",
        url: "https://medlineplus.gov/druginfo/meds/a681004.html",
      },
      {
        label: "NIH MedlinePlus — Aspirin & Ibuprofen Information",
        url: "https://medlineplus.gov/druginfo/meds/a682878.html",
      },
    ],
  },
  {
    slugs: [
      "antihypertensives",
      "antihypertensive-medications",
      "antihypertensives-and-diuretics",
      "antihypertensives-and-beta-blockers",
      "antihypertensives-and-nitrates",
      "diuretics",
      "thiazide-and-loop-diuretics",
      "furosemide",
      "hydrochlorothiazide",
      "losartan",
      "lisinopril",
      "amlodipine-and-calcium-channel-blockers",
    ],
    en: {
      title:
        "Clinical Context: Blood Pressure Meds, Diuretics & Electrolyte/CYP Shifts",
      mechanismOverview:
        "Herbs can either antagonize blood-pressure control (non-DGL licorice causing sodium retention and hypokalemia; ephedra/bitter orange raising blood pressure) or add excessive hypotension and electrolyte shifts (hawthorn, hibiscus, beetroot nitrates, high-dose garlic, diuretic dandelion/horsetail). Grapefruit and bergamot also inhibit intestinal CYP3A4, sharply raising systemic exposure to dihydropyridine calcium channel blockers such as felodipine and nifedipine.",
      whatToMonitor: [
        "Dizziness upon standing (orthostatic hypotension), weakness, cramps, or palpitations.",
        "Avoid grapefruit/pomelo with felodipine or nifedipine; check potassium if pairing diuretics with licorice or laxative teas.",
        "Log home blood-pressure readings before and after introducing concentrated vasodilator herbs.",
      ],
      pharmacistQuestions: [
        "Does my calcium channel blocker or beta-blocker interact with grapefruit, concentrated green tea (nadolol), or hawthorn?",
        "Could this herbal tea upset potassium balance alongside my thiazide or loop diuretic?",
      ],
    },
    fr: {
      title:
        "Repères cliniques : antihypertenseurs, diurétiques, tension et potassium",
      mechanismOverview:
        "Certaines plantes contrarient les antihypertenseurs (réglisse entière provoquant rétention sodée et perte de potassium ; orange amère hypertensive) ou ajoutent une hypotension (aubépine, hibiscus, betterave nitrée, ail, plantes diurétiques). Le pamplemousse bloque aussi le CYP3A4 intestinal et élève fortement l'exposition à la félodipine et à la nifédipine.",
      whatToMonitor: [
        "Étourdissements au lever, faiblesse musculaire, crampes ou palpitations.",
        "Évitez pamplemousse/pomélo avec certains inhibiteurs calciques ; surveillez la kaliémie avec les diurétiques.",
        "Mesurez votre tension à domicile avant et après l'ajout d'un supplément concentré.",
      ],
      pharmacistQuestions: [
        "Mon antihypertenseur (inhibiteur calcique, nadolol, IEC) interagit-il avec le pamplemousse, le thé vert ou l'aubépine ?",
        "Cette plante diurétique ou la réglisse peut-elle perturber mon potassium avec mon diurétique ?",
      ],
    },
    sources: [
      {
        label: "NIH MedlinePlus — Furosemide Drug Information",
        url: "https://medlineplus.gov/druginfo/meds/a682858.html",
      },
      {
        label: "FDA — Grapefruit & Medications Consumer Update",
        url: "https://www.fda.gov/consumers/consumer-updates/grapefruit-juice-and-some-drugs-dont-mix",
      },
    ],
  },
  {
    slugs: ["corticosteroids", "prednisone", "methotrexate"],
    en: {
      title:
        "Clinical Context: Corticosteroids & Methotrexate Clearance/Electrolyte Cautions",
      mechanismOverview:
        "Systemic corticosteroids (prednisone) increase urinary potassium excretion, so combining them with glycyrrhizin (whole licorice root) or stimulant laxatives (senna, cascara, aloe latex) accelerates clinically significant hypokalemia; oral corticosteroids also rely on CYP3A4 clearance affected by strong inducers like St. John's wort. Methotrexate requires careful liver, renal, and salicylate-displacement review.",
      whatToMonitor: [
        "Muscle weakness, leg cramps, or irregular heartbeat from additive potassium depletion.",
        "Liver enzyme and renal monitoring if considering herbal concentrates or salicylic botanicals alongside methotrexate.",
        "Clarify whether immunostimulant blends are appropriate alongside chronic immunosuppressive steroids.",
      ],
      pharmacistQuestions: [
        "Does licorice or a stimulant herbal laxative add dangerous potassium loss to my prednisone course?",
        "Could salicin herbs, green tea EGCG, or echinacea interfere with my methotrexate or steroid plan?",
      ],
    },
    fr: {
      title: "Repères cliniques : corticoïdes, prednisone et méthotrexate",
      mechanismOverview:
        "Les corticoïdes oraux (prednisone) augmentent la fuite urinaire de potassium ; l'association avec la réglisse entière (glycyrrhizine) ou des laxatifs stimulants (séné, cascara) accélère l'hypokaliémie, tandis que le millepertuis modifie le métabolisme CYP3A4. Le méthotrexate exige une prudence stricte sur le foie, les reins et les dérivés salicylés.",
      whatToMonitor: [
        "Faiblesse musculaire, crampes ou troubles du rythme liés à une baisse de potassium.",
        "Bilans hépatique et rénal avec le méthotrexate avant toute prise d'extraits concentrés.",
        "Discuter de l'usage de plantes immunostimulantes si vous prenez un traitement immunosuppresseur.",
      ],
      pharmacistQuestions: [
        "Cette tisane laxative ou à base de réglisse augmente-t-elle la perte de potassium avec ma prednisone ?",
        "Ces extraits concentrés sont-ils compatibles avec mon suivi hépatique et rénal sous méthotrexate ?",
      ],
    },
    sources: [
      {
        label: "NIH MedlinePlus — Prednisone Drug Information",
        url: "https://medlineplus.gov/druginfo/meds/a601102.html",
      },
      {
        label: "NIH MedlinePlus — Methotrexate Drug Information",
        url: "https://medlineplus.gov/druginfo/meds/a682019.html",
      },
    ],
  },
  {
    slugs: [
      "sedatives-and-cns-depressants",
      "sedatives-and-benzodiazepines",
      "cns-depressants-and-sedatives",
      "sedatives-and-barbiturates",
      "sedatives-opioids-and-alcohol",
      "alprazolam",
      "lorazepam",
      "zolpidem",
      "alcohol",
    ],
    en: {
      title:
        "Clinical Context: Sedatives, Benzodiazepines & CNS / Liver Overlap",
      mechanismOverview:
        "GABAergic and sedative botanicals (valerian, kava, passionflower, California poppy, hops, high-dose lemon balm or ashwagandha) can potentiate benzodiazepines, Z-drugs (zolpidem), opioids, barbiturates, and alcohol, impairing daytime alertness and driving safety. Kava additionally carries severe hepatotoxicity warnings with alcohol or hepatic substrates, and St. John's wort reduces alprazolam blood levels via CYP3A4 induction.",
      whatToMonitor: [
        "Excessive drowsiness, slowed reaction time, confusion, fall risk (especially in older adults), or respiratory depression.",
        "Jaundice, dark urine, or severe nausea if kava overlaps with alcohol or medications.",
        "Do not stop prescribed benzodiazepines or long-term sedatives abruptly without prescriber guidance.",
      ],
      pharmacistQuestions: [
        "Will adding valerian, passionflower, or melatonin/ashwagandha increase morning impairment or fall risk with my sedative?",
        "Does St. John's wort or kava alter metabolism or liver risk alongside my alprazolam or lorazepam?",
      ],
    },
    fr: {
      title:
        "Repères cliniques : sédatifs, benzodiazépines, zolpidem et alcool",
      mechanismOverview:
        "Les plantes sédatives (valériane, kava, passiflore, pavot de Californie, houblon, ashwagandha) additionnent leur effet dépresseur sur le système nerveux central avec les benzodiazépines (alprazolam, lorazépam), le zolpidem, les opioïdes et l'alcool. Le kava comporte aussi un avertissement majeur d'hépatotoxicité avec l'alcool, et le millepertuis réduit les taux d'alprazolam (CYP3A4).",
      whatToMonitor: [
        "Somnolence diurne marquée, baisse des réflexes au volant, risque de chute (surtout chez les aînés) ou confusion.",
        "Jaunisse, urine foncée ou douleur hépatique en cas de prise antérieure de kava et d'alcool.",
        "N'interrompez jamais brusquement une benzodiazépine ou un somnifère prescrit sans avis médical.",
      ],
      pharmacistQuestions: [
        "Ce somnifère naturel majore-t-il le risque de somnolence ou de chute avec mon traitement ?",
        "Le millepertuis ou un extrait enzymatique risque-t-il de modifier l'efficacité de mon alprazolam ?",
      ],
    },
    sources: [
      {
        label: "NIH MedlinePlus — Alprazolam Drug Information",
        url: "https://medlineplus.gov/druginfo/meds/a684001.html",
      },
      {
        label: "NIH NCCIH — Kava Safety & Drug Interactions",
        url: "https://www.nccih.nih.gov/health/kava",
      },
    ],
  },
  {
    slugs: [
      "oral-contraceptives",
      "hormone-replacement-therapy",
      "estrogen-therapy-and-oral-contraceptives",
    ],
    en: {
      title:
        "Clinical Context: Contraceptive Failure & Hormonal CYP Induction Cautions",
      mechanismOverview:
        "Potent CYP3A4 inducers — led by St. John's wort (Hypericum perforatum) — accelerate hepatic clearance of ethinyl estradiol and progestins, causing breakthrough bleeding and documented unintended pregnancies or emergency contraceptive failure. Phytoestrogenic herbs (red clover, soy isoflavones, dong quai, hops) require separate clinical evaluation in hormone-sensitive conditions.",
      whatToMonitor: [
        "Mid-cycle spotting/breakthrough bleeding when combining hormonal contraception with enzyme-inducing botanicals.",
        "Use a reliable non-hormonal backup barrier method and consult a pharmacist promptly if St. John's wort was recently taken.",
        "Disclose concentrated phytoestrogen extracts during menopause HRT or oncology hormone-therapy reviews.",
      ],
      pharmacistQuestions: [
        "Does this herbal mood or PMS supplement induce CYP3A4 and weaken my oral contraceptive pill or implant?",
        "Are phytoestrogens (red clover, dong quai, hops) appropriate alongside my HRT or endocrine regimen?",
      ],
    },
    fr: {
      title:
        "Repères cliniques : contraceptifs oraux, hormonothérapie et induction CYP3A4",
      mechanismOverview:
        "Les inducteurs puissants du CYP3A4 — au premier rang le millepertuis (Hypericum perforatum) — accélèrent l'élimination de l'éthinylestradiol et des progestatifs, provoquant métrorragies et échecs contraceptifs documentés. Les plantes phytoestrogéniques (trèfle rouge, angélique chinoise, houblon) demandent aussi un avis en contexte d'hormonothérapie.",
      whatToMonitor: [
        "Saignements intermenstruels inhabituels après l'ajout d'une plante « contre la baisse de moral ».",
        "Recourir à une contraception barrière de secours et consulter un pharmacien si du millepertuis a été pris.",
        "Signaler tout extrait concentré en phytoestrogènes lors d'un traitement hormonal substitutif ou oncologique.",
      ],
      pharmacistQuestions: [
        "Ce supplément agit-il sur le CYP3A4 et risque-t-il de diminuer l'efficacité de ma pilule ?",
        "Ces phytoestrogènes sont-ils contre-indiqués avec mon hormonothérapie actuelle ?",
      ],
    },
    sources: [
      {
        label: "NIH MedlinePlus — Oral Contraceptives Information",
        url: "https://medlineplus.gov/druginfo/meds/a601050.html",
      },
      {
        label: "NIH NCCIH — St. John's Wort Interactions",
        url: "https://www.nccih.nih.gov/health/st-johns-wort",
      },
    ],
  },
  {
    slugs: [
      "anticonvulsants",
      "phenytoin",
      "carbamazepine",
      "valproic-acid",
      "chemotherapy",
    ],
    en: {
      title:
        "Clinical Context: Narrow-Margin Anticonvulsants & Oncology Chemotherapy",
      mechanismOverview:
        "Anticonvulsants (phenytoin, carbamazepine, valproic acid) and systemic chemotherapy regimens leave little tolerance for enzyme induction/inhibition or pro-convulsant toxins. Ginkgo biloba (ginkgotoxin in seeds/crude extracts), high-camphor essential oils (rosemary, sage), evening primrose/borage considerations, and St. John's wort or berberine CYP3A4/P-gp shifts can lower seizure control or alter chemotherapy exposure (e.g., green tea EGCG chelating bortezomib).",
      whatToMonitor: [
        "Any breakthrough aura, seizure recurrence, or abrupt anticonvulsant side effects (dizziness, ataxia, diplopia).",
        "Obtain oncology pharmacist clearance BEFORE adding any high-dose antioxidant, green tea EGCG, turmeric, or St. John's wort during active chemotherapy.",
        "Avoid all ginkgo seeds and oral essential oils with convulsant ketones/camphor.",
      ],
      pharmacistQuestions: [
        "Could this herb lower seizure threshold or shift my phenytoin, carbamazepine, or valproate blood level?",
        "Has my oncology team cleared every herbal extract against my chemotherapy protocol and kidney/liver labs?",
      ],
    },
    fr: {
      title:
        "Repères cliniques : anticonvulsivants (épilepsie) et chimiothérapie oncologique",
      mechanismOverview:
        "Les anticonvulsivants à marge étroite (phénytoïne, carbamazépine, acide valproïque) et les chimiothérapies supportent mal les variations CYP3A4/P-gp ou les substances convulsivantes. Le ginkgo (ginkgotoxine), les huiles riches en camphre/thuyone (sauge, romarin) ou le millepertuis menacent l'équilibre antiépileptique ; l'EGCG du thé vert peut aussi bloquer directement le bortézomib.",
      whatToMonitor: [
        "Toute aura inhabituelle, crise, étourdissement, ataxie ou vision double sous antiépileptiques.",
        "Validation obligatoire par le pharmacien d'oncologie avant tout extrait de thé vert, curcuma ou millepertuis durant une chimio.",
        "Éviter absolument graines de ginkgo et ingestion d'huiles essentielles neurotoxiques.",
      ],
      pharmacistQuestions: [
        "Cette plante risque-t-elle d'abaisser mon seuil épileptogène ou de modifier mon dosage de phénytoïne/carbamazépine ?",
        "Mon équipe d'oncologie autorise-t-elle cet extrait ou supplément NPN pendant mon cycle de chimiothérapie ?",
      ],
    },
    sources: [
      {
        label: "NIH MedlinePlus — Phenytoin & Carbamazepine Information",
        url: "https://medlineplus.gov/druginfo/meds/a682022.html",
      },
      {
        label: "NIH MedlinePlus — Valproic Acid & FDA Interaction Guide",
        url: "https://medlineplus.gov/druginfo/meds/a682412.html",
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
