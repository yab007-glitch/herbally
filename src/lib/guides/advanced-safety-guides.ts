import type { Guide } from "./types";
import {
  DAILYMED_EPIDIOLEX,
  EMA_ECHINACEA,
  EMA_EQUISETI,
  EMA_ESCHSCHOLZIA,
  EMA_GINKGO,
  EMA_MELISSA,
  EMA_PA_STATEMENT,
  EMA_PASSIFLORA,
  EMA_SENNA,
  EMA_VALERIAN,
  FDA_BENZO_BOXED,
  FDA_CYP_TABLE,
  FDA_DIETARY_101,
  FDA_HEALTH_FRAUD,
  FDA_KRATOM,
  HC_LNHPD,
  HC_LNHPD_FR,
  HC_NHP,
  HC_NHP_FR,
  HC_QUALITY_GUIDE,
  HC_QUALITY_GUIDE_FR,
  HC_RECALLS,
  HC_RECALLS_FR,
  LIVERTOX_CELANDINE,
  LIVERTOX_CHAPARRAL,
  LIVERTOX_COMFREY_NBK,
  LIVERTOX_GERMANDER,
  LIVERTOX_KAVA_NBK,
  LIVERTOX_KRATOM,
  LIVERTOX_PENNYROYAL,
  NCCIH_ASTRAGALUS,
  NCCIH_AYURVEDA,
  NCCIH_CATS_CLAW,
  NCCIH_DANDELION,
  NCCIH_DRUG_INTERACTIONS,
  NCCIH_ECHINACEA,
  NCCIH_EPHEDRA,
  NCCIH_EVENING_PRIMROSE,
  NCCIH_GARLIC,
  NCCIH_GINKGO,
  NCCIH_GOLDENSEAL,
  NCCIH_GREEN_TEA,
  NCCIH_HAWTHORN,
  NCCIH_KAVA,
  NCCIH_LICORICE,
  NCCIH_PASSIONFLOWER,
  NCCIH_SAGE,
  NCCIH_SJW,
  NCCIH_VALERIAN,
  NCI_ARISTOLOCHIC,
  NCI_LAETRILE,
  QUEBEC_CAPQ,
} from "./shared-sources";

/**
 * 5 specialized narrow-therapeutic-index and high-risk drug-class safety guides
 * wired into the "Drug classes, lactation & key herbs" hub category.
 */
export const ADVANCED_DRUG_CLASS_GUIDES: Guide[] = [
  {
    slug: "warfarin-and-doacs-herbal-deep-dive",
    status: "published",
    updated: "2026-12-10",
    en: {
      title:
        "Warfarin vs DOACs (apixaban, rivaroxaban, dabigatran): a deep dive into herbal interactions",
      metaTitle: "Warfarin vs DOACs & Herbs: CYP2C9, CYP3A4 & P-gp Guide",
      metaDescription:
        "Compare warfarin (vitamin K, CYP2C9, INR) vs DOACs (apixaban, rivaroxaban, dabigatran; CYP3A4 & P-gp) herbal interactions and antiplatelet bleeding.",
      intro:
        "Patients switched from warfarin to a direct oral anticoagulant (DOAC) such as apixaban, rivaroxaban, or dabigatran are often told they no longer need strict vitamin K restrictions. While that is true for dietary vitamin K, DOACs remain vulnerable to potent CYP3A4, P-glycoprotein, and antiplatelet botanicals — without a routine INR blood test to catch hidden shifts early.",
      sections: [
        {
          heading:
            "Warfarin: vitamin K antagonism, CYP2C9 S-enantiomer clearance & INR swings",
          paragraphs: [
            "Warfarin blocks vitamin K epoxide reductase (VKORC1), lowering synthesis of vitamin K-dependent clotting factors II, VII, IX, and X. Because warfarin circulates as two mirror-image enantiomers — with S-warfarin three to five times more potent than R-warfarin and cleared primarily by CYP2C9 — any botanical that inhibits or induces CYP2C9 can swing the International Normalized Ratio (INR) sharply.",
            "Dietary and supplemental vitamin K directly counteracts warfarin. Concentrated green tea powders, alfalfa, nettle, or botanical green-food blends can supply variable vitamin K; anticoagulation clinics generally emphasize steady daily intake rather than abrupt starts or stops. Meanwhile, St. John's wort induces CYP2C9, CYP3A4, and CYP1A2, driving subtherapeutic INR and clot risk, while stopping it without INR checks can trigger rebound bleeding.",
          ],
        },
        {
          heading:
            "DOACs (apixaban, rivaroxaban, dabigatran): CYP3A4 & P-gp without routine lab monitoring",
          paragraphs: [
            "Direct oral anticoagulants bypass vitamin K entirely, yet each molecule depends heavily on efflux transport or oxidative clearance. Dabigatran etexilate relies primarily on intestinal P-glycoprotein (P-gp) rather than CYP enzymes, whereas the Factor Xa inhibitors apixaban and rivaroxaban are dual substrates of both P-gp and hepatic/intestinal CYP3A4.",
            "Human pharmacokinetic trials demonstrate that St. John's wort — a potent dual inducer of CYP3A4 and P-gp — substantially cuts rivaroxaban exposure (PMID 32959922) and carries formal label warnings across apixaban, rivaroxaban, and dabigatran for risk of stroke or venous thromboembolism. Conversely, strong inhibitors of CYP3A4 and/or P-gp such as concentrated berberine, goldenseal, black pepper piperine, or grapefruit products (for apixaban and rivaroxaban) can push drug exposure upward without a routine INR test to warn patients before hemorrhage occurs.",
          ],
        },
        {
          heading:
            "Antiplatelet herbs: why switching to a DOAC does not clear bleeding risk",
          paragraphs: [
            "Pharmacodynamic interactions operate independently of vitamin K and CYP450 enzymes. Botanical extracts with documented antiplatelet or salicylate-like activity — including ginkgo biloba, concentrated garlic capsules, high-dose ginger, feverfew, dong quai, piperine-enhanced turmeric/curcumin, willow bark, and meadowsweet — impair platelet aggregation or mucosal integrity alongside any anticoagulant.",
            "Clinical reviews show that stacking antiplatelet botanicals on top of warfarin, a DOAC, or prescription antiplatelets (low-dose aspirin, clopidogrel, ticagrelor) compounds the risk of gastrointestinal bleeding, unexplained bruising, epistaxis, and intracranial hemorrhage, especially in adults over 65 or those with impaired kidney function.",
          ],
        },
        {
          heading:
            "Perioperative planning & warning signs that need urgent care",
          paragraphs: [
            "Before elective surgery, dental extractions, spinal procedures, or endoscopy, both anticoagulants and antiplatelet supplements require coordinated hold plans with the prescribing clinician and procedural team. Stopping St. John's wort abruptly during warfarin stabilization also demands extra INR tests over the following one to two weeks as enzyme induction wears off.",
            "Seek immediate medical evaluation for black or tarry stools, blood in urine, coughing or vomiting blood, sudden severe headache, unusual dizziness, or prolonged bleeding from minor cuts — and equally for signs of under-anticoagulation such as sudden unilateral leg swelling, chest pain, or neurological deficits.",
          ],
        },
        {
          heading:
            "Questions to bring to your anticoagulation clinic or pharmacist",
          paragraphs: [
            "For adults (18+) taking an oral anticoagulant, bring the exact product bottles rather than herb names alone: a culinary garlic clove differs substantially from an aged concentrated capsule, and an aqueous tea differs from a standardized ethanol extract. Ask your pharmacist to verify your specific molecule (warfarin vs apixaban vs rivaroxaban vs dabigatran), check renal function context for DOACs, and confirm whether any supplement warrants avoidance or an INR follow-up plan.",
          ],
        },
      ],
      sources: [
        {
          label:
            "PubMed — Old and new oral anticoagulants: Food, herbal medicines and drug interactions (PMID 28196633)",
          url: "https://pubmed.ncbi.nlm.nih.gov/28196633/",
        },
        {
          label:
            "PubMed — Effects of Hypericum perforatum (St John's wort) on rivaroxaban pharmacokinetics and pharmacodynamics in humans (PMID 32959922)",
          url: "https://pubmed.ncbi.nlm.nih.gov/32959922/",
        },
        {
          label:
            "PubMed — Warfarin and food, herbal or dietary supplement interactions: A systematic review (PMID 32478963)",
          url: "https://pubmed.ncbi.nlm.nih.gov/32478963/",
        },
        {
          label:
            "PubMed — Clinical Significance of Drug-Food Interactions of Direct Oral Anticoagulants (PMID 34445237)",
          url: "https://pubmed.ncbi.nlm.nih.gov/34445237/",
        },
        NCCIH_SJW,
        NCCIH_GINKGO,
        NCCIH_GARLIC,
        HC_NHP,
      ],
    },
    fr: {
      title:
        "Warfarine et AOD (apixaban, rivaroxaban, dabigatran) : analyse approfondie des interactions avec les plantes",
      metaTitle: "Warfarine, AOD et plantes : CYP2C9, CYP3A4 et P-gp",
      metaDescription:
        "Comparez warfarine (vitamine K, CYP2C9, RIN) et AOD (apixaban, rivaroxaban, dabigatran ; CYP3A4/P-gp) face aux plantes et risques hémorragiques.",
      intro:
        "Lorsqu'on passe de la warfarine à un anticoagulant oral direct (AOD) comme l'apixaban, le rivaroxaban ou le dabigatran, on entend souvent que les restrictions en vitamine K disparaissent. C'est vrai pour la vitamine K alimentaire, mais les AOD demeurent très sensibles aux plantes modulant le CYP3A4, la glycoprotéine P ou les plaquettes — sans prise de sang RIN de routine pour repérer un dérèglement silencieux.",
      sections: [
        {
          heading:
            "Warfarine : antagonisme de la vitamine K, CYP2C9 et fluctuations du RIN",
          paragraphs: [
            "La warfarine inhibe la vitamine K époxyde réductase (VKORC1), réduisant la synthèse des facteurs de coagulation II, VII, IX et X. Son énantiomère S — trois à cinq fois plus actif que l'énantiomère R — dépend principalement du cytochrome CYP2C9 : toute plante qui inhibe ou induit le CYP2C9 peut donc faire basculer rapidement le rapport international normalisé (RIN).",
            "Les apports variables en vitamine K (poudres concentrées de thé vert, luzerne, ortie ou mélanges végétaux verts) contrarient directement la warfarine ; les cliniques d'anticoagulothérapie privilégient la constance plutôt que les ajouts ou arrêts brusques. Par ailleurs, le millepertuis induit CYP2C9, CYP3A4 et CYP1A2, exposant à une chute du RIN et à un risque de caillot, tandis que son arrêt soudain peut entraîner un rebond hémorragique sans contrôle du RIN.",
          ],
        },
        {
          heading:
            "AOD (apixaban, rivaroxaban, dabigatran) : CYP3A4 et P-gp sans surveillance RIN",
          paragraphs: [
            "Les anticoagulants oraux directs n'agissent pas via la vitamine K, mais dépendent fortement de transporteurs et d'enzymes clés. Le dabigatran repose essentiellement sur la pompe d'efflux intestinale glycoprotéine P (P-gp), alors que l'apixaban et le rivaroxaban (inhibiteurs du facteur Xa) sont à la fois substrats de la P-gp et du CYP3A4.",
            "Les études cliniques pharmacocinétiques confirment que le millepertuis — puissant inducteur mixte du CYP3A4 et de la P-gp — abaisse nettement l'exposition au rivaroxaban (PMID 32959922) et fait l'objet de mises en garde formelles avec l'apixaban, le rivaroxaban et le dabigatran en raison du risque d'AVC ou de thrombose. À l'inverse, des inhibiteurs puissants du CYP3A4 ou de la P-gp (berbérine concentrée, hydraste du Canada, pipérine ou pamplemousse avec apixaban/rivaroxaban) peuvent élever discrètement l'exposition sanguine sans RIN pour alerter avant un saignement.",
          ],
        },
        {
          heading:
            "Plantes antiplaquettaires : changer pour un AOD ne supprime pas le risque hémorragique",
          paragraphs: [
            "Les interactions pharmacodynamiques s'additionnent indépendamment de la vitamine K et des cytochromes. Plusieurs extraits concentrés — ginkgo biloba, ail en gélules, gingembre concentré, grande camomille, angélique chinoise, curcumine potentialisée à la pipérine, écorce de saule ou reine-des-prés — freinent l'agrégation plaquettaire ou fragilisent la muqueuse digestive.",
            "Les revues systématiques rappellent que le cumul d'extraits antiplaquettaires avec la warfarine, un AOD ou un antiplaquettaire prescrit (aspirine à faible dose, clopidogrel, ticagrélor) majore le risque d'hémorragie digestive, d'ecchymoses inhabituelles ou d'hémorragie intracrânienne, particulièrement chez les adultes de plus de 65 ans ou en cas d'insuffisance rénale.",
          ],
        },
        {
          heading:
            "Planification préopératoire et signes d'alerte exigeant une évaluation rapide",
          paragraphs: [
            "Avant une chirurgie, une extraction dentaire, une endoscopie ou un geste invasif, la gestion des anticoagulants et des plantes antiplaquettaires doit être planifiée à l'avance avec le médecin et le chirurgien. De même, l'arrêt d'un inducteur comme le millepertuis chez une personne sous warfarine impose des contrôles rapprochés du RIN sur une à deux semaines.",
            "Consultez sans délai devant des selles noires ou sanglantes, du sang dans les urines, des vomissements sanglants, un mal de tête brutal intense, des étourdissements marqués ou un saignement qui ne cède pas — ainsi que devant des signes de caillot (gonflement brutal d'un mollet, douleur thoracique, faiblesse soudaine).",
          ],
        },
        {
          heading:
            "Points à préparer pour la clinique d'anticoagulothérapie ou le pharmacien",
          paragraphs: [
            "Pour tout adulte (18 ans et plus) sous anticoagulant oral, apportez les flacons exacts plutôt que le simple nom de la plante : une gousse d'ail culinaire n'équivaut pas à un extrait concentré, ni une tisane à une gélule standardisée. Demandez à votre pharmacien de vérifier votre molécule précise (warfarine, apixaban, rivaroxaban ou dabigatran), votre fonction rénale et la nécessité d'éviter le produit ou d'ajuster le suivi du RIN.",
          ],
        },
      ],
      sources: [
        {
          label:
            "PubMed — Anticoagulants oraux classiques et directs : interactions alimentaires, végétales et médicamenteuses (PMID 28196633)",
          url: "https://pubmed.ncbi.nlm.nih.gov/28196633/",
        },
        {
          label:
            "PubMed — Effets du millepertuis sur la pharmacocinétique et la pharmacodynamie du rivaroxaban chez l'humain (PMID 32959922)",
          url: "https://pubmed.ncbi.nlm.nih.gov/32959922/",
        },
        {
          label:
            "PubMed — Warfarine et interactions avec aliments, plantes et suppléments : revue systématique (PMID 32478963)",
          url: "https://pubmed.ncbi.nlm.nih.gov/32478963/",
        },
        {
          label:
            "PubMed — Portée clinique des interactions alimentaires et végétales des AOD (PMID 34445237)",
          url: "https://pubmed.ncbi.nlm.nih.gov/34445237/",
        },
        NCCIH_SJW,
        NCCIH_GINKGO,
        NCCIH_GARLIC,
        HC_NHP_FR,
      ],
    },
    related: [
      {
        href: "/guides/herbs-and-blood-thinners",
        en: "Herbs & blood thinners overview",
        fr: "Vue d'ensemble plantes et anticoagulants",
      },
      {
        href: "/guides/herbs-to-stop-before-surgery",
        en: "Herbs to review before surgery",
        fr: "Plantes à vérifier avant chirurgie",
      },
      {
        href: "/medications/warfarin",
        en: "Warfarin herb interactions",
        fr: "Interactions de la warfarine",
      },
      {
        href: "/medications/apixaban",
        en: "Apixaban herb interactions",
        fr: "Interactions de l'apixaban",
      },
      {
        href: "/herb-drug-interactions",
        en: "Open interaction checker",
        fr: "Ouvrir le vérificateur",
      },
    ],
  },
  {
    slug: "herbs-and-lithium-mood-stabilizers-anticonvulsants",
    status: "published",
    updated: "2026-12-10",
    en: {
      title:
        "Herbs with lithium, mood stabilizers & anticonvulsants: narrow-window renal, enzyme & seizure risks",
      metaTitle: "Herbs, Lithium & Anticonvulsants: Narrow-Window Guide",
      metaDescription:
        "How herbal diuretics and caffeine shift lithium blood levels, and how St. John's wort, CBD, ginkgo, or sage affect carbamazepine and anticonvulsants.",
      intro:
        "Lithium and prescription anticonvulsants — including carbamazepine, lamotrigine, phenytoin, and valproate — operate within narrow therapeutic margins. Small shifts in renal sodium balance, hepatic enzyme activity, or neuronal excitability from seemingly benign herbal teas or capsules can push concentrations from stable control into acute toxicity or breakthrough seizures.",
      sections: [
        {
          heading:
            "Lithium's narrow renal window: why herbal diuretics trigger toxicity",
          paragraphs: [
            "Unlike most medications, lithium is not metabolized by liver enzymes; the kidneys clear it almost entirely along the same proximal tubular pathways that handle sodium. When fluid or sodium drops, the kidneys aggressively reabsorb sodium — and pull lithium back into the bloodstream alongside it.",
            "Herbal diuretics marketed for water retention or 'cleansing' — including dandelion leaf (Taraxacum officinale), horsetail (Equisetum arvense), buchu, juniper berry, and stimulant laxatives such as senna — can deplete sodium and water enough to raise serum lithium into the toxic range (PMID 11481175). Dehydration during illness or hot weather compounds that effect rapidly.",
          ],
        },
        {
          heading: "Caffeine, green tea & sudden routine shifts with lithium",
          paragraphs: [
            "Caffeine and related methylxanthines in coffee, black or green tea, guarana, and yerba mate mildly increase glomerular filtration and renal lithium excretion. The hidden trap runs in both directions: abruptly increasing caffeinated herbal supplements can drop lithium below the therapeutic range and risk mood relapse, whereas suddenly quitting daily caffeine or green tea removes that clearance boost and can push serum lithium upward into toxicity (PMID 7748990).",
            "Clinicians generally advise keeping daily fluid, salt, and caffeine habits steady — and checking serum lithium levels if any caffeinated botanical supplement is started or discontinued.",
          ],
        },
        {
          heading:
            "Anticonvulsants (carbamazepine, phenytoin, lamotrigine, valproate) & enzyme disruption",
          paragraphs: [
            "Carbamazepine (CYP3A4 substrate and auto-inducer), phenytoin (narrow-window CYP2C9/CYP2C19 substrate), valproate, and lamotrigine (UGT glucuronidation) are exceptionally sensitive to metabolic shifts. St. John's wort induces CYP3A4, CYP2C9, and P-gp, lowering carbamazepine or phenytoin concentrations and risking loss of seizure or mood control — while also adding serotonergic toxicity risk when paired with lithium.",
            "Cannabidiol (CBD) carries distinct FDA-labeled hepatic and metabolic warnings from prescription Epidiolex data: combining CBD with valproate significantly increases the risk of elevated liver transaminases (ALT/AST), and CBD inhibits CYP2C19, markedly elevating the active sedating metabolite of clobazam (N-desmethylclobazam). Concentrated piperine or goldenseal can likewise alter CYP-cleared anticonvulsants.",
          ],
        },
        {
          heading: "Botanicals linked to a lower seizure threshold",
          paragraphs: [
            "Several plants carry pharmacodynamic seizure cautions independent of liver enzymes (PMID 17941846). Ginkgo seeds — and trace amounts in unstandardized ginkgo products — contain ginkgotoxin (4'-O-methylpyridoxine), a vitamin B6 antagonist that disrupts GABA synthesis, and EMA HMPC monographs for Ginkgo folium note precautionary monitoring in patients with epilepsy.",
            "Essential oils and concentrated extracts of common sage (Salvia officinalis) or wormwood contain thujone, a GABA-A receptor antagonist capable of provoking convulsions in excess. Evening primrose oil has historical case reports of lowering seizure threshold in temporal lobe epilepsy or with phenothiazines, and sympathomimetic stimulants such as bitter orange or ephedra can further destabilize seizure control.",
          ],
        },
        {
          heading: "Therapeutic drug monitoring & red-flag symptoms",
          paragraphs: [
            "Never start or abruptly stop a herbal diuretic, St. John's wort, CBD oil, or high-caffeine botanical without coordinating serum drug-level monitoring with your neurologist, psychiatrist, or pharmacist. Adult patients (18+) taking lithium should seek prompt medical evaluation for coarse hand tremor, slurred speech, unsteady gait, persistent vomiting or diarrhea, blurred vision, or confusion — classic early signs of lithium toxicity.",
          ],
        },
      ],
      sources: [
        {
          label:
            "PubMed — Herbal diuretics and lithium toxicity (PMID 11481175)",
          url: "https://pubmed.ncbi.nlm.nih.gov/11481175/",
        },
        {
          label:
            "PubMed — Caffeine withdrawal increases lithium blood levels (PMID 7748990)",
          url: "https://pubmed.ncbi.nlm.nih.gov/7748990/",
        },
        {
          label:
            "PubMed — Herbal medicine and epilepsy: proconvulsive effects and interactions with antiepileptic drugs (PMID 17941846)",
          url: "https://pubmed.ncbi.nlm.nih.gov/17941846/",
        },
        NCCIH_DANDELION,
        NCCIH_EVENING_PRIMROSE,
        NCCIH_SAGE,
        EMA_EQUISETI,
        EMA_GINKGO,
        DAILYMED_EPIDIOLEX,
        HC_NHP,
      ],
    },
    fr: {
      title:
        "Plantes, lithium, thymorégulateurs et anticonvulsivants : risques rénaux, enzymatiques et épileptogènes",
      metaTitle: "Plantes, lithium et anticonvulsivants : précautions",
      metaDescription:
        "Diurétiques végétaux et caféine sous lithium, millepertuis, CBD, ginkgo ou sauge avec carbamazépine, lamotrigine, phénytoïne et valproate.",
      intro:
        "Le lithium et les anticonvulsivants d'ordonnance — carbamazépine, lamotrigine, phénytoïne et valproate — possèdent une marge thérapeutique étroite. De faibles variations de l'équilibre hydrosodé rénal, des enzymes hépatiques ou du seuil épileptogène induites par une tisane ou une gélule concentrée peuvent faire basculer un traitement stable vers la toxicité ou la récidive de crises.",
      sections: [
        {
          heading:
            "Marge rénale étroite du lithium : pourquoi les diurétiques végétaux exposent à la toxicité",
          paragraphs: [
            "Contrairement à la plupart des médicaments, le lithium n'est pas transformé par le foie : il est éliminé presque exclusivement par les reins, en suivant les mêmes mécanismes tubulaires proximaux que le sodium. Toute perte d'eau ou de sodium pousse les reins à réabsorber davantage de sodium — et donc de lithium dans le sang.",
            "Les plantes diurétiques vendues contre la rétention d'eau ou pour « drainer » — feuilles de pissenlit (Taraxacum officinale), prêle des champs (Equisetum arvense), buchu, genévrier — ainsi que les laxatifs stimulants comme le séné peuvent provoquer une déplétion hydrosodée suffisante pour faire grimper la lithémie en zone toxique (PMID 11481175), surtout en cas de gastro-entérite ou de forte chaleur.",
          ],
        },
        {
          heading:
            "Caféine, thé vert et changements brusques d'habitudes sous lithium",
          paragraphs: [
            "La caféine et les méthylxanthines du café, du thé vert ou noir, du guarana et du maté augmentent légèrement la filtration glomérulaire et l'excrétion rénale du lithium. Le piège joue dans les deux sens : une hausse soudaine d'extraits caféinés peut abaisser la lithémie sous le seuil thérapeutique et favoriser une rechute, tandis que l'arrêt brusque de la caféine ou du thé vert freine l'élimination et peut élever la concentration sanguine vers la toxicité (PMID 7748990).",
            "Les cliniciens recommandent habituellement une consommation stable d'eau, de sel et de caféine, ainsi qu'un contrôle de la lithémie si un supplément caféiné est introduit ou arrêté.",
          ],
        },
        {
          heading:
            "Anticonvulsivants (carbamazépine, phénytoïne, lamotrigine, valproate) et dérèglement enzymatique",
          paragraphs: [
            "La carbamazépine (substrat et auto-inducteur du CYP3A4), la phénytoïne (CYP2C9/CYP2C19 à cinétique saturable), le valproate et la lamotrigine (glucuronoconjugaison UGT) tolèrent mal les perturbations métaboliques. Le millepertuis induit CYP3A4, CYP2C9 et P-gp, ce qui peut abaisser les taux de carbamazépine ou de phénytoïne et compromettre le contrôle des crises ou de l'humeur, tout en majorant le risque sérotoninergique avec le lithium.",
            "Les données officielles du cannabidiol (CBD / Epidiolex) montrent par ailleurs que l'association CBD + valproate augmente nettement le risque d'élévation des transaminases hépatiques (ALAT/ASAT), et que l'inhibition du CYP2C19 par le CBD fait grimper le métabolite actif sédatif du clobazam. La pipérine ou l'hydraste du Canada peuvent aussi modifier la clairance des antiépileptiques dépendants des CYP.",
          ],
        },
        {
          heading: "Plantes susceptibles d'abaisser le seuil épileptogène",
          paragraphs: [
            "Certaines plantes présentent une prudence pharmacodynamique indépendante du foie (PMID 17941846). Les graines de ginkgo — et parfois des extraits mal standardisés — renferment de la ginkgotoxine, un antagoniste de la vitamine B6 qui freine la synthèse du GABA ; la monographie EMA HMPC de Ginkgo folium invite d'ailleurs à la prudence en cas d'épilepsie.",
            "L'huile essentielle et les extraits concentrés de sauge officinale (Salvia officinalis) ou d'absinthe contiennent de la thuyone, antagoniste des récepteurs GABA-A pouvant déclencher des convulsions à dose excessive. L'huile d'onagre a fait l'objet de signalements historiques d'abaissement du seuil convulsif, et les stimulants comme l'orange amère ou l'éphédra fragilisent également l'équilibre neurologique.",
          ],
        },
        {
          heading: "Dosages sanguins et signes d'alerte à connaître",
          paragraphs: [
            "N'ajoutez et n'arrêtez jamais brusquement un diurétique végétal, du millepertuis, de l'huile de CBD ou un supplément riche en caféine sans planifier un suivi sanguin avec votre neurologue, psychiatre ou pharmacien. Chez l'adulte (18 ans et plus) sous lithium, un tremblement grossier, une élocution pâteuse, une démarche instable, des vomissements répétés, une diarrhée ou une confusion constituent des signes d'alerte exigeant une évaluation médicale rapide.",
          ],
        },
      ],
      sources: [
        {
          label:
            "PubMed — Diurétiques végétaux et toxicité du lithium (PMID 11481175)",
          url: "https://pubmed.ncbi.nlm.nih.gov/11481175/",
        },
        {
          label:
            "PubMed — Le sevrage en caféine élève les concentrations sanguines de lithium (PMID 7748990)",
          url: "https://pubmed.ncbi.nlm.nih.gov/7748990/",
        },
        {
          label:
            "PubMed — Phytothérapie et épilepsie : effets proconvulsivants et interactions avec les antiépileptiques (PMID 17941846)",
          url: "https://pubmed.ncbi.nlm.nih.gov/17941846/",
        },
        NCCIH_DANDELION,
        NCCIH_EVENING_PRIMROSE,
        NCCIH_SAGE,
        EMA_EQUISETI,
        EMA_GINKGO,
        DAILYMED_EPIDIOLEX,
        HC_NHP_FR,
      ],
    },
    related: [
      {
        href: "/medications/lithium",
        en: "Lithium herb interactions",
        fr: "Interactions du lithium",
      },
      {
        href: "/medications/carbamazepine",
        en: "Carbamazepine herb interactions",
        fr: "Interactions de la carbamazépine",
      },
      {
        href: "/herbs/dandelion",
        en: "Dandelion safety profile",
        fr: "Fiche Pissenlit",
      },
      {
        href: "/guides/cbd-cannabidiol-drug-interactions-safety",
        en: "CBD drug interactions guide",
        fr: "Guide interactions du CBD",
      },
      {
        href: "/herb-drug-interactions",
        en: "Open interaction checker",
        fr: "Ouvrir le vérificateur",
      },
    ],
  },
  {
    slug: "herbs-and-sedatives-benzodiazepines-opioids",
    status: "published",
    updated: "2026-12-10",
    en: {
      title:
        "Herbs with sedatives, benzodiazepines, Z-drugs & opioids: CNS depression and respiratory risks",
      metaTitle: "Herbs with Benzodiazepines, Z-Drugs & Opioids: Safety",
      metaDescription:
        "CNS depression and respiratory risks when stacking valerian, kava, passionflower, skullcap, kratom, or CBD with benzodiazepines, zolpidem, or opioids.",
      intro:
        "Prescription benzodiazepines (alprazolam, lorazepam, diazepam, clonazepam), Z-drug sleep aids (zolpidem, zopiclone), and opioid pain medicines already suppress central nervous system alertness and breathing drive. Adding calming herbal supplements or botanical opioids can compound drowsiness, impair coordination and driving safety, or trigger dangerous respiratory depression.",
      sections: [
        {
          heading:
            "Why stacking CNS depressants multiplies sedation and breathing risk",
          paragraphs: [
            "Benzodiazepines and Z-drugs enhance inhibitory gamma-aminobutyric acid (GABA-A) signaling in the brain, whereas opioids bind mu-opioid receptors in pain circuits and brainstem respiratory centers. The FDA requires prominent Boxed Warnings across benzodiazepines and prescription opioids highlighting profound sedation, slowed breathing, coma, and fatal overdose when depressants are combined.",
            "Layering sedating botanical extracts on top of these prescriptions — or mixing them with alcohol or sedating antihistamines — increases falls, morning-after psychomotor impairment, confusion in older adults, and additive suppression of breathing.",
          ],
        },
        {
          heading:
            "Calming herbs: valerian, passionflower, skullcap, California poppy & lemon balm",
          paragraphs: [
            "Valerian root (Valeriana officinalis), passionflower (Passiflora incarnata), California poppy (Eschscholzia californica), American skullcap (Scutellaria lateriflora), and lemon balm (Melissa officinalis) are widely marketed for adult sleep or nervous tension. EMA HMPC monographs explicitly caution against combining valerian root or California poppy with synthetic sedatives without medical guidance, noting impaired ability to drive or operate machinery.",
            "Although mild herbal teas typically produce gentler sedation than concentrated tinctures or multi-herb sleep capsules, stacking multiple GABA-modulating extracts alongside lorazepam, zolpidem, or opioids makes daytime grogginess and dizziness harder to predict. Skullcap products also have a documented history of mislabeling or adulteration with hepatotoxic germander.",
          ],
        },
        {
          heading:
            "High-hazard botanicals with sedatives & opioids: kava and kratom",
          paragraphs: [
            "Kava (Piper methysticum) produces pronounced anxiolytic and sedative activity through kavalactones; clinical case reports describe severe lethargy and semi-comatose states when kava is combined with alprazolam, layered onto kava's well-documented NIH LiverTox risk of severe idiosyncratic liver injury.",
            "Kratom (Mitragyna speciosa) poses an acute opioid-overlap hazard. Its alkaloids mitragynine and 7-hydroxymitragynine act as partial mu-opioid receptor agonists (PMID 38217374). The FDA warns consumers against kratom use due to risks of dependence, toxicity, LiverTox-documented cholestatic liver injury, and fatal respiratory depression reported primarily when kratom is co-ingested with opioids, benzodiazepines, or other CNS depressants.",
          ],
        },
        {
          heading:
            "Pharmacokinetic amplification: CBD, grapefruit & CYP-cleared sedatives",
          paragraphs: [
            "Beyond additive drowsiness, several oral sedatives depend on CYP3A4 or CYP2C19 for clearance — including alprazolam, triazolam, oral midazolam, diazepam, zolpidem, and clobazam. Cannabidiol (CBD) inhibits CYP2C19 and CYP3A4 while adding its own somnolence, driving substantial rises in clobazam active metabolites and heightened drowsiness with other sedatives.",
            "Grapefruit furanocoumarins can likewise elevate triazolam, oral midazolam, and buspirone levels for 24 to 72 hours, whereas St. John's wort induces CYP3A4 — lowering blood levels of oxycodone, methadone, or alprazolam while introducing serotonin toxicity risk with serotonergic opioids such as tramadol, meperidine, or fentanyl.",
          ],
        },
        {
          heading:
            "Practical safety steps before adding any sleep or calm blend",
          paragraphs: [
            "Never stop long-term benzodiazepines or prescription opioids abruptly to substitute herbal sleep remedies, as sudden withdrawal can trigger severe rebound anxiety, autonomic instability, or seizures. Review every tea, gummy, CBD oil, and sleep capsule with your prescriber or pharmacist — especially before surgery or procedures requiring anesthesia — and treat slowed breathing, blue lips, extreme unresponsiveness, or inability to stay awake as a 911 emergency.",
          ],
        },
      ],
      sources: [
        FDA_BENZO_BOXED,
        FDA_KRATOM,
        {
          label:
            "PubMed — An update on the clinical pharmacology of kratom: uses, abuse potential, and future considerations (PMID 38217374)",
          url: "https://pubmed.ncbi.nlm.nih.gov/38217374/",
        },
        NCCIH_VALERIAN,
        NCCIH_PASSIONFLOWER,
        NCCIH_KAVA,
        LIVERTOX_KRATOM,
        EMA_VALERIAN,
        EMA_PASSIFLORA,
        EMA_ESCHSCHOLZIA,
        EMA_MELISSA,
        HC_NHP,
      ],
    },
    fr: {
      title:
        "Plantes, sédatifs, benzodiazépines et opioïdes : dépression du SNC et risques respiratoires",
      metaTitle: "Plantes, benzodiazépines et opioïdes : cumul sédatif",
      metaDescription:
        "Dépression du SNC et risque respiratoire en associant valériane, kava, passiflore, kratom ou CBD aux benzodiazépines, au zolpidem ou aux opioïdes.",
      intro:
        "Les benzodiazépines (alprazolam, lorazépam, diazépam, clonazépam), les hypnotiques apparentés (zolpidem, zopiclone) et les analgésiques opioïdes ralentissent déjà le système nerveux central et la commande respiratoire. Y ajouter des plantes calmantes concentrées ou des botaniques à activité opioïde majore la somnolence, les chutes et le risque de dépression respiratoire.",
      sections: [
        {
          heading:
            "Pourquoi le cumul de dépresseurs du SNC multiplie la sédation et le risque respiratoire",
          paragraphs: [
            "Les benzodiazépines et les molécules « Z » renforcent la transmission inhibitrice GABA-A dans le cerveau, tandis que les opioïdes activent les récepteurs opioïdes mu dans les voies de la douleur et les centres respiratoires du tronc cérébral. La FDA impose des avertissements encadrés majeurs sur ces deux classes pour souligner les risques de sédation profonde, de ralentissement respiratoire, de coma et de décès en cas d'association.",
            "Superposer des extraits végétaux sédatifs — ou de l'alcool et des antihistaminiques sédatifs — augmente nettement les chutes, la baisse des réflexes au volant le lendemain, la confusion chez les personnes âgées et la dépression respiratoire cumulative.",
          ],
        },
        {
          heading:
            "Plantes calmantes : valériane, passiflore, scutellaire, pavot de Californie et mélisse",
          paragraphs: [
            "La racine de valériane (Valeriana officinalis), la passiflore (Passiflora incarnata), le pavot de Californie (Eschscholzia californica), la scutellaire (Scutellaria lateriflora) et la mélisse (Melissa officinalis) sont très utilisées par les adultes pour le sommeil ou la nervosité. Les monographies EMA HMPC déconseillent explicitement d'associer la valériane ou le pavot de Californie à des sédatifs de synthèse sans avis médical et signalent un risque d'altération de la vigilance au volant.",
            "Même si une infusion douce reste généralement moins puissante qu'une teinture ou une gélule concentrée, empiler plusieurs extraits GABAergiques avec du lorazépam, du zolpidem ou un opioïde rend la somnolence diurne imprévisible. Par ailleurs, la scutellaire a historiquement connu des cas d'adultération par la germandrée hépatotoxique.",
          ],
        },
        {
          heading:
            "Plantes à danger élevé avec sédatifs et opioïdes : kava et kratom",
          paragraphs: [
            "Le kava (Piper methysticum) exerce une sédation marquée par ses kavalactones : des observations cliniques rapportent une léthargie profonde voire un état semi-comateux lors de l'association kava + alprazolam, qui s'ajoute au risque d'hépatite toxique documenté dans NIH LiverTox.",
            "Le kratom (Mitragyna speciosa) présente un chevauchement opioïde direct. Ses alcaloïdes mitragynine et 7-hydroxymitragynine agissent comme agonistes partiels des récepteurs opioïdes mu (PMID 38217374). La FDA met en garde contre le kratom en raison des risques de dépendance, d'atteinte hépatique cholestatique (LiverTox) et de détresse respiratoire fatale rapportée surtout lors de prises conjointes avec des opioïdes ou des benzodiazépines.",
          ],
        },
        {
          heading:
            "Amplification pharmacocinétique : CBD, pamplemousse et sédatifs métabolisés par les CYP",
          paragraphs: [
            "Au-delà de la somnolence additive, plusieurs sédatifs oraux dépendent du CYP3A4 ou du CYP2C19 : alprazolam, triazolam, midazolam oral, diazépam, zolpidem et clobazam. Le cannabidiol (CBD) inhibe CYP2C19 et CYP3A4 tout en induisant sa propre somnolence, élevant fortement le métabolite actif du clobazam et accentuant la sédation avec d'autres dépresseurs du SNC.",
            "Les furanocoumarines du pamplemousse augmentent aussi l'exposition au triazolam, au midazolam oral et à la buspirone pendant 24 à 72 heures, alors que le millepertuis induit le CYP3A4 — diminuant l'effet de l'oxycodone, de la méthadone ou de l'alprazolam tout en ajoutant un risque sérotoninergique avec le tramadol ou le fentanyl.",
          ],
        },
        {
          heading:
            "Mesures concrètes de prudence avant d'ajouter un complexe sommeil ou détente",
          paragraphs: [
            "N'interrompez jamais brutalement une benzodiazépine ou un opioïde pris au long cours pour le remplacer par des plantes, car un sevrage soudain expose à une anxiété rebond sévère, une instabilité autonome ou des convulsions. Faites vérifier chaque tisane, gomme, huile de CBD ou gélule avec votre médecin ou votre pharmacien — particulièrement avant une anesthésie — et appelez immédiatement les secours (911) devant une respiration lente, des lèvres bleutées ou une somnolence impossible à réveiller.",
          ],
        },
      ],
      sources: [
        FDA_BENZO_BOXED,
        FDA_KRATOM,
        {
          label:
            "PubMed — Pharmacologie clinique du kratom : usages, potentiel d'abus et sécurité (PMID 38217374)",
          url: "https://pubmed.ncbi.nlm.nih.gov/38217374/",
        },
        NCCIH_VALERIAN,
        NCCIH_PASSIONFLOWER,
        NCCIH_KAVA,
        LIVERTOX_KRATOM,
        EMA_VALERIAN,
        EMA_PASSIFLORA,
        EMA_ESCHSCHOLZIA,
        EMA_MELISSA,
        HC_NHP_FR,
      ],
    },
    related: [
      {
        href: "/guides/herbs-for-sleep-and-anxiety",
        en: "Herbs for sleep & anxiety evidence",
        fr: "Preuves sur les plantes du sommeil",
      },
      {
        href: "/herbs/valerian",
        en: "Valerian safety profile",
        fr: "Fiche Valériane",
      },
      {
        href: "/herbs/kava",
        en: "Kava safety & liver alerts",
        fr: "Fiche Kava et alertes foie",
      },
      {
        href: "/herbs/kratom",
        en: "Kratom safety profile",
        fr: "Fiche Kratom",
      },
      {
        href: "/medications/alprazolam",
        en: "Alprazolam herb interactions",
        fr: "Interactions de l'alprazolam",
      },
    ],
  },
  {
    slug: "herbs-and-heart-rhythm-digoxin-beta-blockers",
    status: "published",
    updated: "2026-12-10",
    en: {
      title:
        "Herbs with digoxin, antiarrhythmics & beta-blockers: P-gp, potassium loss & OATP1A2 interactions",
      metaTitle: "Herbs with Digoxin, Antiarrhythmics & Beta-Blockers",
      metaDescription:
        "St. John's wort P-gp digoxin drops, licorice and senna hypokalemia arrhythmias, hawthorn overlap, and green tea OATP1A2 nadolol blockade explained.",
      intro:
        "Heart-rhythm and heart-failure prescriptions — including digoxin, amiodarone, sotalol, and beta-blockers such as nadolol or metoprolol — depend on tightly controlled serum levels and stable electrolytes. Certain everyday botanicals can deplete potassium, pump digoxin out of the intestine, block beta-blocker absorption, or trigger tachycardia.",
      sections: [
        {
          heading:
            "Digoxin & P-glycoprotein induction: why St. John's wort undermines rate control",
          paragraphs: [
            "Digoxin has a notoriously narrow therapeutic margin and relies primarily on renal excretion and the intestinal efflux pump P-glycoprotein (P-gp) rather than CYP450 enzymes. Controlled human pharmacokinetic studies demonstrate that hyperforin-containing St. John's wort strongly induces intestinal P-gp, lowering digoxin blood concentrations by roughly 25% or more depending on hyperforin content (PMID 15179409).",
            "The hazard runs in reverse as well: if a clinician raises a patient's digoxin dose while they are taking St. John's wort and the patient later discontinues the supplement, P-gp returns to baseline over one to two weeks and serum digoxin can rebound into toxic arrhythmia territory.",
          ],
        },
        {
          heading:
            "Potassium-depleting herbs (licorice, senna, aloe latex) & digoxin or QT toxicity",
          paragraphs: [
            "Digoxin acts by inhibiting myocardial Na+/K+-ATPase pumps, where potassium normally competes at the binding site. Whenever serum potassium falls (hypokalemia), cardiac tissue becomes sharply hypersensitive to digoxin — precipitating ventricular ectopy, heart block, or dangerous arrhythmias even when serum digoxin appears within the reference range.",
            "Whole black licorice (Glycyrrhiza glabra containing glycyrrhizin) induces renal potassium wasting via pseudoaldosteronism, while stimulant anthraquinone laxatives — senna leaf, aloe latex, and cascara — drive gastrointestinal potassium loss when overused. Hypokalemia from these herbs simultaneously elevates torsades de pointes risk with QT-prolonging antiarrhythmics such as sotalol or amiodarone.",
          ],
        },
        {
          heading:
            "Hawthorn, amiodarone, sotalol & stimulant botanicals in cardiac care",
          paragraphs: [
            "Hawthorn (Crataegus species) is frequently asked about for heart failure or mild cardiac symptoms. A small controlled interaction trial in healthy adults found no major pharmacokinetic shift in digoxin levels with a standardized hawthorn extract (PMID 12817526), yet clinical outcome trials such as HERB CHF produced mixed results and hawthorn exerts vasodilatory and inotropic pharmacodynamic effects — warranting cardiologist supervision rather than self-treatment.",
            "Amiodarone has an extraordinarily long elimination half-life and relies heavily on CYP3A4: grapefruit juice inhibits its metabolism and can amplify QT prolongation or systemic toxicity, whereas St. John's wort lowers its levels. Sympathomimetic herbs — bitter orange (p-synephrine), ephedra, and yohimbe — can directly provoke palpitations, hypertension, and tachyarrhythmias, opposing rate-control drugs.",
          ],
        },
        {
          heading:
            "Beta-blockers & OATP1A2 uptake blockade: the green tea–nadolol interaction",
          paragraphs: [
            "Not every beta-blocker interacts the same way. In a landmark clinical study, drinking catechin-rich green tea reduced plasma exposure of the hydrophilic beta-blocker nadolol by roughly 85% and blunted its blood-pressure-lowering effect (PMID 24553283), with follow-up studies and clinical case reports confirming inhibition of the intestinal uptake transporter OATP1A2 even after smaller exposures (PMID 37951784).",
            "By contrast, lipophilic beta-blockers cleared via CYP2D6 — such as metoprolol, propranolol, and carvedilol — can accumulate and cause excessive bradycardia or dizziness when paired with strong CYP2D6 inhibitors such as goldenseal or concentrated berberine.",
          ],
        },
        {
          heading: "Cardiology & pharmacist safety checklist",
          paragraphs: [
            "For adults (18+) prescribed digoxin, antiarrhythmics, or beta-blockers, verify whether any licorice product is true deglycyrrhizinated licorice (DGL) versus whole glycyrrhizin root, avoid chronic stimulant laxatives without electrolyte monitoring, and confirm your exact beta-blocker name before consuming concentrated green tea extracts. Report new palpitations, unexplained nausea, visual halos or yellow-green color tints, profound fatigue, slow pulse, or fainting promptly to your cardiology team.",
          ],
        },
      ],
      sources: [
        {
          label:
            "PubMed — Effect of St John's wort dose and preparations on the pharmacokinetics of digoxin (PMID 15179409)",
          url: "https://pubmed.ncbi.nlm.nih.gov/15179409/",
        },
        {
          label:
            "PubMed — The effect of green tea with exceptionally high catechin content on nadolol plasma concentration (PMID 24553283)",
          url: "https://pubmed.ncbi.nlm.nih.gov/24553283/",
        },
        {
          label:
            "PubMed — Green tea and nadolol interaction: a case report and extensive review (PMID 37951784)",
          url: "https://pubmed.ncbi.nlm.nih.gov/37951784/",
        },
        {
          label:
            "PubMed — Interaction study between digoxin and a preparation of hawthorn (Crataegus oxyacantha) (PMID 12817526)",
          url: "https://pubmed.ncbi.nlm.nih.gov/12817526/",
        },
        NCCIH_HAWTHORN,
        NCCIH_LICORICE,
        NCCIH_GREEN_TEA,
        EMA_SENNA,
        HC_NHP,
      ],
    },
    fr: {
      title:
        "Plantes, digoxine, antiarythmiques et bêtabloquants : P-gp, hypokaliémie et transporteur OATP1A2",
      metaTitle: "Plantes, digoxine, antiarythmiques et bêtabloquants",
      metaDescription:
        "Baisse de digoxine par le millepertuis, hypokaliémie réglisse/séné, aubépine, amiodarone et blocage OATP1A2 du nadolol par le thé vert.",
      intro:
        "Les médicaments du rythme cardiaque et de l'insuffisance cardiaque — digoxine, amiodarone, sotalol et bêtabloquants comme le nadolol ou le métoprolol — exigent des concentrations sanguines précises et des électrolytes stables. Plusieurs plantes courantes peuvent faire chuter le potassium, expulser la digoxine hors de l'intestin, bloquer l'absorption d'un bêtabloquant ou déclencher des palpitations.",
      sections: [
        {
          heading:
            "Digoxine et induction de la P-gp : pourquoi le millepertuis compromet le contrôle du rythme",
          paragraphs: [
            "La digoxine présente une marge thérapeutique très étroite et dépend avant tout de l'excrétion rénale et de la pompe d'efflux intestinale glycoprotéine P (P-gp) plutôt que des enzymes CYP450. Des essais pharmacocinétiques humains montrent que les extraits de millepertuis riches en hyperforine induisent fortement la P-gp intestinale et abaissent nettement la digoxinémie — souvent d'environ 25 % ou davantage selon la teneur en hyperforine (PMID 15179409).",
            "L'arrêt brutal comporte le risque inverse : si la dose de digoxine a été augmentée pendant la prise de millepertuis, interrompre la plante laisse la P-gp revenir à la normale en une à deux semaines et peut faire rebondir la digoxine vers une toxicité rythmique.",
          ],
        },
        {
          heading:
            "Plantes hypokaliémiantes (réglisse, séné, latex d'aloès) et toxicité de la digoxine ou du QT",
          paragraphs: [
            "La digoxine inhibe la pompe cardiaque Na+/K+-ATPase, sur laquelle le potassium entre directement en compétition. Lorsque la kaliémie baisse (hypokaliémie), le myocarde devient hypersensible à la digoxine, favorisant extrasystoles, blocs auriculo-ventriculaires ou arythmies graves même avec un dosage sanguin apparemment normal.",
            "La réglisse entière (Glycyrrhiza glabra riche en glycyrrhizine) provoque une fuite rénale de potassium par pseudo-hyperaldostéronisme, tandis que les laxatifs stimulants à anthraquinones — séné, latex d'aloès, cascara — entraînent des pertes digestives en cas d'usage répété. Cette hypokaliémie majore aussi le risque de torsades de pointes sous sotalol ou amiodarone.",
          ],
        },
        {
          heading:
            "Aubépine, amiodarone, sotalol et plantes stimulantes en cardiologie",
          paragraphs: [
            "L'aubépine (Crataegus) revient souvent dans les questions sur l'insuffisance cardiaque. Une petite étude chez des volontaires sains n'a pas mis en évidence de variation pharmacocinétique majeure de la digoxine avec un extrait standardisé d'aubépine (PMID 12817526), mais les essais cliniques d'efficacité comme HERB CHF demeurent mitigés et les effets vasodilatateurs ou inotropes de la plante imposent un suivi cardiologique plutôt qu'une automédication.",
            "L'amiodarone possède une demi-vie très prolongée et dépend du CYP3A4 : le pamplemousse freine sa dégradation et accentue le risque d'allongement du QT, alors que le millepertuis abaisse son exposition. Les plantes sympathomimétiques — orange amère (synéphrine), éphédra, yohimbé — peuvent provoquer tachycardie, poussée tensionnelle et arythmies.",
          ],
        },
        {
          heading:
            "Bêtabloquants et blocage OATP1A2 : l'interaction thé vert–nadolol",
          paragraphs: [
            "Tous les bêtabloquants ne réagissent pas de manière identique. Dans un essai clinique marquant, le thé vert riche en catéchines a réduit d'environ 85 % l'exposition plasmatique du nadolol et atténué son effet antihypertenseur (PMID 24553283), des travaux ultérieurs et des cas cliniques confirmant l'inhibition du transporteur d'entrée intestinal OATP1A2 (PMID 37951784).",
            "À l'opposé, les bêtabloquants lipophiles éliminés par le CYP2D6 — métoprolol, propranolol, carvédilol — peuvent s'accumuler et accentuer bradycardie ou étourdissements en présence d'inhibiteurs du CYP2D6 comme l'hydraste du Canada ou la berbérine concentrée.",
          ],
        },
        {
          heading:
            "Repères pratiques à vérifier avec votre équipe de cardiologie",
          paragraphs: [
            "Pour tout adulte (18 ans et plus) sous digoxine, antiarythmique ou bêtabloquant, distinguez toujours la réglisse déglycyrrhizinée (DGL) de la racine entière, évitez les laxatifs stimulants répétés sans contrôle du potassium et vérifiez le nom exact de votre bêtabloquant avant de consommer des extraits concentrés de thé vert. Signalez rapidement palpitations inhabituelles, nausées inexpliquées, halos visuels jaune-vert, pouls très lent ou malaise à votre médecin ou pharmacien.",
          ],
        },
      ],
      sources: [
        {
          label:
            "PubMed — Effet de la dose et des préparations de millepertuis sur la pharmacocinétique de la digoxine (PMID 15179409)",
          url: "https://pubmed.ncbi.nlm.nih.gov/15179409/",
        },
        {
          label:
            "PubMed — Effet du thé vert riche en catéchines sur la concentration plasmatique du nadolol (PMID 24553283)",
          url: "https://pubmed.ncbi.nlm.nih.gov/24553283/",
        },
        {
          label:
            "PubMed — Interaction thé vert et nadolol : cas clinique et revue approfondie (PMID 37951784)",
          url: "https://pubmed.ncbi.nlm.nih.gov/37951784/",
        },
        {
          label:
            "PubMed — Étude d'interaction entre la digoxine et une préparation d'aubépine (PMID 12817526)",
          url: "https://pubmed.ncbi.nlm.nih.gov/12817526/",
        },
        NCCIH_HAWTHORN,
        NCCIH_LICORICE,
        NCCIH_GREEN_TEA,
        EMA_SENNA,
        HC_NHP_FR,
      ],
    },
    related: [
      {
        href: "/medications/digoxin",
        en: "Digoxin herb interactions",
        fr: "Interactions de la digoxine",
      },
      {
        href: "/medications/nadolol",
        en: "Nadolol herb interactions",
        fr: "Interactions du nadolol",
      },
      {
        href: "/herbs/hawthorn",
        en: "Hawthorn safety profile",
        fr: "Fiche Aubépine",
      },
      {
        href: "/herbs/licorice-root",
        en: "Licorice Root safety profile",
        fr: "Fiche Réglisse",
      },
      {
        href: "/guides/herbs-and-blood-pressure-medications",
        en: "Herbs & blood pressure guide",
        fr: "Guide plantes et hypertension",
      },
    ],
  },
  {
    slug: "herbs-and-corticosteroids-autoimmune-medications",
    status: "published",
    updated: "2026-12-10",
    en: {
      title:
        "Herbs with corticosteroids & autoimmune medications (prednisone, methotrexate, biologics): key cautions",
      metaTitle: "Herbs with Corticosteroids & Autoimmune Medications",
      metaDescription:
        "Licorice 11β-HSD2 cortisol and potassium risks with prednisone, echinacea or astragalus autoimmune cautions, methotrexate liver load, and GI bleeding.",
      intro:
        "Adults managing rheumatoid arthritis, lupus, inflammatory bowel disease, asthma flares, or autoimmune skin conditions often take systemic corticosteroids (prednisone, methylprednisolone), conventional DMARDs (methotrexate), or targeted biologics. Several popular botanicals can potentiate steroid side effects, complicate immune modulation, add liver stress, or stack gastrointestinal bleeding risks.",
      sections: [
        {
          heading:
            "Licorice & 11β-HSD2 inhibition: compounding prednisone cortisol and potassium effects",
          paragraphs: [
            "Glycyrrhizin and its active metabolite glycyrrhetinic acid in whole licorice root (Glycyrrhiza glabra) potently inhibit the enzyme 11β-hydroxysteroid dehydrogenase type 2 (11β-HSD2). Normally, 11β-HSD2 converts active cortisol into inactive cortisone in kidney tubules; blocking it prolongs the biological activity of both endogenous cortisol and exogenous prednisolone (PMID 2253583, PMID 37005098).",
            "Pairing whole licorice teas, candies, or extracts with prednisone, methylprednisolone, or dexamethasone magnifies sodium retention, fluid edema, blood-pressure spikes, and urinary potassium loss (hypokalemia). Deglycyrrhizinated licorice (DGL) removes most glycyrrhizin, but product labels should still be verified with a pharmacist.",
          ],
        },
        {
          heading:
            "Immunostimulatory herbs in autoimmune conditions & biologic/DMARD therapy",
          paragraphs: [
            "Botanicals marketed to 'boost' immunity — notably echinacea (Echinacea purpurea), astragalus (Astragalus membranaceus), cat's claw (Uncaria tomentosa), spirulina, and ashwagandha — raise theoretical and clinical concerns in autoimmune care. Observational dermatology literature links immunostimulatory supplements such as spirulina, alfalfa, or echinacea to flares in autoimmune skin disorders such as dermatomyositis and cutaneous lupus (PMID 32553683).",
            "Consistent with this precautionary standard, EMA HMPC monographs for Echinacea purpurea explicitly advise against use in progressive systemic disorders, autoimmune diseases, and concurrent immunosuppressive therapy. In addition, St. John's wort induces CYP3A4, which can accelerate breakdown of systemic corticosteroids (methylprednisolone, dexamethasone, budesonide) and selected small-molecule immunomodulators.",
          ],
        },
        {
          heading:
            "Methotrexate, hepatic monitoring & renal clearance sensitivity",
          paragraphs: [
            "Low-dose weekly methotrexate relies on predictable renal excretion and periodic liver enzyme (ALT/AST) monitoring. Layering botanical extracts flagged in NIH LiverTox for idiosyncratic hepatotoxicity — such as concentrated green tea catechin (EGCG) capsules, high-bioavailability turmeric/piperine formulas, kava, black cohosh, or prolonged echinacea use — makes unexplained transaminase elevations far harder to interpret and may force interruption of essential disease-modifying therapy.",
            "Salicylate-containing plants such as willow bark and meadowsweet warrant extra scrutiny with methotrexate because salicylates and NSAIDs can compete for renal tubular secretion and protein binding, elevating methotrexate toxicity risk at higher exposures.",
          ],
        },
        {
          heading:
            "Gastrointestinal bleeding & glycemic overlap with chronic steroids",
          paragraphs: [
            "Systemic corticosteroids increase the risk of gastritis, peptic ulcers, and upper gastrointestinal bleeding — particularly when combined with NSAIDs or blood thinners. Stacking willow bark, meadowsweet, ginkgo biloba, concentrated garlic, or high-dose curcumin capsules onto chronic prednisone compounds mucosal and platelet-related bleeding hazards.",
            "Corticosteroids also elevate blood glucose; adding concentrated glucose-lowering herbs (such as berberine or bitter melon) without clinician oversight can create erratic glycemic swings as steroid doses taper down.",
          ],
        },
        {
          heading: "Rheumatology & pharmacist review checklist",
          paragraphs: [
            "Distinguish short topical or inhaled steroids from systemic oral corticosteroids, bring every 'immune-support', joint, or anti-inflammatory supplement label to rheumatology visits, and confirm liver-panel and potassium testing schedules before introducing any new herb. Report dark stools, persistent stomach pain, severe muscle weakness, sudden edema, or worsening autoimmune flares promptly.",
          ],
        },
      ],
      sources: [
        {
          label:
            "PubMed — Effect of glycyrrhizin on the pharmacokinetics of prednisolone (PMID 2253583)",
          url: "https://pubmed.ncbi.nlm.nih.gov/2253583/",
        },
        {
          label:
            "PubMed — Adverse effects of licorice consumed as food: An update (PMID 37005098)",
          url: "https://pubmed.ncbi.nlm.nih.gov/37005098/",
        },
        {
          label:
            "PubMed — The effects of immunostimulatory herbal supplements on autoimmune skin diseases (PMID 32553683)",
          url: "https://pubmed.ncbi.nlm.nih.gov/32553683/",
        },
        NCCIH_LICORICE,
        NCCIH_ECHINACEA,
        NCCIH_ASTRAGALUS,
        NCCIH_CATS_CLAW,
        EMA_ECHINACEA,
        HC_NHP,
      ],
    },
    fr: {
      title:
        "Plantes, corticostéroïdes et traitements auto-immuns (prednisone, méthotrexate, biologiques) : précautions",
      metaTitle: "Plantes, corticostéroïdes et traitements auto-immuns",
      metaDescription:
        "Réglisse (11β-HSD2) avec prednisone, prudence échinacée ou astragale en maladie auto-immune, méthotrexate, biologiques et saignement digestif.",
      intro:
        "Les adultes traités pour une polyarthrite rhumatoïde, un lupus, une maladie inflammatoire de l'intestin ou une poussée inflammatoire prennent souvent des corticostéroïdes systémiques (prednisone, méthylprednisolone), du méthotrexate ou des agents biologiques. Plusieurs plantes populaires peuvent amplifier les effets indésirables des corticoïdes, perturber l'équilibre immunitaire, surcharger le foie ou majorer le risque d'ulcère digestif.",
      sections: [
        {
          heading:
            "Réglisse et inhibition de la 11β-HSD2 : potentialisation de la prednisone et perte de potassium",
          paragraphs: [
            "La glycyrrhizine et l'acide glycyrrhétinique de la racine de réglisse entière (Glycyrrhiza glabra) inhibent fortement l'enzyme 11β-hydroxystéroïde déshydrogénase de type 2 (11β-HSD2). En bloquant l'inactivation rénale du cortisol en cortisone, la réglisse prolonge l'activité du cortisol endogène et de la prednisolone administrée (PMID 2253583, PMID 37005098).",
            "Associer tisanes, bonbons ou extraits de réglisse entière à la prednisone, à la méthylprednisolone ou à la dexaméthasone accentue la rétention hydrosodée, les œdèmes, l'hypertension et la fuite urinaire de potassium (hypokaliémie). La réglisse déglycyrrhizinée (DGL) élimine l'essentiel de la glycyrrhizine, mais l'étiquette doit être vérifiée avec un pharmacien.",
          ],
        },
        {
          heading:
            "Plantes immunostimulantes, maladies auto-immunes et biothérapies",
          paragraphs: [
            "Les suppléments présentés pour « stimuler l'immunité » — notamment l'échinacée (Echinacea purpurea), l'astragale (Astragalus membranaceus), la griffe de chat (Uncaria tomentosa), la spiruline et l'ashwagandha — soulèvent des précautions théoriques et cliniques dans les maladies auto-immunes. La littérature dermatologique rapporte notamment des poussées associées à la spiruline, à la luzerne ou à l'échinacée dans la dermatomyosite et le lupus cutané (PMID 32553683).",
            "Par précaution, la monographie EMA HMPC d'Echinacea purpurea déconseille explicitement son emploi en cas de maladies systémiques évolutives, de pathologies auto-immunes ou de traitement immunosuppresseur. De plus, le millepertuis induit le CYP3A4 et peut accélérer l'élimination de corticoïdes systémiques (méthylprednisolone, dexaméthasone, budésonide) et de certains immunomodulateurs oraux.",
          ],
        },
        {
          heading:
            "Méthotrexate, bilan hépatique et sensibilité de l'élimination rénale",
          paragraphs: [
            "Le méthotrexate hebdomadaire à faible dose repose sur une clairance rénale stable et un suivi régulier des transaminases (ALAT/ASAT). Ajouter des extraits associés à des signalements hépatiques dans NIH LiverTox — catéchines concentrées de thé vert (EGCG), curcumine potentialisée à la pipérine, kava, actée à grappes noires ou usage prolongé d'échinacée — complique l'interprétation d'une hausse enzymatique et peut obliger à interrompre un traitement de fond essentiel.",
            "Les plantes riches en dérivés salicylés comme l'écorce de saule blanc et la reine-des-prés méritent également une vigilance accrue sous méthotrexate, car les salicylates peuvent concurrencer son élimination rénale et sa liaison protéique à forte exposition.",
          ],
        },
        {
          heading:
            "Risque de saignement digestif et variations glycémiques sous corticoïdes",
          paragraphs: [
            "Les corticostéroïdes systémiques augmentent le risque de gastrite, d'ulcère gastroduodénal et d'hémorragie digestive haute, surtout avec les AINS ou les anticoagulants. Superposer écorce de saule, reine-des-prés, ginkgo biloba, ail concentré ou curcumine fortement dosée sur une corticothérapie chronique cumule les agressions muqueuses et antiplaquettaires.",
            "Les corticoïdes élèvent aussi la glycémie : l'ajout sans encadrement de plantes hypoglycémiantes (berbérine, melon amer) peut provoquer des écarts glycémiques imprévisibles lorsque la dose de prednisone est diminuée par paliers.",
          ],
        },
        {
          heading: "Liste de vérification pour la rhumatologie et la pharmacie",
          paragraphs: [
            "Distinguez les corticoïdes locaux ou inhalés des traitements oraux systémiques, apportez tous vos flacons de suppléments « immunité » ou « articulations » à vos rendez-vous de rhumatologie et confirmez votre calendrier de bilans hépatiques et de potassium avant tout ajout. Consultez rapidement en cas de selles noires, de douleurs gastriques persistantes, de faiblesse musculaire inhabituelle, d'œdème brutal ou de poussée inflammatoire.",
          ],
        },
      ],
      sources: [
        {
          label:
            "PubMed — Effet de la glycyrrhizine sur la pharmacocinétique de la prednisolone (PMID 2253583)",
          url: "https://pubmed.ncbi.nlm.nih.gov/2253583/",
        },
        {
          label:
            "PubMed — Effets indésirables de la réglisse alimentaire : mise à jour (PMID 37005098)",
          url: "https://pubmed.ncbi.nlm.nih.gov/37005098/",
        },
        {
          label:
            "PubMed — Effets des suppléments végétaux immunostimulants dans les maladies cutanées auto-immunes (PMID 32553683)",
          url: "https://pubmed.ncbi.nlm.nih.gov/32553683/",
        },
        NCCIH_LICORICE,
        NCCIH_ECHINACEA,
        NCCIH_ASTRAGALUS,
        NCCIH_CATS_CLAW,
        EMA_ECHINACEA,
        HC_NHP_FR,
      ],
    },
    related: [
      {
        href: "/medications/prednisone",
        en: "Prednisone herb interactions",
        fr: "Interactions de la prednisone",
      },
      {
        href: "/medications/methotrexate",
        en: "Methotrexate herb interactions",
        fr: "Interactions du méthotrexate",
      },
      {
        href: "/herbs/licorice-root",
        en: "Licorice Root safety profile",
        fr: "Fiche Réglisse",
      },
      {
        href: "/herbs/echinacea",
        en: "Echinacea safety profile",
        fr: "Fiche Échinacée",
      },
      {
        href: "/guides/herbs-and-immunosuppressants-transplant",
        en: "Herbs & immunosuppressants guide",
        fr: "Guide plantes et immunosuppresseurs",
      },
    ],
  },
];

/**
 * 3 foundational safety, pharmacology, and botanical quality guides wired into
 * the "Safety, evidence & labels" hub category.
 */
export const FOUNDATIONAL_SAFETY_GUIDES: Guide[] = [
  {
    slug: "herbal-supplement-quality-heavy-metals-adulteration",
    status: "published",
    updated: "2026-12-10",
    en: {
      title:
        "Herbal supplement quality: heavy metals, undeclared drugs, NPN vs DSHEA & third-party testing",
      metaTitle: "Herbal Quality: Heavy Metals, Adulteration & Testing",
      metaDescription:
        "Lead, arsenic, and FDA tainted supplements in Ayurvedic, turmeric, or shilajit products: Health Canada NPN vs US DSHEA and USP/NSF/ConsumerLab checks.",
      intro:
        "A herb monograph can only predict the safety of the plant written on the label — not what happens when a bottle is contaminated with lead, arsenic, or hidden prescription drugs. Understanding how contamination occurs and how Canadian, US, and independent testing systems actually work helps adults separate verifiable products from high-risk supplements.",
      sections: [
        {
          heading:
            "Why two bottles of the same plant can carry very different risks",
          paragraphs: [
            "Herbal ingredients are agricultural and mineral products subject to species substitution, variable extraction solvents, microbial spoilage, and soil bioaccumulation. Roots, resins, algae, and wild-harvested botanicals absorb elemental impurities from contaminated soil, irrigation water, or processing equipment.",
            "Without batch-level analytical testing, consumers cannot tell from packaging alone whether a capsule delivers the labeled plant species at the stated strength or introduces unmeasured contaminants.",
          ],
        },
        {
          heading:
            "Heavy metals (lead, arsenic, mercury, cadmium): Ayurvedic remedies, turmeric & shilajit",
          paragraphs: [
            "Public health investigations repeatedly document clinically serious lead, arsenic, and mercury poisoning linked to unregulated imported Ayurvedic medicines — especially Rasa Shastra mineral-herbal formulations where metals are intentionally or inadvertently incorporated (CMAJ 2023, PMID 37553150; NCCIH Ayurvedic safety guidance).",
            "Two widely purchased categories also deserve extra scrutiny. Turmeric powders in parts of South Asia have documented histories of economic adulteration with lead chromate pigment to intensify yellow color (PMID 39053552), while shilajit — a raw rock-exudate resin harvested in mountainous regions — can retain unsafe levels of lead, arsenic, or mercury unless thoroughly purified and verified by heavy-metal batch testing.",
          ],
        },
        {
          heading:
            "Undeclared pharmaceuticals: lessons from the FDA Tainted Products database",
          paragraphs: [
            "Heavy metals are only half the adulteration story. A peer-reviewed audit of the FDA Tainted Supplements database from 2007 through 2021 identified more than one thousand over-the-counter supplements secretly spiked with active prescription or banned drugs (PMID 35285963).",
            "Adulteration clusters overwhelmingly in 'fast-acting' sexual-enhancement capsules (undeclared sildenafil or tadalafil analogues — dangerous with nitrate heart drugs), weight-loss blends (banned sibutramine or laxatives), and muscle-building or joint-pain capsules (synthetic anabolic steroids, undeclared diclofenac, or hidden corticosteroids). If an 'all-natural' supplement delivers dramatic drug-like effects overnight, undeclared adulteration is a primary red flag.",
          ],
        },
        {
          heading:
            "Pre-market vs post-market regulation: Health Canada NPN vs US DSHEA",
          paragraphs: [
            "Canada and the United States regulate botanicals under fundamentally different legal models. Under Health Canada's Natural Health Products Regulations, licensed supplements undergo pre-market review for safety, quality, and authorized claims before receiving an 8-digit NPN (or DIN-HM), governed by Health Canada's Quality of Natural Health Products Guide specifying strict heavy-metal and microbial limits.",
            "Under the US Dietary Supplement Health and Education Act of 1994 (DSHEA), supplements are regulated under a food framework: manufacturers are legally responsible for safety and Good Manufacturing Practices, but products do not receive FDA pre-market approval for safety or efficacy prior to sale. Regulatory enforcement largely occurs post-market through recalls and the FDA Health Fraud Product Database.",
          ],
        },
        {
          heading:
            "Practical verification checklist: USP, NSF, ConsumerLab & NPN checks",
          paragraphs: [
            "In Canada, verify the 8-digit NPN in Health Canada's LNHPD database and check Health Canada's Recalls and Safety Alerts portal. In the United States — or for cross-border online orders — independent third-party quality programs such as USP Verified, NSF Certified (including NSF Certified for Sport), and ConsumerLab testing verify ingredient identity, potency, disintegration, and elemental impurity limits.",
            "Keep one boundary clearly in mind: a third-party quality seal or an NPN confirms purity and label accuracy rather than proving clinical efficacy for a disease. Avoid opaque 'proprietary blends' that hide exact milligram amounts, unverified imported mineral resins, and supplements promising rapid weight loss or instant pain relief.",
          ],
        },
      ],
      sources: [
        {
          label:
            "PubMed — Lead toxicity from Ayurvedic medicines (CMAJ 2023, PMID 37553150)",
          url: "https://pubmed.ncbi.nlm.nih.gov/37553150/",
        },
        {
          label:
            "PubMed — Evidence of turmeric adulteration with lead chromate across South Asia (PMID 39053552)",
          url: "https://pubmed.ncbi.nlm.nih.gov/39053552/",
        },
        {
          label:
            "PubMed — Continued Risk of Dietary Supplements Adulterated With Approved and Unapproved Drugs: FDA Tainted Supplements Database 2007–2021 (PMID 35285963)",
          url: "https://pubmed.ncbi.nlm.nih.gov/35285963/",
        },
        FDA_HEALTH_FRAUD,
        FDA_DIETARY_101,
        NCCIH_AYURVEDA,
        HC_QUALITY_GUIDE,
        HC_LNHPD,
        HC_RECALLS,
      ],
    },
    fr: {
      title:
        "Qualité des suppléments de plantes : métaux lourds, adultération, NPN vs DSHEA et contrôles indépendants",
      metaTitle: "Qualité des plantes : métaux lourds et adultération",
      metaDescription:
        "Plomb, arsenic et produits adultérés (Ayurveda, curcuma, shilajit) : NPN de Santé Canada vs DSHEA américain et vérifications USP, NSF ou ConsumerLab.",
      intro:
        "Une monographie ne renseigne que sur la plante inscrite sur l'étiquette — pas sur un flacon contaminé par du plomb, de l'arsenic ou un médicament caché. Comprendre d'où viennent ces risques et comment se comparent les cadres réglementaires canadien, américain et les certifications indépendantes aide à écarter les produits douteux.",
      sections: [
        {
          heading:
            "Pourquoi deux flacons d'une même plante ne présentent pas le même profil de sécurité",
          paragraphs: [
            "Les suppléments botaniques sont issus de matières agricoles ou minérales exposées aux erreurs d'identification botanique, aux solvants d'extraction variables, aux moisissures et à la bioaccumulation dans les sols. Racines, résines, algues et plantes récoltées à l'état sauvage peuvent capter des métaux lourds présents dans la terre, l'eau d'irrigation ou les équipements industriels.",
            "Sans analyse analytique par lot, l'emballage seul ne permet pas de savoir si une gélule contient bien l'espèce végétale annoncée au dosage déclaré, ni si elle respecte les seuils d'impuretés élémentaires.",
          ],
        },
        {
          heading:
            "Métaux lourds (plomb, arsenic, mercure, cadmium) : Ayurveda, curcuma et shilajit",
          paragraphs: [
            "Les enquêtes de santé publique documentent régulièrement des intoxications cliniques au plomb, à l'arsenic ou au mercure liées à des préparations ayurvédiques importées non homologuées — en particulier les formulations minérales Rasa Shastra contenant délibérément ou accidentellement des métaux lourds (CMAJ 2023, PMID 37553150 ; mises en garde NCCIH).",
            "Deux catégories très populaires méritent une attention particulière : des poudres de curcuma issues de filières d'Asie du Sud ont fait l'objet d'adultérations documentées au chromate de plomb pour rehausser la couleur jaune (PMID 39053552), et le shilajit — résine minérale brute récoltée en montagne — peut conserver des teneurs préoccupantes en plomb, arsenic ou mercure s'il n'est pas rigoureusement purifié et testé par lot.",
          ],
        },
        {
          heading:
            "Médicaments non déclarés : les enseignements de la base FDA sur les produits adultérés",
          paragraphs: [
            "Les métaux lourds ne représentent qu'une partie du problème. Une analyse publiée de la base de la FDA recensant les produits adultérés entre 2007 et 2021 identifie plus d'un millier de suppléments vendus librement mais falsifiés par des principes actifs pharmaceutiques non déclarés ou retirés du marché (PMID 35285963).",
            "Ces fraudes se concentrent massivement dans trois rayons : produits de « performance sexuelle » (analogues cachés du sildénafil ou du tadalafil, dangereux avec les dérivés nitrés cardiaques), formules « minceur » (sibutramine interdite, laxatifs) et produits « musculation » ou « douleurs articulaires » (stéroïdes anabolisants, diclofénac ou corticostéroïdes cachés). Un effet spectaculaire quasi immédiat pour un produit prétendument « 100 % naturel » constitue un signal d'alerte majeur.",
          ],
        },
        {
          heading:
            "Homologation préalable vs surveillance a posteriori : NPN de Santé Canada vs DSHEA américain",
          paragraphs: [
            "Le Canada et les États-Unis encadrent les suppléments selon deux logiques distinctes. Au Canada, le Règlement sur les produits de santé naturels exige une évaluation préalable à la mise en marché par Santé Canada (sécurité, qualité, allégations autorisées) menant à un numéro NPN (ou DIN-HM) à 8 chiffres, appuyé par la Ligne directrice sur la qualité des produits de santé naturels qui fixe des limites strictes de métaux lourds et de contaminants microbiens.",
            "Aux États-Unis, la loi DSHEA de 1994 rattache les compléments alimentaires au cadre des denrées alimentaires : les fabricants sont tenus de respecter les bonnes pratiques de fabrication, mais la FDA n'approuve pas la sécurité ni l'efficacité avant la mise en vente ; les interventions reposent largement sur la surveillance post-commercialisation, les rappels et la base FDA Health Fraud.",
          ],
        },
        {
          heading:
            "Réflexes de vérification : NPN, USP, NSF, ConsumerLab et signaux d'alerte",
          paragraphs: [
            "Au Canada, contrôlez le numéro NPN à 8 chiffres dans la BDPSNH de Santé Canada et consultez le portail des rappels et avis de sécurité. Aux États-Unis ou pour des achats en ligne transfrontaliers, privilégiez les programmes d'analyse indépendants reconnus (USP Verified, NSF Certified / NSF for Sport, rapports indépendants ConsumerLab) qui vérifient identité botanique, teneur réelle et absence de contaminants.",
            "Gardez toutefois un repère clair : un sceau qualité tiers ou un NPN vérifie la pureté et la conformité de l'étiquette, sans démontrer une efficacité clinique contre une maladie. Méfiez-vous des « mélanges exclusifs » masquant les milligrammes, des résines minérales sans certificat d'analyse et des promesses de perte de poids ou de soulagement instantané.",
          ],
        },
      ],
      sources: [
        {
          label:
            "PubMed — Intoxication au plomb liée aux préparations ayurvédiques (CMAJ 2023, PMID 37553150)",
          url: "https://pubmed.ncbi.nlm.nih.gov/37553150/",
        },
        {
          label:
            "PubMed — Adultération du curcuma au chromate de plomb en Asie du Sud (PMID 39053552)",
          url: "https://pubmed.ncbi.nlm.nih.gov/39053552/",
        },
        {
          label:
            "PubMed — Suppléments adultérés par des médicaments approuvés ou non approuvés : bilan FDA 2007–2021 (PMID 35285963)",
          url: "https://pubmed.ncbi.nlm.nih.gov/35285963/",
        },
        FDA_HEALTH_FRAUD,
        FDA_DIETARY_101,
        NCCIH_AYURVEDA,
        HC_QUALITY_GUIDE_FR,
        HC_LNHPD_FR,
        HC_RECALLS_FR,
      ],
    },
    related: [
      {
        href: "/guides/how-to-read-health-canada-npn",
        en: "How to read a Health Canada NPN",
        fr: "Décoder un numéro NPN Santé Canada",
      },
      {
        href: "/guides/herbal-teas-vs-standardized-extracts",
        en: "Herbal teas vs standardized extracts",
        fr: "Tisanes vs extraits standardisés",
      },
      {
        href: "/npn-checker",
        en: "Verify a Health Canada NPN",
        fr: "Vérifier un numéro NPN",
      },
      {
        href: "/herbs/turmeric",
        en: "Turmeric safety profile",
        fr: "Fiche Curcuma",
      },
      {
        href: "/herbs/ashwagandha",
        en: "Ashwagandha safety profile",
        fr: "Fiche Ashwagandha",
      },
    ],
  },
  {
    slug: "cyp450-and-p-glycoprotein-herb-interactions",
    status: "published",
    updated: "2026-12-10",
    en: {
      title:
        "CYP450, P-glycoprotein & OATP herb–drug interactions: why spacing doses by 2 hours does not fix them",
      metaTitle: "CYP450 & P-Glycoprotein Herb Interactions Explained",
      metaDescription:
        "How CYP3A4, CYP2C9, CYP2D6, P-gp, and OATP herb inhibition or induction works, St. John's wort washout lag, and why 2-hour spacing fails systemic shifts.",
      intro:
        "One of the most common misconceptions in supplement safety is that taking an herb two hours apart from a prescription pill prevents interactions. While timing separation solves physical binding in the stomach, it cannot bypass systemic cytochrome P450 (CYP) enzymes or membrane drug transporters whose activity remains altered for days or weeks.",
      sections: [
        {
          heading:
            "The gut and liver gatekeepers: CYP450 enzymes, P-gp & OATP transporters",
          paragraphs: [
            "Every oral prescription passes through enterocytes lining the small intestine and then into the liver before entering general circulation. Phase I cytochrome P450 enzymes — chiefly CYP3A4 (handling roughly half of clinically metabolized drugs), CYP2C9 (S-warfarin, phenytoin, many NSAIDs), CYP2D6 (metoprolol, codeine, tamoxifen, many antidepressants), CYP2C19 (clopidogrel, clobazam, PPIs), and CYP1A2 (caffeine, theophylline, clozapine) — chemically modify drugs for elimination, or activate prodrugs into their active forms.",
            "Working alongside CYP enzymes are membrane transporter proteins. P-glycoprotein (P-gp / ABCB1) is an efflux pump that actively ejects substrates such as digoxin, dabigatran, apixaban, rivaroxaban, and tacrolimus back into the gut lumen or bile. Organic anion-transporting polypeptides (OATP1A2, OATP1B1) act in the opposite direction as uptake carriers, pulling hydrophilic drugs like nadolol, fexofenadine, and statins into the bloodstream or liver cells.",
          ],
        },
        {
          heading:
            "Enzyme & transporter inhibition: when blood drug levels climb too high",
          paragraphs: [
            "When a botanical constituent inhibits a CYP enzyme or P-gp efflux pump, co-administered drugs break down or exit more slowly, causing systemic exposure to surge — or, for prodrugs like clopidogrel and codeine, blocking activation into the effective form. Some inhibitors act reversibly while circulating; others are mechanism-based (irreversible) inactivators that destroy the enzyme molecule until cells build replacements.",
            "Key human-verified botanical inhibitors include grapefruit furanocoumarins (irreversible intestinal CYP3A4 inactivation lasting 24 to 72 hours), goldenseal and berberine (documented clinical CYP2D6 and CYP3A4 inhibition, PMID 18214849 and PMID 32987920), cannabidiol (CYP2C19 and CYP3A4), and black pepper piperine (mechanism-based CYP3A and P-gp inhibition, PMID 31748224 — frequently added to curcumin capsules as a 'bioenhancer' that can inadvertently boost co-taken prescriptions).",
          ],
        },
        {
          heading:
            "Enzyme & transporter induction: St. John's wort and the multi-week washout lag",
          paragraphs: [
            "Induction works in the opposite direction and runs on a much slower biological clock. Hyperforin in St. John's wort activates the nuclear pregnane X receptor (PXR), instructing intestinal and hepatic cells to synthesize extra copies of CYP3A4, CYP2C9, CYP2C19, and P-gp. As clearance accelerates, vital prescriptions — oral contraceptives, transplant drugs, warfarin, DOACs, digoxin, and targeted oncology agents — drop into subtherapeutic failure.",
            "Because newly built enzyme proteins degrade slowly, maximal induction develops over roughly one to two weeks of continuous intake, and human recovery studies confirm that CYP3A activity takes approximately one to two weeks after stopping St. John's wort to return to baseline (PMID 18294328). Stopping an inducer abruptly without medical follow-up can therefore trigger delayed rebound drug toxicity.",
          ],
        },
        {
          heading:
            "Why separating pills by 2 hours works for chelation — but fails for CYP450 & P-gp",
          paragraphs: [
            "Separating a supplement and prescription by 2 to 4 hours is effective ONLY when the interaction happens physically inside the digestive tract before absorption — for example, psyllium mucilage trapping levothyroxine, or calcium/iron/magnesium mineral supplements chelating fluoroquinolone or tetracycline antibiotics in the stomach lumen.",
            "Spacing fails completely for systemic CYP450 or P-gp interactions. Taking grapefruit juice at breakfast and simvastatin at bedtime still hits inactivated intestinal CYP3A4; taking St. John's wort in the morning and apixaban or tacrolimus twelve hours later still encounters upregulated liver enzymes and gut efflux pumps throughout the entire 24-hour cycle.",
          ],
        },
        {
          heading:
            "How to read CYP interaction signals honestly with your pharmacist",
          paragraphs: [
            "Not every test-tube (in vitro) CYP inhibition signal translates into a dangerous human interaction: low-bioavailability compounds or culinary spice quantities often fail to reach inhibitory liver concentrations in clinical trials. When using HerbAlly's checker, inspect whether a cited source is a human pharmacokinetic trial, an FDA/EMA label warning, or a preclinical screening assay — and bring that distinction to your pharmacist when evaluating narrow-therapeutic-index prescriptions.",
          ],
        },
      ],
      sources: [
        FDA_CYP_TABLE,
        NCCIH_DRUG_INTERACTIONS,
        {
          label:
            "PubMed — The recovery time-course of CYP3A after induction by St John's wort administration (PMID 18294328)",
          url: "https://pubmed.ncbi.nlm.nih.gov/18294328/",
        },
        {
          label:
            "PubMed — Clinical assessment of CYP2D6-mediated herb-drug interactions in humans (goldenseal, St. John's wort, kava, echinacea; PMID 18214849)",
          url: "https://pubmed.ncbi.nlm.nih.gov/18214849/",
        },
        {
          label:
            "PubMed — Piperine Is a Mechanism-Based Inactivator of CYP3A (PMID 31748224)",
          url: "https://pubmed.ncbi.nlm.nih.gov/31748224/",
        },
        {
          label:
            "PubMed — Quasi-Irreversible Inhibition of CYP2D6 by Berberine (PMID 32987920)",
          url: "https://pubmed.ncbi.nlm.nih.gov/32987920/",
        },
        NCCIH_GOLDENSEAL,
        HC_NHP,
      ],
    },
    fr: {
      title:
        "Interactions CYP450, glycoprotéine P et OATP : pourquoi espacer les prises de 2 heures ne suffit pas",
      metaTitle: "CYP450 et glycoprotéine P : mécanismes d'interactions",
      metaDescription:
        "Comprendre CYP3A4, CYP2C9, CYP2D6, P-gp et OATP, l'inhibition (berbérine, pipérine), l'induction du millepertuis et les limites d'un espacement de 2 h.",
      intro:
        "L'une des idées reçues les plus fréquentes consiste à croire qu'espacer une plante et un médicament de deux heures élimine tout risque d'interaction. Si ce décalage règle un blocage physique dans l'estomac, il ne contourne pas les enzymes cytochromes P450 (CYP) ni les transporteurs membranaires dont l'activité reste modifiée pendant des jours, voire des semaines.",
      sections: [
        {
          heading:
            "Les filtres de l'intestin et du foie : cytochromes P450, P-gp et OATP",
          paragraphs: [
            "Chaque médicament oral traverse la paroi de l'intestin grêle puis le foie avant d'atteindre la circulation générale. Les enzymes de phase I du cytochrome P450 — surtout CYP3A4 (près de la moitié des médicaments métabolisés), CYP2C9 (S-warfarine, phénytoïne, plusieurs AINS), CYP2D6 (métoprolol, codéine, tamoxifène, antidépresseurs), CYP2C19 (clopidogrel, clobazam, IPP) et CYP1A2 (caféine, clozapine) — transforment les molécules pour les éliminer ou activent certains promédicaments.",
            "À leurs côtés agissent deux grandes familles de transporteurs. La glycoprotéine P (P-gp / ABCB1) est une pompe d'efflux qui rejette des substrats comme la digoxine, le dabigatran, l'apixaban, le rivaroxaban et le tacrolimus vers la lumière intestinale ou la bile. À l'inverse, les transporteurs d'entrée OATP (OATP1A2, OATP1B1) font passer des médicaments hydrosolubles comme le nadolol, la fexofénadine ou les statines dans le sang ou le foie.",
          ],
        },
        {
          heading:
            "Inhibition enzymatique ou de transport : quand la concentration du médicament grimpe",
          paragraphs: [
            "Lorsqu'un composé végétal inhibe un cytochrome ou la pompe P-gp, le médicament associé est éliminé plus lentement et s'accumule dans le sang — ou, dans le cas d'un promédicament comme le clopidogrel ou la codéine, ne s'active plus correctement. Certaines inhibitions sont réversibles, tandis que les inhibiteurs basés sur le mécanisme inactivent durablement l'enzyme jusqu'à la synthèse de nouvelles copies.",
            "Parmi les inhibiteurs botaniques documentés chez l'humain figurent les furanocoumarines du pamplemousse (inactivation irréversible du CYP3A4 intestinal sur 24 à 72 h), l'hydraste du Canada et la berbérine (inhibition clinique CYP2D6 et CYP3A4, PMID 18214849 et PMID 32987920), le cannabidiol (CYP2C19 et CYP3A4) et la pipérine du poivre noir (inactivation basée sur le mécanisme du CYP3A et de la P-gp, PMID 31748224 — souvent ajoutée au curcuma comme « potentialisateur » mais susceptible d'augmenter d'autres ordonnances).",
          ],
        },
        {
          heading:
            "Induction enzymatique : le millepertuis et son délai de disparition sur plusieurs semaines",
          paragraphs: [
            "L'induction produit l'effet opposé sur un calendrier beaucoup plus lent. L'hyperforine du millepertuis active le récepteur nucléaire PXR, poussant les cellules intestinales et hépatiques à fabriquer davantage d'enzymes CYP3A4, CYP2C9, CYP2C19 et de pompes P-gp. L'élimination s'accélère, entraînant la perte d'efficacité de traitements critiques (contraceptifs hormonaux, antirejets de greffe, warfarine, AOD, digoxine, anticancéreux ciblés).",
            "Parce que ces protéines nouvellement synthétisées disparaissent lentement, l'induction maximale s'installe en une à deux semaines et les études humaines de récupération montrent qu'il faut environ une à deux semaines après l'arrêt du millepertuis pour que le CYP3A revienne à son niveau de base (PMID 18294328). L'arrêt brutal sans suivi peut ainsi provoquer un rebond toxique retardé.",
          ],
        },
        {
          heading:
            "Pourquoi espacer de 2 heures fonctionne pour la chélation — mais échoue pour CYP450 et P-gp",
          paragraphs: [
            "Décaler un supplément et un médicament de 2 à 4 heures n'est efficace QUE lorsque l'interaction repose sur un contact physique direct dans le tube digestif — par exemple un mucilage comme le psyllium retenant la lévothyroxine, ou des minéraux (calcium, fer, magnésium) chélatant une fluoroquinolone ou une tétracycline dans l'estomac.",
            "L'espacement échoue totalement face aux interactions CYP450 ou P-gp. Boire du jus de pamplemousse au déjeuner et prendre la simvastatine au coucher rencontre toujours un CYP3A4 intestinal inactivé ; prendre du millepertuis le matin et de l'apixaban ou du tacrolimus douze heures plus tard se heurte à des enzymes et pompes d'efflux surexprimées sur l'ensemble du cycle de 24 heures.",
          ],
        },
        {
          heading:
            "Interpréter avec nuance les signaux CYP avec votre pharmacien",
          paragraphs: [
            "Tout signal d'inhibition observé en éprouvette (in vitro) ne se traduit pas automatiquement par une toxicité clinique chez l'humain : la biodisponibilité, la dose et la forme galénique (épice culinaire vs extrait concentré) changent profondément le risque réel. Dans le vérificateur HerbAlly, regardez si la source citée correspond à un essai pharmacocinétique humain, à une mise en garde réglementaire ou à une donnée préclinique, et discutez-en avec votre pharmacien.",
          ],
        },
      ],
      sources: [
        FDA_CYP_TABLE,
        NCCIH_DRUG_INTERACTIONS,
        {
          label:
            "PubMed — Cinétique de récupération du CYP3A après induction par le millepertuis (PMID 18294328)",
          url: "https://pubmed.ncbi.nlm.nih.gov/18294328/",
        },
        {
          label:
            "PubMed — Évaluation clinique humaine des interactions CYP2D6 (hydraste, millepertuis, kava, échinacée ; PMID 18214849)",
          url: "https://pubmed.ncbi.nlm.nih.gov/18214849/",
        },
        {
          label:
            "PubMed — La pipérine est un inactivateur basé sur le mécanisme du CYP3A (PMID 31748224)",
          url: "https://pubmed.ncbi.nlm.nih.gov/31748224/",
        },
        {
          label:
            "PubMed — Inhibition quasi irréversible du CYP2D6 par la berbérine (PMID 32987920)",
          url: "https://pubmed.ncbi.nlm.nih.gov/32987920/",
        },
        NCCIH_GOLDENSEAL,
        HC_NHP_FR,
      ],
    },
    related: [
      {
        href: "/guides/st-johns-wort-and-medications",
        en: "St. John's wort interactions guide",
        fr: "Guide interactions du millepertuis",
      },
      {
        href: "/guides/grapefruit-cyp3a4-drug-interactions",
        en: "Grapefruit & CYP3A4 guide",
        fr: "Guide pamplemousse et CYP3A4",
      },
      {
        href: "/herbs/goldenseal",
        en: "Goldenseal safety profile",
        fr: "Fiche Hydraste du Canada",
      },
      {
        href: "/herbs/berberine",
        en: "Berberine safety profile",
        fr: "Fiche Berbérine",
      },
      {
        href: "/herb-drug-interactions",
        en: "Open interaction checker",
        fr: "Ouvrir le vérificateur",
      },
    ],
  },
  {
    slug: "high-risk-and-quarantined-botanicals",
    status: "published",
    updated: "2026-12-10",
    en: {
      title:
        "High-risk and quarantined botanicals: plants restricted for kidney, liver, heart & cyanide toxicity",
      metaTitle: "High-Risk & Quarantined Botanicals: Organ Toxicity",
      metaDescription:
        "Documented organ toxicity behind aristolochia, comfrey PAs, kava, ephedra, pennyroyal, chaparral, germander, celandine, aconite, and amygdalin alerts.",
      intro:
        "Most herbal safety conversations focus on drug interactions, yet a distinct group of botanicals carries severe intrinsic organ toxicity even when taken alone. Regulatory agencies across North America and Europe have banned, restricted, or issued urgent safety warnings on these plants due to irreversible kidney failure, liver necrosis, fatal arrhythmias, or cyanide poisoning.",
      sections: [
        {
          heading:
            "Why 'natural' is not synonymous with safe — and why HerbAlly quarantines toxic species",
          paragraphs: [
            "Plants synthesize potent defensive alkaloids, glycosides, and organic acids. While many traditional herbs have wide safety margins at adult monograph intakes, several species documented in clinical toxicology cause irreversible organ injury or death at small oral doses.",
            "On HerbAlly, permanently quarantined toxic botanicals are intentionally withheld from dosing tools and AI advisories and instead display emergency Poison Control guidance alongside primary toxicological citations.",
          ],
        },
        {
          heading:
            "Aristolochia nephropathy & pyrrolizidine-alkaloid liver toxins (comfrey, borage, coltsfoot)",
          paragraphs: [
            "Species of the genus Aristolochia (and botanicals mistakenly substituted with them) contain aristolochic acids — potent nephrotoxins and DNA-damaging carcinogens responsible for rapidly progressive interstitial kidney fibrosis, end-stage renal failure, and upper urinary tract urothelial carcinoma (FDA Aristolochic Acid Advisory; PMID 25446374).",
            "Unsaturated pyrrolizidine alkaloids (PAs) found in oral comfrey (Symphytum officinale), borage (Borago officinalis), and coltsfoot (Tussilago farfara) undergo liver bioactivation into reactive pyrroles that destroy hepatic sinusoidal endothelium, causing hepatic sinusoidal obstruction syndrome (veno-occlusive disease), cirrhosis, and potential carcinogenicity (EMA HMPC PA Public Statement; PMID 38411492; NIH LiverTox Comfrey). Oral comfrey products are barred from dietary supplements in the United States and strictly restricted in Canada and Europe.",
          ],
        },
        {
          heading:
            "Hepatotoxic botanicals: kava, chaparral, germander, greater celandine & pennyroyal oil",
          paragraphs: [
            "NIH LiverTox documents repeated severe acute hepatitis and liver failure cases tied to five notorious botanicals: kava (Piper methysticum, idiosyncratic hepatocellular injury), chaparral (Larrea tridentata, nordihydroguaiaretic acid hepatotoxicity leading to acute liver failure), wall germander (Teucrium chamaedrys, withdrawn in France and Europe after severe cytolytic hepatitis outbreaks), and greater celandine (Chelidonium majus, cholestatic/hepatocellular liver injury prompting European warnings).",
            "Pennyroyal essential oil (Mentha pulegium / Hedeoma pulegioides) is uniquely dangerous: its monoterpene pulegone depletes hepatic glutathione and forms toxic metabolites capable of causing fulminant centrilobular hepatic necrosis, coagulopathy, renal failure, seizures, and death from as little as one teaspoon of concentrated oil (NIH LiverTox Pennyroyal Oil).",
          ],
        },
        {
          heading:
            "Cardiac, neurotoxic & cyanide hazards: ephedra, aconite & bitter almond / amygdalin",
          paragraphs: [
            "Ephedra (Ephedra sinica / ma huang) contains sympathomimetic ephedrine alkaloids linked to ischemic stroke, myocardial infarction, malignant arrhythmias, seizures, and sudden death; in 2004 the FDA prohibited ephedrine-alkaloid dietary supplements under DSHEA.",
            "Aconite / monkshood (Aconitum species) contains aconitine and related diterpenoid alkaloids that lock voltage-gated sodium channels open in nerves and heart muscle, producing rapid perioral numbness, refractory ventricular arrhythmias, hypotension, and death (PMID 19514874). Raw bitter almonds, apricot kernels, and 'laetrile / vitamin B17' supplements contain the cyanogenic glycoside amygdalin, which hydrolyzes in the gut to release hydrogen cyanide — causing acute metabolic acidosis, seizures, cardiovascular collapse, and fatal cyanide poisoning without proven anticancer benefit (NCI PDQ).",
          ],
        },
        {
          heading:
            "Checking unfamiliar ingredients & emergency poison-control numbers",
          paragraphs: [
            "Never ingest wild-foraged plants, unverified imported traditional remedies, concentrated essential oils, or raw fruit-pit powders marketed with unproven cancer or detox claims. Verify any Canadian supplement through Health Canada's LNHPD and Recalls databases, and review HerbAlly's public Open Data quarantine feed.",
            "If accidental or suspected ingestion of any high-risk botanical occurs, do not wait for symptoms to worsen: contact Poison Control immediately — US Poison Control 1-800-222-1222, Canada national line 1-844-764-7669, Quebec Centre antipoison du Québec 1-800-463-5060 — or call 911 for urgent symptoms such as chest pain, fainting, confusion, seizures, or difficulty breathing.",
          ],
        },
      ],
      sources: [
        NCI_ARISTOLOCHIC,
        EMA_PA_STATEMENT,
        LIVERTOX_COMFREY_NBK,
        LIVERTOX_KAVA_NBK,
        LIVERTOX_CHAPARRAL,
        LIVERTOX_GERMANDER,
        LIVERTOX_PENNYROYAL,
        LIVERTOX_CELANDINE,
        NCCIH_EPHEDRA,
        NCI_LAETRILE,
        {
          label:
            "PubMed — Aristolochic acid nephropathy: epidemiology, clinical presentation, and treatment (PMID 25446374)",
          url: "https://pubmed.ncbi.nlm.nih.gov/25446374/",
        },
        {
          label:
            "PubMed — Diagnosis, toxicological mechanism, and detoxification for hepatotoxicity induced by pyrrolizidine alkaloids (PMID 38411492)",
          url: "https://pubmed.ncbi.nlm.nih.gov/38411492/",
        },
        {
          label: "PubMed — Aconite poisoning (PMID 19514874)",
          url: "https://pubmed.ncbi.nlm.nih.gov/19514874/",
        },
        HC_RECALLS,
        QUEBEC_CAPQ,
      ],
    },
    fr: {
      title:
        "Plantes à haut risque et en quarantaine : toxicités rénale, hépatique, cardiaque et cyanurée",
      metaTitle: "Plantes à haut risque et en quarantaine : toxicité",
      metaDescription:
        "Toxicités graves documentées : aristoloche, alcaloïdes pyrrolizidiniques, kava, éphédra, pouliot, chaparral, germandrée, chélidoine, aconit et amygdaline.",
      intro:
        "La sécurité des plantes ne se résume pas aux interactions médicamenteuses : certaines espèces présentent une toxicité organique intrinsèque grave même prises seules. Les agences réglementaires nord-américaines et européennes ont interdit, restreint ou signalé d'urgence ces plantes en raison de néphropathies irréversibles, d'hépatites fulminantes, d'arythmies mortelles ou d'intoxications au cyanure.",
      sections: [
        {
          heading:
            "Pourquoi « naturel » ne signifie pas inoffensif — et rôle de la quarantaine HerbAlly",
          paragraphs: [
            "Les plantes produisent des alcaloïdes, des hétérosides et des acides organiques biologiquement puissants. Si de nombreuses plantes médicinales possèdent une marge de sécurité connue chez l'adulte, certaines espèces documentées en toxicologie clinique provoquent des lésions organiques irréversibles ou fatales dès de faibles doses orales.",
            "Sur HerbAlly, les plantes toxiques placées en quarantaine permanente sont retirées des outils posologiques et des assistants automatisés afin d'afficher prioritairement les numéros des centres antipoison et les références toxicologiques primaires.",
          ],
        },
        {
          heading:
            "Néphropathie à l'aristoloche et alcaloïdes pyrrolizidiniques (consoude, bourrache, tussilage)",
          paragraphs: [
            "Les espèces du genre Aristolochia (et les plantes substituées par erreur) renferment des acides aristolochiques — néphrotoxiques et cancérogènes génotoxiques responsables d'une fibrose interstitielle rénale rapidement évolutive vers la dialyse et de carcinomes urothéliaux des voies urinaires supérieures (alerte FDA ; PMID 25446374).",
            "Les alcaloïdes pyrrolizidiniques (AP) insaturés présents dans la consoude officinale (Symphytum officinale), la bourrache (Borago officinalis) et le tussilage (Tussilago farfara) sont activés par le foie en métabolites détruisant les sinusoïdes hépatiques, déclenchant un syndrome d'obstruction sinusoïdale (maladie veino-occlusive hépatique), une cirrhose et un risque cancérogène (déclaration EMA HMPC sur les AP ; PMID 38411492 ; NIH LiverTox). L'usage oral de la consoude est proscrit dans les suppléments aux États-Unis et strictement encadré au Canada et en Europe.",
          ],
        },
        {
          heading:
            "Plantes hépatotoxiques majeures : kava, chaparral, germandrée, grande chélidoine et huile de pouliot",
          paragraphs: [
            "La base NIH LiverTox recense des hépatites aiguës sévères et des insuffisances hépatiques liées à cinq plantes notoires : le kava (Piper methysticum), le chaparral (Larrea tridentata), la germandrée petit-chêne (Teucrium chamaedrys, retirée du marché en France et en Europe après des séries d'hépatites cytolytiques graves) et la grande chélidoine (Chelidonium majus, source d'atteintes hépatiques cholestatiques et cytolytiques ayant entraîné des avertissements européens).",
            "L'huile essentielle de menthe pouliot (Mentha pulegium) est particulièrement redoutable : sa pulégone épuise le glutathion hépatique et provoque nécrose hépatique fulminante, troubles de la coagulation, atteinte rénale, convulsions et décès à partir de quantités très faibles (NIH LiverTox).",
          ],
        },
        {
          heading:
            "Dangers cardiaques, neurotoxiques et cyanurés : éphédra, aconit et amande amère / amygdaline",
          paragraphs: [
            "L'éphédra (Ephedra sinica / ma huang) contient des alcaloïdes d'éphédrine sympathomimétiques associés à des AVC, infarctus, arythmies malignes, convulsions et morts subites ; la FDA a interdit les suppléments contenant des alcaloïdes d'éphédrine en 2004.",
            "L'aconit napel (Aconitum) renferme de l'aconitine, toxine maintenant ouverts les canaux sodiques cardiaques et nerveux, entraînant engourdissement péribuccal rapide, arythmies ventriculaires réfractaires, collapsus et décès (PMID 19514874). Les amandes amères crues, noyaux d'abricot amers et préparations d'amygdaline (« laetrile / vitamine B17 ») libèrent de l'acide cyanhydrique dans l'intestin, exposant à une intoxication aiguë au cyanure sans preuve d'efficacité anticancéreuse (NCI PDQ).",
          ],
        },
        {
          heading: "Réflexes de vérification et numéros d'urgence antipoison",
          paragraphs: [
            "N'ingérez jamais de plantes cueillies sans identification botanique experte, de mélanges importés non homologués, d'huiles essentielles concentrées ou de poudres de noyaux vendues avec des allégations non démontrées. Vérifiez les rappels sur le portail de Santé Canada et consultez la liste ouverte de quarantaine d'HerbAlly.",
            "En cas d'ingestion accidentelle ou suspectée d'une plante à haut risque, n'attendez pas l'aggravation des symptômes : contactez immédiatement le Centre antipoison du Québec (1 800 463-5060), la ligne canadienne (1 844 764-7669) ou Poison Control aux États-Unis (1 800 222-1222), et composez le 911 devant toute urgence (douleur thoracique, malaise, confusion, convulsions ou difficulté respiratoire).",
          ],
        },
      ],
      sources: [
        NCI_ARISTOLOCHIC,
        EMA_PA_STATEMENT,
        LIVERTOX_COMFREY_NBK,
        LIVERTOX_KAVA_NBK,
        LIVERTOX_CHAPARRAL,
        LIVERTOX_GERMANDER,
        LIVERTOX_PENNYROYAL,
        LIVERTOX_CELANDINE,
        NCCIH_EPHEDRA,
        NCI_LAETRILE,
        {
          label:
            "PubMed — Néphropathie aux acides aristolochiques : épidémiologie et tableau clinique (PMID 25446374)",
          url: "https://pubmed.ncbi.nlm.nih.gov/25446374/",
        },
        {
          label:
            "PubMed — Mécanismes toxicologiques et diagnostic de l'hépatotoxicité des alcaloïdes pyrrolizidiniques (PMID 38411492)",
          url: "https://pubmed.ncbi.nlm.nih.gov/38411492/",
        },
        {
          label: "PubMed — Intoxication par l'aconit (PMID 19514874)",
          url: "https://pubmed.ncbi.nlm.nih.gov/19514874/",
        },
        HC_RECALLS_FR,
        QUEBEC_CAPQ,
      ],
    },
    related: [
      {
        href: "/guides/liver-safety-and-herbal-supplements",
        en: "Liver safety & NIH LiverTox grades",
        fr: "Guide sécurité hépatique (NIH LiverTox)",
      },
      {
        href: "/guides/herbs-and-kidney-safety",
        en: "Herbs & kidney safety guide",
        fr: "Guide plantes et santé rénale",
      },
      {
        href: "/herbs/comfrey",
        en: "Comfrey safety warnings",
        fr: "Fiche Consoude et alertes",
      },
      {
        href: "/herbs/ephedra-sinica",
        en: "Ephedra safety warnings",
        fr: "Fiche Éphédra et alertes",
      },
      {
        href: "/open-data",
        en: "Open Data & quarantine feed",
        fr: "Données ouvertes et quarantaine",
      },
    ],
  },
];

export const ADVANCED_SAFETY_GUIDES: Guide[] = [
  ...ADVANCED_DRUG_CLASS_GUIDES,
  ...FOUNDATIONAL_SAFETY_GUIDES,
];
