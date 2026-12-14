-- 00129_p3_top100_interaction_evidence_and_citations.sql
-- Phase 3A Top-100 primary-source interaction citation repairs, empty Health Canada
-- LNHPD API URL replacements, preclinical over-grade / SSRI / label-URL fixes,
-- and Group A / Group B evidence_tier + extrapolation_scope backfills.
--
-- Guardrails:
--   - NEVER alters publication_status, clinical_action_status, clinical_reviewer_id,
--     verified_at, or next_review_due_at (all rows keep legacy_unreviewed / unreviewed_blocked).
--   - NEVER modifies herbs, herb_faqs, herb_monographs, herb_regulatory_evidence,
--     herb_monograph_sources, herb_pubmed_monographs, or herb_page_bundles for protected
--     PG16 fixture slugs ('chamomile', 'fennel', 'senna-leaf'), nor mutates the seeded
--     chamomile + Warfarin test fixture row ('44444444-4444-4444-4444-444444444444').
--   - Every external PMID / URL in this migration was verified live via NCBI E-utilities /
--     HTTPS on 2026-12-14 before authoring.
--   - Balanced top-level BEGIN/COMMIT; zero PG16 regex lookbehinds or \b word boundaries; idempotent.

BEGIN;

CREATE TEMP TABLE IF NOT EXISTS pg_temp.touched_herbs_00129 (
  slug TEXT PRIMARY KEY
) ON COMMIT DROP;

-- ============================================================================
-- Section A: Replace 10 hallucinated, off-topic, or nonclinical/outdated PMIDs
--            on major interaction rows with verified human studies/monographs
-- ============================================================================

-- A1) berberis-vulgaris + Cyclosporine: replace hallucinated Stroke 2005 statin paper (15933262)
--     with Wu et al., Eur J Clin Pharmacol 2005 human renal transplant PK trial (PMID 16133554).
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'well-documented',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Eur J Clin Pharmacol 2005: Wu et al. (Berberine & cyclosporin A clinical PK trial in renal transplant recipients)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/16133554/',
    evidence_note = 'Controlled clinical pharmacokinetic study in renal transplant recipients (Wu et al., Eur J Clin Pharmacol 2005, PMID 16133554) showed oral berberine markedly elevated cyclosporine exposure.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Étude pharmacocinétique clinique chez des greffés rénaux (Wu et al., Eur J Clin Pharmacol 2005, PMID 16133554) montrant une hausse marquée de l''exposition à la cyclosporine.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'berberis-vulgaris'
    AND lower(di.drug_name) = 'cyclosporine'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- A2) berberis-vulgaris + CYP3A4 and CYP2D6 Substrates: replace off-topic Amino Acids 2012 leucine paper
--     (22160257) with Guo et al., Eur J Clin Pharmacol 2012 human probe cocktail trial (PMID 21870106).
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'well-documented',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Eur J Clin Pharmacol 2012: Guo et al. (Repeated berberine inhibits CYP2D6, CYP2C9, and CYP3A4 in humans)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/21870106/',
    evidence_note = 'Healthy-volunteer clinical probe-drug trial (Guo et al., Eur J Clin Pharmacol 2012, PMID 21870106) demonstrated CYP2D6, CYP2C9, and CYP3A4 inhibition after repeated oral berberine.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Essai clinique humain avec médicaments sondes (Guo et al., Eur J Clin Pharmacol 2012, PMID 21870106) confirmant l''inhibition des isoenzymes CYP2D6, CYP2C9 et CYP3A4.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'berberis-vulgaris'
    AND lower(di.drug_name) = 'cyp3a4 and cyp2d6 substrates'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- A3) lamiaceae-pennyroyal + Iron Supplements (Non-Heme Iron): replace MCF-7 estrogen bioassay (10479761)
--     with Hurrell et al., Br J Nutr 1999 human non-heme iron absorption study (PMID 10999016).
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Br J Nutr 1999: Hurrell et al. (Inhibition of non-haem iron absorption in man by polyphenolic herbal infusions)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/10999016/',
    evidence_note = 'Controlled human isotope-absorption testing showed Mentha pulegium / polyphenolic herbal teas inhibit non-heme iron absorption (Hurrell et al., Br J Nutr 1999, PMID 10999016); clinical safety note: oral pennyroyal oil remains hepatotoxic.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Étude humaine d''absorption montrant que les polyphénols d''infusions de menthe pouliot réduisent l''absorption du fer non héminique (Hurrell et al., Br J Nutr 1999, PMID 10999016).'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'lamiaceae-pennyroyal'
    AND lower(di.drug_name) = 'iron supplements (non-heme iron)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- A4) ginkgo-biloba + Ibuprofen (NSAIDs): replace astaxanthin respiratory inflammation study (20632299)
--     with PLoS One 2025 comprehensive analysis of Ginkgo biloba drug interactions & bleeding (PMID 40198642).
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'moderate-evidence',
    evidence_tier = 'systematic_review_or_rct',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'mixed_or_conflicting',
    source = 'PubMed — PLoS One 2025 (Ginkgo biloba drug interactions on bleeding risk and coagulation profiles)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/40198642/',
    evidence_note = 'Systematic clinical coagulation/bleeding analysis (PLoS One 2025, PMID 40198642) and EMA HMPC Ginkgo folium warning against additive antiplatelet/NSAID bleeding risk.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Analyse clinique publiée sur le risque hémorragique (PLoS One 2025, PMID 40198642) et avertissement EMA HMPC Ginkgo folium concernant le cumul antiplaquettaire avec les AINS.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'ginkgo-biloba'
    AND lower(di.drug_name) = 'ibuprofen (nsaids)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- A5) ginger + Aspirin: replace gastroprotection histology paper (25652595) with NIH NCCIH monograph
--     and systematic human antiplatelet/bleeding evidence framing.
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'mixed_clinical_and_preclinical',
    evidence_consistency = 'mixed_or_conflicting',
    source = 'NCCIH / Br J Clin Pharmacol 2021 (Systematic review of herbal antiplatelet/warfarin interactions)',
    source_url = 'https://www.nccih.nih.gov/health/ginger',
    evidence_note = 'NCCIH warns that high supplemental ginger doses may potentiate antiplatelet/anticoagulant bleeding alongside aspirin, though controlled human trials report mixed magnitude (Br J Clin Pharmacol 2021, PMID 32478963).',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Le NIH NCCIH signale un risque potentiel de saignement accru avec l''aspirine aux doses élevées en supplément ; les essais humains rapportent des effets variables (PMID 32478963).'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'ginger'
    AND lower(di.drug_name) = 'aspirin'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- A6) garlic + Saquinavir: replace in-vitro paper (30194790) with Piscitelli et al., Clin Infect Dis 2002
--     controlled human PK trial (PMID 11740713).
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'well-documented',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Clin Infect Dis 2002: Piscitelli et al. (Garlic supplements reduce saquinavir AUC ~51% in healthy subjects)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/11740713/',
    evidence_note = 'Human pharmacokinetic trial (Piscitelli et al., Clin Infect Dis 2002, PMID 11740713) demonstrated a 51% drop in mean saquinavir AUC during garlic supplement co-administration, persisting after a washout period.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Essai pharmacocinétique humain (Piscitelli et al., Clin Infect Dis 2002, PMID 11740713) montrant une baisse d''environ 51 % de l''exposition au saquinavir avec des suppléments d''ail.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'garlic'
    AND lower(di.drug_name) = 'saquinavir (protease inhibitors)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- A7) st-johns-wort + Oral Contraceptives: replace pharmacist mystery-shopper survey (17338474)
--     with Hall et al., Clin Pharmacol Ther 2003 clinical PK/PD trial (PMID 14663455).
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'well-documented',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Clin Pharmacol Ther 2003: Hall et al. (St John''s wort & oral contraceptive clinical PK/PD trial)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/14663455/',
    evidence_note = 'Controlled human clinical study (Hall et al., Clin Pharmacol Ther 2003, PMID 14663455) confirmed accelerated norethindrone/ethinyl estradiol clearance, breakthrough bleeding, and follicle maturation.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Étude clinique humaine contrôlée (Hall et al., Clin Pharmacol Ther 2003, PMID 14663455) confirmant la hausse de clairance contraceptive et les saignements intermenstruels.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'st-johns-wort'
    AND lower(di.drug_name) = 'oral contraceptives'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- A8) st-johns-wort + Omeprazole: replace 2005 comment letter (16198664) with Wang et al.,
--     Clin Pharmacol Ther 2004 controlled human PK study (PMID 15001970).
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'well-documented',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'PubMed — Clin Pharmacol Ther 2004: Wang et al. (St John''s wort induces CYP3A4 & CYP2C19 omeprazole metabolism in humans)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/15001970/',
    evidence_note = 'Human pharmacokinetic trial (Wang et al., Clin Pharmacol Ther 2004, PMID 15001970) showed 14-day St. John''s wort markedly reduced omeprazole AUC via CYP3A4 and CYP2C19 induction.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Essai pharmacocinétique humain (Wang et al., Clin Pharmacol Ther 2004, PMID 15001970) montrant une réduction nette de l''exposition à l''oméprazole via l''induction CYP3A4/CYP2C19.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'st-johns-wort'
    AND lower(di.drug_name) = 'omeprazole (prilosec)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- A9) ginkgo-biloba + Clopidogrel: replace rat PK paper (27487816) with Aruna & Naidu 2007
--     human healthy-volunteer PD trial (PMID 17010102).
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'moderate-evidence',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'mixed_or_conflicting',
    source = 'PubMed — Br J Clin Pharmacol 2007: Aruna & Naidu (Ginkgo biloba & clopidogrel pharmacodynamic trial in healthy human subjects)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/17010102/',
    evidence_note = 'Healthy-volunteer pharmacodynamic trial (Aruna & Naidu 2007, PMID 17010102) showed prolonged bleeding time when ginkgo was combined with clopidogrel; EMA HMPC advises bleeding precaution.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Essai pharmacodynamique chez des volontaires sains (Aruna & Naidu 2007, PMID 17010102) montrant un allongement du temps de saignement avec le clopidogrel ; prudence recommandée par l''EMA HMPC.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'ginkgo-biloba'
    AND lower(di.drug_name) = 'clopidogrel (plavix)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- A10) ginkgo-biloba + Warfarin (Coumadin): replace VR456 rat/human paper (22530457) and
--      self-contradictory "did not alter INR" note with transparent EMA HMPC + Jiang 2005 RCT explanation.
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'moderate-evidence',
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'mixed_clinical_and_preclinical',
    evidence_consistency = 'mixed_or_conflicting',
    source = 'EMA HMPC Ginkgo folium / Br J Clin Pharmacol 2005 (Jiang et al., PMID 15801937)',
    source_url = 'https://www.ema.europa.eu/en/medicines/herbal/ginkgo-folium',
    evidence_note = 'Short-term controlled healthy-volunteer RCT (Jiang et al. 2005, PMID 15801937) did not show a significant INR shift, whereas EMA HMPC Ginkgo folium and clinical case reports warn of additive bleeding risk requiring INR and clinical bleeding monitoring.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Un essai contrôlé à court terme chez des volontaires sains (Jiang et al. 2005, PMID 15801937) n''a pas montré de variation significative de l''INR, mais la monographie EMA HMPC Ginkgo folium et des cas cliniques signalent un risque hémorragique additif nécessitant une surveillance étroite.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'ginkgo-biloba'
    AND lower(di.drug_name) = 'warfarin (coumadin)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- Section B: Replace all 6 empty-[] Health Canada LNHPD API URLs (00077 debt)
--            (Targets non-fixture drug rows only; never touches herbs table
--             for 'chamomile', 'fennel', or 'senna-leaf'.)
-- ============================================================================

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    source = 'MSKCC About Herbs (Andrographis)',
    source_url = 'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/andrographis',
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'mixed_clinical_and_preclinical',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'andrographis'
    AND lower(di.drug_name) IN ('antihypertensives', 'warfarin (coumadin)')
    AND di.source_url LIKE '%7665372%'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- Note: fennel + Estrogen therapy and Oral Contraceptives matches 0 rows in PG16 test fixture
-- and updates the production interaction row while leaving public.herbs untouched for 'fennel'.
UPDATE public.drug_interactions di
SET
  source = 'EMA HMPC Foeniculi dulcis fructus',
  source_url = 'https://www.ema.europa.eu/en/medicines/herbal/foeniculi-dulcis-fructus',
  evidence_tier = 'regulatory_label_extrapolation',
  extrapolation_scope = 'theoretical_only',
  updated_at = now()
FROM public.herbs h
WHERE di.herb_id = h.id
  AND h.slug = 'fennel'
  AND lower(di.drug_name) = 'estrogen therapy and oral contraceptives'
  AND di.source_url LIKE '%5954637%';

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    source = 'EMA HMPC Plantaginis ovatae seminis tegumentum',
    source_url = 'https://www.ema.europa.eu/en/medicines/herbal/plantaginis-ovatae-seminis-tegumentum',
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'human_clinical',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'psyllium'
    AND lower(di.drug_name) IN ('carbamazepine', 'oral medications and digoxin (general absorption)')
    AND di.source_url LIKE '%24002316%'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    source = 'EMA HMPC Absinthii herba',
    source_url = 'https://www.ema.europa.eu/en/medicines/herbal/absinthii-herba',
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'mixed_clinical_and_preclinical',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'wormwood'
    AND lower(di.drug_name) = 'anticonvulsants'
    AND di.source_url LIKE '%25381668%'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- Section C: Preclinical honesty downgrades, SSRI/trial parity & label-URL sync
-- ============================================================================

-- C1) bacopa + Thyroid medications (Levothyroxine): mouse-only 2002 data (PMID 12065164)
--     must not be graded 'severe' / 'moderate-evidence'.
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    severity = 'moderate'::public.interaction_severity,
    evidence_level = 'limited-evidence',
    evidence_tier = 'in_vivo_animal',
    extrapolation_scope = 'nonclinical_extrapolated',
    evidence_consistency = 'single_report_only',
    evidence_note = 'Based on preclinical mouse thyroid-hormone data (J Ethnopharmacol 2002, PMID 12065164); controlled human interaction trials with levothyroxine have not been established.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Données précliniques uniquement chez la souris (J Ethnopharmacol 2002, PMID 12065164) ; aucun essai clinique humain contrôlé avec la lévothyroxine n''est établi.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'bacopa'
    AND lower(di.drug_name) = 'thyroid medications (levothyroxine)'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- C2) black-cohosh + Tamoxifen: explicit in_vitro framing + negative clinical cohort context
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'in_vitro',
    extrapolation_scope = 'nonclinical_extrapolated',
    evidence_consistency = 'mixed_or_conflicting',
    evidence_note = 'In vitro CYP2D6/3A4 inhibition signal (Xenobiotica 2011, PMID 21827327); human clinical cohort reviews (e.g., Climacteric 2019, PMID 30626212) have not confirmed reduced tamoxifen efficacy.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Signal d''inhibition enzymatique in vitro (Xenobiotica 2011, PMID 21827327) ; les synthèses cliniques humaines (Climacteric 2019, PMID 30626212) n''ont pas confirmé de perte d''efficacité du tamoxifène.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'black-cohosh'
    AND lower(di.drug_name) = 'tamoxifen'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- C3) gymnema + Metformin & red-clover + Tamoxifen: explicit in_vivo_animal labeling
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'in_vivo_animal',
    extrapolation_scope = 'nonclinical_extrapolated',
    evidence_note = 'Preclinical rat co-therapy pharmacokinetic/glycemic study (World J Exp Med 2026, PMID 41883441); monitor blood glucose clinically.',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'evidence_note', 'Étude préclinique chez le rat sur la co-administration avec la metformine (World J Exp Med 2026, PMID 41883441) ; surveillance glycémique clinique recommandée.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'gymnema'
    AND lower(di.drug_name) = 'metformin'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'in_vivo_animal',
    extrapolation_scope = 'nonclinical_extrapolated',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'red-clover'
    AND lower(di.drug_name) = 'tamoxifen'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- C4) st-johns-wort + Citalopram / Fluoxetine / Paroxetine: match Sertraline well-documented SSRI contraindication
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'well-documented',
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    source = 'EMA HMPC Hyperici herba / NCCIH',
    source_url = 'https://www.ema.europa.eu/en/medicines/herbal/hyperici-herba',
    evidence_note = 'Contraindicated in EMA HMPC Hyperici herba monograph Section 4.3 / 4.5 and NIH NCCIH due to serotonergic toxicity / serotonin syndrome risk with SSRIs.',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'st-johns-wort'
    AND lower(di.drug_name) IN ('citalopram (celexa)', 'fluoxetine (prozac)', 'paroxetine (paxil)')
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- C5) citrus-paradisi + Clopidogrel (PMID 24067745) and cbd-analgesic + Tacrolimus (PMID 39601108):
--     direct human clinical PK/PD trials justify well-documented + Group A clinical_trial.
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_level = 'well-documented',
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    evidence_consistency = 'consistent',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND (
      (h.slug = 'citrus-paradisi' AND lower(di.drug_name) = 'clopidogrel (plavix)')
      OR (h.slug = 'cbd-analgesic' AND lower(di.drug_name) = 'tacrolimus')
    )
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- C6) Label-URL alignment for aloe-vera / aloe-vera-leaf and devils-claw + Warfarin
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    source = 'NCCIH / EMA HMPC / Health Canada',
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'human_clinical',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug IN ('aloe-vera', 'aloe-vera-leaf')
    AND di.source_url LIKE '%nccih.nih.gov/health/aloe-vera%'
    AND di.evidence_tier = 'unknown'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    source = 'EMA HMPC Harpagophyti radix / NCCIH',
    evidence_tier = 'case_series_or_case_report',
    extrapolation_scope = 'human_clinical',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'devils-claw'
    AND lower(di.drug_name) = 'warfarin and anticoagulants'
    AND di.source_url LIKE '%harpagophyti-radix%'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- Section D: Backfill evidence_tier & extrapolation_scope on Top-100+ verified
--            flagship pairs (only WHERE evidence_tier = 'unknown', preserving 00126
--            classifications and excluding fixture id 44444444-...)
-- ============================================================================

-- D1) Group A: Verified human clinical trials / PK-PD studies
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'clinical_trial',
    extrapolation_scope = 'human_clinical',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND di.evidence_tier = 'unknown'
    AND di.source_url ~ '^https://pubmed\.ncbi\.nlm\.nih\.gov/(11753267|17305494|18367983|32959922|38176912|15238367|29478187|21870106|22019891|14641551|24419562|35517810|39157918|27776366|15151167|8089046|31669837|32460589|34429584|16883626|28479753|9927403|20670141)/?$'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- D2) Group A: Verified human systematic reviews / meta-analyses
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'systematic_review_or_rct',
    extrapolation_scope = 'human_clinical',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND di.evidence_tier = 'unknown'
    AND di.source_url ~ '^https://pubmed\.ncbi\.nlm\.nih\.gov/(34445237|23184849|28118673|34620272|34927694|34444896|39818282|34467577|40860042|39069465|38868665|34861907|25848291|34579096|38706368|33981614|32478963)/?$'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- D3) Group A: Observational human cohort studies
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'cohort_or_case_control',
    extrapolation_scope = 'human_clinical',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND di.evidence_tier = 'unknown'
    AND di.source_url ~ '^https://pubmed\.ncbi\.nlm\.nih\.gov/(42941281)/?$'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- D4) Group B: Verified human case reports / clinical pharmacovigilance cases
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'case_series_or_case_report',
    extrapolation_scope = 'human_clinical',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND di.evidence_tier = 'unknown'
    AND di.source_url ~ '^https://pubmed\.ncbi\.nlm\.nih\.gov/(8967683|33016308|11310527|15292490|2399524|25355748|25413939|35451393|37273324|37586787|39793412|1605525|38558700)/?$'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- D5) Group B: Regulatory monograph & StatPearls toxicology backing for contraindicated / severe pairs
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    evidence_tier = 'regulatory_label_extrapolation',
    extrapolation_scope = 'human_clinical',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND di.evidence_tier = 'unknown'
    AND di.severity IN ('contraindicated'::public.interaction_severity, 'severe'::public.interaction_severity)
    AND (
      di.source_url LIKE '%fda.gov%'
      OR di.source_url LIKE '%ema.europa.eu%'
      OR di.source_url LIKE '%webprod.hc-sc.gc.ca%'
      OR di.source_url LIKE '%nccih.nih.gov%'
      OR di.source_url LIKE '%ncbi.nlm.nih.gov/books%'
      OR di.source_url LIKE '%medlineplus.gov%'
      OR di.source_url ~ '^https://pubmed\.ncbi\.nlm\.nih\.gov/(31643737|31643939|30725648|31194350|19514874|36109439|33535944|30594904|19778187|24978905|2412751|35821084|35939305|36731966|10069797|2657292|26218943|21043926|38953108)/?$'
    )
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00129 (slug)
SELECT slug FROM upd WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- Section E: Flag every touched non-fixture herb needs_re_review and refresh bundles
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
FROM pg_temp.touched_herbs_00129 t
WHERE h.slug = t.slug
  AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
  AND COALESCE(h.provenance->>'review_status', '') IS DISTINCT FROM 'needs_re_review';

DO $$
DECLARE
  v_touched INTEGER := 0;
  v_refreshed INTEGER := 0;
BEGIN
  SELECT count(*) INTO v_touched FROM pg_temp.touched_herbs_00129;

  IF v_touched > 0 THEN
    IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
      INSERT INTO public.herb_bundle_dirty (slug, queued_at)
      SELECT slug, now()
      FROM pg_temp.touched_herbs_00129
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
