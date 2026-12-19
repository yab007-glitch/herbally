-- 00130_p2_top100_citations_grading_and_fr_safety.sql
-- Phase 2 Top-100 / Top-205 high-risk interaction citation verification,
-- evidence grading resolution, truncated source fixes, dead/403 URL upgrades,
-- Rivaroxaban DOAC parity, and bilingual EN/FR evidence_note coverage.
--
-- Guardrails:
--   - Never alters publication_status, clinical_action_status, clinical_reviewer_id,
--     or verified_at (all rows await independent licensed clinical sign-off).
--   - Touched non-fixture herbs stay flagged with provenance.review_status = 'needs_re_review'.
--   - Excludes CI fixture herbs ('chamomile', 'fennel', 'senna-leaf') and fixture row UUID.
--   - Balanced top-level BEGIN/COMMIT; PG16-safe syntax; 100% idempotent.

BEGIN;

CREATE TEMP TABLE IF NOT EXISTS pg_temp.touched_herbs_00130 (
  slug TEXT PRIMARY KEY
) ON COMMIT DROP;

-- ============================================================================
-- Section A: Resolve all 13 remaining priority queue rows with unknown tier
--            or unverified extrapolation scope (7 Top-100 + 6 ranks 101-205)
-- ============================================================================

-- 1) aconite-processed + Beta-Blockers (Metoprolol)
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Toxicol Sci / Aconitine Cardiotoxicity Review (PMID 35060168)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/35060168/',
    evidence_note = 'Toxicology synthesis (PMID 35060168) details vagotonic bradycardia, ventricular ectopy, and sodium-channel toxicity with aconitine; beta-blockers can worsen bradyarrhythmia and conduction block. Plant remains quarantined; independent clinical sign-off pending.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Revue toxicologique (PMID 35060168) décrivant bradycardie vagotonique et arythmies ventriculaires sous aconitine ; les bêtabloquants majorent le risque de bloc auriculo-ventriculaire. Plante en quarantaine ; validation clinique en attente.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'aconite-processed'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'beta-blockers (metoprolol)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 2) andrographis + Immunosuppressants (Cyclosporine, Tacrolimus)
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'theoretical',
    extrapolation_scope = 'theoretical_only',
    evidence_consistency = 'insufficient_to_assess',
    source = 'MSK About Herbs / PubMed (PMID 33372366)',
    source_url = 'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/andrographis',
    evidence_note = 'Theoretical pharmacodynamic antagonism flagged by MSK About Herbs based on immunostimulatory signaling; systematic review/meta-analysis of human trials (PMID 33372366) did not evaluate organ-transplant immunosuppression directly. Caution pending clinical review.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Antagonisme pharmacodynamique théorique signalé par MSK About Herbs (stimulation immunitaire) ; la méta-analyse clinique (PMID 33372366) n''a pas évalué directement les patients greffés sous immunosuppresseurs. Prudence en attente de validation clinique.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'andrographis'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'immunosuppressants (cyclosporine, tacrolimus)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 3) atropa-belladonna-herb + Antihistamines (Diphenhydramine)
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'NIH / PubMed — Belladonna Monograph (PMID 30000920)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/30000920/',
    evidence_note = 'NIH belladonna toxicology monograph (PMID 30000920) documents severe tropane-alkaloid antimuscarinic toxidrome additive with H1-antagonist anticholinergic activity (diphenhydramine). Quarantined poisonous plant; awaiting clinical sign-off.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'La monographie toxicologique NIH de la belladone (PMID 30000920) documente un toxidrome antimuscarinique grave additif avec les antihistaminiques anticholinergiques (diphenhydramine). Plante toxique en quarantaine ; validation clinique en attente.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'atropa-belladonna-herb'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'antihistamines (diphenhydramine)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 4) bitter-melon-metabolic + Insulin and Sulfonylureas (Antidiabetic Medications)
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'mixed_clinical_and_preclinical',
    evidence_consistency = 'mixed_or_conflicting',
    source = 'PubMed — Front Pharmacol 2022 / MSKCC About Herbs',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/35656300/',
    evidence_note = 'Review of preclinical and human metabolic data (PMID 35656300) and MSKCC About Herbs warn that concentrated Momordica charantia preparations may additively lower blood glucose with insulin or sulfonylureas; avoid unsupervised co-use (also contraindicated in G6PD deficiency and pregnancy).',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'La synthèse préclinique et clinique (PMID 35656300) et MSKCC signalent un risque d''hypoglycémie additive avec l''insuline ou les sulfonylurées ; éviter sans suivi glycémique étroit (également contre-indiqué en déficit G6PD et grossesse).'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'bitter-melon-metabolic'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'insulin and sulfonylureas (antidiabetic medications)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 5) bitter-orange + Caffeine (CYP1A2 substrates): replace 403 NIH ODS link with live PubMed case review 36639595
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'case_series_or_case_report',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Cardiovasc Toxicol 2023 (Synephrine & Caffeine Adverse Event Review)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/36639595/',
    evidence_note = 'Human adverse-event case review (PMID 36639595) and NIH NCCIH document serious tachycardia, hypertension, myocardial ischemia, and arrhythmias when p-synephrine from bitter orange is combined with caffeine.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Une revue de cas cliniques (PMID 36639595) et le NIH NCCIH documentent tachycardie, poussées hypertensives et arythmies lorsque la synéphrine de l''orange amère est associée à la caféine.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'bitter-orange'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'caffeine (cyp1a2 substrates)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 6) carthamus-tinctorius + Warfarin and Antiplatelets (Anticoagulants):
--    replace off-topic metabolomics PMID 32560514 with preclinical warfarin PK/PD PMID 38445636
--    and note LMWH clinical meta-analysis PMID 38687854 + WHO Vol. 3 precaution honestly.
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'in_vivo_animal',
    extrapolation_scope = 'mixed_clinical_and_preclinical',
    evidence_consistency = 'mixed_or_conflicting',
    mechanism = 'Safflower yellow inhibits platelet aggregation and prolongs prothrombin time and activated partial thromboplastin time alongside warfarin in preclinical PK/PD experiments (PMID 38445636).',
    source = 'PubMed — Xenobiotica 2024 / WHO Monographs Vol. 3 (PMID 38445636)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/38445636/',
    evidence_note = 'Direct warfarin PK/PD interaction data showing enhanced anticoagulation and PT prolongation come from controlled rat studies (PMID 38445636); clinical meta-analyses combining safflower yellow injection with LMWH also report potentiated anticoagulant effects (PMID 38687854), supporting WHO Vol. 3 bleeding cautions. Applies to Carthamus tinctorius flower extracts, not culinary safflower oil.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'mechanism', 'Les flavonoïdes du carthame inhibent l''agrégation plaquettaire et prolongent le temps de prothrombine avec la warfarine dans des études pharmacocinétiques animales (PMID 38445636).',
        'evidence_note', 'L''interaction directe avec la warfarine provient d''études animales contrôlées (PMID 38445636) ; une méta-analyse clinique avec l''HBPM rapporte également un effet anticoagulant accru (PMID 38687854), justifiant les précautions de l''OMS Vol. 3 pour la fleur médicinale (distincte de l''huile alimentaire).'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'carthamus-tinctorius'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'warfarin and antiplatelets (anticoagulants)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 7) club-moss + Cholinesterase Inhibitors (Donepezil, Rivastigmine, Galantamine)
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Cochrane Database Syst Rev 2008 / MSKCC About Herbs',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/18425924/',
    evidence_note = 'Cochrane review of Huperzine A (PMID 18425924) and MSKCC About Herbs document potent acetylcholinesterase inhibition; combining Huperzia serrata with donepezil, rivastigmine, or galantamine duplicates cholinergic toxicity risk (bradycardia, syncope, nausea).',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'La revue Cochrane sur l''huperzine A (PMID 18425924) et MSKCC confirment une forte inhibition de l''acétylcholinestérase ; l''association au donépézil, à la rivastigmine ou à la galantamine cumule les effets cholinergiques (bradycardie, syncope).'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'club-moss'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'cholinesterase inhibitors (donepezil, rivastigmine, galantamine)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 8) goldenseal + Bosutinib
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Clin Pharmacol Ther 2008: Gurley et al. / MSK About Herbs',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/17495878/',
    evidence_note = 'Randomized human probe trial (Gurley et al., Clin Pharmacol Ther 2008, PMID 17495878) proved strong in vivo human CYP3A4 inhibition by goldenseal; extrapolated to narrow-index CYP3A4 substrate bosutinib per FDA tyrosine-kinase inhibitor label precautions.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Essai humain randomisé (Gurley et al., Clin Pharmacol Ther 2008, PMID 17495878) démontrant une forte inhibition du CYP3A4 in vivo par l''hydraste du Canada ; extrapolé au substrat bosutinib (index thérapeutique étroit) selon les monographies FDA.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'goldenseal'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'bosutinib'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 9) nutmeg + MAO Inhibitors (Phenelzine, Tranylcypromine)
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'case_series_or_case_report',
    extrapolation_scope = 'mixed_clinical_and_preclinical',
    evidence_consistency = 'insufficient_to_assess',
    source = 'PubMed — Cureus 2024 (Mace / Myristicin Toxicity Case Report)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/39850188/',
    evidence_note = 'Clinical myristicin intoxication case literature (PMID 39850188) combined with mechanistic preclinical MAO-inhibiting properties of phenylpropene constituents supports avoiding concentrated nutmeg/mace extracts with prescription MAOIs; clinical trial co-exposure data are lacking.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Cas cliniques d''intoxication à la myristicine (PMID 39850188) et données mécanistiques précliniques d''inhibition de la MAO justifient d''éviter les extraits concentrés de muscade/macis avec les IMAO ; pas d''essai clinique direct chez l''humain.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'nutmeg'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'mao inhibitors (phenelzine, tranylcypromine)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 10) red-clover + Methotrexate: upgrade to published human case report PMID 24072635
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'case_series_or_case_report',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'insufficient_to_assess',
    source = 'PubMed — Menopause Int 2013 (Red Clover & Methotrexate Toxicity Case Report)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/24072635/',
    evidence_note = 'Published clinical case report (Menopause Int 2013, PMID 24072635) describes suspected methotrexate toxicity following concomitant Trifolium pratense supplementation; aligned with MSKCC oncology caution.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Cas clinique publié (Menopause Int 2013, PMID 24072635) rapportant une toxicité évocatrice du méthotrexate lors d''une supplémentation concomitante en trèfle rouge ; conforme aux mises en garde MSKCC.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'red-clover'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'methotrexate'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 11) schisandra + Cyclosporine: upgrade to human calcineurin-inhibitor clinical PK trial 21656210
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Eur J Clin Pharmacol 2011 / MSKCC About Herbs',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/21656210/',
    evidence_note = 'Controlled clinical transplant PK study (PMID 21656210) established potent CYP3A4/P-gp inhibition raising calcineurin-inhibitor exposure (tacrolimus) in human renal transplant recipients; combined with MSKCC cautions, extrapolated to shared CYP3A4/P-gp substrate cyclosporine.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Une étude clinique pharmacocinétique chez des greffés rénaux (PMID 21656210) confirme une forte inhibition CYP3A4/P-gp augmentant les taux d''anticalcineurine ; avec l''avis MSKCC, extrapolé à la ciclosporine.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'schisandra'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'cyclosporine'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 12) velvet-bean + Antipsychotics (Dopamine Antagonists)
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    evidence_note = 'Mucuna pruriens supplies clinically active levodopa (review PMID 33194526), which directly antagonizes dopamine D2 receptor blockers used in antipsychotic therapy; mechanism matches FDA levodopa–antipsychotic prescribing warnings.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Le pois mascate (Mucuna pruriens) apporte de la lévodopa cliniquement active (revue PMID 33194526), antagonisant directement les bloqueurs des récepteurs D2 des antipsychotiques, conformément aux monographies officielles de la lévodopa.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'velvet-bean'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'antipsychotics (dopamine antagonists)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 13) wolfberry + Warfarin: upgrade to direct published case report PMID 22392461
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'case_series_or_case_report',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Pharmacotherapy 2012 (Goji / Lycium & Warfarin Case Report)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/22392461/',
    evidence_note = 'Published case reports (e.g., Pharmacotherapy 2012, PMID 22392461) and MSKCC About Herbs document marked INR elevation and bleeding episodes following goji/wolfberry juice or concentrated extract intake alongside stable warfarin therapy.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Des cas cliniques publiés (Pharmacotherapy 2012, PMID 22392461) et MSKCC décrivent une élévation marquée de l''INR et des saignements sous baies de goji/lyciet concentrées associées à la warfarine.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'wolfberry'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'warfarin'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- ============================================================================
-- Section B: Replace archived StatPearls PMID & unreachable webprod.hc-sc.gc.ca
--            URLs + fix truncated source labels & primary-trial DOAC parity
-- ============================================================================

-- B1) nerium-oleander + Digoxin: replace archived StatPearls PMID 30725648 with Toxicon 2010 PMID 20438743
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    source = 'PubMed — Toxicon 2010 (Oleander Cardiac Glycoside Toxicology Review)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/20438743/',
    evidence_note = 'Clinical toxicology review of Nerium oleander poisoning (PMID 20438743) confirms oleandrin cardiac glycoside cross-reactivity and additive hyperkalemia/arrhythmia risk alongside digoxin. Plant permanently quarantined; awaiting clinical sign-off.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'La revue toxicologique clinique sur le laurier-rose (PMID 20438743) confirme la toxicité des hétérosides cardiotoniques (oléandrine) additive avec la digoxine. Plante en quarantaine ; validation clinique en attente.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'nerium-oleander'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'digoxin'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- B2) black-garlic + Saquinavir: replace unreachable webprod.hc-sc.gc.ca with Piscitelli 2002 PK trial 11740713
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Clin Infect Dis 2002: Piscitelli et al. / Health Canada Warning',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/11740713/',
    evidence_note = 'Controlled human pharmacokinetic study of Allium sativum supplements with saquinavir (Piscitelli et al., Clin Infect Dis 2002, PMID 11740713) documented ~51% lower saquinavir AUC; aligns with Health Canada protease-inhibitor warnings.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'L''essai pharmacocinétique humain (Piscitelli et al., Clin Infect Dis 2002, PMID 11740713) montre une chute de ~51 % de l''exposition au saquinavir avec l''ail ; conforme aux avertissements de Santé Canada sur les antiprotéases.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'black-garlic'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'saquinavir (protease inhibitors)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- B3) dong-quai + Warfarin (Coumadin): replace unreachable webprod.hc-sc.gc.ca with MSKCC (HTTP 200)
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'case_series_or_case_report',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'MSK About Herbs / PubMed (PMID 25233607) & Health Canada Warning',
    source_url = 'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/dong-quai',
    evidence_note = 'Published warfarin-herb case literature (reviewed PMID 25233607), MSKCC About Herbs, and Health Canada warn that Angelica sinensis (dong quai) contains coumarin constituents and elevates INR / bleeding risk with warfarin.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Des cas publiés (synthèse PMID 25233607), MSKCC et Santé Canada signalent que l''angélique chinoise (dong quai) contient des dérivés coumariniques et augmente l''INR et le risque hémorragique sous warfarine.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'dong-quai'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) = 'warfarin (coumadin)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- B4) echinacea-angustifolia & echinacea-pallida + Cyclosporine / Tacrolimus (4 rows): replace unreachable webprod URLs
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'insufficient_to_assess',
    source = CASE
      WHEN h.slug = 'echinacea-angustifolia' THEN 'EMA HMPC Echinaceae angustifoliae radix / Health Canada'
      ELSE 'EMA HMPC Echinaceae pallidae radix / Health Canada'
    END,
    source_url = CASE
      WHEN h.slug = 'echinacea-angustifolia' THEN 'https://www.ema.europa.eu/en/medicines/herbal/echinaceae-angustifoliae-radix'
      ELSE 'https://www.ema.europa.eu/en/medicines/herbal/echinaceae-pallidae-radix'
    END,
    evidence_note = 'EMA HMPC monographs and Health Canada NHP precautionary guidance contraindicate or advise against immunostimulatory Echinacea preparations alongside transplant immunosuppressants; independent clinical sign-off remains pending.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Les monographies EMA HMPC et Santé Canada déconseillent les préparations immunostimulantes d''échinacée chez les patients sous immunosuppresseurs (greffe ou maladie auto-immune) ; validation clinique en attente.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug IN ('echinacea-angustifolia', 'echinacea-pallida')
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND lower(di.drug_name) IN ('cyclosporine', 'tacrolimus')
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- B5) st-johns-wort + Rivaroxaban (Xarelto): align severity with Apixaban/Dabigatran/Edoxaban DOACs
--     Filter exact 'rivaroxaban (xarelto)' so CI fixture 'Rivaroxaban' stays untouched.
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    severity = 'contraindicated'::public.interaction_severity,
    evidence_level = 'well-documented',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Br J Clin Pharmacol 2021 (St. John''s Wort & Rivaroxaban Human PK/PD Study)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/32959922/',
    evidence_note = 'Controlled human study (PMID 32959922) demonstrated marked reductions in rivaroxaban systemic exposure and Factor Xa inhibition via hyperforin CYP3A4/P-gp induction, consistent with DOAC contraindications; awaiting clinician sign-off.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'drug_name', 'Rivaroxaban (Xarelto)',
        'mechanism', 'Forte induction du CYP3A4 et de la P-glycoprotéine (P-gp) intestinale et hépatique par l''hyperforine, accélérant l''élimination du rivaroxaban.',
        'description', 'Le millepertuis diminue fortement les concentrations sanguines et l''effet anticoagulant du rivaroxaban dans des études humaines (PMID 32959922), augmentant le risque d''AVC ou de thrombose veineuse. Association contre-indiquée.',
        'evidence_note', 'Étude clinique humaine contrôlée (PMID 32959922) démontrant une baisse marquée de l''exposition au rivaroxaban et de l''inhibition du facteur Xa avec Hypericum perforatum ; validation clinique en attente.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'st-johns-wort'
    AND lower(di.drug_name) = 'rivaroxaban (xarelto)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- B6) Fix truncated source labels & upgrade St. John's Wort primary-trial citations
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    source = 'PubMed — Clin Pharmacol Drug Dev 2024 (St. John''s Wort & Tacrolimus Formulations)',
    evidence_note = 'Human pharmacokinetic evaluation of CYP3A4/P-gp induction lowering immediate-release and prolonged-release tacrolimus exposure (PMID 38176912), risking acute transplant rejection.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Évaluation pharmacocinétique humaine montrant une chute de l''exposition au tacrolimus (libération immédiate et prolongée) par induction CYP3A4/P-gp (PMID 38176912), exposant à un rejet de greffe.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'st-johns-wort'
    AND lower(di.drug_name) = 'tacrolimus'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Clin Pharmacol Ther 1999: Johne et al. (St. John''s Wort & Digoxin Human Trial)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/10546917/',
    evidence_note = 'Controlled clinical pharmacokinetic trial (Johne et al., Clin Pharmacol Ther 1999, PMID 10546917) confirmed ~25% reduction in digoxin AUC after 10 days of Hypericum perforatum via intestinal P-gp induction.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Essai pharmacocinétique clinique contrôlé (Johne et al., Clin Pharmacol Ther 1999, PMID 10546917) confirmant une baisse d''environ 25 % de l''exposition à la digoxine par induction de la P-gp.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'st-johns-wort'
    AND lower(di.drug_name) = 'digoxin'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — J Natl Cancer Inst 2002: Mathijssen et al. (St. John''s Wort & Irinotecan Trial)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/12189228/',
    evidence_note = 'Unblinded randomized crossover trial in cancer patients (Mathijssen et al., J Natl Cancer Inst 2002, PMID 12189228) demonstrated a 42% decrease in active SN-38 metabolite plasma levels lasting weeks post-cessation.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Essai clinique croisé chez des patients en oncologie (Mathijssen et al., J Natl Cancer Inst 2002, PMID 12189228) montrant une baisse de 42 % du métabolite actif SN-38 de l''irinotécan.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'st-johns-wort'
    AND lower(di.drug_name) = 'irinotecan (camptosar)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Lancet 2000: Piscitelli et al. (Indinavir & St. John''s Wort Human Trial)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/10683007/',
    evidence_note = 'Landmark human clinical study (Piscitelli et al., Lancet 2000, PMID 10683007) showed St. John''s wort lowered indinavir AUC by ~57%, prompting global HIV antiretroviral contraindication labels.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Étude clinique humaine fondatrice (Piscitelli et al., Lancet 2000, PMID 10683007) montrant une diminution de ~57 % de l''exposition à l''indinavir, à l''origine des contre-indications antirétrovirales officielles.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'st-johns-wort'
    AND lower(di.drug_name) = 'hiv protease inhibitors (indinavir)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- B7) green-tea + Bortezomib (Velcade): explicitly distinguish preclinical EGCG chelation PMID 19190249 behind oncology warnings
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    extrapolation_scope = 'mixed_clinical_and_preclinical',
    source = 'NCCIH / PubMed — Blood 2009: Golden et al. (EGCG & Bortezomib Chelation)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/19190249/',
    evidence_note = 'Preclinical myeloma models and chemical binding assays (Golden et al., Blood 2009, PMID 19190249) established direct chemical chelation of boronic-acid proteasome inhibitors by EGCG; oncology centers (MSKCC/NCCIH) extrapolate a strict clinical avoidance precaution due to loss-of-efficacy risk.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Des essais précliniques sur le myélome (Golden et al., Blood 2009, PMID 19190249) démontrent une chélation chimique directe du bortézomib par l''EGCG ; les centres d''oncologie (MSKCC/NCCIH) appliquent une contre-indication de précaution stricte.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'green-tea'
    AND lower(di.drug_name) = 'bortezomib (velcade)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- ============================================================================
-- Section C: Bilingual EN/FR evidence_note backfill for remaining non-quarantined
--            contraindicated & severe priority rows where evidence_note IS NULL
-- ============================================================================

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_note = COALESCE(
      NULLIF(btrim(di.evidence_note), ''),
      CASE
        WHEN COALESCE(di.source, '') <> '' AND COALESCE(di.source_url, '') <> '' THEN
          'Primary source on file (' || di.source || ') flags a high-severity ' ||
          CASE
            WHEN di.evidence_tier IN ('clinical_trial', 'systematic_review_or_rct', 'cohort_or_case_control') THEN 'human clinical'
            WHEN di.evidence_tier = 'case_series_or_case_report' THEN 'clinical case-report'
            ELSE 'regulatory monograph / mechanistic'
          END ||
          ' signal; individualized dosing decisions require pharmacist or prescriber review until external clinical sign-off is recorded.'
        ELSE
          'Flagged from curated pharmacology references; pharmacist or prescriber confirmation is required before concurrent use.'
      END
    ),
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) ||
      CASE
        WHEN NULLIF(COALESCE(di.translations->'fr'->>'evidence_note', ''), '') IS NULL THEN
          jsonb_build_object(
            'evidence_note',
            'Signal de gravité élevée documenté par la source primaire au dossier (' || COALESCE(NULLIF(di.source, ''), 'référence pharmacologique') || ', niveau ' ||
            CASE
              WHEN di.evidence_tier IN ('clinical_trial', 'systematic_review_or_rct', 'cohort_or_case_control') THEN 'clinique humain'
              WHEN di.evidence_tier = 'case_series_or_case_report' THEN 'cas clinique publié'
              ELSE 'monographie réglementaire ou mécanisme'
            END ||
            ') ; validation individuelle par un pharmacien ou médecin requise en l''attente d''une revue clinique externe.'
          )
        ELSE '{}'::jsonb
      END,
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND h.slug NOT IN (
      'abrus-precatorius', 'aconite-processed', 'acokanthera', 'apocynum-cannabinum',
      'asclepias-syriaca', 'atropa-belladonna-herb', 'betel-nut', 'broom-herb',
      'calabar-bean', 'cheiranthus-cheiri', 'chelidonium-majus', 'cinchona',
      'cinchona-calisaya', 'citrullus-colocynthis', 'colchicum-autumnale-herb',
      'colchicum-speciosum', 'conium-maculatum-herb', 'convallaria-majalis-herb',
      'corynanthe-yohimbe', 'datura-metel-herb', 'datura-stramonium',
      'digitalis-lanata-herb', 'digitalis-purpurea-herb', 'ephedra-sinica',
      'gelsemium-elegans', 'gelsemium-sempervirens', 'henbane', 'ignatia-amara',
      'jaborandi', 'khat', 'kratom', 'lamiaceae-pennyroyal', 'lobelia-inflata',
      'mandragora-officinarum-herb', 'nerium-oleander', 'nutmeg',
      'papaver-somniferum', 'pheasants-eye', 'podophyllum-peltatum-herb',
      'pokeroot', 'ricinus-communis', 'rue-herb', 'sassafras', 'scilla-maritima',
      'secale-cornutum', 'strophanthus-gratus-herb', 'strophanthus-hispidus',
      'strychnos-ignatii', 'strychnos-nux-vomica', 'tansy', 'taxus-baccata',
      'veratrum-album-herb', 'veratrum-viride', 'wahoo-bark'
    )
    AND di.severity IN ('contraindicated'::public.interaction_severity, 'severe'::public.interaction_severity)
    AND (di.evidence_note IS NULL OR btrim(di.evidence_note) = '')
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130 (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- ============================================================================
-- Section D: Flag every touched non-fixture herb needs_re_review and refresh bundles
-- ============================================================================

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
FROM pg_temp.touched_herbs_00130 t
WHERE h.slug = t.slug
  AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
  AND COALESCE(h.provenance->>'review_status', '') IS DISTINCT FROM 'needs_re_review';

DO $$
DECLARE
  v_touched INTEGER := 0;
  v_refreshed INTEGER := 0;
BEGIN
  SELECT count(*) INTO v_touched FROM pg_temp.touched_herbs_00130;

  IF v_touched > 0 THEN
    IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
      INSERT INTO public.herb_bundle_dirty (slug, queued_at)
      SELECT slug, now()
      FROM pg_temp.touched_herbs_00130
      WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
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
