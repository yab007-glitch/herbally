import type { Guide } from "./types";
import {
  EMA_HERBAL,
  FDA_ARISTOLOCHIC,
  FDA_SUPPLEMENTS,
  HC_LNHPD,
  HC_NHP,
  LIVERTOX_ASHWAGANDHA,
  LIVERTOX_GREEN_TEA,
  LIVERTOX_HOME,
  LIVERTOX_TURMERIC,
  MSKCC_ABOUT_HERBS,
  NCCIH_ASHWAGANDHA,
  NCCIH_FENUGREEK,
  NCCIH_GLANCE,
  NCCIH_GREEN_TEA,
  NCCIH_RED_YEAST_RICE,
  NCCIH_SJW,
  NCCIH_TURMERIC,
  NCCIH_WISE,
  NCI_CANCER_CAM,
  NIH_LACTMED,
  PUBMED,
} from "./shared-sources";

/**
 * 10 source-verified bilingual educational guides targeting high-intent
 * drug-class, botanical monograph, lactation, and extract-form queries.
 */
export const HERB_SAFETY_GUIDES: Guide[] = [
  {
    slug: "herbs-and-statins-cholesterol-medications",
    status: "published",
    updated: "2026-12-05",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-05",
    en: {
      title:
        "Herbs and statin medications: hidden redundancies, CYP3A4 shifts & liver risk",
      metaTitle: "Herbs & Statins: Red Yeast Rice, St. John's Wort & Safety",
      metaDescription:
        "Why red yeast rice duplicates lovastatin, St. John's wort lowers atorvastatin or simvastatin levels, and concentrated extracts can compound liver stress.",
      intro:
        "People prescribed atorvastatin, rosuvastatin, simvastatin, or pravastatin frequently search for natural cholesterol support without realizing that some botanicals chemically mirror prescription statins while others accelerate statin breakdown or add hepatic risk.",
      sections: [
        {
          heading:
            "Red yeast rice: chemically identical to lovastatin without dose uniformity",
          paragraphs: [
            "Fermented red yeast rice contains monacolin K, the exact active molecule sold as the prescription drug lovastatin. Combining red yeast rice with a prescribed statin stacks two HMG-CoA reductase inhibitors, elevating the risk of muscle pain, elevated creatine kinase, and rhabdomyolysis.",
            "Regulatory agencies (FDA, Health Canada, EFSA) warn that monacolin K content varies sharply across commercial supplements, and improperly fermented batches can carry nephrotoxic citrinin.",
          ],
        },
        {
          heading: "Enzyme induction vs inhibition with statins",
          paragraphs: [
            "Lipophilic statins such as simvastatin, lovastatin, and atorvastatin rely heavily on intestinal and hepatic CYP3A4 metabolism. Strong CYP3A4 inducers like St. John's wort (Hypericum perforatum) can substantially drop systemic statin exposure and weaken LDL lowering.",
            "Conversely, berberine inhibits CYP3A4 and P-glycoprotein in experimental models and lowers lipids through distinct pathways (LDLR stabilization), meaning prescribers should review concurrent use for additive pharmacodynamic or pharmacokinetic changes.",
          ],
        },
        {
          heading: "Protecting liver enzymes when stacking lipid products",
          paragraphs: [
            "Statin therapy already involves periodic clinician monitoring for transaminase elevations in select patients. Adding concentrated green tea catechin (EGCG) capsules, high-dose turmeric/piperine formulas, or black cohosh introduces separate NIH LiverTox hepatotoxicity variables.",
          ],
        },
        {
          heading: "Checklist for your pharmacist or cardiologist",
          paragraphs: [
            "Keep an exact list of your specific statin molecule (rosuvastatin and pravastatin use different clearance pathways than atorvastatin or simvastatin), note every lipid or liver supplement on your shelf, and run every combination before changing therapy.",
          ],
        },
      ],
      sources: [NCCIH_RED_YEAST_RICE, NCCIH_SJW, LIVERTOX_HOME, HC_NHP, PUBMED],
    },
    fr: {
      title:
        "Plantes et statines : doublons cachés, CYP3A4 et précautions hépatiques",
      metaTitle: "Plantes et statines : levure de riz rouge et millepertuis",
      metaDescription:
        "Pourquoi la levure de riz rouge reproduit la lovastatine, comment le millepertuis réduit certaines statines et pourquoi ménager le foie.",
      intro:
        "De nombreuses personnes sous atorvastatine, rosuvastatine, simvastatine ou pravastatine explorent des produits naturels sans savoir que certains extraits dupliquent chimiquement les statines ou modifient leur élimination.",
      sections: [
        {
          heading:
            "Levure de riz rouge : une molécule identique à la lovastatine",
          paragraphs: [
            "La levure de riz rouge contient de la monacoline K, chimiquement identique à la lovastatine d'ordonnance. L'associer à une statine prescrite expose à un cumul thérapeutique augmentant le risque de myalgies et de rhabdomyolyse.",
            "Les autorités réglementaires soulignent aussi l'inégalité des teneurs en monacoline K d'un lot à l'autre et la présence possible de citrinine lors d'une fermentation mal contrôlée.",
          ],
        },
        {
          heading: "Enzymes CYP3A4 et transporteurs : baisse ou hausse d'effet",
          paragraphs: [
            "L'atorvastatine, la simvastatine et la lovastatine dépendent largement du CYP3A4. Le millepertuis induit le CYP3A4 et peut abaisser l'efficacité hypocholestérolémiante de ces molécules.",
            "À l'inverse, la berbérine agit par d'autres cibles lipidiques et inhibe certains transporteurs et isoenzymes CYP, justifiant un suivi médical lorsque plusieurs produits ciblant le cholestérol sont pris ensemble.",
          ],
        },
        {
          heading: "Ménager le bilan hépatique",
          paragraphs: [
            "Évitez d'additionner sans supervision des extraits concentrés associés à des signalements NIH LiverTox (catéchines de thé vert concentrées, curcumine avec pipérine à forte dose) avec une thérapie par statines.",
          ],
        },
        {
          heading: "Points à confirmer en pharmacie",
          paragraphs: [
            "Identifiez le nom exact de votre statine (rosuvastatine et pravastatine n'empruntent pas les mêmes voies CYP que la simvastatine) et vérifiez chaque supplément avant de l'ajouter.",
          ],
        },
      ],
      sources: [NCCIH_RED_YEAST_RICE, NCCIH_SJW, LIVERTOX_HOME, HC_NHP, PUBMED],
    },
    related: [
      {
        href: "/herbs/red-yeast-rice",
        en: "Red Yeast Rice monograph",
        fr: "Fiche Levure de riz rouge",
      },
      {
        href: "/herbs/berberine",
        en: "Berberine profile",
        fr: "Fiche Berbérine",
      },
      {
        href: "/herbs/garlic",
        en: "Garlic profile",
        fr: "Fiche Ail",
      },
      {
        href: "/compare/berberine/vs/turmeric",
        en: "Compare Berberine vs Turmeric",
        fr: "Comparer Berbérine et Curcuma",
      },
      {
        href: "/herb-drug-interactions",
        en: "Open interaction checker",
        fr: "Ouvrir le vérificateur",
      },
    ],
  },
  {
    slug: "herbs-and-birth-control-contraceptives",
    status: "published",
    updated: "2026-12-05",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-05",
    en: {
      title:
        "Herbs and hormonal birth control: enzyme failure, absorption spacing & signaling",
      metaTitle: "Herbs & Birth Control: St. John's Wort & Contraceptives",
      metaDescription:
        "How St. John's wort reduces contraceptive hormones via CYP3A4, why bulk fiber needs spacing, and where Vitex or hormonal herbs require clinical caution.",
      intro:
        "Hormonal contraception relies on predictable circulating levels of estrogen and progestin. Several widely sold botanicals — led by St. John's wort — accelerate hormone clearance or alter gut absorption, creating documented risk of breakthrough bleeding and unintended pregnancy.",
      sections: [
        {
          heading: "St. John's wort and contraceptive failure (CYP3A4 / P-gp)",
          paragraphs: [
            "Hyperforin-containing St. John's wort extracts strongly induce CYP3A4 and P-glycoprotein in the liver and intestinal wall. Health Canada, EMA, and FDA labeling explicitly caution that oral, patch, ring, and subdermal implant contraceptives may become less effective alongside St. John's wort.",
            "Breakthrough spotting is an early clinical clue of lowered steroid levels, though reduced contraceptive efficacy can still occur without visible spotting.",
          ],
        },
        {
          heading: "Bulk fibers & laxatives that alter pill absorption",
          paragraphs: [
            "Mucilage-rich fibers (psyllium husk, ground flaxseed) and stimulant laxatives (senna) do not alter liver enzymes, but they can bind lipophilic tablets or shorten gastrointestinal transit time when taken in the same window as a daily contraceptive pill.",
            "Pharmacists routinely advise separating daily oral tablets from concentrated bulk fiber or mineral supplements by at least two hours.",
          ],
        },
        {
          heading:
            "Endocrine-signaling herbs (Vitex, Black Cohosh, Red Clover)",
          paragraphs: [
            "Chasteberry (Vitex agnus-castus) interacts with dopaminergic and prolactin pathways and carries endocrine-modulation precautions during hormonal therapy or oral contraceptive use in EMA HMPC monographs.",
            "Always confirm with a prescriber before pairing phytoestrogenic or pituitary-acting extracts with hormonal pills, IUDs, or fertility treatments.",
          ],
        },
        {
          heading: "Verify your full routine privately",
          paragraphs: [
            "Even products marketed for mood, skin, or PMS may contain hidden Hypericum or hormone-modulating extracts. Check single ingredients and NPN labels before starting.",
          ],
        },
      ],
      sources: [NCCIH_SJW, EMA_HERBAL, HC_NHP, PUBMED],
    },
    fr: {
      title:
        "Plantes et contraception hormonale : perte d’efficacité et précautions",
      metaTitle: "Plantes et contraception : millepertuis et interactions",
      metaDescription:
        "Comment le millepertuis accélère l'élimination des contraceptifs (CYP3A4), pourquoi espacer les fibres et quelles plantes agissent sur l'axe hormonal.",
      intro:
        "Les contraceptifs hormonaux reposent sur des concentrations sanguines stables d'estrogènes et de progestatifs. Certaines plantes — au premier rang le millepertuis — accélèrent leur métabolisme ou perturbent leur absorption.",
      sections: [
        {
          heading: "Millepertuis : risque documenté d'échec contraceptif",
          paragraphs: [
            "L'hyperforine du millepertuis active fortement le CYP3A4 et la glycoprotéine P. Santé Canada, l'EMA et la FDA avertissent que pilules, timbres, anneaux et implants contraceptifs peuvent perdre leur efficacité en sa présence.",
            "Des saignements intermenstruels peuvent signaler une chute hormonale, mais une diminution d'efficacité reste possible même sans saignement apparent.",
          ],
        },
        {
          heading: "Fibres mucilagineuses et transit digestif",
          paragraphs: [
            "Le psyllium, la graine de lin ou les laxatifs stimulants comme le séné n'induisent pas les enzymes hépatiques, mais peuvent réduire l'absorption intestinale d'un comprimé pris au même moment.",
          ],
        },
        {
          heading: "Plantes à action endocrine (gattilier, actée à grappes)",
          paragraphs: [
            "Le gattilier (Vitex agnus-castus) agit sur les voies dopaminergiques et la prolactine ; les monographies européennes déconseillent l'association non encadrée avec les traitements hormonaux.",
          ],
        },
        {
          heading: "Vérifier les formules complexes",
          paragraphs: [
            "Les mélanges pour l'humeur, l'acné ou le syndrome prémenstruel associent parfois plusieurs extraits. Vérifiez chaque ingrédient actif auprès de votre pharmacien.",
          ],
        },
      ],
      sources: [NCCIH_SJW, EMA_HERBAL, HC_NHP, PUBMED],
    },
    related: [
      {
        href: "/herbs/st-johns-wort",
        en: "St. John's Wort monograph",
        fr: "Fiche Millepertuis",
      },
      {
        href: "/herbs/vitex",
        en: "Vitex (Chasteberry) profile",
        fr: "Fiche Gattilier",
      },
      {
        href: "/herbs/psyllium",
        en: "Psyllium profile",
        fr: "Fiche Psyllium",
      },
      {
        href: "/guides/st-johns-wort-and-medications",
        en: "Deep dive: St. John's wort mechanisms",
        fr: "Guide : mécanismes du millepertuis",
      },
      {
        href: "/npn-checker",
        en: "Decode Health Canada NPN",
        fr: "Décoder un NPN Santé Canada",
      },
    ],
  },
  {
    slug: "herbs-and-immunosuppressants-transplant",
    status: "published",
    updated: "2026-12-05",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-05",
    en: {
      title:
        "Herbs and immunosuppressants: transplant rejection risk and narrow drug windows",
      metaTitle: "Herbs & Immunosuppressants: Cyclosporine, Tacrolimus Risks",
      metaDescription:
        "Why transplant recipients avoid St. John's wort, berberine, and immune-stimulating herbs alongside tacrolimus, cyclosporine, sirolimus, or prednisone.",
      intro:
        "Calcineurin inhibitors (tacrolimus, cyclosporine) and mTOR inhibitors (sirolimus) have razor-thin therapeutic windows: slightly too low risks organ transplant rejection, while slightly too high causes nephrotoxicity and neurotoxicity.",
      sections: [
        {
          heading:
            "Contraindicated: St. John's wort and acute graft rejection reports",
          paragraphs: [
            "St. John's wort dramatically lowers blood concentrations of cyclosporine, tacrolimus, and everolimus by inducing CYP3A4 and intestinal P-gp. Published clinical cases document acute rejection of heart, kidney, and liver transplants after starting over-the-counter St. John's wort.",
          ],
        },
        {
          heading: "Herbs that spike tacrolimus or cyclosporine blood levels",
          paragraphs: [
            "Berberine inhibits CYP3A4 and P-gp; controlled clinical trials in kidney transplant patients showed berberine markedly raised cyclosporine trough concentrations, creating risk of renal toxicity unless monitored with therapeutic drug level assays.",
            "Schisandra extracts and concentrated chamomile or goldenseal preparations also inhibit CYP3A enzymes in pharmacokinetic studies.",
          ],
        },
        {
          heading: "Immune-modulating botanicals and autoimmune therapy",
          paragraphs: [
            "Reference monographs (EMA HMPC, Health Canada, NCCIH) routinely list progressive systemic immune conditions and immunosuppressive therapy as cautions or contraindications for immunostimulant preparations such as Echinacea, Astragalus, and Cat's Claw (Uncaria tomentosa).",
          ],
        },
        {
          heading: "Transplant team verification rule",
          paragraphs: [
            "Transplant pharmacists ask patients never to start, stop, or switch teas, probiotics, or herbal capsules without explicit clearance from their transplant clinic and scheduled trough lab monitoring.",
          ],
        },
      ],
      sources: [NCCIH_SJW, EMA_HERBAL, HC_NHP, PUBMED],
    },
    fr: {
      title:
        "Plantes et immunosuppresseurs : risques pour les greffes et marges thérapeutiques",
      metaTitle: "Plantes et immunosuppresseurs : tacrolimus et cyclosporine",
      metaDescription:
        "Pourquoi les personnes greffées ou sous tacrolimus/cyclosporine évitent le millepertuis, la berbérine et les plantes immunostimulantes.",
      intro:
        "Les inhibiteurs de la calcineurine (tacrolimus, cyclosporine) et le sirolimus possèdent une marge thérapeutique très étroite : une baisse favorise le rejet de greffe, une hausse expose à une toxicité rénale sévère.",
      sections: [
        {
          heading:
            "Contre-indication majeure : millepertuis et rejet aigu de greffe",
          paragraphs: [
            "En induisant le CYP3A4 et la P-gp, le millepertuis effondre les taux sanguins de cyclosporine et de tacrolimus. La littérature médicale rapporte des cas documentés de rejet aigu de greffe rénale, cardiaque ou hépatique.",
          ],
        },
        {
          heading:
            "Plantes qui augmentent les concentrations d'immunosuppresseurs",
          paragraphs: [
            "Des essais cliniques montrent que la berbérine inhibe le CYP3A4 et augmente significativement les taux sanguins de cyclosporine, nécessitant un contrôle biologique strict pour prévenir une néphrotoxicité.",
          ],
        },
        {
          heading: "Extraits immunostimulants et thérapies immunosuppressives",
          paragraphs: [
            "Les monographies Santé Canada et EMA HMPC classent l'échinacée, l'astragale et la griffe de chat parmi les plantes nécessitant prudence ou abstention en cas de traitement immunosuppresseur ou de maladie auto-immune évolutive.",
          ],
        },
        {
          heading: "Règle absolue en suivi de transplantation",
          paragraphs: [
            "Tout changement de tisane ou de complément doit être validé par le pharmacien de l'équipe de transplantation afin d'adapter les dosages sanguins.",
          ],
        },
      ],
      sources: [NCCIH_SJW, EMA_HERBAL, HC_NHP, PUBMED],
    },
    related: [
      {
        href: "/herbs/berberine",
        en: "Berberine profile",
        fr: "Fiche Berbérine",
      },
      {
        href: "/herbs/echinacea",
        en: "Echinacea profile",
        fr: "Fiche Échinacée",
      },
      {
        href: "/herbs/astragalus",
        en: "Astragalus profile",
        fr: "Fiche Astragale",
      },
      {
        href: "/medications",
        en: "Browse medications A–Z",
        fr: "Répertoire des médicaments",
      },
    ],
  },
  {
    slug: "herbs-and-kidney-safety",
    status: "published",
    updated: "2026-12-05",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-05",
    en: {
      title:
        "Herbs and kidney safety: aristolochic toxins, licorice, oxalates & chronic kidney disease",
      metaTitle: "Herbs & Kidney Safety: Nephrotoxic Plants, CKD & Potassium",
      metaDescription:
        "Which botanicals damage kidneys (Aristolochia), how licorice drives hypokalemia, and why CKD patients guard electrolyte and oxalate loads.",
      intro:
        "Because impaired kidneys cannot clear minerals, organic acids, and metabolites at normal rates, herbal supplements safe for healthy adults can trigger electrolyte disturbances, stones, or irreversible renal fibrosis in chronic kidney disease (CKD).",
      sections: [
        {
          heading: "Bans and permanent quarantine: Aristolochia species",
          paragraphs: [
            "Plants in the Aristolochia genus (birthwort, Mu Tong, Guang Fang Ji) contain aristolochic acids — potent nephrotoxins linked to rapidly progressive interstitial nephritis and urothelial carcinoma. Regulatory bodies worldwide prohibit aristolochic acid products; HerbAlly places all Aristolochia entries in permanent toxic quarantine.",
          ],
        },
        {
          heading: "Licorice root, potassium loss, and fluid retention",
          paragraphs: [
            "Un-deglycyrrhizinated licorice root (Glycyrrhiza glabra) blocks the kidney enzyme 11-beta-hydroxysteroid dehydrogenase type 2, mimicking aldosterone excess: sodium retention, rising blood pressure, edema, and potassium wasting (pseudohyperaldosteronism).",
            "Combined with loop or thiazide diuretics, systemic licorice heightens the danger of dangerous hypokalemia and cardiac arrhythmias.",
          ],
        },
        {
          heading: "Oxalate stones and high-potassium botanical concentrates",
          paragraphs: [
            "Concentrated cranberry tablets, high-dose turmeric, and rhubarb root increase urinary oxalate excretion in susceptible individuals, raising calcium oxalate stone risk. Meanwhile, potassium-dense leaf teas (nettle, dandelion leaf) require review in Stage 3–5 CKD or alongside ACE inhibitors, ARBs, and spironolactone.",
          ],
        },
        {
          heading: "Safer kidney check steps",
          paragraphs: [
            "Avoid unverified multi-herb weight-loss or detox blends, check NPN product labels carefully in Canada, and confirm electrolyte compatibility with your nephrologist or renal pharmacist.",
          ],
        },
      ],
      sources: [FDA_ARISTOLOCHIC, HC_NHP, NCCIH_WISE, PUBMED],
    },
    fr: {
      title:
        "Plantes et santé rénale : plantes néphrotoxiques, réglisse, oxalates et IRC",
      metaTitle: "Plantes et reins : plantes toxiques, réglisse et oxalates",
      metaDescription:
        "Quelles plantes menacent les reins (Aristolochia), pourquoi la réglisse perturbe le potassium et quelles précautions prendre en insuffisance rénale.",
      intro:
        "Lorsque la fonction rénale diminue, l'élimination des métabolites, du potassium et des oxalates ralentit. Des extraits anodins chez un adulte sain peuvent alors déclencher hypertension, calculs ou déséquilibres ioniques sévères.",
      sections: [
        {
          heading:
            "Plantes interdites : espèces contenant de l'acide aristolochique",
          paragraphs: [
            "Les espèces du genre Aristolochia provoquent une néphrite interstitielle fibrosante irréversible et des cancers urothéliaux. Elles sont interdites au Canada et aux États-Unis et maintenues en quarantaine toxique permanente sur HerbAlly.",
          ],
        },
        {
          heading: "Racine de réglisse, potassium et rétention hydrosodée",
          paragraphs: [
            "La glycyrrhizine de la réglisse inhibe l'enzyme rénale 11-bêta-HSD2, provoquant un pseudo-hyperaldostéronisme : rétention de sodium, hausse tensionnelle, œdèmes et fuite dangereuse de potassium (surtout sous diurétiques).",
          ],
        },
        {
          heading: "Oxalates et charge potassique en maladie rénale chronique",
          paragraphs: [
            "Les comprimés concentrés de canneberge ou de fortes doses d'extraits riches en oxalates peuvent favoriser les calculs calciques. Les tisanes d'ortie ou de feuille de pissenlit nécessitent un avis médical si votre potassium ou votre débit de filtration glomérulaire est suivi.",
          ],
        },
        {
          heading: "Vérifier avant d'utiliser en IRC",
          paragraphs: [
            "Évitez les mélanges amaigrissants ou détox non vérifiés et validez chaque ingrédient avec votre néphrologue ou pharmacien.",
          ],
        },
      ],
      sources: [FDA_ARISTOLOCHIC, HC_NHP, NCCIH_WISE, PUBMED],
    },
    related: [
      {
        href: "/herbs/licorice-root",
        en: "Licorice Root profile",
        fr: "Fiche Réglisse",
      },
      {
        href: "/herbs/cranberry",
        en: "Cranberry profile",
        fr: "Fiche Canneberge",
      },
      {
        href: "/herbs/nettle",
        en: "Stinging Nettle profile",
        fr: "Fiche Ortie",
      },
      {
        href: "/guides/herbs-and-blood-pressure-medications",
        en: "Herbs & blood pressure drugs",
        fr: "Plantes et antihypertenseurs",
      },
    ],
  },
  {
    slug: "herbs-and-chemotherapy-cancer-treatments",
    status: "published",
    updated: "2026-12-05",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-05",
    en: {
      title:
        "Herbs during chemotherapy and targeted cancer therapy: what oncology teams check",
      metaTitle: "Herbs & Chemotherapy: Oncology Interaction & Safety Guide",
      metaDescription:
        "How St. John's wort lowers irinotecan and imatinib, why green tea EGCG blocks bortezomib, and how NCI/MSKCC screen oncology supplements.",
      intro:
        "Oncology regimens — spanning cytotoxic chemotherapy, oral kinase inhibitors, endocrine therapy, and immunotherapy — leave zero margin for unintended drug-level drops or bleeding complications from over-the-counter supplements.",
      sections: [
        {
          heading: "Lowered anti-cancer drug levels via CYP3A4 induction",
          paragraphs: [
            "Clinical pharmacology studies documented in NCI and Memorial Sloan Kettering (MSKCC) monographs show St. John's wort significantly lowers active metabolites of irinotecan (SN-38), accelerates imatinib clearance, and may impair hormonal blockade in tamoxifen metabolism.",
          ],
        },
        {
          heading:
            "Direct chemical inactivation: Green tea polyphenols and bortezomib",
          paragraphs: [
            "Preclinical and pharmacological studies reported by MSKCC demonstrated that epigallocatechin gallate (EGCG) and related polyphenols in green tea extracts bind directly to boronic acid proteasome inhibitors (notably bortezomib), blocking antitumor activity.",
          ],
        },
        {
          heading:
            "Antioxidant interference & chemotherapy-induced thrombocytopenia",
          paragraphs: [
            "High-dose concentrated antioxidant extracts during radiation or alkylating-agent cycles remain controversial due to theoretical protection of tumor cells from oxidative cytotoxicity.",
            "Separately, anticoagulant/antiplatelet herbs (high-dose garlic extracts, ginkgo, turmeric concentrates, ginseng) elevate bleeding risks when chemotherapy lowers platelet counts.",
          ],
        },
        {
          heading: "Prepare your oncology pharmacy review",
          paragraphs: [
            "Bring every tea, capsule, mushroom powder, and tincture to your oncology pharmacist — including culinary powders taken in therapeutic spoonfuls — before cycle 1 and before surgical staging.",
          ],
        },
      ],
      sources: [NCI_CANCER_CAM, MSKCC_ABOUT_HERBS, NCCIH_SJW, PUBMED],
    },
    fr: {
      title:
        "Plantes et chimiothérapie ou thérapies ciblées : les points de contrôle en oncologie",
      metaTitle: "Plantes et chimiothérapie : interactions et sécurité",
      metaDescription:
        "Pourquoi le millepertuis diminue l'irinotécan ou l'imatinib, pourquoi le thé vert EGCG neutralise le bortézomib et comment préparer l'avis oncologique.",
      intro:
        "Les protocoles de chimiothérapie, d'inhibiteurs de tyrosine kinase et d'hormonothérapie ne tolèrent aucune baisse imprévue d'exposition médicamenteuse ni majoration du risque hémorragique lors d'une thrombopénie.",
      sections: [
        {
          heading: "Baisse d'efficacité anticancéreuse par induction CYP3A4",
          paragraphs: [
            "Selon le NCI et le MSKCC, le millepertuis réduit nettement les taux actifs d'irinotécan (SN-38), accélère la clairance de l'imatinib et perturbe d'autres thérapies orales dépendantes du CYP3A4 ou de la P-gp.",
          ],
        },
        {
          heading:
            "Neutralisation chimique directe : EGCG du thé vert et bortézomib",
          paragraphs: [
            "Les polyphénols de type EGCG présents dans les extraits concentrés de thé vert forment un complexe chimique avec le groupe boronate du bortézomib et neutralisent son activité sur le protéasome.",
          ],
        },
        {
          heading: "Antioxydants concentrés et risque hémorragique",
          paragraphs: [
            "Pendant la radiothérapie ou certaines chimiothérapies cytotoxiques, les mégadoses d'antioxydants et les plantes antiplaquettaires (ginkgo, ail concentré, curcumine à forte dose) demandent un feu vert explicite de l'équipe d'oncologie.",
          ],
        },
        {
          heading: "Transparence complète avec la pharmacie d'oncologie",
          paragraphs: [
            "Signalez chaque tisane, champignon médicinal ou extrait avant chaque cycle de traitement afin d'éviter toute interaction silencieuse.",
          ],
        },
      ],
      sources: [NCI_CANCER_CAM, MSKCC_ABOUT_HERBS, NCCIH_SJW, PUBMED],
    },
    related: [
      {
        href: "/herbs/green-tea",
        en: "Green Tea profile",
        fr: "Fiche Thé vert",
      },
      {
        href: "/herbs/st-johns-wort",
        en: "St. John's Wort monograph",
        fr: "Fiche Millepertuis",
      },
      {
        href: "/herbs/turkey-tail",
        en: "Turkey Tail profile",
        fr: "Fiche Queue de dinde",
      },
      {
        href: "/surgery-planner",
        en: "Pre-surgery supplement checklist",
        fr: "Liste préopératoire",
      },
    ],
  },
  {
    slug: "turmeric-curcumin-drug-interactions-safety",
    status: "published",
    updated: "2026-12-05",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-05",
    en: {
      title:
        "Turmeric and curcumin safety: blood thinners, piperine boosters & liver alerts",
      metaTitle: "Turmeric & Curcumin Safety: Bleeding, LiverTox & Absorption",
      metaDescription:
        "Culinary turmeric spice vs high-bioavailability curcumin/piperine capsules: warfarin bleeding risk, gallbladder cautions, and LiverTox alerts.",
      intro:
        "Curcuma longa rhizome has centuries of safe culinary use in food quantities, yet concentrated curcumin capsules paired with piperine (black pepper extract), micelles, or nanoparticles achieve far higher blood levels and carry distinct drug-interaction and hepatotoxicity profiles.",
      sections: [
        {
          heading: "Antiplatelet & anticoagulant bleeding considerations",
          paragraphs: [
            "Curcuminoids demonstrate antiplatelet and thromboxane-inhibiting activity in laboratory and clinical reports. High-dose curcumin supplements taken alongside warfarin, apixaban, rivaroxaban, clopidogrel, or daily aspirin require monitoring for bruising, nosebleeds, or INR shifts, and surgical pre-op discontinuation review.",
          ],
        },
        {
          heading: "Bioavailability enhancers (piperine) and CYP/UGT shifts",
          paragraphs: [
            "Because plain curcumin has low oral absorption, many supplements bundle 5–20 mg of piperine per dose. Piperine inhibits CYP3A4, CYP2C9, UGT glucuronidation, and P-glycoprotein — meaning 'enhanced turmeric' products can alter blood levels of unrelated prescription drugs.",
          ],
        },
        {
          heading:
            "NIH LiverTox hepatotoxicity reports and gallbladder cautions",
          paragraphs: [
            "Since 2019, NIH LiverTox and national pharmacovigilance agencies (including TGA and Italian authorities) have recorded rising case reports of idiosyncratic hepatocellular liver injury associated predominantly with high-bioavailability curcumin supplements rather than dietary turmeric spice.",
            "Turmeric also stimulates gallbladder contraction and is contraindicated in bile duct obstruction or active gallstones, and curcumin chelates dietary non-heme iron.",
          ],
        },
        {
          heading: "Reading your supplement label carefully",
          paragraphs: [
            "Always distinguish standardized 95% curcuminoid extracts plus BioPerine/piperine from simple culinary spice, check Health Canada NPN status, and stop promptly if dark urine or jaundice develops.",
          ],
        },
      ],
      sources: [NCCIH_TURMERIC, LIVERTOX_TURMERIC, EMA_HERBAL, HC_NHP, PUBMED],
    },
    fr: {
      title:
        "Curcuma et curcumine : anticoagulants, pipérine et alertes hépatiques",
      metaTitle: "Sécurité curcuma & curcumine : anticoagulants, foie et bile",
      metaDescription:
        "Différence entre épice culinaire et gélules curcumine + pipérine : risque hémorragique sous anticoagulants, calculs biliaires et cas hépatiques LiverTox.",
      intro:
        "Si le curcuma alimentaire bénéficie d'un long historique d'innocuité, les compléments concentrés à 95 % de curcuminoïdes formulés avec pipérine, micelles ou nanoparticules multiplient l'absorption et modifient le profil de sécurité.",
      sections: [
        {
          heading: "Effet antiplaquettaire et interactions anticoagulantes",
          paragraphs: [
            "Les curcuminoïdes freinent l'agrégation plaquettaire. Sous warfarine, apixaban, rivaroxaban, clopidogrel ou aspirine, les extraits concentrés exigent une surveillance accrue (saignements, INR) et un examen préopératoire.",
          ],
        },
        {
          heading: "Pipérine et inhibition enzymatique",
          paragraphs: [
            "L'ajout de pipérine (poivre noir) bloque certaines enzymes CYP3A4, CYP2C9, UGT et la P-gp afin d'augmenter la biodisponibilité : ce mécanisme peut également élever l'exposition d'autres médicaments concomitants.",
          ],
        },
        {
          heading: "Signalements hépatiques (NIH LiverTox) et voies biliaires",
          paragraphs: [
            "NIH LiverTox recense une hausse de lésions hépatiques idiosyncrasiques liées aux formes hyper-biodisponibles de curcumine. Par ailleurs, le curcuma stimule la vésicule biliaire (contre-indiqué en obstruction biliaire) et chélate le fer alimentaire.",
          ],
        },
        {
          heading: "Vérifier l'étiquette avant de consommer",
          paragraphs: [
            "Distinguez clairement poudre culinaire et extrait titré + pipérine, consultez le NPN le cas échéant et interrompez immédiatement en cas d'ictère ou de fatigue inhabituelle.",
          ],
        },
      ],
      sources: [NCCIH_TURMERIC, LIVERTOX_TURMERIC, EMA_HERBAL, HC_NHP, PUBMED],
    },
    related: [
      {
        href: "/herbs/turmeric",
        en: "Turmeric monograph",
        fr: "Fiche Curcuma",
      },
      {
        href: "/herbs/curcumin",
        en: "Curcumin monograph",
        fr: "Fiche Curcumine",
      },
      {
        href: "/compare/turmeric/vs/ginger",
        en: "Compare Turmeric vs Ginger",
        fr: "Comparer Curcuma et Gingembre",
      },
      {
        href: "/guides/liver-safety-and-herbal-supplements",
        en: "Liver safety guide",
        fr: "Guide sécurité hépatique",
      },
      {
        href: "/guides/herbs-and-blood-thinners",
        en: "Herbs & blood thinners",
        fr: "Plantes et anticoagulants",
      },
    ],
  },
  {
    slug: "ashwagandha-safety-thyroid-liver-interactions",
    status: "published",
    updated: "2026-12-05",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-05",
    en: {
      title:
        "Ashwagandha safety guide: thyroid hormones, sedative overlap & rare liver injury",
      metaTitle: "Ashwagandha Safety: Thyroid, LiverTox & Drug Interactions",
      metaDescription:
        "Safety checks for Withania somnifera: why thyroid patients monitor T3/T4, rare NIH LiverTox hepatotoxicity, sedative overlap, and pregnancy risk.",
      intro:
        "Ashwagandha (Withania somnifera) is one of the most popular stress and sleep botanicals worldwide, yet its active withanolides carry important endocrine, central nervous system, pregnancy, and rare idiosyncratic liver cautions.",
      sections: [
        {
          heading: "Thyroid hormone elevation and levothyroxine overlap",
          paragraphs: [
            "Clinical trials and case reports document increased serum T3 and T4 alongside suppressed TSH in adults taking ashwagandha extract, including overt thyrotoxicosis cases that resolved after stopping the root.",
            "Anyone treated for hypothyroidism with levothyroxine — or managing hyperthyroidism/Graves' disease — should have thyroid function tests checked if starting or stopping ashwagandha.",
          ],
        },
        {
          heading: "Rare idiosyncratic liver injury (NIH LiverTox)",
          paragraphs: [
            "NIH LiverTox classifies ashwagandha as a rare but well-documented cause of clinically apparent cholestatic or mixed liver injury (onset typically 2 to 12 weeks after starting commercial supplements). Seek prompt testing if itching, dark urine, or sclera yellowing occurs.",
          ],
        },
        {
          heading:
            "CNS depressants, blood pressure, and blood glucose medications",
          paragraphs: [
            "Ashwagandha exhibits GABAergic sedative properties that can compound drowsiness alongside benzodiazepines, z-drugs (zolpidem), alcohol, or opioids. Mild additive hypotensive and hypoglycemic shifts are also noted.",
          ],
        },
        {
          heading: "Pregnancy, breastfeeding, and hormone-sensitive conditions",
          paragraphs: [
            "NCCIH and national monographs state ashwagandha is unsafe during pregnancy due to abortifacient potential reported at higher doses, and insufficient safety data exist during breastfeeding.",
          ],
        },
      ],
      sources: [NCCIH_ASHWAGANDHA, LIVERTOX_ASHWAGANDHA, HC_NHP, PUBMED],
    },
    fr: {
      title:
        "Sécurité de l'ashwagandha : thyroïde, foie (LiverTox) et sédatifs",
      metaTitle: "Sécurité de l'ashwagandha : thyroïde, foie et interactions",
      metaDescription:
        "Précautions essentielles sur Withania somnifera : hausse des hormones thyroïdiennes, cas rares d'hépatotoxicité LiverTox, cumul sédatif et grossesse.",
      intro:
        "Très populaire contre le stress et l'insomnie, l'ashwagandha (Withania somnifera) agit sur plusieurs axes endocriniens et nerveux et fait l'objet de précautions officielles concernant la thyroïde, la grossesse et le foie.",
      sections: [
        {
          heading: "Élévation thyroïdienne et lévothyroxine",
          paragraphs: [
            "Des essais cliniques et cas cliniques montrent une élévation des taux de T3 et T4 libres avec baisse de TSH sous ashwagandha, parfois jusqu'à une thyrotoxicose réversible à l'arrêt. Un contrôle biologique s'impose chez toute personne traitée par lévothyroxine ou souffrant d'hyperthyroïdie.",
          ],
        },
        {
          heading: "Lésions hépatiques rares (NIH LiverTox)",
          paragraphs: [
            "NIH LiverTox classe l'ashwagandha parmi les causes rares mais documentées d'hépatite cholestatique ou mixte survenant généralement entre 2 et 12 semaines d'usage. Un prurit ou un ictère impose l'arrêt immédiat et un bilan sanguin.",
          ],
        },
        {
          heading: "Sédatifs, tension artérielle et glycémie",
          paragraphs: [
            "L'activité GABAergique peut majorer la somnolence sous benzodiazépines, hypnotiques ou alcool, avec des effets additifs possibles sur la pression artérielle et la glycémie.",
          ],
        },
        {
          heading: "Grossesse et allaitement",
          paragraphs: [
            "L'ashwagandha est déconseillée pendant la grossesse et par précaution pendant l'allaitement faute de données cliniques suffisantes.",
          ],
        },
      ],
      sources: [NCCIH_ASHWAGANDHA, LIVERTOX_ASHWAGANDHA, HC_NHP, PUBMED],
    },
    related: [
      {
        href: "/herbs/ashwagandha",
        en: "Ashwagandha monograph",
        fr: "Fiche Ashwagandha",
      },
      {
        href: "/compare/ashwagandha/vs/rhodiola",
        en: "Compare Ashwagandha vs Rhodiola",
        fr: "Comparer Ashwagandha et Rhodiole",
      },
      {
        href: "/guides/herbs-and-thyroid-medications",
        en: "Herbs & thyroid medications",
        fr: "Plantes et thyroïde",
      },
      {
        href: "/guides/liver-safety-and-herbal-supplements",
        en: "Liver safety guide",
        fr: "Guide sécurité hépatique",
      },
    ],
  },
  {
    slug: "berberine-drug-interactions-safety",
    status: "published",
    updated: "2026-12-05",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-05",
    en: {
      title:
        "Berberine interactions and safety: CYP enzymes, metformin, cyclosporine & pregnancy",
      metaTitle: "Berberine Drug Interactions: CYP3A4, Metformin & Pregnancy",
      metaDescription:
        "How berberine inhibits CYP2D6/2C9/3A4 and P-gp, compounds diabetes hypoglycemia, spikes cyclosporine levels, and poses newborn bilirubin risk.",
      intro:
        "Berberine — an isoquinoline alkaloid concentrated from Berberis vulgaris, Coptis chinensis, and goldenseal — is clinically studied for glucose and lipid metabolism, but behaves pharmacokinetically like a multi-pathway prescription modulator.",
      sections: [
        {
          heading: "Multi-enzyme inhibition (CYP2D6, CYP2C9, CYP3A4) and P-gp",
          paragraphs: [
            "Human probe-drug cocktail studies confirm that repeated oral berberine supplementation inhibits CYP2D6, CYP2C9, and CYP3A4 activity. Medications cleared by these enzymes — including warfarin, losartan, metoprolol, amitriptyline, and cyclosporine — can accumulate to higher plasma exposure.",
          ],
        },
        {
          heading: "Additive hypoglycemia alongside diabetes medications",
          paragraphs: [
            "Because berberine activates AMPK and lowers post-prandial and fasting blood glucose, pairing it with metformin, sulfonylureas, GLP-1 agonists, or insulin increases the likelihood of symptomatic hypoglycemia and gastrointestinal upset (cramping, loose stools).",
          ],
        },
        {
          heading: "Critical transplant interaction with cyclosporine",
          paragraphs: [
            "Co-administration of berberine and cyclosporine significantly slows cyclosporine clearance via CYP3A4/P-gp inhibition, elevating blood levels and nephrotoxicity risk in transplant recipients.",
          ],
        },
        {
          heading: "Strictly contraindicated in pregnancy, nursing & newborns",
          paragraphs: [
            "Berberine displaces bilirubin from serum albumin, raising the risk of bilirubin encephalopathy (kernicterus) in jaundiced newborns and infants, and stimulates uterine contractions. It must be avoided during pregnancy and breastfeeding.",
          ],
        },
      ],
      sources: [NCCIH_GLANCE, NIH_LACTMED, HC_NHP, PUBMED],
    },
    fr: {
      title:
        "Berbérine : interactions CYP, metformine, cyclosporine et grossesse",
      metaTitle: "Interactions de la berbérine : CYP450, diabète et grossesse",
      metaDescription:
        "Comment la berbérine inhibe CYP2D6/2C9/3A4 et la P-gp, majore l'hypoglycémie avec les antidiabétiques, élève la cyclosporine et menace le nouveau-né.",
      intro:
        "Alcaloïde isoquinoléique extrait de l'épine-vinette, du coptis ou de l'hydraste du Canada, la berbérine agit sur la glycémie et les lipides mais inhibe plusieurs enzymes hépatiques clés.",
      sections: [
        {
          heading: "Inhibition des cytochromes CYP2D6, CYP2C9 et CYP3A4",
          paragraphs: [
            "Des études pharmacocinétiques chez l'humain démontrent que la berbérine inhibe les isoenzymes CYP2D6, CYP2C9 et CYP3A4, exposant à une hausse des concentrations de warfarine, losartan, bêtabloquants et autres substrats sensibles.",
          ],
        },
        {
          heading: "Cumul d'hypoglycémie avec les antidiabétiques",
          paragraphs: [
            "En activant la voie AMPK, la berbérine abaisse la glycémie et peut majorer les épisodes hypoglycémiques et troubles digestifs en association avec la metformine, les sulfamides ou l'insuline.",
          ],
        },
        {
          heading: "Interaction majeure avec la cyclosporine",
          paragraphs: [
            "L'inhibition combinée du CYP3A4 et de la P-gp augmente fortement les taux sanguins de cyclosporine et le risque de toxicité rénale chez le patient greffé.",
          ],
        },
        {
          heading:
            "Contre-indication absolue : grossesse, allaitement et nourrisson",
          paragraphs: [
            "La berbérine déplace la bilirubine de l'albumine et expose le nouveau-né à un risque d'ictère nucléaire (kernictère) en plus d'un effet utérotonique : son usage est proscrit pendant la grossesse et l'allaitement.",
          ],
        },
      ],
      sources: [NCCIH_GLANCE, NIH_LACTMED, HC_NHP, PUBMED],
    },
    related: [
      {
        href: "/herbs/berberine",
        en: "Berberine monograph",
        fr: "Fiche Berbérine",
      },
      {
        href: "/compare/berberine/vs/cinnamon",
        en: "Compare Berberine vs Cinnamon",
        fr: "Comparer Berbérine et Cannelle",
      },
      {
        href: "/guides/herbs-and-diabetes-medications",
        en: "Herbs & diabetes medications",
        fr: "Plantes et diabète",
      },
      {
        href: "/guides/herbs-and-immunosuppressants-transplant",
        en: "Herbs & immunosuppressants",
        fr: "Plantes et immunosuppresseurs",
      },
    ],
  },
  {
    slug: "breastfeeding-and-herbal-supplements",
    status: "published",
    updated: "2026-12-05",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-05",
    en: {
      title:
        "Breastfeeding and herbal supplements: what LactMed and EMA monographs establish",
      metaTitle: "Breastfeeding & Herbs: LactMed Evidence, Safety & Avoid List",
      metaDescription:
        "How NIH LactMed and EMA HMPC evaluate lactation herbs: fenugreek limits, sage/peppermint supply effects, fennel estragole, and herbs to avoid.",
      intro:
        "Many active plant constituents pass into breastmilk in trace to pharmacologically relevant amounts, while infants possess immature liver UGT/CYP clearance. Regulatory authorities caution against assuming 'natural nursing teas' are uniformly inert.",
      sections: [
        {
          heading: "Galactagogues: fenugreek and blessed thistle evidence",
          paragraphs: [
            "NIH LactMed reviews show fenugreek (Trigonella foenum-graecum) has mixed small-trial evidence for milk supply and is widely tolerated food-style short term, though mothers with legume/peanut allergy, diabetes, or asthma require caution and maple-syrup odor occurs in urine/sweat.",
            "EMA HMPC notes insufficient clinical trial confirmation for blessed thistle (Cnicus benedictus) and highlights non-pharmacologic lactation support first.",
          ],
        },
        {
          heading:
            "Herbs reported to suppress milk supply or raise toxin flags",
          paragraphs: [
            "Traditional clinical references advise avoiding high concentrated doses of sage (Salvia officinalis) and strong menthol/peppermint products when maintaining full milk supply, unless specifically weaning.",
            "EMA HMPC Section 4.6 flagged estragole-containing fennel seed infusions as unsuitable for unsupervised lactation use at high doses.",
          ],
        },
        {
          heading: "Herbs strictly avoided while nursing",
          paragraphs: [
            "Avoid kava, comfrey (pyrrolizidine alkaloids), high-dose berberine/goldenseal (neonatal bilirubin displacement), St. John's wort (infant colic/drowsiness and drug interactions), and ephedra/yohimbe during lactation.",
          ],
        },
        {
          heading: "Always distinguish food culinary amounts from capsules",
          paragraphs: [
            "A pinch of culinary spice in cooking rarely matches therapeutic capsule milligram doses. Verify each product individually using HerbAlly and your lactation pharmacist or pediatrician.",
          ],
        },
      ],
      sources: [NIH_LACTMED, NCCIH_FENUGREEK, EMA_HERBAL, HC_NHP],
    },
    fr: {
      title:
        "Allaitement et plantes médicinales : ce que disent LactMed et l'EMA",
      metaTitle: "Allaitement et plantes : preuves LactMed et plantes à éviter",
      metaDescription:
        "Analyse NIH LactMed et EMA HMPC sur les plantes et l'allaitement : limites du fenugrec, sauge, estragole du fenouil et plantes proscrites.",
      intro:
        "Certains composés végétaux passent dans le lait maternel alors que les enzymes hépatiques du nourrisson sont encore immatures. Les monographies officielles distinguent nettement l'usage culinaire habituel des tisanes concentrées ou gélules.",
      sections: [
        {
          heading: "Galactogènes : fenugrec et chardon bénit",
          paragraphs: [
            "NIH LactMed note des résultats variables pour le fenugrec (avec prudence en cas d'allergie aux arachides/légumineuses ou de diabète) et souligne l'importance prioritaire d'un soutien non pharmacologique à l'allaitement.",
          ],
        },
        {
          heading: "Plantes diminuant la lactation ou soumises à alerte",
          paragraphs: [
            "La sauge officinale et les fortes quantités de menthe poivrée sont traditionnellement évitées en dehors d'un sevrage souhaité. L'EMA a émis des réserves sur les infusions concentrées de fenouil en raison de l'estragole.",
          ],
        },
        {
          heading: "Plantes formellement déconseillées pendant l'allaitement",
          paragraphs: [
            "Évitez kava, consoude (alcaloïdes pyrrolizidiniques), berbérine/hydraste (risque néonatal sur la bilirubine), millepertuis et toute plante de la liste de quarantaine toxique.",
          ],
        },
        {
          heading: "Usage alimentaire vs extraits concentrés",
          paragraphs: [
            "Confirmez chaque plante et chaque NPN auprès de votre pharmacien ou pédiatre avant toute cure pendant l'allaitement.",
          ],
        },
      ],
      sources: [NIH_LACTMED, NCCIH_FENUGREEK, EMA_HERBAL, HC_NHP],
    },
    related: [
      {
        href: "/herbs/fenugreek",
        en: "Fenugreek profile",
        fr: "Fiche Fenugrec",
      },
      {
        href: "/herbs/asteraceae-blessed-thistle",
        en: "Blessed Thistle profile",
        fr: "Fiche Chardon bénit",
      },
      {
        href: "/herbs/fennel",
        en: "Fennel safety profile",
        fr: "Fiche Fenouil",
      },
      {
        href: "/guides/pregnancy-and-herbal-teas",
        en: "Pregnancy & herbal teas guide",
        fr: "Guide grossesse et tisanes",
      },
    ],
  },
  {
    slug: "herbal-teas-vs-standardized-extracts",
    status: "published",
    updated: "2026-12-05",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-05",
    en: {
      title:
        "Herbal teas vs standardized extracts: why extraction ratio & form change safety",
      metaTitle: "Herbal Teas vs Standardized Extracts: DER & Safety Guide",
      metaDescription:
        "Why an aqueous tea differs from a 10:1 ethanol extract capsule: EMA DER ratios, LiverTox EGCG doses, and Health Canada NPN labels.",
      intro:
        "Saying 'green tea is safe' or 'turmeric is just a spice' blurs vastly different chemical exposures. A hot-water cup dissolves mostly polar compounds, whereas concentrated hydroalcoholic extracts, isolated catechins, and liposomal capsules pack dozens of times more active molecules.",
      sections: [
        {
          heading: "What Drug-to-Extract Ratio (DER) actually tells you",
          paragraphs: [
            "On European EMA monographs and Health Canada NPN labels, a notation such as '4:1 extract, 250 mg QCE 1,000 mg dried root' means four grams of raw dried plant went into each gram of extract — providing 1,000 mg crude-herb equivalent (QCE) inside a single 250 mg capsule.",
            "Even higher ratios (10:1 to 50:1) selectively concentrate lipophilic alkaloids, lactones, or polyphenols.",
          ],
        },
        {
          heading:
            "Real-world example: brewed green tea vs concentrated EGCG capsules",
          paragraphs: [
            "NIH LiverTox emphasizes that brewed green tea beverage consumption has an extraordinarily safe track record, whereas concentrated green tea catechin extracts (delivering 400–800+ mg epigallocatechin gallate fasted in weight-loss pills) account for dozens of acute hepatocellular injury cases.",
          ],
        },
        {
          heading: "Aqueous tea vs ethanol tincture vs essential oil",
          paragraphs: [
            "Polar compounds extract cleanly into boiling water; volatile terpenes and resinous constituents extract preferentially into high-proof alcohol or supercritical CO2. Essential oils represent roughly 50–100x plant material by weight and are generally never safe for casual internal dosing.",
          ],
        },
        {
          heading: "Using HerbAlly reference ranges wisely",
          paragraphs: [
            "Whenever checking an interaction or reading a monograph dose range on HerbAlly, match your actual physical form — tea bag, dried herb, QCE standardized capsule, or piperine-enhanced extract — and bring the bottle to your pharmacist.",
          ],
        },
      ],
      sources: [
        LIVERTOX_GREEN_TEA,
        NCCIH_GREEN_TEA,
        EMA_HERBAL,
        HC_LNHPD,
        FDA_SUPPLEMENTS,
      ],
    },
    fr: {
      title:
        "Tisanes vs extraits standardisés : pourquoi la forme change la sécurité",
      metaTitle: "Tisanes vs extraits standardisés : ratio DER et sécurité",
      metaDescription:
        "Pourquoi une infusion aqueuse n'équivaut pas à une gélule d'extrait 10:1 : décoder le ratio DER (EMA), la QCE Santé Canada et l'exemple du thé vert EGCG.",
      intro:
        "Affirmer qu'une plante est « douce » sans préciser sa forme galénique induit en erreur. Une tisane à l'eau chaude extrait surtout les composés hydrosolubles, tandis qu'une gélule hydroalcoolique concentrée ou liposomale délivre une charge chimique incomparable.",
      sections: [
        {
          heading: "Comprendre le ratio d'extraction (DER) et la QCE",
          paragraphs: [
            "Sur les étiquettes NPN et monographies EMA, la mention « extrait 4:1, 250 mg QCE 1 000 mg » indique qu'il a fallu 1 000 mg de plante sèche pour obtenir 250 mg d'extrait. Certains extraits 20:1 concentrent fortement polyphénols ou alcaloïdes.",
          ],
        },
        {
          heading:
            "Cas concret : thé vert infusé vs gélules concentrées d'EGCG",
          paragraphs: [
            "NIH LiverTox souligne que la consommation alimentaire de thé vert infusé reste très sûre, alors que les extraits concentrés riches en catéchines EGCG pris à jeun concentrent l'immense majorité des atteintes hépatiques documentées.",
          ],
        },
        {
          heading: "Infusion, teinture hydroalcoolique et huile essentielle",
          paragraphs: [
            "Le solvant sélectionne les molécules extraites (eau vs alcool vs CO2 supercritique). Les huiles essentielles concentrent la fraction volatile 50 à 100 fois et exposent à une toxicité rapide en ingestion non encadrée.",
          ],
        },
        {
          heading: "Comparer exactement votre produit",
          paragraphs: [
            "Vérifiez toujours la quantité brute équivalente (QCE), la standardisation et les additifs comme la pipérine avant d'évaluer une interaction.",
          ],
        },
      ],
      sources: [
        LIVERTOX_GREEN_TEA,
        NCCIH_GREEN_TEA,
        EMA_HERBAL,
        HC_LNHPD,
        FDA_SUPPLEMENTS,
      ],
    },
    related: [
      {
        href: "/herbs/green-tea",
        en: "Green Tea profile",
        fr: "Fiche Thé vert",
      },
      {
        href: "/guides/how-to-read-health-canada-npn",
        en: "Read Health Canada NPN labels",
        fr: "Décoder une étiquette NPN",
      },
      {
        href: "/guides/how-to-read-herb-evidence",
        en: "How to read evidence grades",
        fr: "Lire les niveaux de preuve",
      },
      {
        href: "/calculator",
        en: "Adult monograph reference",
        fr: "Référence posologique adulte",
      },
    ],
  },
];
