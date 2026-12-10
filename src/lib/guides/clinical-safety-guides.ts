import type { Guide } from "./types";
import {
  EMA_ARTICHOKE,
  EMA_BOLDO,
  EMA_PEPPERMINT_OIL,
  EMA_WILLOW_BARK,
  FDA_ACETAMINOPHEN,
  FDA_CBD_REGULATION,
  FDA_EPIDIOLEX_LABEL,
  FDA_GRAPEFRUIT,
  FDA_SEMAGLUTIDE,
  HC_CANNABIS_EFFECTS,
  HC_CBD,
  HC_LNHPD,
  HC_LNHPD_FR,
  HC_NHP,
  HC_NHP_FR,
  LIVERTOX_COMFREY,
  LIVERTOX_GREEN_TEA,
  LIVERTOX_HOME,
  LIVERTOX_KAVA,
  LIVERTOX_TURMERIC,
  NCCIH_BITTER_ORANGE,
  NCCIH_BLACK_COHOSH,
  NCCIH_CANNABIS,
  NCCIH_CINNAMON,
  NCCIH_DANDELION,
  NCCIH_DETOX,
  NCCIH_FENUGREEK,
  NCCIH_GARCINIA,
  NCCIH_GARLIC,
  NCCIH_GINKGO,
  NCCIH_GOLDENSEAL,
  NCCIH_GREEN_TEA,
  NCCIH_LICORICE,
  NCCIH_MILK_THISTLE,
  NCCIH_PEPPERMINT,
  NCCIH_PROBIOTICS,
  NCCIH_SJW,
  NCCIH_TURMERIC,
  NCCIH_YOHIMBE,
  QUEBEC_CAPQ,
} from "./shared-sources";

/**
 * 7 high-priority drug-class and botanical interaction guides wired into the
 * "Drug classes, lactation & key herbs" hub category.
 */
export const DRUG_CLASS_SAFETY_GUIDES: Guide[] = [
  {
    slug: "herbs-and-glp1-ozempic-medications",
    status: "published",
    updated: "2026-12-09",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-09",
    en: {
      title:
        "Herbs and GLP-1 medications (Ozempic, Wegovy, Mounjaro): gastric emptying, hypoglycemia & GI safety",
      metaTitle: "Herbs & GLP-1 Drugs (Ozempic, Mounjaro): Safety Guide",
      metaDescription:
        "How semaglutide and tirzepatide delayed gastric emptying affects herbal absorption, hypoglycemia stacking with berberine, dehydration, and pre-op risks.",
      intro:
        "GLP-1 and dual GIP/GLP-1 receptor agonists — including semaglutide (Ozempic, Wegovy, Rybelsus) and tirzepatide (Mounjaro, Zepbound) — slow stomach emptying and alter glucose signaling. Adding concentrated botanicals without checking timing, blood-sugar overlap, or fluid losses can amplify side effects or change how oral products are absorbed.",
      sections: [
        {
          heading: "Delayed gastric emptying and unpredictable oral absorption",
          paragraphs: [
            "Semaglutide and tirzepatide slow gastric motility, especially during treatment initiation and dose escalations. Slower stomach transit can delay peak absorption of concurrently swallowed oral capsules, tablets, and concentrated herbal extracts — and oral semaglutide (Rybelsus) has strict empty-stomach timing rules that herbal powders, teas, or fibers can disrupt.",
            "Pharmacists pay closest attention to narrow-therapeutic-index oral drugs (such as levothyroxine, warfarin, or oral contraceptives with tirzepatide), where adding mucilage fibers like psyllium or concentrated extracts in the same dosing window further compounds absorption variability.",
          ],
        },
        {
          heading: "Additive hypoglycemia with glucose-lowering botanicals",
          paragraphs: [
            "GLP-1 agonists carry a relatively low standalone risk of hypoglycemia, but that margin narrows sharply when combined with insulin, sulfonylureas, or reduced caloric intake. Stacking glucose-lowering botanicals — notably berberine (often marketed online as 'nature's Ozempic'), bitter melon, fenugreek, gymnema, or high-dose cinnamon extracts — introduces additive blood-sugar drops.",
            "Symptoms such as shakiness, cold sweats, lightheadedness, or confusion warrant prompt glucose testing rather than assuming they are routine GLP-1 nausea. Anyone adjusting metabolic supplements alongside diabetes prescriptions should coordinate fingerstick or CGM monitoring with their prescriber.",
          ],
        },
        {
          heading: "GI dehydration, electrolytes & stimulant laxative hazards",
          paragraphs: [
            "Nausea, vomiting, diarrhea, and constipation are the most frequent adverse effects of GLP-1 and GIP/GLP-1 therapy, and severe fluid loss has been linked to acute kidney injury in post-marketing safety reports. Taking stimulant laxative herbs such as senna leaf, cascara, or aloe latex — or strong diuretic 'detox' teas — can worsen dehydration and potassium depletion.",
            "When constipation occurs during GLP-1 titration, clinicians generally prioritize hydration, dietary adjustments, and gentle non-stimulant options reviewed with a pharmacist rather than repeated anthraquinone laxatives or concentrated essential-oil blends that irritate the stomach.",
          ],
        },
        {
          heading: "Perioperative aspiration precautions before procedures",
          paragraphs: [
            "Anesthesiology and gastroenterology multi-society consensus guidance warns that GLP-1 receptor agonists can leave residual solid food or liquid in the stomach despite standard pre-procedure fasting, raising the risk of pulmonary aspiration under sedation or general anesthesia.",
            "Disclose both your GLP-1 medication schedule (weekly injection vs daily oral tablet, recent dose changes, and active GI symptoms) and every herbal supplement you take at least two weeks before scheduled surgery or endoscopy, since antiplatelet herbs and sedating botanicals require separate pre-op review.",
          ],
        },
      ],
      sources: [
        FDA_SEMAGLUTIDE,
        {
          label:
            "PubMed — Clinical Pharmacokinetics of Semaglutide: A Systematic Review (PMID 38952487)",
          url: "https://pubmed.ncbi.nlm.nih.gov/38952487/",
        },
        {
          label:
            "PubMed — Perioperative Management of Long-Acting GLP-1 Receptor Agonists (PMID 38290907)",
          url: "https://pubmed.ncbi.nlm.nih.gov/38290907/",
        },
        NCCIH_FENUGREEK,
        NCCIH_CINNAMON,
        HC_NHP,
      ],
    },
    fr: {
      title:
        "Plantes et médicaments GLP-1 (Ozempic, Wegovy, Mounjaro) : vidange gastrique, glycémie et prudence digestive",
      metaTitle: "Plantes et GLP-1 (Ozempic, Mounjaro) : sécurité",
      metaDescription:
        "Vidange gastrique ralentie sous sémaglutide ou tirzépatide, cumul hypoglycémiant avec la berbérine, déshydratation et précautions avant chirurgie.",
      intro:
        "Les agonistes des récepteurs GLP-1 et GIP/GLP-1 — sémaglutide (Ozempic, Wegovy, Rybelsus) et tirzépatide (Mounjaro, Zepbound) — ralentissent la vidange de l'estomac et modifient la réponse glycémique. Associer des plantes concentrées sans vérifier l'horaire de prise, l'effet glycémique ou l'hydratation peut majorer les effets digestifs ou perturber l'absorption orale.",
      sections: [
        {
          heading:
            "Vidange gastrique ralentie et absorption orale imprévisible",
          paragraphs: [
            "Le sémaglutide et le tirzépatide freinent la motilité gastrique, surtout à l'instauration et lors des augmentations de dose. Ce ralentissement peut décaler l'absorption des gélules ou extraits de plantes avalés en parallèle, tandis que le sémaglutide oral (Rybelsus) exige une prise stricte à jeun qu'une tisane concentrée ou une poudre de fibres peut perturber.",
            "Les pharmaciens surveillent tout particulièrement les médicaments à marge thérapeutique étroite (lévothyroxine, warfarine, ou contraceptifs oraux sous tirzépatide), où l'ajout de fibres mucilagineuses comme le psyllium dans la même fenêtre accentue les variations d'absorption.",
          ],
        },
        {
          heading: "Cumul hypoglycémiant avec les plantes métaboliques",
          paragraphs: [
            "Utilisés seuls, les agonistes GLP-1 provoquent rarement une hypoglycémie, mais le risque augmente nettement avec l'insuline, les sulfamides hypoglycémiants ou une baisse marquée des apports alimentaires. Empiler des extraits hypoglycémiants — berbérine (souvent présentée à tort comme un « Ozempic naturel »), melon amer, fenugrec, gymnema ou cannelle concentrée — peut accentuer les chutes glycémiques.",
            "Tremblements, sueurs froides, étourdissements ou confusion imposent une mesure de la glycémie plutôt que de supposer une nausée banale liée au traitement. Tout changement de supplément métabolique doit être revu avec le médecin ou le pharmacien.",
          ],
        },
        {
          heading:
            "Déshydratation digestive, électrolytes et laxatifs stimulants",
          paragraphs: [
            "Nausées, vomissements, diarrhée et constipation constituent les effets indésirables les plus courants des agonistes GLP-1, et une déshydratation importante peut fragiliser la fonction rénale. Les plantes laxatives stimulantes comme le séné ou la bourdaine, ainsi que les tisanes « détox » diurétiques, risquent d'aggraver les pertes hydriques et la baisse de potassium.",
            "En cas de constipation pendant la titration, il est préférable de discuter avec un pharmacien de l'hydratation et d'options douces plutôt que d'enchaîner des laxatifs à anthraquinones ou des extraits digestifs irritants.",
          ],
        },
        {
          heading: "Précautions préopératoires et risque d'aspiration",
          paragraphs: [
            "Les recommandations consensuelles en anesthésiologie soulignent que la vidange gastrique ralentie sous GLP-1 peut laisser un contenu gastrique résiduel malgré un jeûne standard, ce qui augmente le risque d'aspiration pulmonaire lors d'une sédation ou d'une anesthésie générale.",
            "Déclarez toujours à l'équipe chirurgicale et anesthésique votre schéma GLP-1 (hebdomadaire ou quotidien oral, symptômes digestifs récents) ainsi que tous vos suppléments de plantes au moins deux semaines avant toute intervention ou endoscopie.",
          ],
        },
      ],
      sources: [
        FDA_SEMAGLUTIDE,
        {
          label:
            "PubMed — Pharmacocinétique clinique du sémaglutide (PMID 38952487)",
          url: "https://pubmed.ncbi.nlm.nih.gov/38952487/",
        },
        {
          label:
            "PubMed — Prise en charge périopératoire des agonistes GLP-1 (PMID 38290907)",
          url: "https://pubmed.ncbi.nlm.nih.gov/38290907/",
        },
        NCCIH_FENUGREEK,
        NCCIH_CINNAMON,
        HC_NHP_FR,
      ],
    },
    related: [
      {
        href: "/herbs/berberine",
        en: "Berberine safety profile",
        fr: "Fiche Berbérine",
      },
      {
        href: "/herbs/fenugreek",
        en: "Fenugreek profile",
        fr: "Fiche Fenugrec",
      },
      {
        href: "/guides/herbs-and-diabetes-medications",
        en: "Herbs & diabetes medications guide",
        fr: "Guide plantes et diabète",
      },
      {
        href: "/guides/herbs-to-stop-before-surgery",
        en: "Herbs to review before surgery",
        fr: "Plantes à vérifier avant chirurgie",
      },
      {
        href: "/herb-drug-interactions",
        en: "Open interaction checker",
        fr: "Ouvrir le vérificateur",
      },
    ],
  },
  {
    slug: "grapefruit-cyp3a4-drug-interactions",
    status: "published",
    updated: "2026-12-09",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-09",
    en: {
      title:
        "Grapefruit and CYP3A4 drug interactions: why timing cannot bypass furanocoumarins",
      metaTitle: "Grapefruit & CYP3A4 Drug Interactions: Clinical Guide",
      metaDescription:
        "Why grapefruit furanocoumarins block intestinal CYP3A4 for 24–72 hours and OATP1A2 uptake: statins, transplant drugs, CCBs, fexofenadine & citrus kin.",
      intro:
        "A single 200–250 mL glass of grapefruit juice or one whole grapefruit can dramatically alter blood concentrations of dozens of oral prescriptions. Unlike simple spacing interactions, grapefruit furanocoumarins permanently disable intestinal CYP3A4 enzyme molecules until the gut wall synthesizes replacements.",
      sections: [
        {
          heading:
            "Irreversible intestinal CYP3A4 inactivation lasts 24 to 72 hours",
          paragraphs: [
            "Grapefruit (Citrus paradisi) contains furanocoumarins — primarily bergamottin and 6',7'-dihydroxybergamottin — that bind covalently and irreversibly to cytochrome P450 3A4 (CYP3A4) in enterocytes lining the small intestine. Because those enzyme copies are destroyed rather than temporarily occupied, separating grapefruit from your pill by a few hours does not prevent the interaction.",
            "Clinical pharmacology studies demonstrate that intestinal CYP3A4 activity typically requires 24 to 72 hours to recover as new enterocyte enzymes are synthesized. Medications with high first-pass intestinal CYP3A4 breakdown experience the steepest surges in systemic exposure when that barrier disappears.",
          ],
        },
        {
          heading:
            "High-risk CYP3A4 drug classes: statins, CCBs, transplant drugs & sedatives",
          paragraphs: [
            "Among lipid-lowering agents, simvastatin and lovastatin undergo extensive intestinal CYP3A4 first-pass metabolism and can reach multi-fold higher blood levels with grapefruit, raising rhabdomyolysis risk; atorvastatin is moderately affected, whereas rosuvastatin, pravastatin, and fluvastatin are largely spared. Dihydropyridine calcium channel blockers (felodipine, nifedipine, and to a lesser extent amlodipine) can trigger symptomatic hypotension, flushing, or reflex tachycardia.",
            "Narrow-therapeutic-index drugs carry the sharpest clinical hazards: cyclosporine and tacrolimus spikes threaten nephrotoxicity and neurotoxicity; amiodarone accumulation elevates arrhythmia and QT-prolongation risks; and oral sedatives or anxiolytics such as triazolam, oral midazolam, and buspirone can cause profound oversedation. Grapefruit can also blunt bioactivation of the antiplatelet prodrug clopidogrel.",
          ],
        },
        {
          heading:
            "The opposite mechanism: OATP1A2 transporter inhibition (fexofenadine)",
          paragraphs: [
            "Not every grapefruit interaction increases drug levels. Flavonoids such as naringin inhibit organic anion-transporting polypeptide 1A2 (OATP1A2) uptake pumps in the intestinal wall, preventing certain hydrophilic drugs from entering the bloodstream.",
            "The classic FDA-labeled example is the nonsedating antihistamine fexofenadine (Allegra), whose systemic exposure drops significantly when taken with grapefruit, orange, or apple juice — reducing allergy relief. Unlike CYP3A4 inactivation, OATP transporter inhibition is shorter-lived, so pharmacists advise taking fexofenadine with plain water.",
          ],
        },
        {
          heading:
            "Citrus relatives to watch: Seville orange, pomelo & tangelo",
          paragraphs: [
            "Furanocoumarins are not unique to grapefruit. Seville (bitter/sour) oranges — commonly used in marmalade and herbal weight-loss extracts — as well as pomelos (Citrus maxima) and tangelos (a grapefruit hybrid) can inhibit intestinal CYP3A4 similarly.",
            "Ordinary sweet oranges (navel, Valencia), clementines, tangerines, and standard lemon juice generally lack clinically relevant furanocoumarin levels, though apple and sweet orange juices still reduce OATP-dependent fexofenadine absorption. Check marmalade, tonic, and botanical supplement labels with your pharmacist.",
          ],
        },
      ],
      sources: [
        FDA_GRAPEFRUIT,
        {
          label:
            "PubMed — Bailey et al. (CMAJ 2013): Grapefruit-medication interactions (PMID 23184849)",
          url: "https://pubmed.ncbi.nlm.nih.gov/23184849/",
        },
        {
          label:
            "PubMed — Grapefruit juice inhibits metabolic activation of clopidogrel (PMID 24067745)",
          url: "https://pubmed.ncbi.nlm.nih.gov/24067745/",
        },
        {
          label:
            "PubMed — Fruit juices and OATP-mediated drug disposition (PMID 14641551)",
          url: "https://pubmed.ncbi.nlm.nih.gov/14641551/",
        },
        HC_NHP,
      ],
    },
    fr: {
      title:
        "Pamplemousse et interactions CYP3A4 : pourquoi espacer la prise ne suffit pas",
      metaTitle: "Pamplemousse et interactions CYP3A4 : guide clinique",
      metaDescription:
        "Pourquoi les furanocoumarines bloquent le CYP3A4 intestinal 24 à 72 h et OATP1A2 : statines, greffe, inhibiteurs calciques, fexofénadine et agrumes.",
      intro:
        "Un seul verre de jus de pamplemousse (200 à 250 mL) ou un fruit entier peut modifier fortement la concentration sanguine de dizaines de médicaments oraux. Contrairement aux interactions d'absorption, les furanocoumarines inactivent irréversiblement le CYP3A4 de la paroi intestinale.",
      sections: [
        {
          heading:
            "Inactivation irréversible du CYP3A4 intestinal pendant 24 à 72 heures",
          paragraphs: [
            "Le pamplemousse (Citrus paradisi) renferme des furanocoumarines — surtout la bergamottine et la 6',7'-dihydroxybergamottine — qui neutralisent de façon irréversible l'enzyme CYP3A4 dans les entérocytes de l'intestin grêle. Comme l'enzyme détruite doit être synthétisée de nouveau, décaler le jus et le comprimé de quelques heures n'annule pas l'interaction.",
            "Les études de pharmacologie clinique montrent que la récupération de l'activité CYP3A4 intestinale demande généralement de 24 à 72 heures. Les médicaments qui subissent un fort effet de premier passage intestinal subissent les hausses de concentration les plus marquées.",
          ],
        },
        {
          heading:
            "Classes à haut risque : statines, inhibiteurs calciques, greffe et sédatifs",
          paragraphs: [
            "Parmi les statines, la simvastatine et la lovastatine dépendent fortement du CYP3A4 intestinal et voient leur exposition grimper nettement avec le pamplemousse (risque accru de rhabdomyolyse) ; l'atorvastatine est affectée plus modérément, tandis que la rosuvastatine et la pravastatine restent peu sensibles. Les inhibiteurs calciques comme la félodipine, la nifédipine et, à un moindre degré, l'amlodipine peuvent provoquer hypotension et étourdissements.",
            "Les molécules à marge thérapeutique étroite exigent une vigilance stricte : la ciclosporine et le tacrolimus exposent à une néphrotoxicité ou neurotoxicité ; l'amiodarone accroît le risque d'arythmies ; le triazolam, le midazolam oral et la buspirone exposent à une sédation excessive. Le pamplemousse peut aussi réduire la bioactivation du clopidogrel.",
          ],
        },
        {
          heading:
            "Le mécanisme inverse : blocage du transporteur OATP1A2 (fexofénadine)",
          paragraphs: [
            "Toutes les interactions du pamplemousse ne font pas monter le taux du médicament. Des flavonoïdes comme la naringine bloquent le transporteur d'entrée OATP1A2 dans l'intestin, réduisant le passage sanguin de certains médicaments hydrosolubles.",
            "L'exemple classique mentionné par la FDA est l'antihistaminique fexofénadine (Allegra), dont l'absorption chute nettement en présence de jus de pamplemousse, d'orange ou de pomme, diminuant l'efficacité antiallergique. Prenez la fexofénadine avec de l'eau plate.",
          ],
        },
        {
          heading:
            "Agrumes apparentés à surveiller : orange amère, pomelo et tangelo",
          paragraphs: [
            "Les furanocoumarines se retrouvent aussi dans l'orange de Séville (orange amère, utilisée dans la marmelade et certains extraits), le pomelo (Citrus maxima) et le tangelo (hybride du pamplemousse), qui peuvent inhiber le CYP3A4 de façon comparable.",
            "Les oranges douces ordinaires, clémentines, mandarines et le citron ne contiennent généralement pas de quantités cliniquement significatives de furanocoumarines, même si le jus d'orange douce reste à éviter au même moment que la fexofénadine. Vérifiez les étiquettes avec votre pharmacien.",
          ],
        },
      ],
      sources: [
        FDA_GRAPEFRUIT,
        {
          label:
            "PubMed — Bailey et al. (CMAJ 2013) : interactions pamplemousse-médicaments (PMID 23184849)",
          url: "https://pubmed.ncbi.nlm.nih.gov/23184849/",
        },
        {
          label:
            "PubMed — Inhibition de l'activation du clopidogrel par le pamplemousse (PMID 24067745)",
          url: "https://pubmed.ncbi.nlm.nih.gov/24067745/",
        },
        {
          label: "PubMed — Jus de fruits et transporteurs OATP (PMID 14641551)",
          url: "https://pubmed.ncbi.nlm.nih.gov/14641551/",
        },
        HC_NHP_FR,
      ],
    },
    related: [
      {
        href: "/herbs/citrus-paradisi",
        en: "Grapefruit (Citrus paradisi) monograph",
        fr: "Fiche Pamplemousse (Citrus paradisi)",
      },
      {
        href: "/guides/herbs-and-statins-cholesterol-medications",
        en: "Herbs & statins guide",
        fr: "Guide plantes et statines",
      },
      {
        href: "/guides/herbs-and-immunosuppressants-transplant",
        en: "Transplant immunosuppressants guide",
        fr: "Guide immunosuppresseurs et greffe",
      },
      {
        href: "/herb-drug-interactions",
        en: "Open interaction checker",
        fr: "Ouvrir le vérificateur",
      },
    ],
  },
  {
    slug: "herbs-and-adhd-stimulants",
    status: "published",
    updated: "2026-12-09",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-09",
    en: {
      title:
        "Herbs and ADHD stimulants (Adderall, Vyvanse, Ritalin): heart, mood & pH interactions",
      metaTitle: "Herbs & ADHD Stimulants: Heart, Serotonin & pH Risks",
      metaDescription:
        "Cardiovascular stacking with bitter orange, yohimbe, or guarana, serotonergic risks with St. John's wort or Mucuna, and vitamin-C effects on Adderall.",
      intro:
        "Prescription ADHD stimulants — including methylphenidate (Ritalin, Concerta), mixed amphetamine salts (Adderall), and lisdexamfetamine (Vyvanse) — raise sympathetic tone and catecholamine signaling. Combining them with stimulant botanicals, mood herbs, or heavily acidifying supplements can trigger palpitations, blood-pressure spikes, agitation, or altered drug clearance.",
      sections: [
        {
          heading:
            "Sympathomimetic stacking: bitter orange, ephedra, yohimbe & caffeine herbs",
          paragraphs: [
            "Stimulant botanicals act on overlapping adrenergic pathways. Bitter orange (Citrus aurantium) contains p-synephrine, ephedra species contain ephedrine alkaloids (restricted or banned in many supplement categories), and yohimbe bark (Corynanthe yohimbe) blocks alpha-2 adrenergic receptors — all of which can compound prescription stimulant elevations in blood pressure, heart rate, anxiety, tremor, and arrhythmia risk.",
            "Concentrated caffeine-bearing botanicals such as guarana seed, yerba mate, kola nut, and high-dose green tea fat-burner capsules are easy to overlook in pre-workout or focus blends. Even when individually tolerated, adding hundreds of milligrams of herbal caffeine on top of methylphenidate or amphetamines frequently worsens jitteriness, insomnia, and tachycardia.",
          ],
        },
        {
          heading: "Serotonergic, dopaminergic & MAOI-like botanical cautions",
          paragraphs: [
            "Amphetamines and, to a lesser degree, methylphenidate influence monoamine neurotransmission. Combining prescription stimulants with St. John's wort (Hypericum perforatum) risks additive serotonergic overstimulation, agitation, or unpredictable metabolic changes, while velvet bean (Mucuna pruriens) supplies direct L-DOPA (dopamine precursor) that can stack unpredictably with central dopaminergic stimulants.",
            "Activating adaptogens such as rhodiola (Rhodiola rosea) and Panax ginseng have weak monoamine or stimulating activity reported in clinical and preclinical studies; patients prone to restlessness, panic, or insomnia should review any energy or nootropic blend with their prescriber before combining it with ADHD therapy.",
          ],
        },
        {
          heading:
            "Acidifying botanicals, vitamin C & amphetamine absorption or clearance",
          paragraphs: [
            "Amphetamine salts are weak bases whose gastrointestinal absorption and renal excretion depend closely on pH. Classic human pharmacology studies and FDA amphetamine labeling note that high-dose gastrointestinal or urinary acidifying agents — such as large doses of ascorbic acid (vitamin C) or strongly acidifying fruit concentrates taken right alongside the dose — can decrease gut absorption and accelerate urinary excretion of amphetamine.",
            "Lisdexamfetamine (Vyvanse) is a prodrug whose absorption is less sensitive to stomach acid than immediate-release amphetamine salts, though marked urinary acidification can still speed renal clearance of the converted dextroamphetamine. Separating high-dose vitamin C or sour botanical concentrates (like rosehip or acerola megadoses) to the evening is a common pharmacist strategy to discuss.",
          ],
        },
        {
          heading: "How to audit focus, energy & pre-workout supplements",
          paragraphs: [
            "Products marketed for 'natural focus', weight loss, or gym energy often hide multiple stimulants under Latin names (Citrus aurantium, Paullinia cupana, Camellia sinensis extract, Corynanthe yohimbe). Read the full medicinal and non-medicinal ingredient panel — and verify Canadian NPN labels — before pairing any supplement with an ADHD prescription.",
            "Seek prompt medical evaluation if combining a supplement with stimulant therapy triggers chest pain, severe headache, racing pulse, fainting, confusion, or severe agitation.",
          ],
        },
      ],
      sources: [
        NCCIH_BITTER_ORANGE,
        NCCIH_YOHIMBE,
        NCCIH_SJW,
        NCCIH_GREEN_TEA,
        {
          label:
            "PubMed — Influence of Urinary pH on Excretion of Amphetamine (PMID 14247879)",
          url: "https://pubmed.ncbi.nlm.nih.gov/14247879/",
        },
        HC_NHP,
      ],
    },
    fr: {
      title:
        "Plantes et stimulants du TDAH (Adderall, Vyvanse, Ritalin) : cœur, sérotonine et pH",
      metaTitle: "Plantes et stimulants TDAH : risques et précautions",
      metaDescription:
        "Cumul cardiovasculaire avec orange amère, yohimbé ou guarana, risque sérotoninergique avec le millepertuis et impact du pH urinaire sur amphétamines.",
      intro:
        "Les stimulants prescrits pour le TDAH — méthylphénidate (Ritalin, Concerta), sels mixtes d'amphétamines (Adderall) et lisdexamfétamine (Vyvanse) — augmentent le tonus sympathique et la signalisation catécholaminergique. Les associer à des plantes stimulantes, à des extraits agissant sur l'humeur ou à des concentrés acidifiants peut provoquer palpitations, poussées tensionnelles, agitation ou variation d'élimination.",
      sections: [
        {
          heading:
            "Cumul sympathomimétique : orange amère, éphédra, yohimbé et caféine végétale",
          paragraphs: [
            "Plusieurs plantes stimulantes sollicitent les mêmes récepteurs adrénergiques. L'orange amère (Citrus aurantium, riche en synéphrine), les espèces d'éphédra et l'écorce de yohimbé (Corynanthe yohimbe) peuvent amplifier la hausse de tension artérielle, la tachycardie, l'anxiété, les tremblements et le risque d'arythmie sous stimulants du TDAH.",
            "Les plantes concentrées en caféine — graines de guarana, yerba maté, noix de kola et gélules minceur au thé vert — se cachent souvent dans les formules « énergie » ou pré-entraînement. Même bien tolérées isolément, elles aggravent fréquemment l'insomnie, la nervosité et les palpitations lorsqu'elles s'ajoutent au méthylphénidate ou aux amphétamines.",
          ],
        },
        {
          heading:
            "Précautions sérotoninergiques, dopaminergiques et adaptogènes",
          paragraphs: [
            "Les amphétamines et le méthylphénidate modulent les monoamines cérébrales. Associer un stimulant d'ordonnance au millepertuis (Hypericum perforatum) expose à une surstimulation sérotoninergique et à des modifications métaboliques imprévisibles, tandis que le pois mascate (Mucuna pruriens) apporte directement de la L-DOPA (précurseur de la dopamine).",
            "Certains adaptogènes stimulants comme la rhodiole (Rhodiola rosea) et le ginseng asiatique (Panax ginseng) peuvent accentuer l'agitation ou les troubles du sommeil chez les personnes sensibles ; validez toute formule « concentration » avec votre pharmacien ou prescripteur.",
          ],
        },
        {
          heading:
            "Plantes acidifiantes, vitamine C et élimination des amphétamines",
          paragraphs: [
            "Les sels d'amphétamines sont des bases faibles dont l'absorption digestive et l'élimination rénale dépendent du pH. Les études classiques de pharmacologie humaine et les monographies officielles indiquent que des agents acidifiants pris à forte dose (notamment de fortes doses d'acide ascorbique/vitamine C ou d'extraits très acides) peuvent réduire l'absorption et accélérer l'excrétion urinaire des amphétamines.",
            "Bien que la lisdexamfétamine (Vyvanse) soit un promédicament moins sensible au pH gastrique que les sels d'amphétamines classiques, une acidification urinaire marquée peut tout de même accélérer l'élimination de la dextroamphétamine active. Discutez avec votre pharmacien de l'espacement en soirée des suppléments riches en vitamine C (acérola, cynorhodon concentré).",
          ],
        },
        {
          heading:
            "Vérifier les mélanges « focus », minceur et pré-entraînement",
          paragraphs: [
            "De nombreux suppléments combinent plusieurs stimulants sous leurs noms latins (Citrus aurantium, Paullinia cupana, extrait de Camellia sinensis, Corynanthe yohimbe). Lisez l'ensemble de l'étiquette et vérifiez le numéro NPN de Santé Canada avant toute association.",
            "Consultez rapidement un professionnel de la santé en cas de douleur thoracique, maux de tête intenses, rythme cardiaque rapide, étourdissements ou agitation marquée.",
          ],
        },
      ],
      sources: [
        NCCIH_BITTER_ORANGE,
        NCCIH_YOHIMBE,
        NCCIH_SJW,
        NCCIH_GREEN_TEA,
        {
          label:
            "PubMed — Influence du pH urinaire sur l'excrétion des amphétamines (PMID 14247879)",
          url: "https://pubmed.ncbi.nlm.nih.gov/14247879/",
        },
        HC_NHP_FR,
      ],
    },
    related: [
      {
        href: "/herbs/bitter-orange",
        en: "Bitter Orange monograph",
        fr: "Fiche Orange amère",
      },
      {
        href: "/herbs/velvet-bean",
        en: "Velvet Bean (Mucuna pruriens) profile",
        fr: "Fiche Pois mascate (Mucuna pruriens)",
      },
      {
        href: "/herbs/st-johns-wort",
        en: "St. John's Wort monograph",
        fr: "Fiche Millepertuis",
      },
      {
        href: "/herbs/rhodiola",
        en: "Rhodiola profile",
        fr: "Fiche Rhodiole",
      },
      {
        href: "/herb-drug-interactions",
        en: "Open interaction checker",
        fr: "Ouvrir le vérificateur",
      },
    ],
  },
  {
    slug: "herbs-and-nsaids-acetaminophen",
    status: "published",
    updated: "2026-12-09",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-09",
    en: {
      title:
        "Herbs with NSAIDs (ibuprofen, naproxen, aspirin) and acetaminophen (Tylenol): bleeding, liver & kidney risks",
      metaTitle: "Herbs, NSAIDs & Acetaminophen: Bleeding & Liver Risks",
      metaDescription:
        "Additive GI bleeding with ibuprofen, aspirin, ginkgo, garlic, or willow bark, plus liver risks with acetaminophen and kidney stress from licorice.",
      intro:
        "Over-the-counter pain relievers are easy to underestimate when taken alongside herbal capsules. Nonsteroidal anti-inflammatory drugs (ibuprofen, naproxen, aspirin, celecoxib) carry gastrointestinal, platelet, and kidney risks, whereas acetaminophen (Tylenol / paracetamol) has a narrow hepatic safety margin — and common botanicals overlap directly with each organ system.",
      sections: [
        {
          heading:
            "NSAIDs + antiplatelet or salicylate herbs: compounding GI bleeding",
          paragraphs: [
            "NSAIDs irritate the gastric mucosa and impair platelet thromboxane signaling (most strongly with aspirin and non-selective NSAIDs like ibuprofen or naproxen). Pairing them with botanicals that inhibit platelet aggregation — including ginkgo biloba, concentrated garlic or ginger extracts, high-bioavailability turmeric/curcumin, feverfew, and dong quai — adds overlapping bleeding risk, particularly in older adults or people with a history of ulcers.",
            "Salicylate-containing herbs such as white willow bark (Salix spp.) and meadowsweet (Filipendula ulmaria) act on the same anti-inflammatory pathway as aspirin. Taking willow bark or meadowsweet alongside ibuprofen, naproxen, or low-dose aspirin creates therapeutic duplication that raises gastritis, ulcer, and bleeding risk.",
          ],
        },
        {
          heading:
            "Acetaminophen (Tylenol) + hepatotoxic botanicals: guarding liver reserve",
          paragraphs: [
            "Acetaminophen is safe within strict daily limits for healthy adults, yet overdose or depleted hepatic glutathione remains a leading cause of acute liver injury. Combining regular acetaminophen use with botanicals linked to NIH LiverTox drug-induced liver injury (DILI) — such as kava, concentrated green tea catechin (EGCG) capsules, pyrrolizidine-alkaloid comfrey, black cohosh, or chaparral — adds separate hepatic stress.",
            "Even when each product alone appears modest, overlapping liver signals complicate diagnosis if transaminases rise. Always count hidden acetaminophen in multi-symptom cold remedies and avoid concentrated weight-loss or 'pain-relief' botanical stacks during repeated acetaminophen dosing.",
          ],
        },
        {
          heading:
            "Kidney perfusion and blood-pressure risks with NSAIDs + licorice or diuretic herbs",
          paragraphs: [
            "NSAIDs constrict afferent renal arterioles by blocking protective prostaglandins, which can reduce kidney filtration and blunt antihypertensive therapy — especially when combined with diuretics or ACE inhibitors/ARBs ('triple whammy' risk).",
            "Whole licorice root (Glycyrrhiza glabra containing glycyrrhizin) promotes sodium retention, potassium loss, and elevated blood pressure, directly opposing blood-pressure control and compounding NSAID renal strain. High-oxalate concentrated herbs (such as heavy chaga mushroom powders) and harsh herbal diuretics also merit caution whenever NSAIDs are used regularly.",
          ],
        },
        {
          heading: "Red-flag symptoms and practical pharmacy checks",
          paragraphs: [
            "Watch for warning signs that require prompt medical assessment: black or tarry stools, coffee-ground vomiting, severe stomach pain, unusual bruising, dark urine, yellowing of the eyes or skin, or sudden ankle swelling and reduced urination.",
            "Before adding a joint, headache, or muscle-recovery herb to an NSAID or acetaminophen routine, confirm the exact dose, form (food spice vs standardized capsule), and kidney/liver baseline with your pharmacist.",
          ],
        },
      ],
      sources: [
        FDA_ACETAMINOPHEN,
        NCCIH_GINKGO,
        NCCIH_GARLIC,
        NCCIH_TURMERIC,
        EMA_WILLOW_BARK,
        LIVERTOX_HOME,
        {
          label:
            "PubMed — Herbal medication: potential for adverse interactions with analgesic drugs (PMID 12472978)",
          url: "https://pubmed.ncbi.nlm.nih.gov/12472978/",
        },
      ],
    },
    fr: {
      title:
        "Plantes avec les AINS (ibuprofène, naproxène, aspirine) et l'acétaminophène (Tylenol) : saignements, foie et reins",
      metaTitle: "Plantes, AINS et acétaminophène : saignements et foie",
      metaDescription:
        "Risque hémorragique digestif avec ibuprofène, aspirine, ginkgo, ail ou saule blanc, cumul hépatotoxique avec l'acétaminophène et vigilance rénale.",
      intro:
        "Les analgésiques vendus sans ordonnance sont souvent banalisés lorsqu'on y ajoute des gélules de plantes. Les anti-inflammatoires non stéroïdiens (ibuprofène, naproxène, aspirine, célécoxib) fragilisent l'estomac, les plaquettes et les reins, tandis que l'acétaminophène (Tylenol / paracétamol) possède une marge hépatique étroite : plusieurs plantes courantes touchent précisément ces mêmes organes.",
      sections: [
        {
          heading:
            "AINS + plantes antiplaquettaires ou salicylées : cumul hémorragique digestif",
          paragraphs: [
            "Les AINS irritent la muqueuse gastrique et freinent l'agrégation plaquettaire (surtout l'aspirine, l'ibuprofène et le naproxène). Les combiner à des extraits concentrés de ginkgo biloba, d'ail, de gingembre, de curcuma/curcumine à forte biodisponibilité, de grande camomille ou d'angélique chinoise additionne le risque d'ecchymoses et de saignement digestif, surtout chez les personnes âgées ou ayant des antécédents d'ulcère.",
            "Les plantes salicylées comme l'écorce de saule blanc (Salix spp.) et la reine-des-prés (Filipendula ulmaria) agissent sur une voie proche de l'aspirine : les associer à un AINS ou à l'aspirine crée un doublon thérapeutique qui majore l'irritation gastrique et le risque hémorragique.",
          ],
        },
        {
          heading:
            "Acétaminophène (Tylenol) + plantes hépatotoxiques : protéger la réserve hépatique",
          paragraphs: [
            "L'acétaminophène est bien toléré dans les limites quotidiennes recommandées, mais le dépassement de dose ou la déplétion en glutathion reste une cause majeure d'atteinte hépatique aiguë. L'associer de façon répétée à des plantes documentées dans NIH LiverTox — kava, extraits concentrés de thé vert (EGCG), consoude (alcaloïdes pyrrolizidiniques), actée à grappes noires ou chaparral — introduit un stress hépatique additionnel.",
            "Comptabilisez toujours l'acétaminophène caché dans les médicaments contre le rhume et évitez d'empiler des formules concentrées « minceur » ou « douleurs » lorsque vous prenez régulièrement de l'acétaminophène.",
          ],
        },
        {
          heading:
            "Perfusion rénale et tension : AINS + réglisse ou plantes diurétiques",
          paragraphs: [
            "Les AINS réduisent les prostaglandines rénales protectrices, pouvant abaisser la filtration rénale et contrer les antihypertenseurs, surtout en présence de diurétiques ou d'inhibiteurs du système rénine-angiotensine.",
            "La réglisse entière (Glycyrrhiza glabra contenant de la glycyrrhizine) favorise la rétention sodée, la perte de potassium et l'hypertension, aggravant la charge rénale et tensionnelle sous AINS. Les extraits très riches en oxalates (comme les fortes doses de chaga) ou les diurétiques végétaux intenses imposent aussi la prudence.",
          ],
        },
        {
          heading: "Signes d'alerte et vérification en pharmacie",
          paragraphs: [
            "Consultez rapidement en cas de selles noires ou goudronneuses, vomissements foncés, douleur gastrique intense, ecchymoses inhabituelles, urines foncées, jaunisse ou diminution du volume urinaire.",
            "Avant d'ajouter un supplément articulaire ou antimigraineux à un traitement par AINS ou acétaminophène, faites valider la forme exacte (épice alimentaire vs extrait standardisé) et votre profil rénal et hépatique par votre pharmacien.",
          ],
        },
      ],
      sources: [
        FDA_ACETAMINOPHEN,
        NCCIH_GINKGO,
        NCCIH_GARLIC,
        NCCIH_TURMERIC,
        EMA_WILLOW_BARK,
        LIVERTOX_HOME,
        {
          label:
            "PubMed — Plantes médicinales et interactions avec les analgésiques (PMID 12472978)",
          url: "https://pubmed.ncbi.nlm.nih.gov/12472978/",
        },
      ],
    },
    related: [
      {
        href: "/herbs/ginkgo-biloba",
        en: "Ginkgo Biloba monograph",
        fr: "Fiche Ginkgo biloba",
      },
      {
        href: "/herbs/willow-bark",
        en: "Willow Bark profile",
        fr: "Fiche Écorce de saule",
      },
      {
        href: "/herbs/meadowsweet",
        en: "Meadowsweet profile",
        fr: "Fiche Reine-des-prés",
      },
      {
        href: "/guides/liver-safety-and-herbal-supplements",
        en: "Liver safety & LiverTox guide",
        fr: "Guide sécurité hépatique (LiverTox)",
      },
      {
        href: "/guides/herbs-and-kidney-safety",
        en: "Herbs & kidney safety guide",
        fr: "Guide plantes et santé rénale",
      },
    ],
  },
  {
    slug: "cbd-cannabidiol-drug-interactions-safety",
    status: "published",
    updated: "2026-12-09",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-09",
    en: {
      title:
        "CBD (cannabidiol) drug interactions & safety: CYP2C19, CYP3A4, liver enzymes & labeling limits",
      metaTitle: "CBD Drug Interactions: CYP2C19, CYP3A4 & Liver Safety",
      metaDescription:
        "How cannabidiol inhibits CYP2C19 and CYP3A4: clobazam sedation, valproate liver enzymes, warfarin INR, tacrolimus levels, and Health Canada cautions.",
      intro:
        "Cannabidiol (CBD) does not produce the intoxication associated with THC, which leads many people to assume it cannot interact with prescriptions. Yet clinical pharmacology from the FDA-approved cannabidiol label (Epidiolex) and Health Canada advisories proves that CBD meaningfully inhibits liver enzymes, elevates narrow-therapeutic-index drugs, and adds liver-enzyme risk with specific medicines.",
      sections: [
        {
          heading:
            "How CBD alters drug metabolism: CYP2C19, CYP3A4, UGT & P-gp",
          paragraphs: [
            "CBD is both metabolized by and acts as an inhibitor of key cytochrome P450 enzymes — most prominently CYP2C19 and CYP3A4 — alongside UGT glucuronidation enzymes (UGT1A9, UGT2B7) and drug transporters in preclinical and human studies. Clinicians often compare high-dose CBD to the 'grapefruit effect' because blocking these pathways slows the clearance of co-administered medications.",
            "Interaction magnitude depends strongly on dose, duration, and formulation (prescription oral solution vs retail oils, gummies, or capsules). However, clinically documented interactions have occurred even with over-the-counter CBD oils when paired with sensitive medications.",
          ],
        },
        {
          heading:
            "Proven prescription interactions: clobazam, valproate, warfarin & transplant drugs",
          paragraphs: [
            "In FDA Epidiolex prescribing information, CBD's CYP2C19 inhibition increases levels of clobazam's active metabolite (N-desmethylclobazam) roughly three-fold, driving excessive sedation, drowsiness, and fall or pneumonia risk unless clobazam is dose-adjusted. With valproate (valproic acid), co-administration substantially increases the incidence of elevated liver transaminases (ALT/AST > 3x upper limit of normal), requiring baseline and periodic liver-function testing.",
            "Human case reports and clinical pharmacology trials also document elevated warfarin INR with bleeding risk (CYP2C9/CYP3A4 inhibition) and sharp rises in tacrolimus or cyclosporine trough levels (CYP3A4/P-gp inhibition) in transplant recipients, risking acute kidney injury or neurotoxicity without close therapeutic drug monitoring.",
          ],
        },
        {
          heading:
            "Additive sedation with SSRIs, benzodiazepines & CNS depressants",
          paragraphs: [
            "Beyond liver-enzyme shifts, CBD adds pharmacodynamic drowsiness and psychomotor slowing when combined with benzodiazepines, sleep aids, opioids, sedating antihistamines, or alcohol. Several SSRIs and tricyclic antidepressants (such as citalopram, escitalopram, sertraline, or amitriptyline) also rely partly on CYP2C19 or CYP3A4, meaning CBD can raise both drug levels and side effects like fatigue, dizziness, or dry mouth.",
            "Avoid driving or operating machinery when starting CBD or combining it with any medication that causes drowsiness, and never change seizure, transplant, anticoagulant, or psychiatric doses on your own.",
          ],
        },
        {
          heading:
            "Health Canada Cannabis Act rules, purity & unlabeled THC cautions",
          paragraphs: [
            "In Canada, consumer CBD products are regulated under the Cannabis Act rather than the Natural Health Products Regulations (they do not carry an 8-digit NPN unless authorized under a separate prescription pathway). Purchasing only from provincially authorized legal retailers reduces the risk of pesticides, heavy metals, or mislabeled potency.",
            "Independent testing of unregulated online CBD products frequently reveals inaccurate CBD concentrations or undeclared delta-9-THC — an important hazard for people subject to workplace testing, driving rules, pregnancy, or THC sensitivity.",
          ],
        },
      ],
      sources: [
        FDA_EPIDIOLEX_LABEL,
        FDA_CBD_REGULATION,
        HC_CBD,
        HC_CANNABIS_EFFECTS,
        NCCIH_CANNABIS,
        {
          label:
            "PubMed — Systematic Review of Drug-Drug Interactions of THC, CBD & Cannabis (PMID 38868665)",
          url: "https://pubmed.ncbi.nlm.nih.gov/38868665/",
        },
      ],
    },
    fr: {
      title:
        "Interactions médicamenteuses et sécurité du CBD (cannabidiol) : CYP2C19, CYP3A4, foie et qualité",
      metaTitle: "Interactions du CBD : CYP2C19, CYP3A4 et foie",
      metaDescription:
        "Inhibition CYP2C19/CYP3A4 par le cannabidiol : sédation sous clobazam, transaminases avec valproate, INR sous warfarine et repères Santé Canada.",
      intro:
        "Parce que le cannabidiol (CBD) n'entraîne pas l'euphorie du THC, on le croit souvent dénué d'interactions médicamenteuses. Pourtant, les données cliniques de la monographie officielle du cannabidiol d'ordonnance (Epidiolex) et les avis de Santé Canada montrent que le CBD inhibe des enzymes hépatiques clés, élève les concentrations de médicaments sensibles et peut majorer les enzymes hépatiques.",
      sections: [
        {
          heading:
            "Mécanismes métaboliques : inhibition CYP2C19, CYP3A4, UGT et P-gp",
          paragraphs: [
            "Le CBD est métabolisé par le foie et inhibe plusieurs cytochromes P450 — au premier rang le CYP2C19 et le CYP3A4 — ainsi que certaines enzymes UGT (UGT1A9, UGT2B7) et transporteurs cellulaires. Les cliniciens comparent souvent le CBD à forte dose à l'« effet pamplemousse » parce qu'il ralentit l'élimination d'autres médicaments.",
            "L'ampleur de l'interaction dépend de la dose, de la durée et de la formulation, mais des interactions cliniques ont déjà été rapportées avec des huiles de CBD en vente libre associées à des traitements à marge thérapeutique étroite.",
          ],
        },
        {
          heading:
            "Interactions documentées : clobazam, valproate, warfarine et greffe",
          paragraphs: [
            "D'après la monographie FDA d'Epidiolex, l'inhibition du CYP2C19 par le CBD multiplie environ par trois l'exposition au métabolite actif du clobazam (N-desméthylclobazam), augmentant fortement la somnolence et la sédation sans ajustement de dose. En association avec le valproate (acide valproïque), le risque d'élévation des transaminases hépatiques (ALT/AST) augmente nettement, imposant une surveillance biologique du foie.",
            "Des cas cliniques et essais pharmacocinétiques documentent aussi une hausse de l'INR et du risque de saignement sous warfarine, ainsi qu'une élévation marquée des concentrations de tacrolimus ou de ciclosporine chez les patients greffés (risque de néphrotoxicité et de neurotoxicité sans suivi thérapeutique rapproché).",
          ],
        },
        {
          heading:
            "Sédation additive avec ISRS, benzodiazépines et dépresseurs du SNC",
          paragraphs: [
            "Outre les interactions enzymatiques, le CBD ajoute un effet sédatif lorsqu'il est combiné aux benzodiazépines, somnifères, opioïdes, antihistaminiques sédatifs ou à l'alcool. Plusieurs antidépresseurs ISRS (citalopram, escitalopram, sertraline) dépendent aussi partiellement du CYP2C19 ou du CYP3A4, exposant à plus de fatigue ou d'étourdissements.",
            "Évitez de conduire après l'introduction du CBD ou lors d'un cumul avec un médicament sédatif, et ne modifiez jamais seul la posologie d'un antiépileptique, d'un anticoagulant ou d'un immunosuppresseur.",
          ],
        },
        {
          heading:
            "Cadre de la Loi sur le cannabis au Canada et présence cachée de THC",
          paragraphs: [
            "Au Canada, les produits de consommation contenant du CBD relèvent de la Loi sur le cannabis et non du Règlement sur les produits de santé naturels (ils ne portent pas de NPN à 8 chiffres). S'approvisionner uniquement dans un circuit provincial autorisé (comme la SQDC au Québec) limite les risques de contaminants et d'étiquetage trompeur.",
            "Les analyses de produits achetés sur des sites non réglementés révèlent fréquemment des teneurs en CBD inexactes ou des traces non déclarées de THC, un enjeu important en cas de conduite, de dépistage professionnel ou de grossesse.",
          ],
        },
      ],
      sources: [
        FDA_EPIDIOLEX_LABEL,
        FDA_CBD_REGULATION,
        HC_CBD,
        HC_CANNABIS_EFFECTS,
        NCCIH_CANNABIS,
        {
          label:
            "PubMed — Revue systématique des interactions du THC, du CBD et du cannabis (PMID 38868665)",
          url: "https://pubmed.ncbi.nlm.nih.gov/38868665/",
        },
      ],
    },
    related: [
      {
        href: "/herbs/cbd-analgesic",
        en: "CBD (Cannabidiol) monograph",
        fr: "Fiche CBD (Cannabidiol)",
      },
      {
        href: "/guides/herbs-and-blood-thinners",
        en: "Herbs & blood thinners guide",
        fr: "Guide plantes et anticoagulants",
      },
      {
        href: "/guides/herbs-and-immunosuppressants-transplant",
        en: "Transplant immunosuppressants guide",
        fr: "Guide immunosuppresseurs et greffe",
      },
      {
        href: "/guides/grapefruit-cyp3a4-drug-interactions",
        en: "Grapefruit & CYP3A4 guide",
        fr: "Guide pamplemousse et CYP3A4",
      },
      {
        href: "/herb-drug-interactions",
        en: "Open interaction checker",
        fr: "Ouvrir le vérificateur",
      },
    ],
  },
  {
    slug: "herbs-and-ppi-acid-reducers",
    status: "published",
    updated: "2026-12-09",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-09",
    en: {
      title:
        "Herbs and PPI acid reducers (omeprazole, pantoprazole): pH coatings, CYP2C19 & nutrient spacing",
      metaTitle: "Herbs & PPI Acid Reducers: Omeprazole Safety Guide",
      metaDescription:
        "Why PPIs trigger premature enteric peppermint dissolution, how St. John's wort lowers omeprazole via CYP2C19, mucilage spacing, and licorice risks.",
      intro:
        "Proton pump inhibitors (PPIs) — including omeprazole, pantoprazole, esomeprazole, and rabeprazole — raise stomach pH for 24 hours and rely heavily on hepatic CYP2C19 metabolism. That altered gastric chemistry changes how enteric-coated botanicals dissolve, how mucilage herbs coat the gut, and how micronutrients absorb.",
      sections: [
        {
          heading:
            "Elevated gastric pH and enteric-coated peppermint oil heartburn",
          paragraphs: [
            "Enteric-coated peppermint oil capsules (Mentha x piperita) are engineered to stay intact in acidic stomach juice and open only in the more alkaline small intestine to ease irritable bowel spasms. When a PPI suppresses stomach acid and raises intragastric pH, the enteric polymer can dissolve prematurely inside the stomach.",
            "Early release of menthol relaxes the lower esophageal sphincter and irritates the upper stomach, paradoxically triggering sharp heartburn or reflux in the very patients taking acid reducers. EMA HMPC monographs caution against co-administering enteric peppermint oil with antacids or acid-suppressing drugs without separating doses or reviewing alternatives with a clinician.",
          ],
        },
        {
          heading:
            "St. John's wort CYP2C19/CYP3A4 induction weakens PPI efficacy",
          paragraphs: [
            "Omeprazole, esomeprazole, and lansoprazole depend heavily on CYP2C19 and CYP3A4 for metabolic clearance. A classic human pharmacokinetic study demonstrated that St. John's wort (Hypericum perforatum) strongly induces both enzymes, markedly reducing omeprazole plasma exposure and risking breakthrough reflux or incomplete ulcer healing.",
            "Pantoprazole and rabeprazole have slightly different metabolic profiles, yet clinical references still caution against combining St. John's wort with PPI regimens without prescriber review.",
          ],
        },
        {
          heading:
            "Mucilage herbs (slippery elm, marshmallow, psyllium) & licorice vs DGL",
          paragraphs: [
            "Soothing demulcent herbs rich in viscous mucilage — slippery elm inner bark (Ulmus rubra), marshmallow root (Althaea officinalis), and psyllium husk — physically coat the gastrointestinal lining. Taken simultaneously with a morning PPI capsule, mucilage can slow dissolution or bind the tablet; separate oral medications by at least two hours.",
            "Reflux shoppers also frequently confuse whole licorice root (Glycyrrhiza glabra) with deglycyrrhizinated licorice (DGL). Whole licorice contains glycyrrhizin, which causes sodium retention, high blood pressure, and hypokalemia — particularly hazardous alongside long-term PPIs or diuretics — whereas DGL removes most glycyrrhizin.",
          ],
        },
        {
          heading:
            "Long-term PPI mineral & vitamin considerations (iron, magnesium, B12)",
          paragraphs: [
            "Prolonged gastric acid suppression can impair absorption of non-heme iron, vitamin B12, calcium carbonate, and — in FDA drug-safety alerts — serum magnesium. Adding high-tannin herbal teas (strong black or green tea, oak bark, uva ursi) directly with meals or iron supplements further binds dietary non-heme iron.",
            "Never stop a prescribed PPI abruptly without discussing rebound acid hypersecretion with your clinician or pharmacist; instead, review spacing windows, formulation choices, and periodic lab monitoring together.",
          ],
        },
      ],
      sources: [
        NCCIH_PEPPERMINT,
        EMA_PEPPERMINT_OIL,
        NCCIH_SJW,
        NCCIH_LICORICE,
        {
          label:
            "PubMed — St. John's wort induces CYP3A4 and CYP2C19 metabolism of omeprazole (PMID 15001970)",
          url: "https://pubmed.ncbi.nlm.nih.gov/15001970/",
        },
        HC_NHP,
      ],
    },
    fr: {
      title:
        "Plantes et antiacides IPP (oméprazole, pantoprazole) : gélules gastro-résistantes, CYP2C19 et espacement",
      metaTitle: "Plantes et IPP (oméprazole) : interactions et repères",
      metaDescription:
        "Dissolution précoce de la menthe poivrée gastro-résistante, induction CYP2C19 par le millepertuis, espacement des mucilages et réglisse vs DGL.",
      intro:
        "Les inhibiteurs de la pompe à protons (IPP) — oméprazole, pantoprazole, ésoméprazole, rabéprazole — élèvent durablement le pH gastrique et dépendent largement du CYP2C19 hépatique. Cette modification acide influe sur la dissolution des gélules végétales gastro-résistantes, l'espacement des mucilages et l'absorption de certains nutriments.",
      sections: [
        {
          heading:
            "pH gastrique élevé et dissolution précoce de la menthe poivrée",
          paragraphs: [
            "Les capsules gastro-résistantes d'huile essentielle de menthe poivrée (Mentha x piperita) sont conçues pour traverser un estomac acide et ne s'ouvrir que dans l'intestin grêle. Lorsqu'un IPP neutralise l'acidité gastrique, l'enrobage peut se dissoudre trop tôt dans l'estomac.",
            "La libération précoce du menthol relâche le sphincter inférieur de l'œsophage et provoque brûlures d'estomac ou reflux aggravé. Les monographies EMA HMPC recommandent d'éviter de prendre la menthe poivrée gastro-résistante en même temps que des antiacides ou antisécrétoires sans avis clinique.",
          ],
        },
        {
          heading:
            "Millepertuis et induction CYP2C19/CYP3A4 : perte d'effet des IPP",
          paragraphs: [
            "L'oméprazole, l'ésoméprazole et le lansoprazole sont fortement métabolisés par le CYP2C19 et le CYP3A4. Une étude pharmacocinétique humaine a montré que le millepertuis (Hypericum perforatum) induit ces deux voies, abaissant nettement les taux sanguins d'oméprazole au risque de voir réapparaître reflux ou ulcère.",
            "Même si le pantoprazole et le rabéprazole empruntent des voies légèrement différentes, l'association au millepertuis justifie toujours une validation pharmaceutique.",
          ],
        },
        {
          heading:
            "Mucilages (orme rouge, guimauve, psyllium) et réglisse entière vs DGL",
          paragraphs: [
            "Les plantes riches en mucilage visqueux — écorce interne d'orme rouge (Ulmus rubra), racine de guimauve (Althaea officinalis) et psyllium — tapissent la muqueuse digestive. Avalées au même moment qu'un comprimé d'IPP, elles peuvent freiner son absorption : espacez les médicaments oraux d'au moins deux heures.",
            "Attention aussi à ne pas confondre la réglisse entière (Glycyrrhiza glabra) et la réglisse déglycyrrhizinée (DGL). La glycyrrhizine de la réglisse entière provoque rétention sodée, hypertension et hypokaliémie — particulièrement problématique avec un IPP prolongé ou un diurétique — alors que la forme DGL en retire l'essentiel.",
          ],
        },
        {
          heading:
            "Absorption du fer, du magnésium et de la vitamine B12 sous IPP prolongé",
          paragraphs: [
            "Une baisse prolongée de l'acidité gastrique peut réduire l'absorption du fer non héminique, de la vitamine B12 et parfois du magnésium sérique. Boire des tisanes très riches en tanins (thé fort, busserole) au moment des repas ou des suppléments de fer limite encore davantage l'absorption du fer.",
            "N'arrêtez jamais brusquement un IPP prescrit sans avis médical afin d'éviter un rebond acide ; faites plutôt le point avec votre pharmacien sur les horaires de prise et les suivis biologiques utiles.",
          ],
        },
      ],
      sources: [
        NCCIH_PEPPERMINT,
        EMA_PEPPERMINT_OIL,
        NCCIH_SJW,
        NCCIH_LICORICE,
        {
          label:
            "PubMed — Induction CYP3A4/CYP2C19 de l'oméprazole par le millepertuis (PMID 15001970)",
          url: "https://pubmed.ncbi.nlm.nih.gov/15001970/",
        },
        HC_NHP_FR,
      ],
    },
    related: [
      {
        href: "/herbs/peppermint",
        en: "Peppermint profile",
        fr: "Fiche Menthe poivrée",
      },
      {
        href: "/herbs/marshmallow-root",
        en: "Marshmallow Root monograph",
        fr: "Fiche Racine de guimauve",
      },
      {
        href: "/herbs/slippery-elm",
        en: "Slippery Elm profile",
        fr: "Fiche Orme rouge",
      },
      {
        href: "/herbs/licorice-root",
        en: "Licorice Root safety profile",
        fr: "Fiche Racine de réglisse",
      },
      {
        href: "/herb-drug-interactions",
        en: "Open interaction checker",
        fr: "Ouvrir le vérificateur",
      },
    ],
  },
  {
    slug: "herbs-and-antibiotics",
    status: "published",
    updated: "2026-12-09",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-09",
    en: {
      title:
        "Herbs and antibiotics (ciprofloxacin, doxycycline, linezolid, macrolides): spacing, sunburns & enzyme shifts",
      metaTitle: "Herbs & Antibiotics: Absorption, Phototoxicity & MAOIs",
      metaDescription:
        "Spacing tannins and mucilage from ciprofloxacin or doxycycline, phototoxicity with St. John's wort, linezolid MAOI risk, CYP shifts, and probiotics.",
      intro:
        "An antibiotic course only clears an infection when blood and tissue drug concentrations stay reliably above target levels. Several botanicals interfere directly with antibiotic absorption, amplify severe UV skin reactions, alter hepatic clearance, or trigger dangerous neurotransmitter reactions with specialized antibiotics like linezolid.",
      sections: [
        {
          heading:
            "Mineral, tannin & mucilage binding with fluoroquinolones and tetracyclines",
          paragraphs: [
            "Fluoroquinolones (ciprofloxacin, levofloxacin) and tetracyclines (doxycycline, minocycline) chelate readily with divalent and trivalent cations — calcium, magnesium, iron, zinc, and aluminum — dropping oral absorption enough to risk treatment failure. Mineral-rich algae (sea moss, kelp, spirulina), shilajit resin, clay detoxes, high-tannin herbs, and viscous mucilage fibers (psyllium, slippery elm, marshmallow root) can similarly bind or delay tablet absorption.",
            "Pharmacists routinely recommend separating mineral-dense supplements, multivitamins, and mucilage or tannin botanicals from ciprofloxacin or doxycycline by at least 2 to 4 hours (check the exact spacing window printed on your prescription label).",
          ],
        },
        {
          heading:
            "Severe phototoxicity: doxycycline or ciprofloxacin + photosensitizing herbs",
          paragraphs: [
            "Doxycycline and fluoroquinolones are classic photosensitizing medications that can trigger painful blistering sunburns after brief UV exposure. Combining them with phototoxic botanicals — notably St. John's wort (hypericin), angelica, bergamot or citrus-peel essential oils (furanocoumarins/psoralens), and rue — sharply magnifies phototoxic skin injury.",
            "Avoid photosensitizing oral supplements and topical phototoxic citrus oils throughout treatment and for several days afterward, and use broad-spectrum sun protection outdoors.",
          ],
        },
        {
          heading:
            "Enzyme shifts & linezolid MAOI precautions (CYP3A4, rifampin, clarithromycin)",
          paragraphs: [
            "Macrolides such as clarithromycin and erythromycin strongly inhibit CYP3A4, while rifampin is one of medicine's most potent CYP450 inducers; meanwhile, St. John's wort induces CYP3A4/P-gp and goldenseal (berberine/hydrastine) or grapefruit inhibits CYP3A4. Combining enzyme-active herbs with macrolides, rifampin, or metronidazole complicates drug levels and liver or QT-interval safety (and alcohol-based herbal tinctures should be avoided alongside metronidazole).",
            "Linezolid is a unique oxazolidinone antibiotic that acts as a reversible monoamine oxidase inhibitor (MAOI). Pairing linezolid with serotonergic or adrenergic botanicals — such as St. John's wort, velvet bean (L-DOPA), bitter orange, yohimbe, or high-tyramine fermented extracts — carries a serious risk of serotonin syndrome or hypertensive crisis.",
          ],
        },
        {
          heading:
            "Timing probiotics alongside amoxicillin or broad-spectrum courses",
          paragraphs: [
            "Selected probiotic strains (such as Lactobacillus rhamnosus GG or the yeast Saccharomyces boulardii) have clinical evidence supporting reduced risk of antibiotic-associated diarrhea during broad-spectrum courses like amoxicillin-clavulanate. Because antibacterial drugs can inactivate live bacterial probiotics taken in the exact same swallow, pharmacists generally advise separating bacterial probiotics from the antibiotic dose by at least 2 hours.",
            "NCCIH and FDA advisories emphasize that probiotics are not universally risk-free: people who are severely immunocompromised, critically ill, or have central venous catheters should consult their medical team before taking live microbial supplements.",
          ],
        },
      ],
      sources: [
        NCCIH_SJW,
        NCCIH_GOLDENSEAL,
        NCCIH_PROBIOTICS,
        {
          label:
            "PubMed — Drug-Induced Phototoxicity: A Systematic Review (PMID 30003982)",
          url: "https://pubmed.ncbi.nlm.nih.gov/30003982/",
        },
        {
          label:
            "PubMed — Serotonin Syndrome by Drug Interactions with Linezolid (PMID 32901348)",
          url: "https://pubmed.ncbi.nlm.nih.gov/32901348/",
        },
        HC_NHP,
      ],
    },
    fr: {
      title:
        "Plantes et antibiotiques (ciprofloxacine, doxycycline, linézolide, macrolides) : espacement, soleil et CYP",
      metaTitle: "Plantes et antibiotiques : absorption et phototoxicité",
      metaDescription:
        "Espacement avec ciprofloxacine ou doxycycline, phototoxicité du millepertuis, risque IMAO du linézolide, modulations CYP3A4 et probiotiques.",
      intro:
        "Un traitement antibiotique ne guérit efficacement une infection que si ses concentrations sanguines et tissulaires demeurent suffisantes. Certaines plantes bloquent l'absorption digestive des comprimés, déclenchent des réactions cutanées sévères au soleil, modifient le métabolisme hépatique ou exposent à un syndrome sérotoninergique avec des antibiotiques particuliers comme le linézolide.",
      sections: [
        {
          heading:
            "Chélation et espacement avec les fluoroquinolones et les tétracyclines",
          paragraphs: [
            "Les fluoroquinolones (ciprofloxacine, lévofloxacine) et les tétracyclines (doxycycline, minocycline) forment des complexes insolubles avec les minéraux (calcium, magnésium, fer, zinc), réduisant parfois suffisamment l'absorption pour provoquer un échec thérapeutique. Les algues riches en minéraux (mousse d'Irlande, varech), le shilajit, les argiles, les plantes riches en tanins et les mucilages (psyllium, orme rouge, guimauve) peuvent aussi freiner l'absorption.",
            "Les pharmaciens recommandent généralement d'espacer les suppléments minéraux, mucilages ou plantes tanniques d'au moins 2 à 4 heures par rapport à la ciprofloxacine ou à la doxycycline (vérifiez toujours la consigne exacte de votre ordonnance).",
          ],
        },
        {
          heading:
            "Phototoxicité sévère : doxycycline ou ciprofloxacine + plantes photosensibilisantes",
          paragraphs: [
            "La doxycycline et les fluoroquinolones provoquent fréquemment des réactions phototoxiques au soleil (coups de soleil intenses, cloques, éruptions). Les associer à des plantes photosensibilisantes — millepertuis (hypéricine), angélique, huiles essentielles de bergamote ou d'agrumes riches en furanocoumarines, rue — amplifie fortement les brûlures cutanées.",
            "Évitez les suppléments oraux photosensibilisants et les huiles essentielles d'agrumes sur la peau pendant toute la cure, et protégez-vous du soleil.",
          ],
        },
        {
          heading:
            "Enzymes CYP3A4, teintures alcooliques et risque IMAO du linézolide",
          paragraphs: [
            "La clarithromycine et l'érythromycine inhibent fortement le CYP3A4 alors que la rifampicine est un puissant inducteur enzymatique ; en parallèle, le millepertuis induit le CYP3A4/P-gp et l'hydraste du Canada ou le pamplemousse l'inhibent. Évitez aussi les teintures hydroalcooliques de plantes pendant un traitement par métronidazole.",
            "Le linézolide possède une activité inhibitrice réversible de la monoamine oxydase (IMAO). L'associer à des plantes sérotoninergiques ou adrénergiques — millepertuis, pois mascate (L-DOPA), orange amère, yohimbé ou extraits fermentés riches en tyramine — expose à un syndrome sérotoninergique ou à une poussée hypertensive grave.",
          ],
        },
        {
          heading: "Quand espacer les probiotiques pendant une antibiothérapie",
          paragraphs: [
            "Certaines souches probiotiques (comme Lactobacillus rhamnosus GG ou la levure Saccharomyces boulardii) sont soutenues par des essais cliniques pour réduire la diarrhée associée aux antibiotiques tels que l'amoxicilline-clavulanate. Afin d'éviter que l'antibiotique n'inactive les bactéries vivantes, espacez les probiotiques bactériens d'au moins 2 heures.",
            "Le NCCIH et la FDA rappellent que les probiotiques vivants exigent un avis médical préalable chez les personnes gravement immunodéprimées, hospitalisées en soins critiques ou porteuses d'un cathéter veineux central.",
          ],
        },
      ],
      sources: [
        NCCIH_SJW,
        NCCIH_GOLDENSEAL,
        NCCIH_PROBIOTICS,
        {
          label:
            "PubMed — Phototoxicité médicamenteuse : revue systématique (PMID 30003982)",
          url: "https://pubmed.ncbi.nlm.nih.gov/30003982/",
        },
        {
          label:
            "PubMed — Syndrome sérotoninergique et interactions avec le linézolide (PMID 32901348)",
          url: "https://pubmed.ncbi.nlm.nih.gov/32901348/",
        },
        HC_NHP_FR,
      ],
    },
    related: [
      {
        href: "/herbs/st-johns-wort",
        en: "St. John's Wort monograph",
        fr: "Fiche Millepertuis",
      },
      {
        href: "/herbs/goldenseal",
        en: "Goldenseal profile",
        fr: "Fiche Hydraste du Canada",
      },
      {
        href: "/herbs/psyllium",
        en: "Psyllium profile",
        fr: "Fiche Psyllium",
      },
      {
        href: "/guides/grapefruit-cyp3a4-drug-interactions",
        en: "Grapefruit & CYP3A4 guide",
        fr: "Guide pamplemousse et CYP3A4",
      },
      {
        href: "/herb-drug-interactions",
        en: "Open interaction checker",
        fr: "Ouvrir le vérificateur",
      },
    ],
  },
];

/**
 * Bilingual liver detox myths & hepatotoxicity guide — paired alongside
 * `liver-safety-and-herbal-supplements` in the "Medications & special situations"
 * category, with dedicated Canadian/Quebec regulatory & poison-control context.
 */
export const LIVER_DETOX_SAFETY_GUIDES: Guide[] = [
  {
    slug: "liver-detox-herbs-myths-and-safety",
    status: "published",
    updated: "2026-12-09",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-12-09",
    en: {
      title:
        "Liver detox herbs: myths, hepatotoxic cleanses & what clinical evidence actually shows",
      metaTitle: "Liver Detox Herbs: Myths, Hepatotoxicity & Evidence",
      metaDescription:
        "Why healthy livers do not need cleanses, what clinical data show for milk thistle, artichoke, and boldo, LiverTox DILI hazards, and NPN verification.",
      intro:
        "Commercial 'liver detox' teas, ampoules, and multi-herb cleanses are among the most aggressively marketed botanical products in North America. Yet clinical hepatology and NIH NCCIH reviews are blunt: a healthy liver continuously detoxifies metabolic waste on its own, no cleanse flushes stored toxins, and some 'detox' supplements are documented causes of acute liver injury.",
      sections: [
        {
          heading:
            "Why a healthy liver detoxifies continuously without commercial cleanses",
          paragraphs: [
            "The liver does not accumulate sludge like a clogged filter that needs periodic rinsing. Hepatocytes continuously transform drugs, alcohol, hormones, and metabolic byproducts through phase I (cytochrome P450) and phase II conjugation enzymes so the body excretes them in bile or urine.",
            "NIH NCCIH reviews conclude that no compelling human clinical trials demonstrate that commercial detoxes, juice cleanses, or multi-herb flush kits improve liver function or eliminate toxins in healthy adults. Proven liver protection rests on limiting alcohol, managing metabolic health and viral hepatitis screening, and avoiding unnecessary chemical or supplement overload.",
          ],
        },
        {
          heading:
            "Clinical reality for milk thistle, artichoke, dandelion & boldo",
          paragraphs: [
            "Milk thistle (Silybum marianum / silymarin) is the best-studied liver herb, yet NCCIH notes that large, rigorous human clinical trials have produced mixed or inconclusive results for chronic liver disease — and none prove it 'detoxifies' a healthy liver. Artichoke leaf (Cynara cardunculus) and dandelion root (Taraxacum officinale) carry EMA HMPC traditional-use monographs for mild dyspepsia, bloating, or temporary loss of appetite, not liver toxin clearance.",
            "Boldo leaf (Peumus boldus) is traditionally used for mild digestive spasms in EMA monographs, but its essential oil contains ascaridole — a toxic compound — and EMA explicitly restricts boldo use to short courses (maximum 2 weeks), excluding people with liver disease, bile-duct obstruction, or gallstones.",
          ],
        },
        {
          heading:
            "The paradox: NIH LiverTox hepatotoxicity in commercial 'detox' formulas",
          paragraphs: [
            "Herbal and dietary supplements represent one of the fastest-growing categories of drug-induced liver injury (DILI) tracked by NIH LiverTox. Multi-ingredient 'cleanse', 'slimming', and 'liver-burn' capsules frequently pack concentrated green tea catechin extracts (EGCG), piperine-enhanced turmeric/curcumin, Garcinia cambogia, greater celandine (Chelidonium majus), kava, or pyrrolizidine-alkaloid comfrey — all linked to clinically apparent acute hepatitis or liver failure cases.",
            "Combining multiple concentrated botanicals inside proprietary blends makes adverse reactions harder to predict and harder for physicians to diagnose when liver enzymes spike or jaundice develops.",
          ],
        },
        {
          heading:
            "Health Canada NPN verification & when to contact a pharmacist or poison center",
          paragraphs: [
            "In Canada, verify any natural health product in Health Canada's Licensed Natural Health Products Database (LNHPD / BDPSNH) using its 8-digit NPN to confirm authorized ingredients, exact dosage form, and mandatory liver or gallbladder cautions — keeping in mind that an NPN checks quality and labeled traditional claims rather than proving clinical 'detox' efficacy.",
            "Stop any supplement immediately and seek prompt medical care if you notice yellowing of the skin or eyes, dark tea-colored urine, pale stools, persistent nausea, or right-upper abdominal pain. In Quebec, pharmacists can review your full bottle list, and the Centre antipoison du Québec (1-800-463-5060) provides free 24/7 toxicology guidance.",
          ],
        },
      ],
      sources: [
        NCCIH_DETOX,
        NCCIH_MILK_THISTLE,
        NCCIH_DANDELION,
        EMA_ARTICHOKE,
        EMA_BOLDO,
        LIVERTOX_GREEN_TEA,
        LIVERTOX_TURMERIC,
        LIVERTOX_KAVA,
        LIVERTOX_COMFREY,
        NCCIH_GARCINIA,
        NCCIH_BLACK_COHOSH,
        HC_LNHPD,
        QUEBEC_CAPQ,
        {
          label:
            "PubMed — Liver Injury from Herbal and Dietary Supplements (PMID 27677775)",
          url: "https://pubmed.ncbi.nlm.nih.gov/27677775/",
        },
      ],
    },
    fr: {
      title:
        "Détox du foie : mythes, plantes hépatotoxiques et preuves cliniques",
      metaTitle: "Détox du foie : mythes, plantes à risque et preuves",
      metaDescription:
        "Pourquoi un foie sain se détoxifie seul, preuves sur chardon-Marie, artichaut et boldo, risques LiverTox des cures détox, NPN Santé Canada et CAPQ.",
      intro:
        "Les ampoules, tisanes et « cures détox du foie » figurent parmi les produits naturels les plus vendus au Québec et en francophonie, notamment après les fêtes ou aux changements de saison. Pourtant, l'hépatologie clinique et le NIH NCCIH sont unanimes : un foie en bonne santé se détoxifie en continu sans cure, et plusieurs suppléments « détox » concentrés sont eux-mêmes responsables d'hépatites toxiques.",
      sections: [
        {
          heading: "Pourquoi un foie sain n'a pas besoin de « cure détox »",
          paragraphs: [
            "Le foie ne fonctionne pas comme un filtre encrassé qu'il faudrait rincer périodiquement. Ses cellules transforment en permanence les médicaments, l'alcool, les hormones et les déchets métaboliques grâce aux enzymes de phase I (cytochromes P450) et de phase II pour les éliminer dans la bile et l'urine.",
            "Les synthèses du NIH NCCIH confirment qu'aucun essai clinique rigoureux ne démontre qu'une cure détox, un jeûne aux jus ou un complexe de plantes améliore la fonction hépatique ou « nettoie » un foie sain. Les mesures réellement appuyées par les preuves demeurent la modération face à l'alcool, l'équilibre métabolique, la vaccination contre les hépatites et la prudence envers les suppléments concentrés inutiles.",
          ],
        },
        {
          heading:
            "Ce que montrent vraiment les preuves : chardon-Marie, artichaut, pissenlit et boldo",
          paragraphs: [
            "Le chardon-Marie (Silybum marianum / silymarine) est la plante hépatique la plus étudiée, mais le NCCIH souligne que les grands essais cliniques rigoureux donnent des résultats mitigés ou non concluants dans les maladies chroniques du foie — sans preuve d'effet « détox » chez un adulte en santé. La feuille d'artichaut (Cynara cardunculus) et la racine de pissenlit (Taraxacum officinale) disposent de monographies EMA HMPC d'usage traditionnel pour la digestion lente, les ballonnements ou la perte d'appétit passagère, et non pour épurer des toxines.",
            "La feuille de boldo (Peumus boldus) est traditionnellement employée pour l'inconfort digestif bénin, mais son huile essentielle contient de l'ascaridole, un composé toxique : l'EMA limite strictement son usage à 2 semaines et la déconseille en cas de maladie du foie, d'obstruction biliaire ou de calculs biliaires.",
          ],
        },
        {
          heading:
            "Le paradoxe des cures « détox » : atteintes hépatiques documentées (NIH LiverTox)",
          paragraphs: [
            "Les suppléments à base de plantes constituent aujourd'hui l'une des causes en croissance d'atteinte hépatique induite par les produits de santé (DILI) recensées dans la base NIH LiverTox. Plusieurs formules commerciales « détox » ou « brûle-graisses » concentrent des extraits de thé vert riches en EGCG, du curcuma potentialisé à la pipérine, du Garcinia cambogia, de la grande chélidoine (Chelidonium majus), du kava ou de la consoude — tous associés à des cas documentés d'hépatite aiguë.",
            "Empiler plusieurs extraits concentrés dans une même ampoule ou gélule complique l'identification du produit responsable en cas d'élévation des transaminases ou d'ictère.",
          ],
        },
        {
          heading:
            "Vérification NPN (Santé Canada), pharmacien au Québec et Centre antipoison",
          paragraphs: [
            "Avant d'acheter un produit naturel au Canada, vérifiez son numéro NPN à 8 chiffres dans la Base de données des produits de santé naturels homologués (BDPSNH) de Santé Canada afin de contrôler la liste exacte des ingrédients, les ratios d'extraction et les mises en garde hépatiques ou biliaires — en gardant à l'esprit qu'un NPN confirme l'homologation d'allégations traditionnelles et de qualité, non l'efficacité clinique d'une « détox ».",
            "Cessez immédiatement le produit et consultez sans délai en cas de jaunisse, d'urines foncées couleur thé, de selles pâles, de nausées persistantes ou de douleur sous les côtes droites. Au Québec, votre pharmacien communautaire peut réviser vos flacons gratuitement avec votre dossier médicamenteux, et le Centre antipoison du Québec (1 800 463-5060) répond 24 h/24 en cas d'intoxication suspectée.",
          ],
        },
      ],
      sources: [
        NCCIH_DETOX,
        NCCIH_MILK_THISTLE,
        NCCIH_DANDELION,
        EMA_ARTICHOKE,
        EMA_BOLDO,
        LIVERTOX_GREEN_TEA,
        LIVERTOX_TURMERIC,
        LIVERTOX_KAVA,
        LIVERTOX_COMFREY,
        NCCIH_GARCINIA,
        NCCIH_BLACK_COHOSH,
        HC_LNHPD_FR,
        QUEBEC_CAPQ,
        {
          label:
            "PubMed — Atteintes hépatiques liées aux plantes et suppléments (PMID 27677775)",
          url: "https://pubmed.ncbi.nlm.nih.gov/27677775/",
        },
      ],
    },
    related: [
      {
        href: "/guides/liver-safety-and-herbal-supplements",
        en: "Liver safety & NIH LiverTox grades",
        fr: "Guide sécurité hépatique (NIH LiverTox)",
      },
      {
        href: "/herbs/milk-thistle",
        en: "Milk Thistle monograph",
        fr: "Fiche Chardon-Marie",
      },
      {
        href: "/herbs/artichoke",
        en: "Artichoke Leaf profile",
        fr: "Fiche Artichaut",
      },
      {
        href: "/herbs/boldo-leaf",
        en: "Boldo Leaf safety profile",
        fr: "Fiche Boldo",
      },
      {
        href: "/npn-checker",
        en: "Verify a Health Canada NPN",
        fr: "Vérifier un numéro NPN Santé Canada",
      },
    ],
  },
];

export const CLINICAL_SAFETY_GUIDES: Guide[] = [
  ...DRUG_CLASS_SAFETY_GUIDES,
  ...LIVER_DETOX_SAFETY_GUIDES,
];
