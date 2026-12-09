import type { Monograph } from "./types";

export interface FrenchMonographTranslation {
  summary: string;
  mechanism: string;
  claims: Monograph["claims"];
  safetyNotes: string[];
}

/**
 * Native clinical French translations for all 21 flagship static monographs
 * in `part1.ts` and `part2.ts`. Kept strictly in a sibling file so the English
 * source monographs remain untouched.
 *
 * Editorial guardrails:
 * - Chamomile (`chamomile`) and Cranberry (`cranberry`) remain strictly
 *   adult-only (18+) with zero pediatric dosing phrasing.
 * - Clinical hedging (NCCIH, EMA, Cochrane, LiverTox, EFSA, Health Canada) is
 *   preserved faithfully without inflating evidence grades.
 */
export const FR_MONOGRAPH_TRANSLATIONS: Record<
  string,
  FrenchMonographTranslation
> = {
  // Part 1 (10 flagship monographs)
  turmeric: {
    summary:
      "Le curcuma (Curcuma longa) figure parmi les plantes médicinales les plus étudiées, avec plus de 12 000 publications évaluées par les pairs. Son composé actif, la curcumine, montre des effets anti-inflammatoires et antioxydants notables, comparables à certains AINS dans des essais cliniques, bien que sa faible biodisponibilité demeure un défi majeur sans optimisation galénique.",
    mechanism:
      "La curcumine module les voies inflammatoires NF-κB, COX-2 et LOX tout en activant la réponse antioxydante Nrf2. Elle influence également certains marqueurs épigénétiques et la composition du microbiote intestinal. Sa biodisponibilité est augmentée jusqu'à 2 000 % avec la pipérine (extrait de poivre noir) et encore améliorée par les formulations liposomales ou nanoparticulaires.",
    claims: [
      {
        claim: "Réduction des douleurs liées à l'arthrose",
        evidence: "A",
        note: "Plusieurs essais cliniques randomisés montrent qu'une formulation BCM-95 à 500 mg offre une efficacité comparable à l'ibuprofène",
      },
      {
        claim: "Effet anti-inflammatoire",
        evidence: "A",
        note: "Inhibition de la voie NF-κB démontrée in vivo et dans des essais cliniques",
      },
      {
        claim: "Amélioration du syndrome métabolique",
        evidence: "B",
        note: "Des méta-analyses montrent une baisse significative des triglycérides et de l'IMC",
      },
      {
        claim: "Amélioration des symptômes dépressifs",
        evidence: "B",
        note: "De petits essais cliniques randomisés montrent des résultats comparables à la fluoxétine ; des études plus vastes sont nécessaires",
      },
      {
        claim: "Prévention du cancer",
        evidence: "D",
        note: "Aucune preuve clinique concluante chez l'humain pour la prévention ou le traitement du cancer (NCCIH) ; données précliniques uniquement",
      },
      {
        claim: "Prévention de la maladie d'Alzheimer",
        evidence: "C",
        note: "Données épidémiologiques issues de populations indiennes ; essais cliniques en cours",
      },
    ],
    safetyNotes: [
      "Troubles gastro-intestinaux fréquents à des doses supérieures à 1 000 mg/jour",
      "De rares atteintes hépatiques ont été signalées avec certains compléments de curcumine/curcuma à biodisponibilité renforcée. Cesser l'utilisation et consulter un médecin en cas d'ictère, d'urines foncées, de nausées, de fatigue inhabituelle ou de douleurs abdominales. Ce risque n'a pas été associé aux quantités alimentaires usuelles de curcuma.",
      "Les formulations enrichies en pipérine peuvent augmenter les concentrations sanguines de nombreux médicaments",
      "Peut accroître le risque hémorragique ; signaler son utilisation au chirurgien ou à l'anesthésiste avant toute intervention programmée",
      "Stimule la contraction de la vésicule biliaire — éviter en cas de calculs biliaires",
    ],
  },

  ashwagandha: {
    summary:
      "L'ashwagandha (Withania somnifera) est la plante adaptogène de référence en médecine ayurvédique, appuyée par des preuves cliniques solides pour la réduction du stress et l'anxiolyse. Les extraits standardisés KSM-66® et Sensoril® disposent des données d'essais les plus robustes, montrant une baisse du cortisol de 14,5 à 30 % et une amélioration significative des échelles de stress perçu.",
    mechanism:
      "Les withanolides (en particulier la withaférine A et le withanolide D) modulent les récepteurs GABA-A, diminuent le cortisol via la régulation de l'axe hypothalamo-hypophyso-surrénalien (HHS) et activent les voies antioxydantes Nrf2. Les extraits de racine (KSM-66) privilégient l'effet anxiolytique, tandis que les extraits contenant des feuilles (Sensoril) ciblent davantage l'adaptation au stress.",
    claims: [
      {
        claim: "Réduction du stress et de l'anxiété",
        evidence: "A",
        note: "Plusieurs essais cliniques randomisés avec KSM-66 montrent une diminution significative du cortisol",
      },
      {
        claim: "Amélioration de la qualité du sommeil",
        evidence: "B",
        note: "Des essais cliniques randomisés montrent une amélioration du délai d'endormissement et de la qualité du sommeil",
      },
      {
        claim: "Testostérone et fertilité masculine",
        evidence: "B",
        note: "Des essais cliniques randomisés rapportent une hausse de 10 à 17 % de la testostérone chez des hommes en bonne santé",
      },
      {
        claim: "Performance sportive",
        evidence: "B",
        note: "Des essais montrent une amélioration de la VO2 max et de la force musculaire ; certaines études divergent",
      },
      {
        claim: "Soutien de la fonction thyroïdienne",
        evidence: "C",
        note: "De petites études suggèrent une normalisation des taux de T3/T4 dans l'hypothyroïdie subclinique",
      },
      {
        claim: "Soutien cognitif",
        evidence: "C",
        note: "Données préliminaires concernant la mémoire ; davantage d'essais cliniques sont nécessaires",
      },
    ],
    safetyNotes: [
      "Généralement bien tolérée aux doses standard chez l'adulte (300 à 600 mg d'extrait de racine)",
      "Peut provoquer des troubles gastro-intestinaux chez 5 à 10 % des utilisateurs",
      "Famille des Solanacées — éviter en cas de sensibilité aux Solanacées",
      "Peut surstimuler la thyroïde chez les personnes souffrant d'hyperthyroïdie",
      "Rare hépatotoxicité idiosyncrasique (LiverTox catégorie B), incluant des cas de cirrhose ou d'insuffisance hépatique — interrompre immédiatement et consulter un médecin en cas d'ictère, d'urines foncées ou de douleur abdominale haute",
      "À éviter en cas de cancer de la prostate hormonodépendant ; signaler son utilisation au chirurgien ou à l'anesthésiste avant toute chirurgie programmée",
    ],
  },

  ginger: {
    summary:
      "Le gingembre (Zingiber officinale) bénéficie d'un niveau de preuve A contre les nausées et vomissements, ce qui en fait l'une des plantes les mieux validées cliniquement. Plus de 100 essais cliniques randomisés étayent son efficacité antiémétique, en particulier pour les nausées liées à la grossesse et les nausées postopératoires.",
    mechanism:
      "Les gingérols et les shogaols inhibent les voies inflammatoires COX-2 et 5-LOX, agissent sur les récepteurs sérotoninergiques 5-HT3 digestifs (effet antiémétique) et accélèrent la vidange gastrique. Le gingembre frais est plus riche en gingérols, tandis que le gingembre séché contient davantage de shogaols.",
    claims: [
      {
        claim: "Réduction des nausées de la grossesse",
        evidence: "A",
        note: "Plusieurs revues systématiques confirment son efficacité à raison de 1 à 1,5 g/jour",
      },
      {
        claim: "Prévention des nausées postopératoires",
        evidence: "A",
        note: "Une revue Cochrane appuie une dose préopératoire de 1 g",
      },
      {
        claim: "Nausées induites par la chimiothérapie",
        evidence: "B",
        note: "Bénéfice en complément des antiémétiques standards",
      },
      {
        claim: "Prévention du mal des transports",
        evidence: "C",
        note: "Usage traditionnel ; preuves cliniques limitées",
      },
      {
        claim: "Réduction des douleurs liées à l'arthrose",
        evidence: "B",
        note: "Des méta-analyses indiquent une efficacité comparable à certains AINS",
      },
      {
        claim: "Dysménorrhée (douleurs menstruelles)",
        evidence: "B",
        note: "Des essais cliniques randomisés montrent une efficacité similaire à l'ibuprofène",
      },
    ],
    safetyNotes: [
      "Le NCCIH indique que le gingembre peut être sûr à court terme pour les nausées légères de la grossesse (~1 à 1,5 g/jour), mais l'EMA classe son usage pendant la grossesse comme « préférable d'éviter » par précaution — consulter votre professionnel en obstétrique",
      "Les doses élevées (> 4 g/jour) peuvent augmenter le risque hémorragique et provoquer une irritation gastro-intestinale",
      "Peut abaisser la glycémie — surveiller étroitement chez les personnes diabétiques",
      "Peut diminuer la pression artérielle",
    ],
  },

  chamomile: {
    summary:
      "La camomille allemande (Matricaria chamomilla) figure parmi les tisanes médicinales les plus consommées au monde et bénéficie d'un niveau de preuve B pour l'anxiété légère et les troubles du sommeil chez l'adulte. Son profil apaisant doux en fait une plante couramment utilisée par voie orale en infusion chez l'adulte.",
    mechanism:
      "L'apigénine se lie aux sites des benzodiazépines (BZD) dans le système nerveux central, exerçant un effet anxiolytique sans sédation marquée, dépendance ni tolérance. La matricine et le chamazulène confèrent une activité anti-inflammatoire par inhibition de la cyclo-oxygénase (COX).",
    claims: [
      {
        claim: "Anxiété généralisée",
        evidence: "B",
        note: "Des essais cliniques randomisés chez l'adulte montrent une diminution significative du score HAM-A",
      },
      {
        claim: "Amélioration de la qualité du sommeil",
        evidence: "B",
        note: "Améliore le délai d'endormissement dans l'insomnie légère de l'adulte",
      },
      {
        claim: "Mucite buccale",
        evidence: "B",
        note: "Approuvée par la Commission E allemande pour l'inflammation de la muqueuse buccale",
      },
      {
        claim: "Spasmes abdominaux et coliques fonctionnelles",
        evidence: "B",
        note: "Des méta-analyses rapportent une amélioration des symptômes ; les repères d'usage de cette fiche concernent exclusivement les adultes (18 ans et plus)",
      },
      {
        claim: "Spasmes gastro-intestinaux",
        evidence: "C",
        note: "Usage antispasmodique traditionnel",
      },
    ],
    safetyNotes: [
      "Généralement reconnue comme sûre (statut GRAS) pour un usage alimentaire ou en infusion chez l'adulte",
      "Des cas d'anaphylaxie sévère et de bronchospasme ont été rapportés chez les personnes allergiques aux Astéracées (herbe à poux, armoise, chrysanthème) — éviter en cas d'allergie",
      "Troubles gastro-intestinaux légers possibles chez certains adultes",
      "L'EMA décrit l'usage traditionnel en tisane chez l'adulte, tandis que les extraits concentrés manquent de données de sécurité suffisantes pendant la grossesse et l'allaitement — usage adulte uniquement (18 ans et plus)",
    ],
  },

  echinacea: {
    summary:
      "L'échinacée (Echinacea purpurea, E. pallida, E. angustifolia) est la plante la plus populaire pour le soutien immunitaire, bien que les données cliniques soient nuancées. Les parties aériennes d'E. purpurea disposent des meilleures preuves pour la prévention et le soulagement du rhume.",
    mechanism:
      "Les alkamides, les dérivés de l'acide caféique (échinacoside) et les polysaccharides modulent la réponse immunitaire. L'échinacée stimule la phagocytose, augmente l'activité leucocytaire et exerce un léger effet anti-inflammatoire, sans provoquer de hausse marquée des cytokines.",
    claims: [
      {
        claim: "Réduction de la durée du rhume",
        evidence: "B",
        note: "Revue Cochrane : réduction modeste d'environ 1,4 jour si débutée dès les premiers symptômes",
      },
      {
        claim: "Prévention du rhume",
        evidence: "C",
        note: "La prise quotidienne montre un effet préventif modeste",
      },
      {
        claim: "Soutien immunitaire",
        evidence: "B",
        note: "Augmente l'activité phagocytaire",
      },
      {
        claim: "Infections des voies respiratoires supérieures",
        evidence: "B",
        note: "Effet modeste sur la sévérité des symptômes",
      },
    ],
    safetyNotes: [
      "Les parties aériennes d'Echinacea purpurea disposent des données les plus solides",
      "À éviter en cas de maladie auto-immune ou de traitement immunosuppresseur",
      "Rares réactions allergiques chez les personnes sensibles aux Astéracées",
      "Commencer dès l'apparition des premiers signes d'infection pour un effet optimal",
    ],
  },

  valerian: {
    summary:
      "La racine de valériane (Valeriana officinalis) est le somnifère phytothérapeutique le plus étudié, avec plus de 200 essais. Bien que plusieurs études individuelles soient positives, les méta-analyses donnent des résultats contrastés. Elle est généralement considérée comme sûre et non génératrice de dépendance.",
    mechanism:
      "L'acide valérénique et l'acide isovalérique inhibent la GABA-transaminase (GABA-T), augmentant la disponibilité du GABA. D'autres constituants (valépotriates, lignanes) pourraient contribuer à l'effet sédatif. La valériane ne se lie PAS aux récepteurs des benzodiazépines.",
    claims: [
      {
        claim: "Réduction du temps d'endormissement",
        evidence: "B",
        note: "Effet modeste ; peut nécessiter 2 à 4 semaines d'utilisation régulière",
      },
      {
        claim: "Amélioration de la qualité du sommeil",
        evidence: "B",
        note: "Amélioration subjective de la qualité du sommeil",
      },
      {
        claim: "Réduction de l'anxiété",
        evidence: "C",
        note: "Preuves limitées pour l'anxiété diurne",
      },
      {
        claim: "Troubles du sommeil liés à la ménopause",
        evidence: "B",
        note: "De petits essais cliniques randomisés montrent un bénéfice",
      },
    ],
    safetyNotes: [
      "Un délai de 2 à 4 semaines peut être nécessaire pour percevoir un bénéfice subjectif ; l'American Academy of Sleep Medicine (recommandations 2017) déconseille son usage systématique dans l'insomnie chronique en raison de preuves cliniques faibles",
      "Somnolence matinale résiduelle et rares réactions de stimulation paradoxale signalées",
      "Selon l'EMA, la sécurité et l'efficacité chez les moins de 12 ans ne sont pas établies — usage non recommandé chez l'enfant",
      "Éviter d'associer à l'alcool ou aux dépresseurs du système nerveux central sur ordonnance",
      "Ne pas conduire ni utiliser de machines dangereuses en cas de somnolence",
    ],
  },

  "milk-thistle": {
    summary:
      "Le chardon-Marie (Silybum marianum) est la plante hépatoprotectrice la plus étudiée, avec un niveau de preuve A pour la silibinine intraveineuse en milieu hospitalier contre l'intoxication par certaines toxines fongiques.",
    mechanism:
      "La silymarine stabilise les membranes des hépatocytes, stimule la synthèse protéique et la régénération hépatocytaire, et inhibe la voie inflammatoire NF-κB. Les complexes avec la phosphatidylcholine (silipide) améliorent la biodisponibilité d'un facteur 3 à 5.",
    claims: [
      {
        claim: "Intoxication à l'amanite phalloïde (silibinine IV)",
        evidence: "A",
        note: "S'applique strictement à la silibinine intraveineuse sur ordonnance en milieu hospitalier — ne JAMAIS compter sur les compléments oraux de chardon-Marie en cas d'intoxication aux champignons",
      },
      {
        claim: "Stéatose hépatique non alcoolique (NAFLD / MASLD)",
        evidence: "B",
        note: "Les méta-analyses montrent des baisses modestes des ALAT/ASAT ; le bénéfice clinique à long terme reste incertain",
      },
      {
        claim: "Maladie alcoolique du foie",
        evidence: "C",
        note: "La revue Cochrane 2007 a conclu que les essais de haute qualité ne confirment pas de réduction significative de la mortalité",
      },
      {
        claim: "Diabète de type 2",
        evidence: "C",
        note: "De petits essais cliniques randomisés montrent une amélioration de l'HbA1c",
      },
    ],
    safetyNotes: [
      "Généralement bien toléré ; LiverTox catégorie E (cause peu probable d'atteinte hépatique cliniquement apparente) ; léger inconfort digestif ou effet laxatif possible",
      "Réactions allergiques (y compris de rares cas d'anaphylaxie) chez les personnes sensibles aux Astéracées",
      "Faible activité œstrogénique rapportée dans des modèles précliniques — prudence en cas d'affections hormonodépendantes",
      "Les compléments oraux de chardon-Marie NE traitent PAS l'intoxication aiguë aux champignons (qui nécessite la silibinine IV en urgence hospitalière)",
    ],
  },

  "ginkgo-biloba": {
    summary:
      "Les extraits standardisés de feuilles de ginkgo (Ginkgo biloba — 24 % de glycosides flavoniques, 6 % de lactones terpéniques, p. ex. EGb761) ont été largement étudiés pour le vieillissement cognitif, mais de grands essais comme l'étude GEM du NIH n'ont trouvé aucune preuve concluante que le ginkgo prévienne le déclin cognitif ou la démence.",
    mechanism:
      "Les ginkgolides sont de puissants antagonistes du facteur d'activation plaquettaire (PAF), diminuant l'agrégation plaquettaire. Le bilobalide protège la fonction mitochondriale et les flavonoïdes neutralisent les radicaux libres. L'extrait module aussi divers neurotransmetteurs et accroît l'expression du BDNF.",
    claims: [
      {
        claim: "Déclin cognitif lié à l'âge",
        evidence: "C",
        note: "Le NCCIH indique qu'il n'existe aucune preuve concluante que le ginkgo prévienne ou ralentisse le déclin cognitif ; les essais présentent des résultats incohérents",
      },
      {
        claim: "Démence",
        evidence: "C",
        note: "Les grands essais cliniques randomisés (GEM) n'ont pas démontré de prévention de la démence ni de la maladie d'Alzheimer",
      },
      {
        claim: "Claudication intermittente",
        evidence: "B",
        note: "Augmentation modeste de la distance de marche",
      },
      {
        claim: "Soutien antioxydant",
        evidence: "B",
        note: "Piégeage des radicaux libres bien documenté",
      },
    ],
    safetyNotes: [
      "Ne JAMAIS ingérer de graines de ginkgo crues ou grillées — elles contiennent de la ginkgotoxine neurotoxique pouvant provoquer des convulsions et une intoxication mortelle",
      "Éviter avec les anticoagulants et antiagrégants en raison du risque hémorragique ; en discuter avec votre chirurgien ou anesthésiste bien avant toute opération programmée (les équipes périopératoires réévaluent souvent ces produits 1 à 2 semaines avant) et ne jamais interrompre seul un médicament prescrit",
      "Peut abaisser le seuil épileptogène",
      "Extrait standardisé de feuille (EGb761) chez l'adulte : 120 à 240 mg par jour sous suivi médical",
    ],
  },

  "st-johns-wort": {
    summary:
      "Le millepertuis (Hypericum perforatum) est la plante antidépressive la plus largement étudiée, avec un niveau de preuve A pour la dépression légère à modérée. Les extraits standardisés (0,3 % d'hypéricine, 2 à 4 % d'hyperforine) montrent une efficacité comparable à celle des ISRS.",
    mechanism:
      "L'hyperforine inhibe de façon non compétitive la recapture de la sérotonine, de la noradrénaline et de la dopamine, et module les récepteurs NMDA. Le millepertuis est un puissant inducteur du CYP3A4 et de la glycoprotéine P (P-gp), ce qui explique ses nombreuses interactions médicamenteuses majeures.",
    claims: [
      {
        claim: "Dépression légère à modérée",
        evidence: "A",
        note: "Revue Cochrane : supérieur au placebo et équivalent aux ISRS",
      },
      {
        claim: "Dépression majeure sévère",
        evidence: "D",
        note: "Non efficace ; preuves insuffisantes",
      },
      {
        claim: "Troubles somatoformes",
        evidence: "B",
        note: "Quelques essais cliniques positifs",
      },
    ],
    safetyNotes: [
      "Nombreuses interactions médicamenteuses potentiellement mortelles via l'induction des cytochromes CYP3A4, CYP2C9, CYP2C19 et de la P-gp",
      "Discuter de la prise de millepertuis avec votre chirurgien ou anesthésiste bien avant toute chirurgie programmée (risque d'interaction anesthésique et d'élimination accélérée de médicaments ; évaluation périopératoire souvent recommandée au moins 2 semaines avant) et ne jamais arrêter seul un traitement prescrit",
      "Risque de photosensibilisation à forte dose",
      "Peut déclencher un épisode maniaque dans le trouble bipolaire ; prévoir 4 à 6 semaines pour l'effet antidépresseur",
    ],
  },

  garlic: {
    summary:
      "L'ail (Allium sativum) est l'une des plantes les plus étudiées pour la santé cardiovasculaire. L'extrait d'ail vieilli (AGE) et les poudres standardisées montrent des effets constants sur le cholestérol et la pression artérielle. L'allicine et la S-allyl-cystéine (SAC) en sont les principaux composés bioactifs. Les méta-analyses mettent en évidence des réductions modestes mais significatives du cholestérol total (15 à 25 mg/dL), du LDL (10 à 20 mg/dL) et de la pression systolique (8 à 10 mmHg), ainsi que des propriétés antiagrégantes et antimicrobiennes.",
    mechanism:
      "L'allicine, formée lorsque l'alliine entre en contact avec l'alliinase, est active mais instable. L'extrait d'ail vieilli contient de la S-allyl-cystéine (SAC) et de la S-allyl-mercaptocystéine, plus biodisponibles. L'ail inhibe la HMG-CoA réductase (effet de type statine), réduit la synthèse du cholestérol et accroît l'excrétion des acides biliaires. Il active la synthase de l'oxyde nitrique (vasodilatation endothéliale), inhibe la synthèse du thromboxane A2 (effet antiplaquettaire) et modifie les groupements thiols des agents pathogènes.",
    claims: [
      {
        claim: "Hyperlipidémie",
        evidence: "A",
        note: "Méta-analyses : baisse de 15 à 25 mg/dL du cholestérol total",
      },
      {
        claim: "Hypertension artérielle",
        evidence: "B",
        note: "Peut réduire modestement la pression artérielle (5 à 8 mmHg), mais Cochrane juge les données insuffisantes pour confirmer une baisse de la morbidité ou de la mortalité cardiovasculaire",
      },
      {
        claim: "Progression de l'athérosclérose",
        evidence: "B",
        note: "L'extrait d'ail vieilli (AGE) montre un ralentissement de la progression de la plaque",
      },
      {
        claim: "Activité antimicrobienne (usage topique)",
        evidence: "B",
        note: "Activité antibactérienne et antifongique documentée",
      },
      {
        claim: "Prévention du rhume",
        evidence: "C",
        note: "Preuves limitées ; pourrait réduire modestement l'incidence",
      },
      {
        claim: "Inhibition de l'agrégation plaquettaire",
        evidence: "B",
        note: "Effets antiplaquettaires bien documentés",
      },
    ],
    safetyNotes: [
      "Discuter des compléments d'ail avec votre chirurgien ou anesthésiste avant une chirurgie programmée en raison du risque hémorragique (réévaluation périopératoire souvent effectuée 1 à 2 semaines avant) ; ne jamais interrompre seul un médicament prescrit",
      "Les quantités culinaires sont généralement sûres ; les compléments concentrés d'ail manquent de données de sécurité concluantes pendant la grossesse et l'allaitement",
      "L'extrait d'ail vieilli (AGE) est privilégié dans les études cardiovasculaires",
      "L'ail cru peut causer des troubles gastro-intestinaux et une odeur corporelle marquée",
      "Dose adulte usuelle dans les études : 600 à 1 200 mg d'AGE par jour (type Kyolic)",
      "Les comprimés gastro-résistants réduisent l'haleine alliacée",
    ],
  },

  // Part 2 (11 flagship monographs)
  "saw-palmetto": {
    summary:
      "Le palmier nain (Serenoa repens) est largement utilisé pour l'hyperplasie bénigne de la prostate (HBP), mais les essais cliniques de haute qualité et la revue Cochrane 2023 concluent qu'il n'apporte que peu ou pas de bénéfice par rapport au placebo sur les symptômes du bas appareil urinaire.",
    mechanism:
      "L'extrait lipostérolique montre in vitro une inhibition de la 5-alpha-réductase et des effets anti-inflammatoires, sans qu'un soulagement cliniquement significatif des symptômes urinaires ait été confirmé dans les essais rigoureux. Contrairement au finastéride, il n'abaisse pas le taux sérique de PSA.",
    claims: [
      {
        claim: "Symptômes urinaires de l'HBP",
        evidence: "D",
        note: "Cochrane 2023 et NCCIH : peu ou pas d'amélioration par rapport au placebo",
      },
      {
        claim: "Nycturie",
        evidence: "D",
        note: "Les essais de haute qualité ne montrent aucune différence cliniquement significative versus placebo",
      },
      {
        claim: "Neutralité sur le taux de PSA",
        evidence: "B",
        note: "Ne masque pas les valeurs de dépistage du PSA, contrairement au finastéride",
      },
    ],
    safetyNotes: [
      "Ne remplace pas une évaluation médicale des symptômes urinaires ni de l'hypertrophie prostatique",
      "Peut accroître le risque de saignement (signaler son usage au chirurgien ou à l'anesthésiste avant une opération programmée) ; de rares cas de pancréatite aiguë et d'atteinte hépatique cholestatique ont été rapportés",
      "Dose typique des essais cliniques chez l'adulte : 160 mg d'extrait lipostérolique deux fois par jour",
    ],
  },

  cranberry: {
    summary:
      "La canneberge (Vaccinium macrocarpon) dispose d'un niveau de preuve A pour prévenir les infections urinaires (IU) récidivantes chez les femmes adultes en bonne santé et certains adultes exposés après une intervention, mais la revue Cochrane 2023 a conclu à des preuves insuffisantes ou à l'absence de bénéfice clair chez les femmes enceintes, les personnes âgées en institution ou en cas de vessie neurogène. La canneberge NE traite PAS une infection urinaire active.",
    mechanism:
      "Les proanthocyanidines (PAC) de type A sont les principes actifs clés, distincts des PAC de type B présents dans d'autres baies. Elles inhibent l'adhésion des fimbriae P d'Escherichia coli uropathogène (UPEC) aux cellules uroépithéliales en se liant aux adhésines bactériennes. Cet effet anti-adhésion est dose-dépendant et requiert un minimum de 36 mg de PAC par jour chez l'adulte. La canneberge acidifie légèrement les urines et pourrait inhiber le quorum sensing sans perturber notablement le microbiote vaginal ou intestinal. Les flavonols, anthocyanines et acides phénoliques assurent l'activité antioxydante.",
    claims: [
      {
        claim: "Prévention des infections urinaires récidivantes",
        evidence: "A",
        note: "Cochrane 2023 : réduit les récidives d'IU chez les femmes adultes sujettes aux infections récidivantes ; aucun bénéfice clairement démontré pendant la grossesse ni chez les cohortes âgées ou sondées",
      },
      {
        claim: "Traitement d'une infection urinaire active",
        evidence: "D",
        note: "Ne traite PAS une infection urinaire active — consulter rapidement pour un traitement antibiotique",
      },
      {
        claim: "Effet anti-adhésion bactérienne",
        evidence: "A",
        note: "Mécanisme bien documenté",
      },
      {
        claim: "Soutien cardiovasculaire (antioxydant)",
        evidence: "C",
        note: "Données préliminaires concernant la fonction vasculaire",
      },
      {
        claim: "Prévention de la plaque dentaire",
        evidence: "C",
        note: "Pourrait réduire l'adhésion bactérienne dans la cavité buccale",
      },
    ],
    safetyNotes: [
      "Ne traite PAS les infections urinaires actives — ne jamais retarder ni remplacer une antibiothérapie prescrite",
      "Un apport minimal de 36 mg de PAC par jour chez l'adulte est requis pour la prévention des récidives d'IU",
      "Les extraits concentrés de canneberge manquent de données de sécurité concluantes pendant la grossesse (la revue Cochrane 2023 n'a pas démontré de bénéfice urinaire clair chez la femme enceinte)",
      "Teneur élevée en oxalates — prudence en cas d'antécédents de calculs rénaux",
      "Généralement bien tolérée chez l'adulte (18 ans et plus) ; troubles gastro-intestinaux possibles à forte dose",
    ],
  },

  rhodiola: {
    summary:
      "La rhodiole (Rhodiola rosea) est traditionnellement utilisée en phytothérapie européenne contre le stress et la fatigue passagère, bien que le NCCIH souligne que les essais cliniques disponibles restent de qualité méthodologique faible à modérée et majoritairement de courte durée (jusqu'à 12 semaines). L'EMA recommande 144 à 400 mg/jour d'extrait standardisé chez l'adulte.",
    mechanism:
      "La rhodiole renferme des rosavines (rosavine, rosine, rosarine — propres à R. rosea) et du salidroside (rhodioloside). Les rosavines prédominent dans la racine, le salidroside dans le rhizome. Son action repose sur la modulation de l'axe hypothalamo-hypophyso-surrénalien (HHS) qui régule la réponse du cortisol au stress, sur la hausse des bêta-endorphines et des monoamines (sérotonine, dopamine, noradrénaline), sur le soutien de la production mitochondriale d'ATP et sur une légère inhibition de la MAO-A. Son effet adaptogène bidirectionnel tend à normaliser les déséquilibres du cortisol.",
    claims: [
      {
        claim: "Fatigue liée au stress",
        evidence: "B",
        note: "Améliore la fatigue physique et cognitive en situation de stress",
      },
      {
        claim: "Performance physique",
        evidence: "B",
        note: "Peut soutenir l'endurance ; preuves contrastées pour la force musculaire",
      },
      {
        claim: "Dépression légère",
        evidence: "B",
        note: "Petits essais cliniques positifs ; délai d'action plus rapide que les ISRS",
      },
      {
        claim: "Fatigue cognitive",
        evidence: "B",
        note: "Améliore les performances mentales sous stress",
      },
      {
        claim: "Anxiété",
        evidence: "C",
        note: "Preuves limitées",
      },
      {
        claim: "Épuisement professionnel (burnout)",
        evidence: "B",
        note: "Améliore certains symptômes de burnout chez les professionnels de santé",
      },
    ],
    safetyNotes: [
      "Posologie EMA chez l'adulte : 144 à 400 mg/jour ; consulter un médecin si les symptômes persistent au-delà de 2 semaines (données de sécurité clinique du NCCIH sur ~6 à 12 semaines)",
      "Effet stimulant — prendre le matin pour limiter le risque d'insomnie",
      "À éviter dans le trouble bipolaire (risque de déclencher une hypomanie ou une manie)",
      "À éviter pendant la grossesse, l'allaitement et chez les moins de 18 ans faute de données suffisantes",
      "Généralement bien tolérée ; rares cas d'anxiété, d'étourdissements ou d'insomnie",
    ],
  },

  "green-tea": {
    summary:
      "La consommation de thé vert (Camellia sinensis) en boisson est associée à des bénéfices cardiovasculaires et cognitifs dans les études observationnelles, mais le NCCIH souligne qu'aucune conclusion clinique définitive ne peut encore être tirée des essais contrôlés chez l'humain. Les extraits concentrés en EGCG exigent des précautions hépatiques strictes réservées aux adultes.",
    mechanism:
      "L'épigallocatéchine gallate (EGCG) inhibe la catéchol-O-méthyltransférase (COMT), module les voies de signalisation cellulaire et possède une activité antioxydante. L'association caféine et L-théanine favorise l'activité cérébrale des ondes alpha.",
    claims: [
      {
        claim: "Fonction cognitive",
        evidence: "B",
        note: "NCCIH : signes suggestifs pour la vigilance et l'attention ; aucune conclusion définitive à ce stade",
      },
      {
        claim: "Risque cardiovasculaire",
        evidence: "B",
        note: "Associations observationnelles avec la consommation habituelle de thé ; confirmation interventionnelle limitée",
      },
      {
        claim: "Gestion du poids",
        evidence: "C",
        note: "Revue Cochrane : effet modeste, non cliniquement significatif sur le poids",
      },
      {
        claim: "Diabète de type 2",
        evidence: "B",
        note: "Pourrait améliorer la sensibilité à l'insuline",
      },
    ],
    safetyNotes: [
      "Les extraits concentrés apportant 800 mg ou plus d'EGCG par jour sont associés à de rares hépatotoxicités sévères (EFSA) ; Santé Canada impose un étiquetage réservé aux adultes (18 ans et plus)",
      "Cesser l'utilisation et consulter un médecin en cas de signes de trouble hépatique (jaunissement de la peau ou des yeux, urines foncées, douleurs abdominales, fatigue inhabituelle)",
      "Ne pas prendre d'extraits concentrés de thé vert à jeun",
      "Teneur en caféine du thé infusé : environ 25 à 35 mg par tasse",
    ],
  },

  peppermint: {
    summary:
      "La menthe poivrée (Mentha × piperita) est un hybride de menthe aquatique et de menthe verte à l'usage bien établi contre les troubles digestifs. L'huile essentielle de menthe poivrée gastro-résistante (ECPO) constitue la forme pharmaceutique disposant d'un niveau de preuve A pour le syndrome de l'intestin irritable (SII). Le menthol (40 à 50 % de l'huile) en est le principal actif ; il agit par blocage des canaux calciques pour relâcher les muscles lisses digestifs. La menthe poivrée est aussi utilisée contre les céphalées de tension, le rhume et en analgésie topique.",
    mechanism:
      "Le menthol (monoterpène) et la menthone sont les constituants majoritaires (50 à 80 % réunis). Le menthol bloque l'influx de calcium (Ca2+), relaxant les muscles lisses du tube digestif et atténuant spasmes, ballonnements et douleurs dans le SII. Il active aussi les récepteurs au froid (TRPM8) de la peau et des muqueuses, créant un effet rafraîchissant utile contre la congestion nasale et la douleur locale. Par inhalation, le menthol peut soutenir la vigilance. L'huile essentielle est cholérétique et diminue le tonus du sphincter inférieur de l'œsophage.",
    claims: [
      {
        claim: "Symptômes du syndrome de l'intestin irritable (SII)",
        evidence: "A",
        note: "Huile gastro-résistante : amélioration symptomatique rapportée chez 50 à 80 % des patients",
      },
      {
        claim: "Douleurs et spasmes abdominaux",
        evidence: "B",
        note: "Effets antispasmodiques bien documentés",
      },
      {
        claim: "Céphalées de tension",
        evidence: "B",
        note: "Une solution topique à 10 % s'est montrée aussi efficace que le paracétamol (acétaminophène)",
      },
      {
        claim: "Congestion nasale",
        evidence: "C",
        note: "Soulagement temporaire par activation des récepteurs TRPM8",
      },
      {
        claim: "Nausées",
        evidence: "C",
        note: "Effet modeste ; moins probant que le gingembre",
      },
      {
        claim: "Dyspepsie / indigestion",
        evidence: "B",
        note: "Améliore la vidange gastrique",
      },
    ],
    safetyNotes: [
      "Doit être sous forme de capsules gastro-résistantes pour le SII (sinon provoque brûlures d'estomac et reflux) ; avaler entier — ne JAMAIS écraser ni croquer les capsules gastro-résistantes",
      "L'EMA contre-indique l'huile essentielle de menthe poivrée par voie orale avant 8 ans et sous toute forme avant 2 ans en raison du risque mortel de laryngospasme et d'apnée lié au menthol",
      "Surveiller l'exposition cumulée à la pulégone et au menthofurane dans les huiles essentielles (limites fixées par l'EMA)",
      "Dose adulte usuelle : 180 à 200 mg d'ECPO, 2 à 3 fois par jour avant les repas ; contre-indiquée en cas de RGO sévère, de calculs biliaires ou d'obstruction des voies biliaires",
    ],
  },

  lavender: {
    summary:
      "La lavande officinale (Lavandula angustifolia) est largement utilisée contre l'anxiété et les troubles du sommeil. L'huile essentielle de lavande standardisée par voie orale (Silexan, 80 mg) bénéficie d'un niveau de preuve A pour le trouble anxieux généralisé (TAG), avec une efficacité comparable au lorazépam dans certains essais. Contrairement à de nombreuses plantes, la lavande orale s'appuie sur des essais cliniques robustes. Son effet anxiolytique fait intervenir le linalol et l'acétate de linalyle sur les systèmes GABA et NMDA ; elle possède aussi des propriétés antimicrobiennes, anti-inflammatoires et antalgiques.",
    mechanism:
      "L'huile essentielle contient principalement du linalol (25 à 38 %) et de l'acétate de linalyle (25 à 45 %), composés sur lesquels le Silexan est standardisé. Le linalol agit comme antagoniste compétitif des récepteurs NMDA, potentialise la neurotransmission GABAergique et inhibe les canaux calciques voltage-dépendants, ce qui explique son action anxiolytique. L'inhalation stimule le système limbique via les voies olfactives et module le tonus neurovégétatif. Par voie cutanée, elle présente une activité antimicrobienne et anti-inflammatoire, avec absorption rapide à travers la peau et les muqueuses.",
    claims: [
      {
        claim: "Trouble anxieux généralisé (TAG)",
        evidence: "A",
        note: "Silexan : efficacité comparable au lorazépam dans des essais cliniques randomisés",
      },
      {
        claim: "Qualité du sommeil",
        evidence: "B",
        note: "Améliore le délai d'endormissement et la qualité du sommeil",
      },
      {
        claim: "Dépression légère",
        evidence: "C",
        note: "Essais cliniques préliminaires positifs",
      },
      {
        claim: "Cicatrisation cutanée",
        evidence: "B",
        note: "Activité antimicrobienne favorisant la réparation tissulaire",
      },
      {
        claim: "Pelade (alopecia areata)",
        evidence: "C",
        note: "L'application topique avec massage a montré des résultats sur la repousse capillaire",
      },
      {
        claim: "Douleur locale (usage topique)",
        evidence: "C",
        note: "Effets analgésiques via la modulation des canaux TRPA1",
      },
    ],
    safetyNotes: [
      "Le Silexan (80 mg par voie orale chez l'adulte) est la préparation validée cliniquement ; ne JAMAIS ingérer d'huiles essentielles pures non approuvées",
      "Selon l'EMA, l'huile essentielle de lavande n'est PAS recommandée avant 12 ans ni pendant la grossesse et l'allaitement",
      "Peut altérer l'aptitude à conduire ou à utiliser des machines ; potentialise les dépresseurs du système nerveux central",
      "De rares cas de gynécomastie prépubère ont été signalés après l'application topique répétée de produits à l'huile de lavande — éviter l'usage répété chez les jeunes",
      "Usage topique : risque de dermatite de contact chez les personnes sensibles",
    ],
  },

  elderberry: {
    summary:
      "Le sureau noir (Sambucus nigra) suscite un fort intérêt pour le soutien immunitaire, notamment lors des infections respiratoires. Des extraits standardisés (tels que Sambucol) montrent une activité antivirale contre les virus grippaux A et B, de petits essais rapportant une réduction des symptômes de 3 à 4 jours lorsqu'ils sont débutés dans les 48 heures. Le mécanisme implique l'inhibition de l'hémagglutinine empêchant l'entrée virale, complétée par une forte richesse en anthocyanines antioxydantes et anti-inflammatoires.",
    mechanism:
      "Les extraits standardisés renferment des flavonoïdes (quercétine, rutine), des anthocyanines (cyanidine-3-glucoside) et des lectines. L'action antivirale repose principalement sur l'inhibition de l'hémagglutinine virale, bloquant l'attachement et la pénétration dans les cellules hôtes (démontrée pour la grippe A, B et certains herpèsvirus). Le sureau stimule également certaines cytokines (IL-1, IL-6, TNF-α, IFN-β), présente une capacité antioxydante élevée (indice ORAC > 14 000) et exerce un effet anti-inflammatoire via l'inhibition de la COX.",
    claims: [
      {
        claim: "Réduction des symptômes de la grippe",
        evidence: "B",
        note: "Le NCCIH souligne des preuves préliminaires issues de petits essais ; ne doit pas remplacer les antiviraux ni la vaccination antigrippale",
      },
      {
        claim: "Durée du rhume",
        evidence: "B",
        note: "Réduction modeste de la durée des symptômes",
      },
      {
        claim: "Soutien immunitaire",
        evidence: "B",
        note: "Stimule la production de certaines cytokines",
      },
      {
        claim: "Infections des voies respiratoires supérieures",
        evidence: "B",
        note: "Réduit les symptômes chez les voyageurs aériens",
      },
      {
        claim: "Activité antioxydante",
        evidence: "B",
        note: "Forte teneur en anthocyanines",
      },
      {
        claim: "COVID-19",
        evidence: "D",
        note: "Aucune preuve clinique ; hypothèse purement théorique",
      },
    ],
    safetyNotes: [
      "Utiliser uniquement des préparations commerciales cuites/standardisées — les baies crues et les graines sont toxiques",
      "Les fruits non mûrs, feuilles, écorces et graines contiennent des hétérosides cyanogéniques",
      "Les essais cliniques reposent sur des préparations commerciales standardisées (comme Sambucol)",
      "Dose adulte typique : 15 ml de sirop 4 fois par jour en phase aiguë, ou 1 à 2 fois par jour en prévention",
      "Généralement bien toléré ; rares troubles gastro-intestinaux",
    ],
  },

  "siberian-ginseng": {
    summary:
      "L'éleuthérocoque ou ginseng de Sibérie (Eleutherococcus senticosus) est une plante adaptogène distincte du vrai ginseng (Panax). Il dispose d'un niveau de preuve B pour la fatigue liée au stress et la performance physique.",
    mechanism:
      "Les éleuthérosides modulent l'axe hypothalamo-hypophyso-surrénalien (HHS) et atténuent la réponse du cortisol au stress, tout en soutenant la fonction immunitaire et la production mitochondriale d'ATP.",
    claims: [
      {
        claim: "Fatigue liée au stress",
        evidence: "B",
        note: "Réduit la fatigue en situation de stress",
      },
      {
        claim: "Performance physique",
        evidence: "B",
        note: "Améliore l'endurance",
      },
      {
        claim: "Soutien immunitaire",
        evidence: "B",
        note: "Soutient l'activité des lymphocytes T",
      },
    ],
    safetyNotes: [
      "Moins stimulant que le ginseng coréen (Panax ginseng)",
      "Dose adulte usuelle : 300 à 1 200 mg par jour",
      "À éviter en cas d'hypertension artérielle",
      "Généralement bien toléré",
    ],
  },

  hawthorn: {
    summary:
      "L'aubépine (Crataegus spp., principalement les feuilles avec fleurs Crataegi folium cum flore telles que les extraits WS 1442 et LI 132 — distincts des préparations à base de baies) présente des preuves cliniques mitigées comme adjuvant dans l'insuffisance cardiaque légère (NYHA I-II) : si des essais plus anciens ont montré un gain de tolérance à l'effort, la vaste étude SPICE n'a révélé aucune réduction de la mortalité ni de la morbidité cardiaque, et le NCCIH qualifie les données de contradictoires.",
    mechanism:
      "Les flavonoïdes (hypéroside, vitexine, rutine), les procyanidines oligomériques (OPC) et les triterpènes sont les principaux actifs. Ses mécanismes cardiaques incluent : (1) inhibition de la phosphodiestérase-3 (PDE3) augmentant l'AMPc et le calcium disponible (léger effet inotrope positif) ; (2) vasodilatation coronarienne via la libération d'oxyde nitrique (NO) ; (3) inhibition de l'ECA réduisant la postcharge ; (4) protection antioxydante du myocarde ; (5) effets antiarythmiques. Contrairement à la digoxine, ses effets restent modestes et sans toxicité digitalique.",
    claims: [
      {
        claim: "Insuffisance cardiaque chronique (NYHA I-II)",
        evidence: "B",
        note: "Preuves cliniques contradictoires : certains gains symptomatiques et d'effort, mais l'essai SPICE n'a montré aucun bénéfice sur la mortalité ni la morbidité ; ne jamais remplacer le traitement médical conventionnel",
      },
      {
        claim: "Angine de poitrine",
        evidence: "B",
        note: "Améliore le débit sanguin coronarien",
      },
      {
        claim: "Hypertension artérielle légère",
        evidence: "B",
        note: "Réduction modeste de la pression artérielle",
      },
      {
        claim: "Anxiété",
        evidence: "C",
        note: "Légers effets anxiolytiques",
      },
      {
        claim: "Dyslipidémie",
        evidence: "C",
        note: "Effets hypolipémiants préliminaires",
      },
    ],
    safetyNotes: [
      "Ne JAMAIS remplacer un traitement conventionnel de l'insuffisance cardiaque — utiliser uniquement sous surveillance médicale ; proscrite en insuffisance cardiaque NYHA III-IV",
      "L'extrait WS 1442 correspond aux feuilles avec fleurs (Crataegi folium cum flore) et non aux baies ; les données de sécurité des essais cliniques couvrent jusqu'à environ 16 semaines",
      "Vérifier l'authenticité du produit : des compléments vendus comme « aubépine mexicaine » (racine de tejocote) ont été adultérés avec du laurier jaune mortel (Cascabela thevetia)",
      "Surveiller la pression artérielle et la fréquence cardiaque lors de l'initiation en parallèle de médicaments cardiaques",
      "Généralement bien tolérée à court terme ; rares troubles digestifs, étourdissements ou palpitations",
    ],
  },

  dandelion: {
    summary:
      "Le pissenlit (Taraxacum officinale) est une plante très répandue utilisée traditionnellement pour le soutien hépatique, la digestion et comme diurétique. La racine et la feuille ont des profils distincts : la racine est cholagogue et hépatoprotectrice, tandis que la feuille est diurétique. Bien que très utilisé, les preuves cliniques restent limitées (niveau C). Son effet diurétique évoque le furosémide chez l'animal mais les données humaines sont rares. Riche en vitamines (A, C, K) et minéraux, il est généralement très sûr.",
    mechanism:
      "La racine contient des lactones sesquiterpéniques (taraxacine), des triterpènes (taraxastérol), de l'inuline (prébiotique) et des acides phénoliques. La feuille est riche en potassium et en flavonoïdes. L'action cholérétique et cholagogue stimule le flux biliaire, tandis que l'activité antioxydante et anti-inflammatoire pourrait soutenir la protection hépatique. L'effet diurétique passe par la modulation de la pompe rénale Na+/K+, et sa teneur élevée en potassium le distingue des diurétiques conventionnels hypokaliémiants. L'inuline nourrit le microbiote intestinal.",
    claims: [
      {
        claim: "Soutien hépatique",
        evidence: "C",
        note: "Usage traditionnel ; preuves cliniques limitées",
      },
      {
        claim: "Aide digestive",
        evidence: "C",
        note: "Tonique amer ; stimule l'écoulement biliaire",
      },
      {
        claim: "Effet diurétique",
        evidence: "C",
        note: "Les données animales suggèrent un effet comparable au furosémide",
      },
      {
        claim: "Détoxification",
        evidence: "D",
        note: "Terme marketing sans fondement scientifique démontré",
      },
      {
        claim: "Apport nutritionnel",
        evidence: "B",
        note: "Riche en vitamines A, C, K et en minéraux",
      },
    ],
    safetyNotes: [
      "La racine et la feuille ont des usages distincts : l'EMA répertorie la feuille pour les troubles urinaires mineurs (diurèse) et la racine/plante pour les troubles digestifs légers et la perte d'appétit",
      "Contre-indiqué dans les pathologies exigeant une restriction hydrique (insuffisance cardiaque sévère, insuffisance rénale) ainsi qu'en cas d'obstruction des voies biliaires ou de calculs biliaires",
      "La feuille est riche en potassium (risque d'hyperkaliémie en cas d'insuffisance rénale ou de diurétiques épargneurs de potassium)",
      "Le MSK About Herbs signale une activité œstrogénique potentielle (prudence en cas de cancers hormonodépendants) et une possible inhibition d'enzymes CYP",
      "Risque allergique aux Astéracées ; la racine contient de l'inuline (FODMAP pouvant provoquer des ballonnements)",
    ],
  },

  ginkgo: {
    summary:
      "L'extrait standardisé de feuilles de ginkgo (Ginkgo biloba, EGb761 : 24 % de glycosides flavoniques, 6 % de lactones terpéniques) est largement étudié pour la circulation périphérique et le soutien cognitif, bien que les grands essais cliniques (dont l'étude GEM du NCCIH) n'aient montré aucun bénéfice concluant pour prévenir le déclin cognitif ou la démence.",
    mechanism:
      "L'extrait de Ginkgo biloba (GBE) comporte deux fractions actives principales : les glycosides flavoniques (quercétine, kaempférol, isorhamnétine) et les lactones terpéniques (ginkgolides A-C, bilobalide). Les ginkgolides sont de puissants antagonistes du PAF, réduisant l'agrégation plaquettaire et améliorant la microcirculation. Le bilobalide protège la fonction mitochondriale et réduit le stress oxydatif. Les flavonoïdes neutralisent les radicaux libres et chélatent les métaux de transition. L'extrait module aussi les systèmes cholinergique, noradrénergique et sérotoninergique et augmente l'expression du BDNF.",
    claims: [
      {
        claim: "Déclin cognitif lié à l'âge",
        evidence: "C",
        note: "Le NCCIH indique qu'aucune conclusion définitive ne peut être tirée ; l'étude GEM et les analyses Cochrane montrent des résultats incohérents ou nuls sur la prévention de la démence",
      },
      {
        claim: "Démence (Alzheimer / vasculaire)",
        evidence: "C",
        note: "Les grands essais contrôlés (GEM) n'ont pas démontré de prévention de la démence",
      },
      {
        claim: "Claudication intermittente",
        evidence: "B",
        note: "Augmentation modeste de la distance de marche sans douleur",
      },
      {
        claim: "Acouphènes",
        evidence: "C",
        note: "Preuves limitées ; la revue Cochrane n'a trouvé aucun bénéfice convaincant pour les acouphènes primaires",
      },
      {
        claim: "Dégénérescence maculaire",
        evidence: "C",
        note: "Données préliminaires uniquement",
      },
      {
        claim: "Soutien antioxydant",
        evidence: "B",
        note: "Piégeage des radicaux libres bien documenté",
      },
      {
        claim: "Glaucome à angle ouvert",
        evidence: "C",
        note: "Données préliminaires sur le débit sanguin oculaire",
      },
    ],
    safetyNotes: [
      "Ne JAMAIS consommer de graines de ginkgo crues ou grillées — la ginkgotoxine provoque des convulsions et un coma",
      "Éviter avec les anticoagulants ou antiagrégants plaquettaires en raison du risque hémorragique ; en discuter avec votre chirurgien ou anesthésiste bien avant toute chirurgie programmée et ne jamais arrêter seul un médicament prescrit",
      "Peut abaisser le seuil épileptogène chez les personnes prédisposées",
      "Extrait standardisé de feuille chez l'adulte : 120 à 240 mg par jour sous supervision clinique",
    ],
  },
};
