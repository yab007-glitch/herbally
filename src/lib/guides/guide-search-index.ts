export interface GuideSearchEntry {
  slug: string;
  titleEn: string;
  titleFr: string;
  subEn: string;
  subFr: string;
  keywords: string;
}

/**
 * Lightweight client-safe guide metadata index for CommandPalette search.
 * Kept separate from `guides.ts` so full prose guides are never pulled into client bundles.
 */
export const GUIDE_SEARCH_INDEX: readonly GuideSearchEntry[] = [
  {
    slug: "how-to-check-an-interaction",
    titleEn: "How to check a herb–drug interaction safely",
    titleFr: "Comment vérifier une interaction plante–médicament",
    subEn: "Reading severity tiers & preparing pharmacist questions",
    subFr: "Comprendre les niveaux de risque et préparer vos questions",
    keywords: "check interaction checker warning severe pharmacist",
  },
  {
    slug: "how-to-read-herb-evidence",
    titleEn: "How to read herb evidence: traditional vs clinical",
    titleFr: "Comment lire les niveaux de preuve sur les plantes",
    subEn: "Grades A, B, C, Trad, D and trial hierarchy explained",
    subFr: "Niveaux A, B, C, Trad, D et hiérarchie des essais cliniques",
    keywords: "evidence grade clinical trials rct meta-analysis traditional",
  },
  {
    slug: "how-the-dosage-calculator-works",
    titleEn: "How adult herbal reference doses work (18+)",
    titleFr: "Comment fonctionne la référence posologique adulte",
    subEn: "Unscaled monograph ranges and why weight/age aren't scaled",
    subFr: "Plages de monographies adultes non ajustées selon le poids",
    keywords: "dosage calculator dose reference adult 18+ monograph",
  },
  {
    slug: "herbs-and-blood-thinners",
    titleEn: "Herbs and blood thinners: bleeding interactions",
    titleFr: "Plantes et anticoagulants : risques hémorragiques",
    subEn: "Warfarin, apixaban, rivaroxaban, clopidogrel & aspirin",
    subFr: "Warfarine, apixaban, rivaroxaban, clopidogrel et aspirine",
    keywords: "warfarin coumadin doac apixaban rivaroxaban bleeding thinners",
  },
  {
    slug: "herbs-for-sleep-and-anxiety",
    titleEn: "Herbs for sleep & anxiety: what evidence shows",
    titleFr: "Plantes pour le sommeil et l'anxiété : preuves",
    subEn: "Valerian, passionflower, chamomile, lavender & sedative cautions",
    subFr: "Valériane, passiflore, camomille, lavande et cumul sédatif",
    keywords: "sleep insomnia anxiety stress valerian chamomile passionflower",
  },
  {
    slug: "herbs-to-stop-before-surgery",
    titleEn: "Herbs to review before scheduled surgery",
    titleFr: "Plantes à vérifier avant une chirurgie",
    subEn: "Bleeding, anesthesia sedation & ASA pre-op planning",
    subFr: "Saignement, anesthésie et planification préopératoire",
    keywords: "surgery pre-op operation anesthesia bleeding garlic ginkgo",
  },
  {
    slug: "how-to-read-health-canada-npn",
    titleEn: "How to read a Health Canada NPN / DIN-HM label",
    titleFr: "Décoder un numéro NPN ou DIN-HM de Santé Canada",
    subEn: "8-digit licences, QCE extract ratios & LNHPD status",
    subFr: "Licences à 8 chiffres, ratios QBE et statut BDPSNH",
    keywords: "npn din-hm health canada lnhpd licence bottle label",
  },
  {
    slug: "st-johns-wort-and-medications",
    titleEn: "St. John's wort & prescription interactions",
    titleFr: "Millepertuis et médicaments : induction majeure",
    subEn: "CYP3A4 / P-gp induction, transplant drugs & serotonin excess",
    subFr: "Induction CYP3A4 / P-gp, greffes et risque sérotoninergique",
    keywords: "st johns wort hypericum cyp3a4 p-gp serotonin interactions",
  },
  {
    slug: "liver-safety-and-herbal-supplements",
    titleEn: "Liver safety & herbal supplements (NIH LiverTox)",
    titleFr: "Sécurité hépatique des plantes (NIH LiverTox)",
    subEn: "DILI likelihood categories, concentrated extracts & alerts",
    subFr: "Catégories LiverTox, extraits concentrés et signes d'alerte",
    keywords: "liver livertox hepatotoxicity dili kava green tea comfrey",
  },
  {
    slug: "pregnancy-and-herbal-teas",
    titleEn: "Pregnancy and herbal teas: cautious guidance",
    titleFr: "Grossesse et tisanes : repères de prudence",
    subEn: "FDA PLLR narrative standards vs culinary & medicinal herbs",
    subFr: "Critères PLLR, usage culinaire vs extraits pendant la grossesse",
    keywords: "pregnancy pregnant teas pllr lactation safety avoid",
  },
  {
    slug: "herbs-and-antidepressants",
    titleEn: "Herbs and antidepressants (SSRIs / SNRIs / MAOIs)",
    titleFr: "Plantes et antidépresseurs (ISRS / IRSN / IMAO)",
    subEn: "Serotonin syndrome overlap, CYP metabolism & mood extracts",
    subFr: "Syndrome sérotoninergique, métabolisme CYP et plantes",
    keywords: "antidepressant ssri snri maoi sertraline fluoxetine serotonin",
  },
  {
    slug: "herbs-and-diabetes-medications",
    titleEn: "Herbs and diabetes medications: hypoglycemia risks",
    titleFr: "Plantes et diabète : risque d'hypoglycémie",
    subEn: "Additive glucose drops with metformin, insulin & sulfonylureas",
    subFr: "Cumul hypoglycémiant avec metformine, insuline et sulfamides",
    keywords:
      "diabetes glucose insulin metformin hypoglycemia berberine cinnamon",
  },
  {
    slug: "herbs-and-blood-pressure-medications",
    titleEn: "Herbs and blood pressure medications",
    titleFr: "Plantes et médicaments contre l'hypertension",
    subEn: "Hypotension overlap vs licorice glycyrrhizin pressure spikes",
    subFr: "Hypotension cumulative vs hausse tensionnelle par la réglisse",
    keywords:
      "blood pressure hypertension lisinopril amlodipine licorice hawthorn",
  },
  {
    slug: "herbs-and-thyroid-medications",
    titleEn: "Herbs and thyroid medications (levothyroxine)",
    titleFr: "Plantes et médicaments pour la thyroïde",
    subEn: "Absorption spacing, iodine seaweeds, ashwagandha & lemon balm",
    subFr: "Espacement d'absorption, iode, ashwagandha et mélisse",
    keywords: "thyroid levothyroxine synthroid kelp ashwagandha lemon balm",
  },
  {
    slug: "herbs-and-statins-cholesterol-medications",
    titleEn: "Herbs and statins: red yeast rice & CYP3A4",
    titleFr: "Plantes et statines : levure de riz rouge & CYP3A4",
    subEn: "Lovastatin duplication, atorvastatin shifts & liver checks",
    subFr: "Doublon monacoline K, atorvastatine et bilan hépatique",
    keywords:
      "statin cholesterol atorvastatin rosuvastatin simvastatin red yeast rice",
  },
  {
    slug: "herbs-and-birth-control-contraceptives",
    titleEn: "Herbs and hormonal birth control",
    titleFr: "Plantes et contraception hormonale",
    subEn: "CYP3A4 failure, fiber absorption spacing & vitex cautions",
    subFr: "Échec contraceptif CYP3A4, fibres et précautions gattilier",
    keywords:
      "birth control contraceptive pill hormone estrogen vitex psyllium",
  },
  {
    slug: "herbs-and-immunosuppressants-transplant",
    titleEn: "Herbs and immunosuppressants (transplant safety)",
    titleFr: "Plantes et immunosuppresseurs (greffe)",
    subEn: "Tacrolimus, cyclosporine graft rejection & echinacea cautions",
    subFr: "Tacrolimus, cyclosporine, rejet de greffe et échinacée",
    keywords:
      "immunosuppressant transplant cyclosporine tacrolimus graft echinacea",
  },
  {
    slug: "herbs-and-kidney-safety",
    titleEn: "Herbs and kidney safety: CKD, oxalates & toxins",
    titleFr: "Plantes et santé rénale : IRC, oxalates et toxines",
    subEn: "Aristolochia bans, licorice potassium loss & cranberry oxalates",
    subFr: "Aristolochia interdits, réglisse, potassium et oxalates",
    keywords: "kidney renal ckd aristolochia licorice potassium oxalate",
  },
  {
    slug: "herbs-and-chemotherapy-cancer-treatments",
    titleEn: "Herbs during chemotherapy & targeted therapy",
    titleFr: "Plantes pendant la chimiothérapie et thérapies ciblées",
    subEn: "Irinotecan, imatinib, bortezomib EGCG & platelet bleeding",
    subFr: "Irinotécan, imatinib, bortézomib EGCG et thrombopénie",
    keywords:
      "chemotherapy cancer oncology tamoxifen irinotecan bortezomib mskcc",
  },
  {
    slug: "turmeric-curcumin-drug-interactions-safety",
    titleEn: "Turmeric & curcumin safety: piperine & liver alerts",
    titleFr: "Sécurité curcuma & curcumine : pipérine et foie",
    subEn: "Culinary spice vs high-bioavailability capsules & bleeding risk",
    subFr: "Épice culinaire vs gélules pipérine, anticoagulants et bile",
    keywords:
      "turmeric curcumin piperine bioperine bleeding gallbladder livertox",
  },
  {
    slug: "ashwagandha-safety-thyroid-liver-interactions",
    titleEn: "Ashwagandha safety: thyroid, liver & sedatives",
    titleFr: "Sécurité de l'ashwagandha : thyroïde et foie",
    subEn: "T3/T4 elevation, rare LiverTox DILI & pregnancy avoidance",
    subFr: "Hausse T3/T4, cas hépatiques LiverTox et grossesse",
    keywords: "ashwagandha withania thyroid livertox sedative pregnancy",
  },
  {
    slug: "berberine-drug-interactions-safety",
    titleEn: "Berberine interactions: CYP450, metformin & pregnancy",
    titleFr: "Interactions berbérine : CYP, diabète et grossesse",
    subEn: "CYP2D6/2C9/3A4 inhibition, cyclosporine spikes & newborn risk",
    subFr: "Inhibition CYP, cyclosporine et risque néonatal bilirubine",
    keywords:
      "berberine cyp2d6 cyp3a4 metformin cyclosporine pregnancy kernicterus",
  },
  {
    slug: "breastfeeding-and-herbal-supplements",
    titleEn: "Breastfeeding & herbal supplements (LactMed)",
    titleFr: "Allaitement et plantes médicinales (LactMed)",
    subEn: "Fenugreek evidence, sage supply effects & herbs to avoid",
    subFr: "Preuves fenugrec, sauge, estragole fenouil et plantes proscrites",
    keywords: "breastfeeding lactation nursing lactmed fenugreek sage fennel",
  },
  {
    slug: "herbal-teas-vs-standardized-extracts",
    titleEn: "Herbal teas vs standardized extracts (DER)",
    titleFr: "Tisanes vs extraits standardisés (ratio DER)",
    subEn: "Why aqueous infusions differ from 10:1 ethanol capsules",
    subFr: "Pourquoi infusion aqueuse et gélule QCE 10:1 diffèrent",
    keywords: "tea infusion extract standardized der qce egcg green tea",
  },
  {
    slug: "herbs-and-glp1-ozempic-medications",
    titleEn: "Herbs & GLP-1 drugs (Ozempic, Wegovy, Mounjaro)",
    titleFr: "Plantes et médicaments GLP-1 (Ozempic, Mounjaro)",
    subEn: "Delayed gastric emptying, berberine hypoglycemia & pre-op safety",
    subFr: "Vidange gastrique ralentie, berbérine, glycémie et chirurgie",
    keywords:
      "glp1 glp-1 ozempic wegovy rybelsus semaglutide mounjaro zepbound tirzepatide berberine",
  },
  {
    slug: "grapefruit-cyp3a4-drug-interactions",
    titleEn: "Grapefruit & CYP3A4 drug interactions",
    titleFr: "Pamplemousse et interactions CYP3A4",
    subEn: "24–72h furanocoumarin block, statins, CCBs & OATP fexofenadine",
    subFr: "Blocage 24–72 h, statines, inhibiteurs calciques et fexofénadine",
    keywords:
      "grapefruit pamplemousse citrus paradisi cyp3a4 oatp1a2 fexofenadine simvastatin seville pomelo",
  },
  {
    slug: "herbs-and-adhd-stimulants",
    titleEn: "Herbs & ADHD stimulants (Adderall, Vyvanse, Ritalin)",
    titleFr: "Plantes et stimulants TDAH (Adderall, Vyvanse, Ritalin)",
    subEn: "Bitter orange, yohimbe, guarana stacking & urinary pH effects",
    subFr: "Orange amère, yohimbé, guarana, sérotonine et pH urinaire",
    keywords:
      "adhd tdah stimulant methylphenidate ritalin concerta adderall amphetamine vyvanse bitter orange yohimbe",
  },
  {
    slug: "herbs-and-nsaids-acetaminophen",
    titleEn: "Herbs with NSAIDs & acetaminophen (Tylenol)",
    titleFr: "Plantes, AINS et acétaminophène (Tylenol)",
    subEn: "GI bleeding with ginkgo/willow bark, LiverTox & renal stress",
    subFr: "Saignement digestif ginkgo/saule blanc, foie et charge rénale",
    keywords:
      "nsaid ains ibuprofen naproxen aspirin celecoxib acetaminophen tylenol paracetamol bleeding liver",
  },
  {
    slug: "cbd-cannabidiol-drug-interactions-safety",
    titleEn: "CBD (cannabidiol) drug interactions & safety",
    titleFr: "Interactions et sécurité du CBD (cannabidiol)",
    subEn: "CYP2C19/3A4, clobazam sedation, valproate liver & warfarin INR",
    subFr: "CYP2C19/3A4, clobazam, transaminases valproate et warfarine",
    keywords:
      "cbd cannabidiol epidiolex cannabis cyp2c19 cyp3a4 clobazam valproate warfarin tacrolimus",
  },
  {
    slug: "herbs-and-ppi-acid-reducers",
    titleEn: "Herbs & PPI acid reducers (omeprazole, pantoprazole)",
    titleFr: "Plantes et antiacides IPP (oméprazole, pantoprazole)",
    subEn: "Enteric peppermint heartburn, St. John's wort & mucilage spacing",
    subFr: "Menthe poivrée gastro-résistante, millepertuis, mucilages et DGL",
    keywords:
      "ppi ipp omeprazole pantoprazole esomeprazole rabeprazole acid reflux peppermint slippery elm dgl",
  },
  {
    slug: "herbs-and-antibiotics",
    titleEn: "Herbs & antibiotics (ciprofloxacin, doxycycline, linezolid)",
    titleFr: "Plantes et antibiotiques (ciprofloxacine, doxycycline)",
    subEn: "Chelation spacing, phototoxicity, linezolid MAOI & probiotics",
    subFr: "Espacement, phototoxicité, linézolide IMAO et probiotiques",
    keywords:
      "antibiotic antibiotique ciprofloxacin doxycycline clarithromycin metronidazole linezolid rifampin amoxicillin probiotics",
  },
  {
    slug: "liver-detox-herbs-myths-and-safety",
    titleEn: "Liver detox herbs: myths, cleanses & clinical evidence",
    titleFr: "Détox du foie : mythes, plantes à risque et preuves",
    subEn: "Milk thistle, artichoke, boldo, LiverTox DILI & NPN checks",
    subFr: "Chardon-Marie, artichaut, boldo, risques LiverTox, NPN et CAPQ",
    keywords:
      "liver detox cleanse foie cure milk thistle chardon-marie artichoke boldo livertox npn capq quebec",
  },
  {
    slug: "warfarin-and-doacs-herbal-deep-dive",
    titleEn: "Warfarin vs DOACs & herbal interactions deep dive",
    titleFr: "Warfarine, AOD et plantes : analyse des interactions",
    subEn: "Vitamin K & CYP2C9 INR vs apixaban/rivaroxaban/dabigatran P-gp",
    subFr: "Vitamine K et CYP2C9 (RIN) vs apixaban, rivaroxaban et dabigatran",
    keywords:
      "warfarin warfarine doac aod apixaban eliquis rivaroxaban xarelto dabigatran pradaxa cyp2c9 cyp3a4 p-gp inr rin vitamin k bleeding",
  },
  {
    slug: "herbs-and-lithium-mood-stabilizers-anticonvulsants",
    titleEn: "Herbs with lithium, mood stabilizers & anticonvulsants",
    titleFr: "Plantes, lithium, thymorégulateurs et anticonvulsivants",
    subEn:
      "Diuretic herbs, caffeine shifts, carbamazepine, valproate & seizures",
    subFr:
      "Diurétiques végétaux, caféine, carbamazépine, valproate et convulsions",
    keywords:
      "lithium anticonvulsant antiepileptic carbamazepine lamotrigine phenytoin valproate dandelion horsetail caffeine ginkgo sage thujone evening primrose seizure",
  },
  {
    slug: "herbs-and-sedatives-benzodiazepines-opioids",
    titleEn: "Herbs with benzodiazepines, Z-drugs & opioids",
    titleFr: "Plantes, benzodiazépines, hypnotiques et opioïdes",
    subEn: "Valerian, kava, passionflower, kratom & CBD CNS depression",
    subFr:
      "Valériane, kava, passiflore, kratom, CBD et dépression respiratoire",
    keywords:
      "sedative benzodiazepine alprazolam xanax lorazepam ativan diazepam zolpidem opioid opioide morphine oxycodone tramadol valerian kava passionflower skullcap kratom cbd",
  },
  {
    slug: "herbs-and-heart-rhythm-digoxin-beta-blockers",
    titleEn: "Herbs with digoxin, antiarrhythmics & beta-blockers",
    titleFr: "Plantes, digoxine, antiarythmiques et bêtabloquants",
    subEn: "St. John's wort P-gp, licorice/senna potassium & green tea nadolol",
    subFr:
      "Millepertuis P-gp, hypokaliémie réglisse/séné, aubépine et thé vert nadolol",
    keywords:
      "digoxin digoxine arrhythmia arythmie amiodarone sotalol beta-blocker betabloquant nadolol metoprolol hawthorn aubepine licorice reglisse senna green tea oatp1a2 hypokalemia",
  },
  {
    slug: "herbs-and-corticosteroids-autoimmune-medications",
    titleEn: "Herbs with corticosteroids & autoimmune medications",
    titleFr: "Plantes, corticostéroïdes et traitements auto-immuns",
    subEn: "Prednisone + licorice 11β-HSD2, echinacea, methotrexate & GI bleed",
    subFr:
      "Prednisone et réglisse 11β-HSD2, échinacée, méthotrexate et biologiques",
    keywords:
      "corticosteroid corticoide prednisone methylprednisolone methotrexate biologic autoimmune licorice reglisse 11beta-hsd2 echinacea astragalus cats claw ashwagandha willow bark",
  },
  {
    slug: "herbal-supplement-quality-heavy-metals-adulteration",
    titleEn: "Herbal supplement quality: heavy metals & adulteration",
    titleFr: "Qualité des suppléments : métaux lourds et adultération",
    subEn:
      "Lead/arsenic, FDA tainted products, Health Canada NPN vs DSHEA & USP",
    subFr:
      "Plomb, arsenic, produits adultérés, NPN Santé Canada vs DSHEA et USP",
    keywords:
      "quality qualite heavy metals metaux lourds lead plomb arsenic mercury cadmium adulteration tainted fda usp nsf consumerlab npn dshea ayurvedic turmeric shilajit",
  },
  {
    slug: "cyp450-and-p-glycoprotein-herb-interactions",
    titleEn: "CYP450, P-glycoprotein & OATP herb interactions",
    titleFr: "CYP450, glycoprotéine P et OATP : mécanismes d'interactions",
    subEn: "Inhibition vs St. John's wort induction & why 2-hour spacing fails",
    subFr:
      "Inhibition, induction du millepertuis et limites d'un espacement de 2 h",
    keywords:
      "cyp450 cyp3a4 cyp2c9 cyp2d6 cyp1a2 cyp2c19 p-gp p-glycoprotein glycoproteine p oatp inhibition induction washout spacing espacement goldenseal berberine piperine grapefruit",
  },
  {
    slug: "high-risk-and-quarantined-botanicals",
    titleEn: "High-risk & quarantined botanicals: organ toxicity",
    titleFr: "Plantes à haut risque et en quarantaine : toxicités graves",
    subEn:
      "Aristolochia, comfrey PAs, kava, ephedra, pennyroyal, aconite & cyanide",
    subFr:
      "Aristoloche, consoude, kava, éphédra, pouliot, germandrée, aconit, cyanure",
    keywords:
      "quarantine quarantaine toxic toxique aristolochia aristoloche comfrey consoude borage coltsfoot pyrrolizidine kava ephedra pennyroyal pouliot chaparral germander celandine aconite amygdalin laetrile cyanide",
  },
  {
    slug: "quebec-npn-and-pharmacist-consultations",
    titleEn: "Quebec pharmacists, NPN labels & herb safety",
    titleFr: "Pharmaciens du Québec, NPN et sécurité",
    subEn: "OPQ pharmacist review, 8-digit NPN vs LNHPD & CAPQ 1-800-463-5060",
    subFr: "Révision OPQ, NPN à 8 chiffres, BDPSNH et CAPQ 1-800-463-5060",
    keywords:
      "quebec opq pharmacien pharmacist loi 31 loi 67 npn din-hm lnhpd bdpsnh capq dsq",
  },
  {
    slug: "menopause-herbs-black-cohosh-and-red-clover",
    titleEn: "Menopause herbs: black cohosh & red clover",
    titleFr: "Plantes et ménopause : actée noire et trèfle rouge",
    subEn: "EMA cautions, LiverTox DILI signals, tamoxifen & statin checks",
    subFr: "Avertissements EMA HMPC, foie LiverTox, tamoxifène et statines",
    keywords:
      "menopause hot flashes black cohosh actee noire red clover trefle rouge phytoestrogen tamoxifen liver",
  },
  {
    slug: "migraine-herbs-feverfew-and-butterbur",
    titleEn: "Migraine herbs: feverfew & butterbur safety",
    titleFr: "Plantes et migraine : grande camomille et pétasite",
    subEn: "Butterbur pyrrolizidine PA liver alerts, platelets & pregnancy",
    subFr: "Alcaloïdes PA hépatotoxiques du pétasite, plaquettes et grossesse",
    keywords:
      "migraine headache feverfew grande camomille butterbur petasite pyrrolizidine pa bleeding",
  },
  {
    slug: "concentrated-green-tea-egcg-and-iron-liver-safety",
    titleEn: "Green tea EGCG extracts, iron & liver safety",
    titleFr: "Extraits EGCG de thé vert, fer et foie",
    subEn: "Fasting LiverTox alerts, nadolol OATP1A2 blocking & iron chelation",
    subFr: "Hépatotoxicité à jeun LiverTox, nadolol OATP1A2 et fer",
    keywords:
      "green tea the vert egcg catechin liver livertox nadolol oatp1a2 iron fer",
  },
  {
    slug: "polypharmacy-seniors-herbs-and-deprescribing-quebec",
    titleEn: "Seniors, polypharmacy & herbal deprescribing",
    titleFr: "Aînés, polypharmacie et déprescription végétale",
    subEn: "Preventing falls, bleeding, kidney strain & hidden NPN blends",
    subFr: "Prévenir chutes sédatives, hémorragies et surcharge rénale",
    keywords:
      "seniors aines elderly polypharmacy polypharmacie deprescribing falls bleeding kidney quebec",
  },
  {
    slug: "iron-calcium-magnesium-herbs-absorption-spacing",
    titleEn: "Iron, calcium, magnesium & tea absorption spacing",
    titleFr: "Fer, calcium, magnésium et tisanes : espacement",
    subEn:
      "4-hour levothyroxine & antibiotic chelation rules + tea polyphenol iron blocking",
    subFr:
      "Règle des 4 h sous lévothyroxine ou antibiotiques et tanins du thé avec le fer",
    keywords:
      "iron fer calcium magnesium levothyroxine synthroid fluoroquinolone ciprofloxacin tetracycline doxycycline green tea polyphenols tannins spacing chelation",
  },
  {
    slug: "seasonal-cold-flu-herbs-echinacea-elderberry-quebec",
    titleEn: "Cold & flu herbs in Quebec: echinacea & elderberry",
    titleFr: "Rhume et grippe au Québec : échinacée et sureau noir",
    subEn:
      "Autoimmune & transplant limits, ragweed allergies, raw Sambucus toxicity & NPN",
    subFr:
      "Limites auto-immunes ou greffe, allergie ambroisie, sureau cru toxique et NPN",
    keywords:
      "cold flu rhume grippe echinacea echinee elderberry sureau sambucus autoimmune transplant ragweed ambroisie npn capq",
  },
  {
    slug: "digestive-herbs-peppermint-ginger-senna-laxative-safety",
    titleEn: "Digestive herbs: peppermint, ginger & senna safety",
    titleFr: "Plantes digestives : menthe poivrée, gingembre et séné",
    subEn:
      "Enteric peppermint oil vs PPIs & reflux, ginger bleeding & senna potassium loss",
    subFr:
      "Capsule menthe et IPP ou reflux, gingembre warfarine et hypokaliémie au séné",
    keywords:
      "digestive digestif peppermint menthe poivree ibs sii reflux gerd ppi ipp ginger gingembre warfarin senna sene laxative potassium digoxin",
  },
  {
    slug: "urinary-tract-herbs-cranberry-d-mannose-uva-ursi-safety",
    titleEn: "Urinary herbs: cranberry, D-mannose & uva-ursi",
    titleFr: "Voies urinaires : canneberge, D-mannose et busserole",
    subEn:
      "Cochrane UTI prevention vs acute cystitis care, warfarin INR & 7-day hydroquinone limits",
    subFr:
      "Revue Cochrane canneberge, soins OPQ IVU aiguë, warfarine INR et limite 7 j busserole",
    keywords:
      "urinary tract uti ivu cystitis cystite cranberry canneberge d-mannose uva-ursi bearberry busserole warfarin inr hydroquinone oxalate opq quebec",
  },
  {
    slug: "adaptogens-and-medicinal-mushrooms-reishi-chaga-lions-mane-safety",
    titleEn: "Adaptogens & mushrooms: reishi, chaga & lion's mane",
    titleFr: "Adaptogènes et champignons : reishi, chaga et crinière",
    subEn:
      "Chaga oxalate kidney nephropathy, reishi liver/bleed cautions, rhodiola & NPN doses",
    subFr:
      "Néphropathie oxalates chaga, reishi foie et saignements, rhodiola, hydne hérisson et NPN",
    keywords:
      "adaptogens adaptogenes mushrooms champignons reishi ganoderma chaga inonotus oxalate kidney nephrolithiasis lions mane hericium rhodiola cordyceps warfarin liver",
  },
  {
    slug: "biotin-horsetail-lab-test-interference-safety",
    titleEn: "Biotin, horsetail & lab-test interference alerts",
    titleFr: "Biotine, prêle et interférences de laboratoire",
    subEn:
      "False cardiac troponin & TSH immunoassay distortions + horsetail lithium/potassium limits",
    subFr:
      "Troponine ou TSH faussées par la biotine et vigilance lithium/potassium avec la prêle",
    keywords:
      "biotin biotine vitamin b7 troponin tsh thyroid immunoassay lab test interference hair skin nails horsetail prele equisetum thiaminase lithium",
  },
  {
    slug: "prostate-bph-herbs-saw-palmetto-nettle-pygeum-safety",
    titleEn: "Prostate & BPH herbs: saw palmetto, nettle & pygeum",
    titleFr: "Prostate et HBP : palmier nain, ortie et pygeum",
    subEn:
      "Cochrane null LUTS evidence, urology workup rules, PSA context & bleed checks",
    subFr:
      "Revue Cochrane négative sur le palmier nain, bilan urologique, APS et saignements",
    keywords:
      "prostate bph hbp luts saw palmetto palmier nain serenoa repens stinging nettle root ortie urtica pygeum prunus africana psa aps cochrane",
  },
  {
    slug: "joint-arthritis-herbs-boswellia-devils-claw-turmeric-safety",
    titleEn: "Joint & osteoarthritis herbs: boswellia & devil's claw",
    titleFr: "Articulations et arthrose : boswellia et harpagophytum",
    subEn:
      "EMA ulcer/gallstone bans, curcumin LiverTox alerts & willow bark salicylate checks",
    subFr:
      "Ulcère ou calculs avec harpagophytum, foie LiverTox curcumine et salicylés du saule",
    keywords:
      "joint arthritis arthrose osteoarthritis boswellia serrata devils claw harpagophytum griffe du diable turmeric curcuma piperine livertox white willow saule salicin",
  },
];
