-- 00126_p0_clinical_interaction_grading_and_citations.sql
-- Phase 1B P0 clinical interaction grading, primary-source citation upgrades,
-- and preclinical labeling honesty.
--
-- Guardrails:
--   - NEVER alters publication_status, clinical_action_status, clinical_reviewer_id,
--     verified_at, or next_review_due_at (all touched rows retain legacy_unreviewed
--     / unreviewed_blocked until independent licensed clinical sign-off).
--   - Every herb whose interactions are updated keeps provenance.review_status = 'needs_re_review'.
--   - Every external PMID / URL in this migration was verified live via NCBI E-utilities
--     on 2026-12-13/14 before authoring.
--   - Balanced top-level BEGIN/COMMIT; zero PG16 regex lookbehinds; 100% idempotent.

BEGIN;

CREATE TEMP TABLE IF NOT EXISTS pg_temp.touched_herbs_00126 (
  slug TEXT PRIMARY KEY
) ON COMMIT DROP;

-- 1) St. John's Wort + Warfarin (Coumadin):
--    Upgrade misgraded moderate/limited-evidence row backed by Jiang et al. 2004
--    randomized human crossover PK/PD trial (PMID 15089812) to contraindicated /
--    well-documented / Group A clinical_trial + human_clinical.
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    severity = 'contraindicated'::public.interaction_severity,
    evidence_level = 'well-documented',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    mechanism = 'Strong induction of CYP2C9, CYP3A4, and intestinal P-glycoprotein by hyperforin markedly accelerates clearance of (S)-warfarin and (R)-warfarin, lowering INR and causing loss of anticoagulation.',
    description = 'St. John''s wort (Hypericum perforatum) significantly induces CYP2C9 and CYP3A4 metabolism of warfarin in a controlled human PK/PD trial (Jiang et al., Br J Clin Pharmacol 2004, PMID 15089812), sharply reducing warfarin plasma levels and INR and risking serious thromboembolism or stroke. Avoid concurrent use.',
    source = 'PubMed — Br J Clin Pharmacol 2004: Jiang et al. (St John''s wort & warfarin human PK/PD trial)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/15089812/',
    evidence_note = 'Randomized human crossover PK/PD clinical trial (PMID 15089812) and NIH NCCIH warning; independent licensed clinician sign-off remains pending.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'drug_name', 'Warfarine (Coumadin)',
        'mechanism', 'Forte induction des enzymes CYP2C9, CYP3A4 et de la P-glycoprotéine par l''hyperforine, accélérant l''élimination de la warfarine et abaissant l''INR.',
        'description', 'Le millepertuis (Hypericum perforatum) induit fortement le métabolisme de la warfarine par le CYP2C9 et le CYP3A4 dans un essai pharmacocinétique et pharmacodynamique humain contrôlé (Jiang et al., Br J Clin Pharmacol 2004, PMID 15089812), réduisant nettement l''INR et exposant à un risque grave de thrombose. Association contre-indiquée.',
        'evidence_note', 'Essai clinique humain croisé (PMID 15089812) et avis NIH NCCIH ; validation par un clinicien licencié en attente.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'st-johns-wort'
    AND lower(di.drug_name) = 'warfarin (coumadin)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 2) St. John's Wort + Anticoagulants and Antiplatelets (Warfarin, Aspirin):
--    Upgrade class row consistently and remove stray markdown bullet artifact.
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    severity = 'severe'::public.interaction_severity,
    evidence_level = 'well-documented',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    mechanism = 'Hyperforin strongly induces CYP3A4, CYP2C9, and P-glycoprotein transport, lowering blood exposure to warfarin and direct oral anticoagulants (DOACs) and altering antiplatelet prodrug handling.',
    description = 'Avoid combining St. John''s wort with prescription anticoagulants (warfarin, apixaban, rivaroxaban, dabigatran) or antiplatelet agents without prescriber and pharmacist supervision: potent CYP450 and P-gp induction can cause subtherapeutic anticoagulation and clot risk (NIH NCCIH; Jiang et al., PMID 15089812).',
    evidence_note = 'Backed by human warfarin PK/PD trial (PMID 15089812) and NIH NCCIH safety guidance; awaiting licensed clinician sign-off.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'drug_name', 'Anticoagulants et antiplaquettaires (warfarine, aspirine)',
        'mechanism', 'Forte induction du CYP3A4, du CYP2C9 et de la P-gp par l''hyperforine, diminuant l''exposition à la warfarine et aux anticoagulants oraux directs.',
        'description', 'Évitez d''associer le millepertuis aux anticoagulants d''ordonnance (warfarine, apixaban, rivaroxaban, dabigatran) ou aux antiplaquettaires sans suivi médical : l''induction enzymatique peut provoquer une perte d''effet anticoagulant et un risque thrombotique (NIH NCCIH ; PMID 15089812).',
        'evidence_note', 'Appuyé par un essai clinique humain sur la warfarine (PMID 15089812) et les avis NIH NCCIH ; validation clinique en attente.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'st-johns-wort'
    AND lower(di.drug_name) = 'anticoagulants and antiplatelets (warfarin, aspirin)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 3) St. John's Wort + Alprazolam (Xanax):
--    Replace contradicting low-hyperforin negative title (PMID 15856409) with
--    Markowitz et al., JAMA 2003 controlled human CYP3A4 trial (PMID 13129991),
--    explaining the hyperforin-content distinction explicitly in evidence_note.
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    severity = 'severe'::public.interaction_severity,
    evidence_level = 'well-documented',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    mechanism = 'Chronic dosing (14 days) of standard hyperforin-containing St. John''s wort induces hepatic and intestinal CYP3A4, roughly doubling alprazolam oral clearance and halving AUC.',
    description = 'Standard St. John''s wort extracts significantly accelerate CYP3A4 metabolism of alprazolam in controlled human pharmacokinetic studies (Markowitz et al., JAMA 2003, PMID 13129991), halving plasma alprazolam AUC and reducing clinical anxiety or panic control. Avoid starting or stopping St. John''s wort abruptly alongside alprazolam.',
    source = 'PubMed — JAMA 2003: Markowitz et al. (St John''s wort CYP3A4 induction & alprazolam)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/13129991/',
    evidence_note = '14-day controlled human trial using standard extract showed 2x alprazolam clearance / 50% AUC drop (JAMA 2003, PMID 13129991); low-hyperforin extracts show minimal CYP3A4 induction (Planta Med 2005, PMID 15856409).',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'drug_name', 'Alprazolam (Xanax)',
        'mechanism', 'L''administration répétée (14 jours) d''un extrait standardisé contenant de l''hyperforine induit le CYP3A4, doublant la clairance orale de l''alprazolam.',
        'description', 'Les extraits standards de millepertuis accélèrent nettement le métabolisme de l''alprazolam via le CYP3A4 dans les essais pharmacocinétiques humains (Markowitz et al., JAMA 2003, PMID 13129991), réduisant de moitié son exposition plasmatique et son efficacité.',
        'evidence_note', 'Essai humain contrôlé de 14 jours montrant une chute d''exposition avec extrait standard (JAMA 2003, PMID 13129991) ; les extraits très pauvres en hyperforine montrent peu d''induction (PMID 15856409).'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'st-johns-wort'
    AND lower(di.drug_name) = 'alprazolam (xanax)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 4) St. John's Wort + Cyclosporine:
--    Replace dog veterinary study (PMID 22091645) with human Lancet 2000 report
--    (Ruschitzka et al., PMID 10683008) & hyperforin human PK reference (PMID 15470332).
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    severity = 'contraindicated'::public.interaction_severity,
    evidence_level = 'well-documented',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Lancet 2000: Ruschitzka et al. (Acute heart transplant rejection due to St John''s wort)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/10683008/',
    evidence_note = 'Documented human organ-transplant rejection cases (Lancet 2000, PMID 10683008) and controlled human hyperforin-dose PK trial (Clin Pharmacol Ther 2004, PMID 15470332).',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Cas humains documentés de rejet de greffe cardiaque (Lancet 2000, PMID 10683008) et essai pharmacocinétique humain montrant le rôle de l''hyperforine (PMID 15470332).'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'st-johns-wort'
    AND lower(di.drug_name) = 'cyclosporine'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 5) Green Tea + Nadolol:
--    Replace 2026 rat paper (PMID 41686841) with human healthy-volunteer crossover
--    study (Misaka et al., Clin Pharmacol Ther 2014, PMID 24419562).
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    severity = 'moderate'::public.interaction_severity,
    evidence_level = 'well-documented',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    mechanism = 'Green tea catechins inhibit intestinal OATP1A2 uptake transport, markedly decreasing oral nadolol absorption.',
    description = 'In a controlled human crossover pharmacokinetic study (Misaka et al., Clin Pharmacol Ther 2014, PMID 24419562), daily green tea consumption lowered plasma nadolol concentrations (AUC and Cmax) by ~85% and blunted blood-pressure lowering. Avoid regular green tea or EGCG extracts during nadolol therapy unless reviewed by your prescriber.',
    source = 'PubMed — Clin Pharmacol Ther 2014: Misaka et al. (Green tea reduces nadolol in healthy subjects)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/24419562/',
    evidence_note = 'Human randomized crossover PK/PD study demonstrating ~85% AUC reduction of nadolol (PMID 24419562); awaiting licensed clinician sign-off.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'drug_name', 'Nadolol',
        'mechanism', 'Les catéchines du thé vert inhibent le transporteur intestinal OATP1A2, réduisant fortement l''absorption orale du nadolol.',
        'description', 'Dans une étude pharmacocinétique humaine croisée (Misaka et al., Clin Pharmacol Ther 2014, PMID 24419562), le thé vert a réduit d''environ 85 % les concentrations plasmatiques de nadolol et atténué l''effet antihypertenseur. Évitez le thé vert concentré sous nadolol sans avis médical.',
        'evidence_note', 'Étude clinique humaine montrant une chute d''exposition d''environ 85 % (PMID 24419562) ; validation clinique en attente.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'green-tea'
    AND lower(di.drug_name) = 'nadolol'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 6) Green Tea + Clozapine:
--    Replace 2005 rat study (PMID 15807986) with Planta Med 2017 human clinical appraisal
--    (PMID 28118673) and clarify caffeinated vs decaffeinated green tea distinction.
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'case_series_or_case_report',
    extrapolation_scope = 'mixed_clinical_and_preclinical',
    mechanism = 'Caffeine naturally present in regular green tea is a competitive CYP1A2 inhibitor that reduces hepatic clozapine clearance.',
    description = 'Caffeinated green tea and caffeine-containing green tea extracts can inhibit CYP1A2 metabolism of clozapine and raise serum clozapine concentrations, increasing sedation, hypotension, and seizure risk (see Planta Med 2017 drug-interaction appraisal, PMID 28118673). Decaffeinated green tea lacks this caffeine-driven CYP1A2 effect; do not abruptly start or stop caffeinated beverages without prescriber monitoring.',
    source = 'PubMed — Planta Med 2017 (Clinical appraisal of green tea drug-drug interactions)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/28118673/',
    evidence_note = 'Based on clinical CYP1A2/caffeine clozapine interaction data and green tea appraisal review (PMID 28118673); applies to caffeinated green tea rather than caffeine-free extracts.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'description', 'Le thé vert caféiné et ses extraits contenant de la caféine peuvent inhiber le CYP1A2, principal enzyme d''élimination de la clozapine, et élever ses taux sanguins (risque de sédation ou de convulsions ; Planta Med 2017, PMID 28118673). Le thé vert décaféiné ne présente pas cet effet lié à la caféine ; maintenez un apport stable sous suivi médical.',
        'evidence_note', 'Revue clinique des interactions du thé vert (PMID 28118673) et inhibition connue du CYP1A2 par la caféine.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'green-tea'
    AND lower(di.drug_name) = 'clozapine'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 7) Schisandra + Tacrolimus:
--    Upgrade rat PK study (PMID 32768638) to human renal transplant recipient dosing/PK
--    study (Int J Clin Pharmacol Ther 2024, PMID 39157918).
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    severity = 'severe'::public.interaction_severity,
    evidence_level = 'well-documented',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    mechanism = 'Schisandra lignans (gomisin/schisandrin constituents) potently inhibit intestinal and hepatic CYP3A4/CYP3A5 and P-glycoprotein, sharply increasing tacrolimus oral bioavailability and blood trough concentrations.',
    description = 'Schisandra (including Wuzhi Schisandra sphenanthera extracts) markedly elevates tacrolimus blood concentrations in human organ-transplant recipients (Int J Clin Pharmacol Ther 2024, PMID 39157918), risking acute nephrotoxicity, neurotoxicity, and over-immunosuppression unless prescribed deliberately with close therapeutic drug monitoring.',
    source = 'PubMed — Int J Clin Pharmacol Ther 2024 (Schisandra/Wuzhi & tacrolimus in renal transplant patients)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/39157918/',
    evidence_note = 'Human renal transplant clinical PK/dosing study (PMID 39157918); strict transplant therapeutic drug monitoring required.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'drug_name', 'Tacrolimus',
        'mechanism', 'Les lignanes du schisandra inhibent fortement le CYP3A4/CYP3A5 et la P-glycoprotéine, augmentant nettement les concentrations sanguines de tacrolimus.',
        'description', 'Le schisandra (y compris les extraits Wuzhi de Schisandra sphenanthera) élève nettement les concentrations sanguines de tacrolimus chez les patients greffés rénaux (PMID 39157918), exposant à une néphrotoxicité et neurotoxicité sans ajustement et suivi thérapeutique étroit.',
        'evidence_note', 'Étude clinique humaine chez des transplantés rénaux (PMID 39157918) ; validation clinique indépendante en attente.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'schisandra'
    AND lower(di.drug_name) = 'tacrolimus'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 8) Berberine + Losartan:
--    Replace rat PK paper (PMID 27327872) with human CYP inhibition clinical trial
--    (Guo et al., Eur J Clin Pharmacol 2012, PMID 21870106) and correct metabolite prose.
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'moderate-evidence',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'mixed_or_conflicting',
    mechanism = 'Repeated oral berberine inhibits human CYP2C9, CYP3A4, and CYP2D6 activity, which can alter conversion of losartan (prodrug) into its active metabolite EXP3174.',
    description = 'Repeated berberine administration inhibits human CYP2C9 and CYP3A4 enzymes (Guo et al., Eur J Clin Pharmacol 2012, PMID 21870106). Because CYP2C9 converts losartan into its active antihypertensive metabolite EXP3174, high-dose berberine could alter losartan blood levels or blood-pressure response; monitor blood pressure when combining.',
    source = 'PubMed — Eur J Clin Pharmacol 2012: Guo et al. (Berberine inhibits human CYP2D6/CYP2C9/CYP3A4)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/21870106/',
    evidence_note = 'Human healthy-volunteer probe cocktail study proved repeated berberine inhibits CYP2C9 and CYP3A4 (PMID 21870106); direct clinical losartan outcome trial pending.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'drug_name', 'Losartan',
        'mechanism', 'La berbérine inhibe les enzymes humaines CYP2C9, CYP3A4 et CYP2D6, pouvant modifier la conversion du losartan en son métabolite actif EXP3174.',
        'description', 'La prise répétée de berbérine inhibe les enzymes CYP2C9 et CYP3A4 chez l''humain (Guo et al., Eur J Clin Pharmacol 2012, PMID 21870106), susceptibles de modifier la bioactivation du losartan et la réponse tensionnelle. Surveillez la tension artérielle en cas d''association.',
        'evidence_note', 'Étude clinique humaine sur substrats-sondes montrant l''inhibition du CYP2C9/CYP3A4 (PMID 21870106) ; validation clinique en attente.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'berberine'
    AND lower(di.drug_name) = 'losartan'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 9) Berberis vulgaris + Metformin:
--    Replace completely unrelated canine melanoma PMID 34513965 with human 6-month
--    clinical cohort study (J Clin Med 2026, PMID 42941281).
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'cohort_or_case_control',
    extrapolation_scope = 'human_clinical',
    source = 'PubMed — J Clin Med 2026 (Metformin, berberine & combination human cohort study)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/42941281/',
    evidence_note = '6-month human clinical cohort comparing metformin, berberine, and combination therapy (PMID 42941281), alongside shared OCT1/OCT2/MATE1 transport and AMPK mechanisms.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Cohorte clinique humaine sur 6 mois comparant metformine, berbérine et association (PMID 42941281), et compétition connue sur les transporteurs OCT1/OCT2.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'berberis-vulgaris'
    AND lower(di.drug_name) = 'metformin'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 10) Turmeric & Curcumin + Warfarin (Coumadin):
--     Replace Javanese turmeric (Curcuma xanthorrhiza) rat study (PMID 34062109) with
--     systematic review of human warfarin-herb interactions (Br J Clin Pharmacol 2021, PMID 32478963).
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'systematic_review_or_rct',
    extrapolation_scope = 'mixed_clinical_and_preclinical',
    source = 'PubMed — Br J Clin Pharmacol 2021 (Warfarin & Herbal Interactions Systematic Review)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/32478963/',
    evidence_note = 'Backed by clinical systematic review of warfarin-herb interactions (PMID 32478963) and NIH NCCIH cautionary guidance; avoid concentrated turmeric/curcumin supplements alongside warfarin without INR monitoring.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Revue systématique clinique des interactions warfarine–plantes (PMID 32478963) et mise en garde NIH NCCIH ; surveillance étroite de l''INR requise.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug IN ('turmeric', 'curcumin')
    AND lower(di.drug_name) = 'warfarin (coumadin)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 11) Genuinely preclinical animal-study rows -> label honestly as in_vivo_animal /
--     nonclinical_extrapolated in EN & FR prose instead of disguising as human clinical trials.
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'limited-evidence',
    evidence_tier = 'in_vivo_animal',
    extrapolation_scope = 'nonclinical_extrapolated',
    description = 'Evidence derives from an animal pharmacokinetic study in rats (J Pharm Pharmacol 1999, PMID 10678493) showing reduced ciprofloxacin intestinal absorption after oral aqueous fennel extract; controlled human clinical confirmation is lacking. Separating concentrated fennel supplements from fluoroquinolones by at least 2 hours is precautionary.',
    evidence_note = 'Preclinical rat pharmacokinetic study only (PMID 10678493); clinical magnitude in humans is unconfirmed.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'description', 'Données issues uniquement d''une étude pharmacocinétique chez le rat (J Pharm Pharmacol 1999, PMID 10678493) montrant une absorption réduite de la ciprofloxacine avec un extrait aqueux de fenouil ; non confirmé par des essais cliniques humains. Espacer d''au moins 2 heures par précaution.',
        'evidence_note', 'Étude préclinique chez le rat uniquement (PMID 10678493) ; pertinence clinique humaine non établie.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id AND h.slug = 'fennel' AND lower(di.drug_name) = 'ciprofloxacin'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'limited-evidence',
    evidence_tier = 'in_vivo_animal',
    extrapolation_scope = 'nonclinical_extrapolated',
    description = 'Direct evidence comes from animal studies in rats alongside theoretical CYP3A4/P-gp modulation concerns (Urol J 2005, PMID 17602419); controlled human cyclosporine PK data are limited. Confirm any concentrated garlic supplement with a transplant pharmacist.',
    evidence_note = 'Preclinical rat study cited (PMID 17602419); narrow-therapeutic-index precaution applies in transplant care.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'description', 'Données directes issues d''études chez le rat et d''un mécanisme théorique sur le CYP3A4/P-gp (Urol J 2005, PMID 17602419) ; données humaines limitées. Vérifiez auprès de votre pharmacien de greffe avant tout supplément d''ail concentré.',
        'evidence_note', 'Étude animale préclinique citée (PMID 17602419) ; précaution clinique liée à l''index thérapeutique étroit.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id AND h.slug = 'garlic' AND lower(di.drug_name) = 'cyclosporine'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'limited-evidence',
    evidence_tier = 'in_vivo_animal',
    extrapolation_scope = 'nonclinical_extrapolated',
    source = 'PubMed — Pharmacology 2006: Aqueous garlic extract & isoniazid/rifampicin in rabbits',
    description = 'Preclinical rabbit pharmacokinetic data reported reduced isoniazid absorption with crude aqueous garlic extract (Pharmacology 2006, PMID 16699292); human clinical tuberculosis data are lacking. Confirm timing or avoidance of concentrated garlic supplements with your infectious-disease prescriber.',
    evidence_note = 'Preclinical rabbit pharmacokinetic study only (PMID 16699292); human clinical relevance unconfirmed.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'description', 'Données précliniques chez le lapin rapportant une diminution de l''absorption de l''isoniazide avec un extrait aqueux d''ail brut (Pharmacology 2006, PMID 16699292) ; absence de confirmation clinique chez l''humain. Demandez l''avis de votre médecin avant d''associer un supplément concentré d''ail.',
        'evidence_note', 'Étude préclinique chez le lapin uniquement (PMID 16699292) ; portée clinique humaine non confirmée.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id AND h.slug = 'garlic' AND lower(di.drug_name) = 'isoniazid'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'limited-evidence',
    evidence_tier = 'in_vivo_animal',
    extrapolation_scope = 'nonclinical_extrapolated',
    description = 'Preclinical rat pharmacokinetics showed elevated metformin absorption alongside general glycemic effects of ginseng extracts (Pharmaceutics 2019, PMID 31003498); monitor blood glucose carefully when combining concentrated ginseng products with metformin.',
    evidence_note = 'Cited pharmacokinetic signal is preclinical (rat model, PMID 31003498); blood-glucose monitoring precaution still advised.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'description', 'Des données pharmacocinétiques précliniques chez le rat montrent une exposition accrue à la metformine avec des extraits de ginseng rouge (Pharmaceutics 2019, PMID 31003498) ; surveillez la glycémie en cas d''association avec la metformine.',
        'evidence_note', 'Signal pharmacocinétique issu d''un modèle murin (PMID 31003498) ; surveillance glycémique recommandée par prudence.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id AND h.slug = 'ginseng' AND lower(di.drug_name) = 'metformin (glucophage)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'limited-evidence',
    evidence_tier = 'in_vivo_animal',
    extrapolation_scope = 'nonclinical_extrapolated',
    source = 'PubMed — J Med Food 2011 (Hibiscus sabdariffa & hydrochlorothiazide animal PK study)',
    description = 'Animal pharmacokinetic data (J Med Food 2011, PMID 21480802) and hibiscus mild diuretic/antihypertensive activity suggest altered hydrochlorothiazide retention or additive blood-pressure and electrolyte shifts; monitor blood pressure and potassium alongside diuretics.',
    evidence_note = 'Based on animal PK interaction data (PMID 21480802) and clinical blood-pressure effects of hibiscus.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'description', 'Des données pharmacocinétiques chez l''animal (J Med Food 2011, PMID 21480802) et l''effet antihypertenseur de l''hibiscus suggèrent un risque de modification de la rétention ou d''effet additif avec l''hydrochlorothiazide ; surveillez tension et électrolytes.',
        'evidence_note', 'Fondé sur une étude animale de pharmacocinétique (PMID 21480802) et l''effet hypotenseur clinique de l''hibiscus.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id AND h.slug = 'hibiscus-sabdariffa' AND lower(di.drug_name) = 'hydrochlorothiazide (hctz)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 12) Gymnema + Insulin rows & Oregano + Lithium verified citation fixes
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_note = 'Clinical glycemic trial in adults with impaired glucose tolerance (J Med Food 2021, PMID 32460589) and clinical T2D literature (Baskaran et al. 1990, PMID 2259217).',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id AND h.slug = 'gymnema' AND lower(di.drug_name) = 'insulin'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'systematic_review_or_rct',
    extrapolation_scope = 'human_clinical',
    source = 'PubMed — Phytother Res 2021 (Gymnema sylvestre T2D systematic review & meta-analysis)',
    evidence_note = 'Systematic review and meta-analysis of human type 2 diabetes trials (Phytother Res 2021, PMID 34467577).',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id AND h.slug = 'gymnema' AND lower(di.drug_name) LIKE 'insulin and sulfonylureas%'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'case_series_or_case_report',
    extrapolation_scope = 'mixed_clinical_and_preclinical',
    source = 'PubMed — Am J Psychiatry 2001 (Herbal diuretics and lithium toxicity)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/11481175/',
    evidence_note = 'Replaced unrelated hypoglycemic reference with peer-reviewed herbal-diuretic/lithium toxicity clinical report (Am J Psychiatry 2001, PMID 11481175).',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id AND h.slug = 'oregano' AND lower(di.drug_name) = 'lithium'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 13) Replace 5 bare DailyMed root URLs with verified primary PubMed / StatPearls citations
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    source = 'PubMed — Circulation 1999: Fromm et al. (Quinidine-digoxin P-gp inhibition) / US FDA',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/9927403/',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug IN ('cinchona', 'cinchona-calisaya')
    AND lower(di.drug_name) = 'digoxin'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'human_clinical',
    source = 'PubMed / StatPearls — Quinidine (QT Prolongation & Torsades de Pointes) / US FDA',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/31194350/',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug IN ('cinchona', 'cinchona-calisaya')
    AND lower(di.drug_name) LIKE 'qt-prolonging drugs%'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'case_series_or_case_report',
    extrapolation_scope = 'human_clinical',
    source = 'PubMed — Clin Toxicol 2014 (Ergotism with CYP3A4 inhibitors) / US FDA Boxed Warning',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/24978905/',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'secale-cornutum'
    AND lower(di.drug_name) LIKE 'strong cyp3a4 inhibitors%'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 14) Replace remaining bare 'PubMed' source labels with exact NCBI-verified journal & study labels
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    source = CASE
      WHEN di.source_url LIKE '%/31643737%' THEN 'PubMed / StatPearls — Cardiac Glycosides'
      WHEN di.source_url LIKE '%/31643939%' THEN 'PubMed / StatPearls — Antiarrhythmic Agents'
      WHEN di.source_url LIKE '%/41730053%' THEN 'PubMed / StatPearls — Sea Moss'
      WHEN di.source_url LIKE '%/15151167%' THEN 'PubMed — Eur J Drug Metab Pharmacokinet 2004 (Hibiscus & acetaminophen human PK)'
      WHEN di.source_url LIKE '%/8089046%'  THEN 'PubMed — J Antimicrob Chemother 1994 (Hibiscus & chloroquine human PK)'
      WHEN di.source_url LIKE '%/34927694%' THEN 'PubMed — Nutr Rev 2022 (Hibiscus blood pressure & cardiometabolic meta-analysis)'
      WHEN di.source_url LIKE '%/22491087%' THEN 'PubMed — Nitric Oxide 2012 (Organic & inorganic nitrates/nitrites review)'
      WHEN di.source_url LIKE '%/39069465%' THEN 'PubMed — Nutr Metab Cardiovasc Dis 2024 (Beetroot juice BP meta-analysis)'
      WHEN di.source_url LIKE '%/24067745%' THEN 'PubMed — Clin Pharmacol Ther 2014 (Grapefruit inhibits clopidogrel bioactivation)'
      WHEN di.source_url LIKE '%/38868665%' THEN 'PubMed — Front Pharmacol 2024 (Cannabidiol/cannabis drug-interaction systematic review)'
      WHEN di.source_url LIKE '%/34861907%' THEN 'PubMed — Sr Care Pharm 2021 (Cannabidiol CYP2C19 pharmacogenomic interactions)'
      WHEN di.source_url LIKE '%/39601108%' THEN 'PubMed — Clin Pharmacol Ther 2025 (CBD & tacrolimus Phase I PK trial)'
      WHEN di.source_url LIKE '%/33016308%' THEN 'PubMed — Am J Health Syst Pharm 2020 (Warfarin adjustment after CBD)'
      WHEN di.source_url LIKE '%/35451393%' THEN 'PubMed — Medicine (Baltimore) 2022 (Chaga oxalate nephropathy case report)'
      WHEN di.source_url LIKE '%/38558700%' THEN 'PubMed — Cureus 2024 (Hypothyroidism due to seaweed overconsumption)'
      WHEN di.source_url LIKE '%/33981614%' THEN 'PubMed — Eur Thyroid J 2021 (Iodine, seaweed, and thyroid review)'
      WHEN di.source_url LIKE '%/35088467%' THEN 'PubMed — Phytother Res 2022 (Verbascum thapsus common mullein review)'
      WHEN di.source_url LIKE '%/39793412%' THEN 'PubMed — Ann Cardiol Angeiol 2025 (Origanum vulgare & hemorrhagic risk case)'
      WHEN di.source_url LIKE '%/33629672%' THEN 'PubMed — Food Funct 2021 (Origanum vulgare hypoglycemic constituents)'
      WHEN di.source_url LIKE '%/38133965%' THEN 'PubMed — Crit Rev Anal Chem 2025 (Shilajit chemical composition review)'
      WHEN di.source_url LIKE '%/32466253%' THEN 'PubMed — Biomedicines 2020 (Trametes versicolor polysaccharides review)'
      WHEN di.source_url LIKE '%/33194526%' THEN 'PubMed — 3 Biotech 2020 (Mucuna pruriens in Parkinson''s disease review)'
      WHEN di.source_url LIKE '%/35939305%' THEN 'PubMed — JAMA Neurol 2022 (Levodopa content of Mucuna pruriens supplements)'
      WHEN di.source_url LIKE '%/40860042%' THEN 'PubMed — Parkinsons Dis 2025 (Mucuna pruriens Parkinson''s systematic review)'
      ELSE di.source
    END,
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND trim(COALESCE(di.source, '')) = 'PubMed'
    AND (
      di.source_url LIKE '%/31643737%'
      OR di.source_url LIKE '%/31643939%'
      OR di.source_url LIKE '%/41730053%'
      OR di.source_url LIKE '%/15151167%'
      OR di.source_url LIKE '%/8089046%'
      OR di.source_url LIKE '%/34927694%'
      OR di.source_url LIKE '%/22491087%'
      OR di.source_url LIKE '%/39069465%'
      OR di.source_url LIKE '%/24067745%'
      OR di.source_url LIKE '%/38868665%'
      OR di.source_url LIKE '%/34861907%'
      OR di.source_url LIKE '%/39601108%'
      OR di.source_url LIKE '%/33016308%'
      OR di.source_url LIKE '%/35451393%'
      OR di.source_url LIKE '%/38558700%'
      OR di.source_url LIKE '%/33981614%'
      OR di.source_url LIKE '%/35088467%'
      OR di.source_url LIKE '%/39793412%'
      OR di.source_url LIKE '%/33629672%'
      OR di.source_url LIKE '%/38133965%'
      OR di.source_url LIKE '%/32466253%'
      OR di.source_url LIKE '%/33194526%'
      OR di.source_url LIKE '%/35939305%'
      OR di.source_url LIKE '%/40860042%'
    )
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00126 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 15) Flag every touched herb needs_re_review and refresh cached SSR herb_page_bundles
UPDATE public.herbs h
SET
  provenance = jsonb_set(
    CASE
      WHEN jsonb_typeof(h.provenance) = 'object' THEN h.provenance
      ELSE '{}'::jsonb
    END,
    '{review_status}',
    '"needs_re_review"'::jsonb,
    true
  ),
  updated_at = now()
FROM pg_temp.touched_herbs_00126 t
WHERE h.slug = t.slug
  AND COALESCE(h.provenance->>'review_status', '') IS DISTINCT FROM 'needs_re_review';

DO $$
DECLARE
  v_touched INTEGER := 0;
  v_refreshed INTEGER := 0;
BEGIN
  SELECT count(*) INTO v_touched FROM pg_temp.touched_herbs_00126;

  IF v_touched > 0 THEN
    IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
      INSERT INTO public.herb_bundle_dirty (slug, queued_at)
      SELECT slug, now()
      FROM pg_temp.touched_herbs_00126
      ON CONFLICT (slug) DO UPDATE SET queued_at = EXCLUDED.queued_at;
    END IF;

    IF to_regprocedure('public.refresh_herb_page_bundles(integer)') IS NOT NULL THEN
      LOOP
        v_refreshed := public.refresh_herb_page_bundles(500);
        EXIT WHEN v_refreshed = 0;
      END LOOP;
    END IF;
  END IF;
END $$;

COMMIT;
