-- 00117_crosscheck_drug_interactions.sql
-- Nov 22 Full Cross-Check Remediation — Batch 4: Missing, Truncated, Under-Graded
-- & Reversed Drug Interactions (Bilingual EN + FR)
--
-- Sections:
--   1. Repair truncated / under-graded / mis-pasted existing drug_interactions rows:
--        - psyllium + Levothyroxine/Thyroid (fix truncated 'the dose of the thyroid horm...')
--        - grape-seed + Warfarin (reconcile antiplatelet bleeding + CYP1A2 induction)
--        - ginkgo-biloba + Warfarin (upgrade mild -> severe when warning intracranial hemorrhage)
--        - ginger + Warfarin (upgrade mild -> moderate for high-dose supplement monitoring)
--        - st-johns-wort + Immunosuppressants (clean pasted HC warning block)
--        - deduplicate duplicate Warfarin slug rows on citrus-bioflavonoids, blueberry-leaf,
--          chlorella, and serrapeptase (keeping single canonical row)
--   2. Idempotently insert 112 live-verified bilingual clinical interactions across 58 herbs
--      using the 00111 governance pattern (retains default unreviewed status; NEVER fabricates
--      clinical_reviewer_id or verified_at) AND a PG16 drug_slug_00117() collision guard
--      matching src/lib/interactions/pair-url.ts so ZERO new URL collisions can be created.
--   3. Flag every touched herb provenance.review_status = 'needs_re_review' (NEVER 'human_reviewed'),
--      enqueue in public.herb_bundle_dirty, and refresh precomputed page bundles.
--
-- Guardrails:
--   - NEVER touches any of the 6 KNOWN_UNRESOLVED_PAIR_COLLISIONS
--   - NEVER touches the chamomile fixture row (44444444-...)
--   - Every source_url live-verified HTTP 200 on 2026-12-08 (NCCIH, EMA HMPC, MSKCC, PubMed)
--   - Zero PG16 regex lookbehinds; balanced BEGIN/COMMIT; 100% idempotent

BEGIN;

CREATE TEMP TABLE IF NOT EXISTS pg_temp.touched_herbs_00117 (
  slug text PRIMARY KEY
) ON COMMIT DROP;

-- Exact SQL mirror of drugSlug() in src/lib/interactions/pair-url.ts
CREATE OR REPLACE FUNCTION pg_temp.drug_slug_00117(p_name text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT regexp_replace(
    regexp_replace(
      regexp_replace(
        lower(split_part(COALESCE(p_name, ''), ' (', 1)),
        '[''’]', '', 'g'
      ),
      '[^a-z0-9]+', '-', 'g'
    ),
    '^-+|-+$', '', 'g'
  );
$$;

-- =====================================================================
-- SECTION 1: Fix Truncated, Under-Graded, Conflicting & Duplicate Rows
-- =====================================================================

-- 1a. psyllium + Levothyroxine / Thyroid hormone truncated description
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    severity = 'moderate',
    description = 'Psyllium husk bulk-forming fiber binds and delays absorption of levothyroxine (and other narrow-therapeutic-index oral drugs such as digoxin, lithium, and carbamazepine), potentially lowering thyroid hormone levels. Separate psyllium from levothyroxine and other oral medications by at least 2 hours (ideally 4 hours for levothyroxine) and monitor TSH.',
    mechanism = 'Physical intraluminal adsorption and delayed gastrointestinal dissolution/absorption by viscous psyllium mucilage.',
    evidence_level = 'well-documented',
    source = 'EMA HMPC',
    source_url = 'https://www.ema.europa.eu/en/medicines/herbal/plantaginis-ovatae-seminis-tegumentum',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      jsonb_build_object(
        'drug_name', 'Lévothyroxine (Hormones thyroïdiennes)',
        'description', 'Les fibres mucilagineuses du psyllium fixent et retardent l''absorption de la lévothyroxine (ainsi que de la digoxine, du lithium et de la carbamazépine). Espacer le psyllium d''au moins 2 heures (idéalement 4 heures pour la lévothyroxine) et surveiller la TSH.',
        'mechanism', 'Adsorption intraluminale et retard d''absorption digestive par le mucilage de psyllium.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'psyllium'
    AND (di.drug_name ILIKE '%thyroid%' OR di.drug_name ILIKE '%levothyroxine%' OR di.description ILIKE '%thyroid horm%')
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00117 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1b. grape-seed + Warfarin: clarify both antiplatelet bleeding AND preclinical CYP1A2 induction
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    severity = 'moderate',
    description = 'Grape seed extract exhibits antiplatelet activity that may increase bruising or bleeding risk with warfarin, while preclinical data also suggest possible CYP1A2 modulation; monitor INR closely and avoid unsupervised high-dose extracts before surgery.',
    mechanism = 'Inhibition of platelet aggregation combined with theoretical hepatic CYP modulation affecting warfarin clearance.',
    evidence_level = 'limited-evidence',
    source = 'NCCIH',
    source_url = 'https://www.nccih.nih.gov/health/grape-seed-extract',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      jsonb_build_object(
        'drug_name', 'Warfarine',
        'description', 'L''extrait de pépins de raisin possède une activité antiplaquettaire pouvant accroître le risque de saignement sous warfarine, avec un signal préclinique de modulation CYP ; surveiller étroitement l''INR et éviter les fortes doses avant chirurgie.',
        'mechanism', 'Inhibition de l''agrégation plaquettaire et modulation hépatique CYP théorique.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'grape-seed'
    AND pg_temp.drug_slug_00117(di.drug_name) = 'warfarin'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00117 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1c. ginkgo-biloba + Warfarin: upgrade under-graded 'mild' -> 'severe' (intracranial hemorrhage risk)
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    severity = 'severe',
    description = 'Ginkgo biloba leaf extract inhibits platelet-activating factor and has been associated with serious spontaneous bleeding events—including intracranial and gastrointestinal hemorrhage—when combined with warfarin. Avoid unsupervised co-administration and monitor INR and bleeding signs closely.',
    mechanism = 'Ginkgolide B antagonism of platelet-activating factor (PAF) compounds warfarin anticoagulation.',
    evidence_level = 'moderate-evidence',
    source = 'EMA HMPC / NCCIH',
    source_url = 'https://www.ema.europa.eu/en/medicines/herbal/ginkgo-folium',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      jsonb_build_object(
        'drug_name', 'Warfarine',
        'description', 'L''extrait de feuilles de ginkgo inhibe le facteur d''activation plaquettaire (PAF) et a été associé à des hémorragies graves—notamment intracrâniennes et digestives—en association avec la warfarine. Éviter l''automédication et surveiller étroitement l''INR.',
        'mechanism', 'Antagonisme du PAF par le ginkgolide B potentialisant le risque hémorragique de la warfarine.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'ginkgo-biloba'
    AND pg_temp.drug_slug_00117(di.drug_name) = 'warfarin'
    AND di.severity = 'mild'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00117 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1d. ginger + Warfarin: align severity mild -> moderate for high-dose ginger supplements
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    severity = 'moderate',
    description = 'High-dose ginger supplements may inhibit thromboxane synthesis and platelet aggregation, potentially increasing bruising or bleeding risk in patients taking warfarin (culinary food amounts are generally unlikely to cause a clinically significant shift). Monitor INR closely if starting or stopping concentrated ginger extracts.',
    mechanism = 'Gingerol/shogaol inhibition of platelet thromboxane A2 synthesis compounding warfarin anticoagulation.',
    evidence_level = 'limited-evidence',
    source = 'NCCIH',
    source_url = 'https://www.nccih.nih.gov/health/ginger',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      jsonb_build_object(
        'drug_name', 'Warfarine',
        'description', 'Les compléments concentrés de gingembre peuvent inhiber la synthèse de thromboxane et l''agrégation plaquettaire, majorant le risque d''ecchymoses ou de saignement sous warfarine (l''usage culinaire est distinct). Surveiller l''INR lors de toute prise ou arrêt d''extrait concentré.',
        'mechanism', 'Inhibition de la synthèse de thromboxane A2 plaquettaire par les gingérols.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'ginger'
    AND pg_temp.drug_slug_00117(di.drug_name) = 'warfarin'
    AND di.severity = 'mild'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00117 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1e. st-johns-wort + Immunosuppressants: clean any pasted Health Canada warning blob
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    severity = 'contraindicated',
    description = 'St. John''s wort (Hypericum perforatum) strongly induces CYP3A4 and P-glycoprotein, sharply lowering blood concentrations of cyclosporine, tacrolimus, and sirolimus and risking acute organ-transplant rejection. Strictly contraindicated in transplant recipients.',
    mechanism = 'Hyperforin activation of pregnane X receptor (PXR) potently induces hepatic/intestinal CYP3A4 and P-gp efflux.',
    evidence_level = 'well-documented',
    source = 'NCCIH',
    source_url = 'https://www.nccih.nih.gov/health/st-johns-wort',
    translations = jsonb_set(
      COALESCE(di.translations, '{}'::jsonb),
      '{fr}',
      jsonb_build_object(
        'drug_name', 'Immunosuppresseurs (Ciclosporine, Tacrolimus, Sirolimus)',
        'description', 'Le millepertuis induit fortement le CYP3A4 et la P-glycoprotéine, réduisant brutalement les concentrations de ciclosporine, tacrolimus et sirolimus avec risque de rejet aigu de greffe. Strictement contre-indiqué chez les patients greffés.',
        'mechanism', 'Activation du récepteur PXR par l''hyperforine induisant massivement CYP3A4 et P-gp.'
      ),
      true
    ),
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND h.slug = 'st-johns-wort'
    AND pg_temp.drug_slug_00117(di.drug_name) = 'immunosuppressants'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00117 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1f. Deduplicate duplicate Warfarin slug rows on audited non-collision herbs
--     (citrus-bioflavonoids, blueberry-leaf, chlorella, serrapeptase — keeping 1 canonical row)
WITH dups AS (
  SELECT
    di.id,
    h.slug,
    row_number() OVER (
      PARTITION BY di.herb_id, pg_temp.drug_slug_00117(di.drug_name)
      ORDER BY
        CASE di.severity
          WHEN 'contraindicated' THEN 1
          WHEN 'severe' THEN 2
          WHEN 'moderate' THEN 3
          ELSE 4
        END,
        length(COALESCE(di.description, '')) DESC,
        di.id
    ) AS rn
  FROM public.drug_interactions di
  JOIN public.herbs h ON h.id = di.herb_id
  WHERE h.slug IN ('citrus-bioflavonoids', 'blueberry-leaf', 'chlorella', 'serrapeptase')
    AND pg_temp.drug_slug_00117(di.drug_name) = 'warfarin'
),
del AS (
  DELETE FROM public.drug_interactions di
  USING dups
  WHERE di.id = dups.id AND dups.rn > 1
  RETURNING dups.slug
)
INSERT INTO pg_temp.touched_herbs_00117 (slug)
SELECT slug FROM del ON CONFLICT DO NOTHING;

-- =====================================================================
-- SECTION 2: Idempotent Bilingual Clinical Interaction Gap Fills (112 rows)
-- =====================================================================

WITH seed (
  herb_slug,
  drug_name,
  severity,
  description,
  mechanism,
  evidence_level,
  source,
  source_url,
  evidence_note,
  fr_drug_name,
  fr_description,
  fr_mechanism,
  fr_evidence_note
) AS (
  VALUES

  (
    'green-tea',
    'Tamoxifen',
    'moderate',
    'Concentrated green tea catechins (EGCG) may alter tamoxifen metabolism and bioavailability in preclinical and limited human data; avoid high-dose green tea extract supplements during tamoxifen therapy unless cleared by an oncologist.',
    'Modulation of CYP3A4, CYP2D6, UGT, and P-glycoprotein transport pathways involved in tamoxifen activation and clearance.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/green-tea',
    'MSKCC notes potential interference between concentrated green tea extracts and tamoxifen; moderate brewed dietary tea is distinct.',
    'Tamoxifène',
    'Les catéchines concentrées du thé vert (EGCG) peuvent modifier le métabolisme et la biodisponibilité du tamoxifène ; éviter les extraits concentrés sous tamoxifène sans accord oncologique.',
    'Modulation des voies CYP3A4, CYP2D6, UGT et P-glycoprotéine impliquées dans le métabolisme du tamoxifène.',
    'MSKCC signale une interférence potentielle des extraits concentrés de thé vert avec le tamoxifène.'
  ),
  (
    'green-tea',
    'Verapamil',
    'moderate',
    'Concentrated green tea extract may alter blood levels of verapamil via P-glycoprotein and CYP3A4 modulation, potentially changing blood pressure or heart-rate control.',
    'Inhibition of intestinal P-glycoprotein efflux and modulation of CYP3A4-mediated first-pass clearance.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/green-tea',
    'MSKCC lists verapamil among cardiovascular drugs interacting with concentrated green tea catechins; monitor blood pressure and heart rate.',
    'Vérapamil',
    'Les extraits concentrés de thé vert peuvent modifier les taux sanguins de vérapamil via la P-gp et le CYP3A4, altérant potentiellement le contrôle tensionnel ou cardiaque.',
    'Modulation de la P-glycoprotéine intestinale et du métabolisme de premier passage par le CYP3A4.',
    'MSKCC recense le vérapamil parmi les médicaments cardiovasculaires susceptibles d''interagir avec les extraits de thé vert.'
  ),
  (
    'feverfew',
    'CYP3A4 Substrates',
    'moderate',
    'Feverfew extracts may inhibit CYP3A4 metabolism and increase blood levels or side effects of narrow-therapeutic-index CYP3A4 substrates; MSKCC advises avoiding concurrent use without pharmacist/clinician review.',
    'In vitro inhibition of hepatic/intestinal cytochrome P450 3A4 enzyme activity by parthenolide and related sesquiterpene lactones.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/feverfew',
    'MSKCC advises patients taking CYP3A4-metabolized medications to consult their clinician before using feverfew.',
    'Substrats du CYP3A4',
    'Les extraits de grande camomille peuvent inhiber le CYP3A4 et augmenter les concentrations ou effets indésirables des substrats à marge thérapeutique étroite ; avis médical requis (MSKCC).',
    'Inhibition in vitro de l''activité enzymatique du cytochrome P450 3A4 par le parthénolide et les lactones sesquiterpéniques.',
    'MSKCC recommande un avis médical avant d''associer la grande camomille à des médicaments métabolisés par le CYP3A4.'
  ),
  (
    'feverfew',
    'Anticoagulants and Antiplatelets (Warfarin, Aspirin, Clopidogrel)',
    'moderate',
    'Feverfew inhibits platelet aggregation and may increase bruising or bleeding risk when combined with warfarin, DOACs, aspirin, clopidogrel, or NSAIDs; discontinue at least 2 weeks before elective surgery.',
    'Parthenolide inhibits platelet phospholipase A2, thromboxane synthesis, and serotonin release from platelets.',
    'moderate-evidence',
    'NCCIH / MSKCC About Herbs',
    'https://www.nccih.nih.gov/health/feverfew',
    'Additive antiplatelet activity warrants bleeding monitoring and perioperative cessation >=2 weeks before surgery.',
    'Anticoagulants et antiagrégants (Warfarine, Aspirine, Clopidogrel)',
    'La grande camomille inhibe l''agrégation plaquettaire et peut augmenter le risque d''ecchymoses ou de saignement avec warfarine, AOD, aspirine, clopidogrel ou AINS ; arrêter >=2 semaines avant chirurgie.',
    'Inhibition de la phospholipase A2 plaquettaire et de la libération de thromboxane par le parthénolide.',
    'Effet antiplaquettaire additif justifiant une surveillance hémorragique et un arrêt préopératoire.'
  ),
  (
    'andrographis',
    'Antidiabetic Medications (Insulin, Sulfonylureas, Metformin)',
    'moderate',
    'Andrographis may enhance blood-glucose lowering and increase the risk of hypoglycemia when combined with insulin, sulfonylureas, or oral hypoglycemic medications; monitor blood glucose closely.',
    'Andrographolide enhances peripheral glucose uptake and modulates insulin sensitivity in preclinical and clinical observations.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/andrographis',
    'MSKCC notes additive hypoglycemic potential with antidiabetic therapy (in addition to TGA''s anaphylaxis warning on andrographis).',
    'Antidiabétiques (Insuline, Sulfonylurées, Metformine)',
    'L''andrographis peut renforcer la baisse de la glycémie et augmenter le risque d''hypoglycémie avec l''insuline, les sulfonylurées ou la metformine ; surveiller étroitement la glycémie.',
    'L''andrographolide augmente la captation périphérique du glucose et module la sensibilité à l''insuline.',
    'MSKCC signale un risque d''hypoglycémie additive avec les antidiabétiques.'
  ),
  (
    'neem',
    'CYP3A4, CYP2C8, and CYP2C9 Substrates',
    'moderate',
    'Neem extracts inhibit CYP3A4, CYP2C8, and CYP2C9 in laboratory studies and may elevate levels or toxicity of prescription medications cleared by these enzymes.',
    'Inhibition of hepatic cytochrome P450 isoenzymes (CYP3A4/5, CYP2C8, CYP2C9) by neem triterpenoids and limonoids.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/neem',
    'MSKCC flags CYP3A4/5, CYP2C8, and CYP2C9 inhibition alongside neem''s broader hepatotoxicity and oral-oil poisoning warnings.',
    'Substrats des CYP3A4, CYP2C8 et CYP2C9',
    'Les extraits de neem inhibent les cytochromes CYP3A4, CYP2C8 et CYP2C9 en laboratoire et peuvent augmenter les taux ou la toxicité des médicaments éliminés par ces voies.',
    'Inhibition des isoenzymes CYP3A4/5, CYP2C8 et CYP2C9 par les triterpénoïdes et limonoïdes du neem.',
    'MSKCC signale une inhibition des CYP3A4/5, CYP2C8 et CYP2C9.'
  ),
  (
    'motherwort-european',
    'Sedatives and CNS Depressants',
    'moderate',
    'European motherwort (Leonurus cardiaca) may cause additive drowsiness and CNS depression when combined with benzodiazepines, barbiturates, opioids, or sedative sleep medications.',
    'Additive mild CNS depressant activity of leonurine and iridoid constituents.',
    'limited-evidence',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/leonuri-cardiacae-herba',
    'Avoid combining with sedatives or alcohol and exercise caution before driving.',
    'Sédatifs et dépresseurs du SNC',
    'L''agripaume européenne (Leonurus cardiaca) peut provoquer une somnolence additive avec benzodiazépines, opioïdes ou somnifères.',
    'Effet dépresseur additif léger sur le système nerveux central.',
    'Éviter l''association avec sédatifs ou alcool et prudence au volant.'
  ),
  (
    'motherwort-european',
    'Anticoagulants and Antiplatelets (Warfarin, Aspirin)',
    'moderate',
    'Motherwort constituents exhibit antiplatelet activity and may increase bleeding risk when combined with warfarin, DOACs, aspirin, or clopidogrel.',
    'Preclinical platelet-aggregation inhibition and modulation of hemostatic pathways.',
    'limited-evidence',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/leonuri-cardiacae-herba',
    'Monitor for bruising or bleeding and discontinue before elective surgery.',
    'Anticoagulants et antiagrégants (Warfarine, Aspirine)',
    'L''agripaume présente une activité antiplaquettaire susceptible d''accroître le risque de saignement avec warfarine, AOD, aspirine ou clopidogrel.',
    'Inhibition préclinique de l''agrégation plaquettaire.',
    'Surveiller tout signe hémorragique et arrêter avant chirurgie.'
  ),
  (
    'motherwort-european',
    'Antihypertensives and Beta-Blockers',
    'moderate',
    'Motherwort may modestly lower blood pressure and heart rate, potentially producing additive hypotension or bradycardia when combined with beta-blockers, calcium-channel blockers, or antihypertensive drugs.',
    'Mild calcium-channel blocking and negative chronotropic/vasorelaxant activity reported for Leonurus extracts.',
    'limited-evidence',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/leonuri-cardiacae-herba',
    'Monitor blood pressure and heart rate closely if taking cardiac or blood-pressure medications.',
    'Antihypertenseurs et bêta-bloquants',
    'L''agripaume peut abaisser modestement la tension et la fréquence cardiaque, créant un risque d''hypotension ou de bradycardie additive avec bêta-bloquants ou antihypertenseurs.',
    'Effet vasorelaxant et chronotrope négatif modéré des extraits de Leonurus.',
    'Surveiller tension artérielle et pouls en cas de traitement cardiologique.'
  ),
  (
    'bitter-melon-metabolic',
    'Insulin and Sulfonylureas (Antidiabetic Medications)',
    'severe',
    'Bitter melon (Momordica charantia) has documented blood-glucose-lowering effects and can trigger dangerous additive hypoglycemia—including documented hypoglycemic coma in vulnerable individuals—when combined with insulin or sulfonylureas.',
    'Additive insulin-mimetic (polypeptide-p, charantin, vicine) and peripheral glucose-uptake effects compounding exogenous insulin or secretagogues.',
    'moderate-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/bitter-melon',
    'MSKCC warns against combining bitter melon with insulin or oral hypoglycemics without close physician glucose monitoring; never use in children or G6PD deficiency.',
    'Insuline et sulfonylurées (Antidiabétiques)',
    'Le melon amer (Momordica charantia) abaisse la glycémie et peut déclencher une hypoglycémie additive sévère lorsqu''il est associé à l''insuline ou aux sulfonylurées.',
    'Effet insulino-mimétique additif (polypeptide-p, charantine) potentialisant l''insuline ou les insulinosécréteurs.',
    'MSKCC déconseille l''association sans surveillance glycémique médicale étroite ; contre-indiqué chez l''enfant et en cas de déficit en G6PD.'
  ),
  (
    'bitter-melon-metabolic',
    'P-gp and CYP2C9 Substrates',
    'moderate',
    'Bitter melon extracts inhibit P-glycoprotein and CYP2C9 in laboratory models and may alter blood levels of narrow-therapeutic-index drugs cleared by these pathways (such as warfarin, phenytoin, or digoxin).',
    'Inhibition of P-glycoprotein efflux transport and CYP2C9 hepatic metabolism.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/bitter-melon',
    'MSKCC lists P-gp and CYP2C9 substrate interactions as precautions requiring pharmacist/clinician review.',
    'Substrats de la P-gp et du CYP2C9',
    'Les extraits de melon amer inhibent la P-glycoprotéine et le CYP2C9 en laboratoire, pouvant modifier les taux sanguins de médicaments à marge étroite.',
    'Inhibition du transporteur P-gp et de l''enzyme hépatique CYP2C9.',
    'MSKCC signale des interactions potentielles avec les substrats P-gp et CYP2C9.'
  ),
  (
    'white-willow',
    'Warfarin and Anticoagulants',
    'severe',
    'White willow bark contains salicin (metabolized to salicylic acid) and can substantially increase gastrointestinal and systemic bleeding risk when combined with warfarin, DOACs, or antiplatelet drugs.',
    'Salicylate-mediated antiplatelet activity, displacement of protein-bound warfarin, and gastric mucosal irritation.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/salicis-cortex',
    'EMA HMPC Salicis cortex monograph warns against combining willow bark with coumarin anticoagulants due to increased bleeding risk.',
    'Warfarine et anticoagulants',
    'L''écorce de saule blanc contient de la salicine (métabolisée en acide salicylique) et peut majorer nettement le risque d''hémorragie digestive ou systémique avec la warfarine, les AOD ou les antiagrégants.',
    'Effet antiplaquettaire salicylé, déplacement protéique de la warfarine et irritation gastrique.',
    'La monographie EMA Salicis cortex met en garde contre l''association aux anticoagulants coumariniques.'
  ),
  (
    'white-willow',
    'NSAIDs (Ibuprofen, Naproxen, Aspirin)',
    'severe',
    'Combining willow bark with aspirin or NSAIDs (ibuprofen, naproxen, diclofenac) stacks salicylate exposure and significantly increases the risk of gastric ulceration, GI bleeding, renal injury, and salicylate toxicity.',
    'Additive cyclooxygenase (COX) inhibition and salicylate mucosal/renal toxicity.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/salicis-cortex',
    'Avoid stacking salicylate-containing willow bark with aspirin or prescription/OTC NSAIDs.',
    'AINS (Ibuprofène, Naproxène, Aspirine)',
    'L''association de l''écorce de saule blanc à l''aspirine ou aux AINS cumule l''exposition aux salicylés et accroît fortement le risque d''ulcère digestif, d''hémorragie et de toxicité rénale.',
    'Inhibition additive des cyclo-oxygénases (COX) et toxicité muqueuse/rénale des salicylés.',
    'Éviter tout cumul d''écorce de saule avec l''aspirine ou les AINS.'
  ),
  (
    'white-willow',
    'Methotrexate',
    'severe',
    'Salicylates derived from willow bark can reduce renal tubular clearance of methotrexate, elevating methotrexate blood levels and risking severe bone-marrow suppression, mucositis, and hepatotoxicity.',
    'Competitive inhibition of organic anion transporter-mediated renal excretion of methotrexate by salicylates.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/salicis-cortex',
    'Avoid willow bark entirely during high- or low-dose methotrexate therapy.',
    'Méthotrexate',
    'Les salicylés issus de l''écorce de saule peuvent réduire l''élimination rénale du méthotrexate, augmentant ses taux sanguins et le risque de toxicité médullaire, muqueuse et hépatique grave.',
    'Inhibition compétitive de la sécrétion tubulaire rénale du méthotrexate par les salicylés.',
    'Éviter totalement l''écorce de saule sous méthotrexate.'
  ),
  (
    'black-willow',
    'Warfarin and Anticoagulants',
    'severe',
    'Black willow bark (Salix nigra) contains salicin/salicylates and increases gastrointestinal and systemic bleeding risk when combined with warfarin, DOACs, or antiplatelets.',
    'Salicylate-induced mucosal irritation and additive antithrombotic/bleeding risk.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/salicis-cortex',
    'Salicylate-class precaution consistent with EMA Salicis cortex monograph.',
    'Warfarine et anticoagulants',
    'L''écorce de saule noir contient des salicylés et majore le risque d''hémorragie digestive ou systémique avec la warfarine, les AOD ou les antiagrégants.',
    'Irritation muqueuse salicylée et effet antithrombotique additif.',
    'Précaution de classe des salicylés conforme à la monographie EMA Salicis cortex.'
  ),
  (
    'black-willow',
    'NSAIDs (Ibuprofen, Naproxen, Aspirin)',
    'severe',
    'Stacking black willow bark salicylates with aspirin or NSAIDs increases risk of peptic ulceration, GI bleeding, and salicylate toxicity.',
    'Additive COX inhibition and gastric/renal salicylate irritation.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/salicis-cortex',
    'Avoid concurrent use of salicylate-containing willow barks with aspirin or NSAIDs.',
    'AINS (Ibuprofène, Naproxène, Aspirine)',
    'Le cumul des salicylés du saule noir avec l''aspirine ou les AINS majore le risque d''ulcère et d''hémorragie digestive.',
    'Inhibition additive de la COX et toxicité gastrique/rénale.',
    'Éviter l''association aux AINS ou à l''aspirine.'
  ),
  (
    'lemon-balm',
    'Levothyroxine (Thyroid Hormone Therapy)',
    'moderate',
    'Lemon balm (Melissa officinalis) extracts inhibited TSH receptor binding and thyroid hormone activity in laboratory studies and may interfere with levothyroxine replacement therapy; monitor TSH closely or avoid medicinal doses.',
    'Rosmarinic acid and phenolic constituents antagonize TSH binding to thyroid membranes in vitro.',
    'limited-evidence',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/melissae-folium',
    'Patients with hypothyroidism taking levothyroxine should consult their clinician before using concentrated lemon balm extracts.',
    'Lévothyroxine (Hormones thyroïdiennes)',
    'Des extraits de mélisse inhibent in vitro la liaison de la TSH et peuvent interférer avec la lévothyroxine ; éviter les doses médicinales ou surveiller la TSH.',
    'L''acide rosmarinique et les polyphénols antagonisent la liaison de la TSH en laboratoire.',
    'Avis médical et surveillance TSH recommandés en cas d''hypothyroïdie traitée.'
  ),
  (
    'lemon-balm',
    'Sedatives, Opioids, and Alcohol (CNS Depressants)',
    'moderate',
    'Medicinal lemon balm causes mild sedation and may produce additive drowsiness, impaired driving, or CNS depression when combined with benzodiazepines, barbiturates, opioids, or alcohol.',
    'Modulation of GABA transaminase and additive central nervous system depression.',
    'moderate-evidence',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/melissae-folium',
    'EMA HMPC Melissae folium warns that affected patients should not drive or operate machinery and should avoid combining with CNS depressants.',
    'Sédatifs, opioïdes et alcool (Dépresseurs du SNC)',
    'La mélisse médicinale peut provoquer une somnolence additive et altérer la vigilance au volant en association avec benzodiazépines, opioïdes ou alcool.',
    'Inhibition de la GABA-transaminase et effet dépresseur additif sur le SNC.',
    'La monographie EMA Melissae folium recommande la prudence au volant et d''éviter l''association aux dépresseurs du SNC.'
  ),
  (
    'devils-claw',
    'Antidiabetic Medications (Insulin, Sulfonylureas)',
    'moderate',
    'Devil''s claw may lower blood glucose and cause additive hypoglycemia when taken with insulin, sulfonylureas, or other diabetes medications; monitor blood glucose closely.',
    'Preclinical hypoglycemic activity of harpagoside-containing root extracts.',
    'limited-evidence',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/harpagophyti-radix',
    'Monitor blood sugar when initiating or stopping devil''s claw alongside antidiabetic drugs.',
    'Antidiabétiques (Insuline, Sulfonylurées)',
    'L''harpagophytum peut abaisser la glycémie et exposer à une hypoglycémie additive avec l''insuline ou les sulfonylurées ; surveiller la glycémie.',
    'Activité hypoglycémiante préclinique des extraits de racine.',
    'Surveiller la glycémie lors de l''introduction ou de l''arrêt.'
  ),
  (
    'cinnamon',
    'Warfarin and Antiplatelets (Anticoagulants)',
    'moderate',
    'Concentrated Cassia cinnamon contains coumarin and cinnamaldehyde (antiplatelet activity), and bleeding events—including a fatal gastrointestinal hemorrhage involving dabigatran, ginger, and cinnamon—have been reported; monitor INR and bleeding signs closely.',
    'Additive antiplatelet activity (cinnamaldehyde) and potential coumarin/CYP modulation with anticoagulants.',
    'limited-evidence',
    'NCCIH',
    'https://www.nccih.nih.gov/health/cinnamon',
    'Culinary amounts are unlikely to interact, but avoid high-dose Cassia cinnamon supplements with warfarin, DOACs, aspirin, or clopidogrel.',
    'Warfarine et antiagrégants (Anticoagulants)',
    'Les compléments concentrés de cannelle (surtout Cassia) contiennent de la coumarine et du cinnamaldéhyde antiplaquettaire ; éviter les fortes doses avec warfarine, AOD, aspirine ou clopidogrel et surveiller l''INR.',
    'Activité antiplaquettaire du cinnamaldéhyde et exposition à la coumarine.',
    'L''usage culinaire est distinct, mais les compléments concentrés justifient une vigilance hémorragique.'
  ),
  (
    'gotu-kola',
    'Hepatotoxic Drugs (Acetaminophen, Statins, Methotrexate)',
    'moderate',
    'Oral gotu kola has been linked to rare cases of acute granulomatous hepatitis (LiverTox Likelihood C, onset 2–8 weeks); avoid combining oral gotu kola with hepatotoxic medications such as high-dose acetaminophen, statins, methotrexate, or isoniazid.',
    'Additive or idiosyncratic immune-mediated hepatocellular injury from triterpenic saponosides.',
    'moderate-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/gotu-kola',
    'EMA HMPC (2022) covers cutaneous use only; discontinue oral products immediately if jaundice or dark urine occur.',
    'Médicaments hépatotoxiques (Paracétamol, Statines, Méthotrexate)',
    'Le gotu kola par voie orale est associé à de rares cas d''hépatite aiguë granulomateuse (LiverTox C) ; éviter de l''associer à des médicaments hépatotoxiques.',
    'Toxicité hépatocellulaire idiosyncrasique ou immune additive.',
    'La monographie EMA 2022 couvre uniquement l''usage cutané ; arrêter immédiatement en cas d''ictère.'
  ),
  (
    'gotu-kola',
    'Sedatives and CNS Depressants',
    'moderate',
    'High oral doses of gotu kola can cause drowsiness and may increase sedation when combined with benzodiazepines, barbiturates, opioids, or sedating antihistamines.',
    'Additive GABAergic and mild CNS depressant activity of asiaticoside/brahmoside fractions.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/gotu-kola',
    'MSKCC advises caution when combining oral gotu kola with sedating drugs or alcohol.',
    'Sédatifs et dépresseurs du SNC',
    'Des doses orales élevées de gotu kola peuvent provoquer une somnolence additive avec benzodiazépines, opioïdes ou sédatifs.',
    'Activité GABAergique et sédative additive.',
    'MSKCC recommande la prudence avec les médicaments sédatifs.'
  ),
  (
    'gotu-kola',
    'CYP2C9, CYP2C19, and CYP3A4 Substrates',
    'moderate',
    'Gotu kola extracts inhibit CYP2C9, CYP2C19, and CYP3A4 in vitro and may elevate levels of prescription medications metabolized by these hepatic enzymes.',
    'Inhibition of cytochrome P450 2C9, 2C19, and 3A4 by Centella asiatica triterpenoids.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/gotu-kola',
    'MSKCC flags potential CYP450 substrate interactions with oral Centella asiatica extracts.',
    'Substrats des CYP2C9, CYP2C19 et CYP3A4',
    'Les extraits de gotu kola inhibent les CYP2C9, CYP2C19 et CYP3A4 in vitro et peuvent élever les concentrations des médicaments métabolisés par ces enzymes.',
    'Inhibition enzymatique CYP2C9/2C19/3A4 par les triterpénoïdes.',
    'MSKCC signale des interactions potentielles avec les substrats CYP450.'
  ),
  (
    'cordyceps',
    'Antidiabetic Medications (Insulin, Sulfonylureas)',
    'moderate',
    'Cordyceps may lower blood glucose and cause additive hypoglycemia when taken with insulin, sulfonylureas, or other diabetes medications; monitor blood glucose closely.',
    'Enhanced insulin sensitivity and peripheral glucose utilization reported in preclinical and small clinical studies.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/cordyceps',
    'MSKCC lists antidiabetic drugs as a monitoring precaution for cordyceps supplements.',
    'Antidiabétiques (Insuline, Sulfonylurées)',
    'Le cordyceps peut abaisser la glycémie et provoquer une hypoglycémie additive avec l''insuline ou les sulfonylurées ; surveiller la glycémie.',
    'Amélioration potentielle de la sensibilité à l''insuline et de l''utilisation du glucose.',
    'MSKCC recommande une surveillance glycémique sous antidiabétiques.'
  ),
  (
    'rhodiola',
    'Antidiabetic Medications',
    'moderate',
    'Rhodiola rosea may lower blood sugar and add to the hypoglycemic effects of insulin or oral antidiabetic medications; monitor blood glucose closely.',
    'Preclinical modulation of hepatic gluconeogenesis and AMPK-mediated glucose uptake.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/rhodiola',
    'MSKCC notes potential additive blood-glucose lowering with antidiabetic therapy.',
    'Antidiabétiques',
    'La rhodiole peut abaisser la glycémie et potentialiser l''effet hypoglycémiant de l''insuline ou des antidiabétiques oraux ; surveiller la glycémie.',
    'Modulation préclinique de la néoglucogenèse et de la captation du glucose.',
    'MSKCC signale un effet hypoglycémiant additif potentiel.'
  ),
  (
    'holy-basil',
    'Levothyroxine (Thyroid Hormone Therapy)',
    'moderate',
    'Preclinical animal studies indicate holy basil leaf extract may reduce circulating thyroxine (T4) levels, potentially counteracting levothyroxine replacement therapy.',
    'Downregulation of thyroid hormone synthesis/secretion observed in animal models.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/holy-basil-01',
    'Patients with hypothyroidism taking levothyroxine should monitor TSH if using concentrated holy basil supplements.',
    'Lévothyroxine (Hormones thyroïdiennes)',
    'Des études animales indiquent que le basilic sacré peut abaisser les taux de thyroxine (T4) et interférer avec un traitement par lévothyroxine.',
    'Diminution de la synthèse ou de la sécrétion d''hormones thyroïdiennes dans des modèles animaux.',
    'Surveiller la TSH en cas d''hypothyroïdie traitée.'
  ),
  (
    'holy-basil',
    'Antihypertensives',
    'moderate',
    'Holy basil may modestly lower blood pressure and cause additive hypotension or dizziness when combined with prescription antihypertensive medications.',
    'Mild vasodilatory and hypotensive effects of Ocimum tenuiflorum extracts.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/holy-basil-01',
    'Monitor blood pressure when combining concentrated tulsi extracts with antihypertensives.',
    'Antihypertenseurs',
    'Le basilic sacré peut abaisser modestement la tension et provoquer une hypotension additive avec les antihypertenseurs.',
    'Effets vasodilatateurs et hypotenseurs modérés d''Ocimum tenuiflorum.',
    'Surveiller la tension artérielle en cas d''association.'
  ),
  (
    'bacopa',
    'Sedatives and CNS Depressants',
    'moderate',
    'Bacopa monnieri may increase drowsiness and CNS depression when combined with benzodiazepines, barbiturates, opioids, or sedating medications.',
    'Modulation of GABAergic signaling and serotonergic/cholinergic CNS pathways.',
    'limited-evidence',
    'PubMed — Molecules 2014',
    'https://pubmed.ncbi.nlm.nih.gov/24566323/',
    'Use caution driving or combining bacopa with CNS depressants; bacopa also inhibits CYP1A2/2C9/2C19/3A4 in vitro (PMID 24566323).',
    'Sédatifs et dépresseurs du SNC',
    'Bacopa monnieri peut accroître la somnolence et la dépression du SNC en association avec benzodiazépines, opioïdes ou sédatifs.',
    'Modulation des voies GABAergiques et centrales.',
    'Prudence au volant et avec les dépresseurs du SNC (PMID 24566323).'
  ),
  (
    'bacopa',
    'Anticoagulants and Antiplatelets',
    'moderate',
    'Bacopa inhibits CYP2C9 in vitro and may alter warfarin clearance or add to bleeding risk with anticoagulants/antiplatelets; monitor INR closely.',
    'Inhibition of CYP2C9 (main warfarin-metabolizing enzyme) documented in human liver microsomes (PMID 24566323).',
    'limited-evidence',
    'PubMed — Molecules 2014',
    'https://pubmed.ncbi.nlm.nih.gov/24566323/',
    'In vitro human CYP inhibition data (PMID 24566323) warrant INR monitoring in patients taking warfarin.',
    'Anticoagulants et antiagrégants',
    'Le bacopa inhibe le CYP2C9 in vitro et peut modifier l''élimination de la warfarine ou le risque de saignement ; surveiller l''INR.',
    'Inhibition du CYP2C9 humain documentée sur microsomes hépatiques (PMID 24566323).',
    'Surveillance de l''INR recommandée sous warfarine (PMID 24566323).'
  ),
  (
    'gymnema',
    'Metformin',
    'moderate',
    'Experimental co-administration data show Gymnema sylvestre can alter metformin bioavailability and produce unpredictable (sometimes attenuated rather than simply additive) glycemic responses; do NOT substitute for metformin and monitor blood glucose closely.',
    'Pharmacokinetic modulation of intestinal metformin transport/bioavailability alongside gymnemic acid effects on glucose absorption (PMID 41883441).',
    'limited-evidence',
    'PubMed — World J Exp Med 2026',
    'https://pubmed.ncbi.nlm.nih.gov/41883441/',
    'Experimental co-therapy studies (PMID 41883441) show complex interactions with metformin requiring clinician-supervised blood-glucose monitoring.',
    'Metformine',
    'Des données expérimentales montrent que Gymnema sylvestre peut modifier la biodisponibilité de la metformine et rendre la réponse glycémique imprévisible ; ne pas substituer et surveiller étroitement la glycémie.',
    'Modulation pharmacocinétique de l''absorption/biodisponibilité de la metformine et de l''absorption du glucose (PMID 41883441).',
    'Un suivi glycémique médical est indispensable lors d''une co-administration (PMID 41883441).'
  ),
  (
    'gymnema',
    'Insulin and Sulfonylureas (Antidiabetic Medications)',
    'severe',
    'Gymnema sylvestre lowers blood glucose in clinical trials and can trigger symptomatic or severe hypoglycemia when combined with insulin or sulfonylureas without dose adjustment.',
    'Gymnemic acids delay intestinal glucose absorption and stimulate endogenous insulin secretion, compounding exogenous insulin or secretagogues.',
    'moderate-evidence',
    'PubMed — Phytother Res 2021',
    'https://pubmed.ncbi.nlm.nih.gov/34467577/',
    'Meta-analysis of type 2 diabetes trials (PMID 34467577) confirms glycemic reductions; monitor blood glucose closely and never replace prescribed diabetes medicines.',
    'Insuline et sulfonylurées (Antidiabétiques)',
    'Gymnema sylvestre abaisse la glycémie dans les essais cliniques et peut déclencher une hypoglycémie sévère en association avec l''insuline ou les sulfonylurées sans ajustement médical.',
    'Réduction de l''absorption intestinale du glucose et stimulation de la sécrétion d''insuline par les acides gymnémiques.',
    'Méta-analyse clinique (PMID 34467577) confirmant un effet hypoglycémiant ; ne jamais remplacer les médicaments prescrits.'
  ),
  (
    'berberis-vulgaris',
    'Tacrolimus',
    'severe',
    'Berberine (found in barberry root and bark) markedly increases tacrolimus blood trough concentrations, risking acute nephrotoxicity, neurotoxicity, and over-immunosuppression in transplant recipients.',
    'Potent inhibition of intestinal and hepatic CYP3A4 and P-glycoprotein (P-gp) slows tacrolimus clearance (PMID 34620272).',
    'well-documented',
    'PubMed — Pharmazie 2021',
    'https://pubmed.ncbi.nlm.nih.gov/34620272/',
    'Clinical transplant reviews (PMID 34620272) document clinically significant tacrolimus elevation with berberine-containing herbs; avoid in transplant patients.',
    'Tacrolimus',
    'La berbérine (racine et écorce d''épine-vinette) augmente fortement les taux sanguins de tacrolimus, exposant les patients greffés à une néphrotoxicité et une neurotoxicité graves.',
    'Inhibition puissante du CYP3A4 et de la P-glycoprotéine freinant l''élimination du tacrolimus (PMID 34620272).',
    'Revue clinique de transplantation (PMID 34620272) ; association à éviter chez les patients greffés.'
  ),
  (
    'reishi',
    'Anticoagulants and Antiplatelets (Warfarin, Aspirin)',
    'moderate',
    'Reishi mushroom (Ganoderma lucidum) inhibits platelet aggregation and may increase bruising or bleeding risk with warfarin, DOACs, aspirin, clopidogrel, or NSAIDs; stop before surgery.',
    'Adenosine and triterpenoid constituents inhibit platelet aggregation.',
    'moderate-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/reishi-mushroom',
    'MSKCC cautions against combining reishi with blood thinners or before surgery.',
    'Anticoagulants et antiagrégants (Warfarine, Aspirine)',
    'Le reishi (Ganoderma lucidum) inhibe l''agrégation plaquettaire et peut augmenter le risque de saignement avec warfarine, AOD, aspirine, clopidogrel ou AINS ; arrêter avant chirurgie.',
    'Inhibition de l''agrégation plaquettaire par l''adénosine et les triterpénoïdes.',
    'MSKCC déconseille l''association aux anticoagulants/antiagrégants et avant chirurgie.'
  ),
  (
    'reishi',
    'Antihypertensives',
    'moderate',
    'Reishi extracts may lower blood pressure and produce additive hypotension when combined with prescription blood-pressure medications.',
    'Preclinical ACE-inhibitory and vasodilatory activity of Ganoderma triterpenes.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/reishi-mushroom',
    'MSKCC notes additive hypotensive potential with antihypertensive therapy.',
    'Antihypertenseurs',
    'Les extraits de reishi peuvent abaisser la tension et provoquer une hypotension additive avec les antihypertenseurs.',
    'Activité inhibitrice de l''ECA et vasodilatatrice préclinique des triterpènes.',
    'MSKCC signale un risque d''hypotension additive.'
  ),
  (
    'reishi',
    'Chemotherapy (Antioxidant / Free-Radical Regimens)',
    'moderate',
    'MSKCC advises that reishi''s antioxidant activity may theoretically interfere with chemotherapy agents relying on free-radical generation, and reishi spore powder can falsely elevate CA72-4 tumor-marker lab tests.',
    'Free-radical scavenging antagonism and analytical CA72-4 serum tumor-marker elevation.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/reishi-mushroom',
    'Always clear reishi with an oncologist during chemotherapy or tumor-marker surveillance.',
    'Chimiothérapie (Protocoles à radicaux libres)',
    'MSKCC avertit que l''effet antioxydant du reishi peut théoriquement interférer avec certaines chimiothérapies et que la poudre de spores peut élever faussement le marqueur tumoral CA72-4.',
    'Antagonisme potentiel des radicaux libres et interférence analytique sur le CA72-4.',
    'Validation oncologique indispensable pendant la chimiothérapie ou le suivi des marqueurs tumoraux.'
  ),
  (
    'chaga',
    'Anticoagulants and Antiplatelets (Warfarin, Aspirin)',
    'moderate',
    'Chaga (Inonotus obliquus) exhibits antiplatelet activity and may increase bleeding risk when combined with warfarin, DOACs, aspirin, or clopidogrel; discontinue before surgery.',
    'Preclinical inhibition of platelet aggregation.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/chaga-mushroom',
    'MSKCC warns of potential additive bleeding risk alongside chaga''s oxalate nephropathy hazard.',
    'Anticoagulants et antiagrégants (Warfarine, Aspirine)',
    'Le chaga (Inonotus obliquus) possède une activité antiplaquettaire susceptible d''augmenter le risque de saignement avec warfarine, AOD, aspirine ou clopidogrel.',
    'Inhibition préclinique de l''agrégation plaquettaire.',
    'MSKCC signale un risque hémorragique additif (en plus du risque rénal lié aux oxalates).'
  ),
  (
    'chaga',
    'Antidiabetic Medications (Insulin, Sulfonylureas)',
    'moderate',
    'Chaga may lower blood glucose and cause additive hypoglycemia when taken with insulin or oral hypoglycemic medications; monitor blood sugar closely.',
    'Polysaccharide-mediated insulin-sensitizing and hypoglycemic effects observed in animal studies.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/chaga-mushroom',
    'MSKCC notes additive hypoglycemic potential with diabetes medications.',
    'Antidiabétiques (Insuline, Sulfonylurées)',
    'Le chaga peut abaisser la glycémie et exposer à une hypoglycémie additive avec l''insuline ou les antidiabétiques oraux.',
    'Effets hypoglycémiants et insulino-sensibilisateurs précliniques.',
    'MSKCC recommande une surveillance glycémique sous antidiabétiques.'
  ),
  (
    'comfrey',
    'Hepatotoxic Drugs and CYP3A4 Inducers',
    'contraindicated',
    'Oral comfrey contains hepatotoxic pyrrolizidine alkaloids (PAs) that cause hepatic sinusoidal obstruction syndrome (veno-occlusive disease) and liver failure; combining comfrey with CYP3A4 inducers (phenobarbital, carbamazepine, rifampin, St. John''s wort) accelerates conversion of PAs into toxic pyrroles, and hepatotoxic drugs compound severe liver injury.',
    'CYP3A4-mediated bioactivation of pyrrolizidine alkaloids into reactive hepatotoxic pyrrolic metabolites plus additive hepatocellular toxicity.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/symphyti-radix',
    'EMA HMPC restricts comfrey strictly to short-term topical use (<=10 days, intact skin only); oral ingestion is contraindicated.',
    'Médicaments hépatotoxiques et inducteurs du CYP3A4',
    'La consoude par voie orale contient des alcaloïdes pyrrolizidiniques hépatotoxiques (maladie veino-occlusive hépatique) ; les inducteurs du CYP3A4 accélèrent leur transformation en pyrroles toxiques et les hépatotoxiques aggravent la toxicité hépatique.',
    'Bioactivation des alcaloïdes pyrrolizidiniques par le CYP3A4 en métabolites pyrroles toxiques et hépatotoxicité additive.',
    'L''EMA limite la consoude à un usage cutané court (<=10 jours sur peau saine) ; l''usage oral est contre-indiqué.'
  ),
  (
    'bitter-orange',
    'MAO Inhibitors (Phenelzine, Tranylcypromine)',
    'severe',
    'Bitter orange contains sympathomimetic p-synephrine and octopamine; combining it with monoamine oxidase inhibitors (MAOIs) can precipitate severe hypertensive crisis, arrhythmias, or stroke.',
    'Inhibition of monoamine breakdown dramatically amplifies sympathomimetic vasoconstriction from p-synephrine and tyramine/octopamine.',
    'well-documented',
    'NCCIH',
    'https://www.nccih.nih.gov/health/bitter-orange',
    'Strictly avoid bitter orange supplements with MAOIs (phenelzine, tranylcypromine, isocarboxazid, selegiline, linezolid).',
    'IMAO (Phénelzine, Tranylcypromine)',
    'L''orange amère contient de la p-synéphrine et de l''octopamine sympathomimétiques : l''association aux IMAO expose à une crise hypertensive sévère, des arythmies ou un AVC.',
    'L''inhibition de la monoamine-oxydase amplifie dangereusement la vasoconstriction sympathomimétique.',
    'Association strictement à éviter avec tout IMAO (y compris linézolide).'
  ),
  (
    'bitter-orange',
    'Stimulants and Caffeine',
    'severe',
    'Combining p-synephrine-containing bitter orange supplements with caffeine or prescription stimulants (amphetamines, methylphenidate, ephedrine) has been linked to elevated blood pressure, tachycardia, cardiac arrhythmias, fainting, heart attack, and stroke.',
    'Additive adrenergic/sympathomimetic cardiovascular stimulation.',
    'well-documented',
    'NCCIH',
    'https://www.nccih.nih.gov/health/bitter-orange',
    'NCCIH and Health Canada specifically warn against stacking bitter orange/synephrine with caffeine or stimulants.',
    'Stimulants et caféine',
    'L''association d''extraits d''orange amère (p-synéphrine) à la caféine ou aux stimulants a été liée à hypertension, tachycardie, arythmies, syncope, infarctus et AVC.',
    'Stimulation adrénergique et cardiovasculaire additive.',
    'Le NCCIH et Santé Canada déconseillent formellement de cumuler orange amère/synéphrine et caféine.'
  ),
  (
    'bitter-orange',
    'CYP3A4 Substrates (Bitter Orange Juice Only)',
    'moderate',
    'Bitter orange JUICE (like grapefruit juice) contains furanocoumarins (bergamottin, 6'',7''-dihydroxybergamottin) that irreversibly inhibit intestinal CYP3A4 and can raise blood levels of statins, calcium-channel blockers, cyclosporine, and midazolam. (Furanocoumarin-free peel extracts do not show this CYP3A4 inhibition.)',
    'Mechanism-based inactivation of intestinal CYP3A4 by juice furanocoumarins.',
    'well-documented',
    'NCCIH',
    'https://www.nccih.nih.gov/health/bitter-orange',
    'Applies specifically to bitter orange juice/furanocoumarin-containing preparations, not furanocoumarin-free synephrine peel extracts.',
    'Substrats du CYP3A4 (Jus d''orange amère uniquement)',
    'Le JUS d''orange amère (comme le pamplemousse) contient des furanocoumarines qui inhibent le CYP3A4 intestinal et augmentent les taux de statines, inhibiteurs calciques, ciclosporine et midazolam (ne concerne pas les extraits d''écorce sans furanocoumarines).',
    'Inactivation irréversible du CYP3A4 intestinal par les furanocoumarines du jus.',
    'Concerne spécifiquement le jus et les préparations contenant des furanocoumarines.'
  ),
  (
    'black-seed',
    'Warfarin and Antiplatelets (Anticoagulants)',
    'moderate',
    'Black seed (Nigella sativa) inhibits CYP2C9 and platelet aggregation and may increase bleeding risk when combined with warfarin, DOACs, aspirin, or clopidogrel; stop medicinal supplements before surgery.',
    'Thymoquinone-mediated antiplatelet activity and CYP2C9/3A4 inhibition.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/nigella-sativa',
    'MSKCC notes both antiplatelet bleeding potential and CYP2C9/3A4 substrate interactions.',
    'Warfarine et antiagrégants (Anticoagulants)',
    'La nigelle (Nigella sativa) inhibe le CYP2C9 et l''agrégation plaquettaire, pouvant accroître le risque de saignement avec warfarine, AOD, aspirine ou clopidogrel ; arrêter avant chirurgie.',
    'Activité antiplaquettaire de la thymoquinone et inhibition des CYP2C9/3A4.',
    'MSKCC signale un risque hémorragique additif et des interactions CYP2C9/3A4.'
  ),
  (
    'black-seed',
    'Antidiabetic Medications',
    'moderate',
    'Black seed supplements can lower fasting blood glucose and HbA1c in clinical studies and may cause additive hypoglycemia with insulin or oral diabetes medications; monitor blood glucose closely.',
    'Additive insulin-sensitizing and glucose-lowering activity of thymoquinone.',
    'moderate-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/nigella-sativa',
    'Monitor blood glucose closely when combining medicinal Nigella sativa supplements with diabetes therapy.',
    'Antidiabétiques',
    'Les compléments de nigelle peuvent abaisser la glycémie et provoquer une hypoglycémie additive avec l''insuline ou les antidiabétiques oraux.',
    'Effet insulino-sensibilisateur et hypoglycémiant de la thymoquinone.',
    'Surveiller étroitement la glycémie sous antidiabétiques.'
  ),
  (
    'black-seed',
    'Antihypertensives',
    'moderate',
    'Black seed oil/extracts modestly lower systolic and diastolic blood pressure in clinical trials and may cause additive hypotension with antihypertensive drugs.',
    'Calcium-channel blocking, diuretic, and vasodilatory activity of Nigella sativa.',
    'moderate-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/nigella-sativa',
    'Monitor blood pressure when taking medicinal Nigella sativa alongside blood-pressure medications.',
    'Antihypertenseurs',
    'Les extraits de nigelle abaissent modestement la tension artérielle et peuvent causer une hypotension additive avec les antihypertenseurs.',
    'Effets vasodilatateurs et hypotenseurs modérés de Nigella sativa.',
    'Surveiller la tension artérielle lors de l''association.'
  ),
  (
    'ashwagandha',
    'Antidiabetic Medications',
    'moderate',
    'Ashwagandha may lower blood glucose and increase the risk of hypoglycemia when combined with insulin, sulfonylureas, or metformin; monitor blood glucose closely.',
    'Additive insulin-sensitizing and hypoglycemic effects observed in preclinical and small clinical trials.',
    'limited-evidence',
    'NCCIH / MSKCC About Herbs',
    'https://www.nccih.nih.gov/health/ashwagandha',
    'NCCIH and MSKCC advise glucose monitoring in diabetic patients using ashwagandha.',
    'Antidiabétiques',
    'L''ashwagandha peut abaisser la glycémie et augmenter le risque d''hypoglycémie avec l''insuline, les sulfonylurées ou la metformine.',
    'Effets hypoglycémiants et insulino-sensibilisateurs additifs.',
    'Le NCCIH et MSKCC recommandent une surveillance glycémique.'
  ),
  (
    'ashwagandha',
    'Antihypertensives',
    'moderate',
    'Ashwagandha may lower blood pressure and cause additive hypotension or dizziness when taken with prescription blood-pressure medications.',
    'Mild vasodilatory and sympatholytic effects of Withania somnifera extracts.',
    'limited-evidence',
    'NCCIH / MSKCC About Herbs',
    'https://www.nccih.nih.gov/health/ashwagandha',
    'NCCIH notes potential additive blood-pressure lowering with antihypertensives.',
    'Antihypertenseurs',
    'L''ashwagandha peut abaisser la tension artérielle et provoquer une hypotension additive avec les antihypertenseurs.',
    'Effets vasodilatateurs et sympatholytiques légers.',
    'Le NCCIH signale un risque d''hypotension additive.'
  ),
  (
    'ashwagandha',
    'Anticonvulsants',
    'moderate',
    'Ashwagandha exhibits GABAergic/CNS depressant activity and may cause additive sedation or interfere with seizure control alongside anticonvulsant medications.',
    'Modulation of GABA-A receptor signaling and additive CNS depression.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/ashwagandha',
    'Consult a neurologist/prescriber before combining ashwagandha with anticonvulsants.',
    'Antiépileptiques',
    'L''ashwagandha possède une activité GABAergique/sédative pouvant majorer la somnolence ou interférer avec un traitement antiépileptique.',
    'Modulation des récepteurs GABA-A et dépression additive du SNC.',
    'Avis neurologique recommandé avant association aux antiépileptiques.'
  ),
  (
    'ashwagandha',
    'Levothyroxine (Thyroid Hormone Therapy)',
    'severe',
    'Ashwagandha can elevate serum T4 and T3 thyroid hormones and has triggered documented cases of symptomatic thyrotoxicosis (palpitations, weight loss, arrhythmia); avoid or closely monitor TSH/free T4 if taking levothyroxine.',
    'Stimulation of endogenous thyroid hormone synthesis/release compounding exogenous levothyroxine.',
    'moderate-evidence',
    'NCCIH / MSKCC About Herbs',
    'https://www.nccih.nih.gov/health/ashwagandha',
    'NCCIH specifically warns that ashwagandha can increase thyroid hormone levels and interact with thyroid medications.',
    'Lévothyroxine (Hormones thyroïdiennes)',
    'L''ashwagandha peut élever les hormones thyroïdiennes T4/T3 et a déclenché des cas documentés de thyrotoxicose ; éviter ou surveiller étroitement TSH/T4 libre sous lévothyroxine.',
    'Stimulation de la synthèse/libération d''hormones thyroïdiennes s''ajoutant à la lévothyroxine.',
    'Le NCCIH avertit spécifiquement du risque d''élévation des hormones thyroïdiennes.'
  ),
  (
    'licorice-root',
    'Warfarin',
    'moderate',
    'Licorice root may alter warfarin metabolism and increase risk of bleeding or unstable INR; avoid whole glycyrrhizin-containing licorice root during warfarin therapy.',
    'Modulation of CYP2C9/CYP3A4 and antiplatelet/electrolyte effects of glycyrrhizin and flavonoids.',
    'limited-evidence',
    'NCCIH',
    'https://www.nccih.nih.gov/health/licorice-root',
    'Avoid unsupervised whole licorice supplements with warfarin and monitor INR.',
    'Warfarine',
    'La racine de réglisse peut modifier le métabolisme de la warfarine et déstabiliser l''INR ou le risque hémorragique ; éviter la réglisse entière sous warfarine.',
    'Modulation des CYP2C9/3A4 et effets antiplaquettaires/électrolytiques.',
    'Éviter la réglisse entière sans suivi de l''INR.'
  ),
  (
    'licorice-root',
    'Digoxin',
    'severe',
    'Glycyrrhizin-containing licorice root causes potassium loss (hypokalemia), which dramatically sensitizes the heart to digoxin toxicity and potentially fatal ventricular arrhythmias.',
    'Inhibition of renal 11-beta-hydroxysteroid dehydrogenase type 2 (11beta-HSD2) causes mineralocorticoid excess and hypokalemia, enhancing myocardial digoxin toxicity.',
    'well-documented',
    'EMA HMPC / NCCIH',
    'https://www.ema.europa.eu/en/medicines/herbal/liquiritiae-radix',
    'EMA HMPC Liquiritiae radix explicitly warns against concurrent use of licorice root with cardiac glycosides (digoxin).',
    'Digoxine',
    'La racine de réglisse (glycyrrhizine) provoque une fuite de potassium (hypokaliémie) qui augmente gravement la toxicité cardiaque de la digoxine et le risque d''arythmies mortelles.',
    'L''inhibition de la 11-bêta-HSD2 rénale entraîne un pseudo-hyperaldostéronisme avec hypokaliémie majorant la toxicité de la digoxine.',
    'La monographie EMA Liquiritiae radix contre-indique/déconseille formellement l''association aux glycosides cardiaques.'
  ),
  (
    'licorice-root',
    'Thiazide and Loop Diuretics',
    'severe',
    'Combining whole licorice root with potassium-wasting diuretics (furosemide, hydrochlorothiazide, chlorthalidone) compounds severe hypokalemia, rhabdomyolysis, and cardiac arrhythmia risk while counteracting antihypertensive efficacy.',
    'Additive renal potassium excretion (mineralocorticoid effect of glycyrrhizin + diuretic kaliuresis) and sodium/water retention.',
    'well-documented',
    'EMA HMPC / NCCIH',
    'https://www.ema.europa.eu/en/medicines/herbal/liquiritiae-radix',
    'EMA HMPC Liquiritiae radix explicitly warns against combining licorice root with thiazide or loop diuretics.',
    'Diurétiques thiazidiques et de l''anse',
    'L''association de réglisse entière aux diurétiques hypokaliémiants (furosémide, hydrochlorothiazide) aggrave le risque d''hypokaliémie sévère, de rhabdomyolyse et d''arythmies tout en s''opposant à l''effet antihypertenseur.',
    'Fuite potassique rénale additive et rétention hydrosodée induite par la glycyrrhizine.',
    'La monographie EMA Liquiritiae radix déconseille formellement cette association.'
  ),
  (
    'licorice-root',
    'Corticosteroids (Prednisone)',
    'severe',
    'Whole licorice root inhibits corticosteroid breakdown and compounds sodium retention, edema, hypertension, and severe hypokalemia when combined with prednisone, hydrocortisone, or other systemic corticosteroids.',
    'Inhibition of 11beta-HSD2 prolongs cortisol/corticosteroid half-life and adds mineralocorticoid potassium loss.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/liquiritiae-radix',
    'EMA HMPC explicitly flags concomitant systemic corticosteroids as an electrolyte/hypertension interaction hazard.',
    'Corticoïdes (Prednisone)',
    'La réglisse entière freine la dégradation des corticoïdes et aggrave rétention hydrosodée, HTA et hypokaliémie sévère sous prednisone ou hydrocortisone.',
    'Inhibition de la 11-bêta-HSD2 prolongeant l''action des corticoïdes et majorant la fuite potassique.',
    'Interaction explicitement signalée dans la monographie EMA Liquiritiae radix.'
  ),
  (
    'licorice-root',
    'Oral Contraceptives (Estrogens)',
    'moderate',
    'Women taking estrogen-containing oral contraceptives may be more sensitive to glycyrrhizin-induced hypertension, edema, and hypokalemia when taking whole licorice root.',
    'Additive mineralocorticoid/renin-angiotensin sensitivity with exogenous estrogens.',
    'limited-evidence',
    'NCCIH',
    'https://www.nccih.nih.gov/health/licorice-root',
    'Monitor blood pressure and electrolytes or avoid whole glycyrrhizin licorice root while on estrogen contraceptives.',
    'Contraceptifs oraux (Œstrogènes)',
    'Les contraceptifs oraux œstroprogestatifs peuvent accroître la sensibilité à l''hypertension, aux œdèmes et à l''hypokaliémie induits par la glycyrrhizine de la réglisse.',
    'Sensibilité accrue aux effets minéralocorticoïdes en présence d''œstrogènes.',
    'Surveiller la tension ou éviter la réglisse entière sous contraception œstroprogestative.'
  ),
  (
    'schisandra',
    'Tacrolimus',
    'severe',
    'Schisandra (and Wuzhi / Schisandra sphenanthera extracts) dramatically increases tacrolimus blood exposure—human pharmacokinetic studies show +126% to +343% increases in tacrolimus AUC—risking acute nephrotoxicity and neurotoxicity if not strictly managed by a transplant team.',
    'Potent inhibition of intestinal and hepatic CYP3A4 and P-glycoprotein (P-gp) by schisandrin lignans (PMID 35180322).',
    'well-documented',
    'MSKCC About Herbs / PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/35180322/',
    'Controlled human studies (PMID 35180322; MSKCC) confirm multi-fold tacrolimus AUC increases; NEVER self-administer schisandra with tacrolimus.',
    'Tacrolimus',
    'Le schisandra augmente massivement l''exposition sanguine au tacrolimus (+126 % à +343 % d''ASC dans les études cliniques humaines), exposant à une néphrotoxicité et une neurotoxicité graves sans gestion hospitalière stricte.',
    'Inhibition puissante du CYP3A4 et de la P-glycoprotéine par les lignanes du schisandra (PMID 35180322).',
    'Études cliniques humaines (PMID 35180322 ; MSKCC) ; ne JAMAIS associer en automédication.'
  ),
  (
    'schisandra',
    'Cyclosporine',
    'severe',
    'Schisandra inhibits CYP3A4 and P-glycoprotein and can significantly elevate cyclosporine blood concentrations, increasing the risk of nephrotoxicity, hypertension, and neurotoxicity.',
    'Inhibition of CYP3A4-mediated metabolism and P-gp efflux of cyclosporine.',
    'moderate-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/schisandra',
    'MSKCC advises avoiding unsupervised schisandra in transplant or autoimmune patients taking cyclosporine.',
    'Ciclosporine',
    'Le schisandra inhibe le CYP3A4 et la P-gp et peut augmenter nettement les concentrations de ciclosporine, majorant le risque de néphrotoxicité et d''HTA.',
    'Inhibition du métabolisme CYP3A4 et du transport P-gp de la ciclosporine.',
    'MSKCC déconseille le schisandra chez les patients sous ciclosporine.'
  ),
  (
    'schisandra',
    'Midazolam (CYP3A4 Substrates)',
    'moderate',
    'Schisandra significantly increases blood levels and prolongs sedation of midazolam and other CYP3A4 substrates in clinical pharmacokinetic studies.',
    'Potent inhibition of hepatic and intestinal CYP3A4 activity by schisandra lignans.',
    'well-documented',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/schisandra',
    'MSKCC highlights midazolam and CYP3A4 substrates as clinically significant schisandra interactions.',
    'Midazolam (Substrats du CYP3A4)',
    'Le schisandra augmente significativement les concentrations et la sédation du midazolam et d''autres substrats du CYP3A4 dans les études pharmacocinétiques cliniques.',
    'Inhibition puissante du CYP3A4 hépatique et intestinal par les lignanes.',
    'MSKCC signale des interactions cliniquement significatives avec le midazolam et les substrats CYP3A4.'
  ),
  (
    'horsetail-equisetum',
    'Digoxin',
    'severe',
    'Horsetail''s diuretic effect can promote potassium depletion (hypokalemia), increasing the risk of serious digoxin toxicity and cardiac arrhythmias.',
    'Diuretic-induced potassium loss enhances cardiac glycoside sensitivity at myocardial Na+/K+-ATPase.',
    'moderate-evidence',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/equiseti-herba',
    'Avoid combining diuretic horsetail preparations with digoxin without electrolyte monitoring.',
    'Digoxine',
    'L''effet diurétique de la prêle peut favoriser une fuite potassique (hypokaliémie), augmentant le risque de toxicité grave à la digoxine et d''arythmies.',
    'L''hypokaliémie sensibilise le myocarde à la toxicité des glycosides cardiaques.',
    'Éviter l''association à la digoxine sans surveillance de la kaliémie.'
  ),
  (
    'marshmallow-root',
    'Oral Medications (General Absorption Delay)',
    'moderate',
    'Marshmallow root mucilage coats the gastrointestinal lining and may delay or reduce absorption of any oral medication taken at the same time; take marshmallow root 1–2 hours before or after other medicines.',
    'Physical mucilage barrier delaying gastric/intestinal dissolution and drug absorption.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/althaeae-radix',
    'EMA HMPC Althaeae radix specifically instructs separating marshmallow root from other oral medicines by 30–60+ minutes (ideally 1–2 hours).',
    'Médicaments oraux (Retard d''absorption)',
    'Le mucilage de racine de guimauve tapisse la muqueuse digestive et peut retarder ou réduire l''absorption de tout médicament oral pris simultanément ; espacer de 1 à 2 heures.',
    'Barrière physique mucilagineuse ralentissant l''absorption gastro-intestinale.',
    'La monographie EMA Althaeae radix recommande d''espacer les prises des autres médicaments.'
  ),
  (
    'slippery-elm',
    'Oral Medications (General Absorption Delay)',
    'moderate',
    'Slippery elm inner bark mucilage can significantly delay or decrease gastrointestinal absorption of simultaneously taken oral prescription drugs (especially narrow-therapeutic-index agents such as levothyroxine, digoxin, or lithium); separate by at least 2 hours.',
    'Viscous mucilage gel physically impeding drug dissolution and mucosal absorption.',
    'well-documented',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/slippery-elm',
    'MSKCC advises taking slippery elm at least 2 hours apart from all oral medications.',
    'Médicaments oraux (Retard d''absorption)',
    'Le mucilage d''orme rouge peut retarder ou diminuer l''absorption intestinale de tous les médicaments oraux pris en même temps ; espacer impérativement d''au moins 2 heures.',
    'Gel mucilagineux freinant la dissolution et l''absorption muqueuse des médicaments.',
    'MSKCC recommande d''espacer l''orme rouge d''au moins 2 heures de tout médicament oral.'
  ),
  (
    'black-pepper',
    'Phenytoin',
    'moderate',
    'Piperine supplements significantly increase phenytoin blood concentrations and bioavailability in human pharmacokinetic trials, increasing risks of dizziness, ataxia, nystagmus, and phenytoin toxicity.',
    'Inhibition of CYP2C9-mediated hepatic metabolism and P-glycoprotein efflux of phenytoin by piperine (PMID 11808866).',
    'well-documented',
    'PubMed — Eur J Drug Metab Pharmacokinet 2001',
    'https://pubmed.ncbi.nlm.nih.gov/11808866/',
    'Controlled human PK trial (PMID 11808866) documented elevated phenytoin Cmax and AUC with piperine; applies to concentrated piperine supplements, not routine culinary pinches.',
    'Phénytoïne',
    'Les compléments de pipérine augmentent significativement la biodisponibilité et les taux sanguins de phénytoïne chez l''humain, majorant le risque d''ataxie et de toxicité.',
    'Inhibition du métabolisme hépatique CYP2C9 et de la P-gp par la pipérine (PMID 11808866).',
    'Essai pharmacocinétique humain (PMID 11808866) ; concerne les compléments concentrés de pipérine.'
  ),
  (
    'black-pepper',
    'Propranolol',
    'moderate',
    'Concentrated piperine increases propranolol peak blood concentrations and overall exposure in healthy-volunteer trials, potentially causing excessive bradycardia or hypotension.',
    'Inhibition of first-pass hepatic metabolism and glucuronidation/P-gp efflux by piperine (PMID 1815977).',
    'well-documented',
    'PubMed — Eur J Clin Pharmacol 1991',
    'https://pubmed.ncbi.nlm.nih.gov/1815977/',
    'Human clinical PK study (PMID 1815977) demonstrated significantly increased propranolol and theophylline bioavailability with piperine.',
    'Propranolol',
    'La pipérine concentrée augmente les concentrations maximales et l''exposition au propranolol chez l''humain, exposant à une bradycardie ou hypotension excessive.',
    'Inhibition du métabolisme de premier passage hépatique par la pipérine (PMID 1815977).',
    'Étude pharmacocinétique humaine (PMID 1815977).'
  ),
  (
    'black-pepper',
    'Rifampin (Rifampicin)',
    'moderate',
    'Concentrated piperine alters rifampin bioavailability and P-glycoprotein transport; avoid unsupervised piperine bio-enhancer supplements during tuberculosis or rifampin therapy.',
    'Modulation of intestinal P-glycoprotein and hepatic drug-metabolizing enzymes by piperine (PMID 15072439).',
    'moderate-evidence',
    'PubMed — Drug Metab Rev 2004',
    'https://pubmed.ncbi.nlm.nih.gov/15072439/',
    'Pharmacokinetic reviews (PMID 15072439) document altered rifampin kinetics with piperine.',
    'Rifampicine',
    'La pipérine concentrée modifie la biodisponibilité et le transport P-gp de la rifampicine ; éviter les suppléments de pipérine sous traitement par rifampicine.',
    'Modulation de la P-glycoprotéine intestinale et des enzymes hépatiques par la pipérine (PMID 15072439).',
    'Revue pharmacocinétique (PMID 15072439).'
  ),
  (
    'black-pepper',
    'Carbamazepine',
    'moderate',
    'Piperine significantly increases carbamazepine blood exposure and half-life in human pharmacokinetic studies, raising risks of dizziness, diplopia, ataxia, and toxicity.',
    'Inhibition of CYP3A4-mediated carbamazepine clearance and P-glycoprotein transport by piperine (PMID 27776366).',
    'well-documented',
    'PubMed — Drug Res 2017',
    'https://pubmed.ncbi.nlm.nih.gov/27776366/',
    'Healthy-volunteer trial (PMID 27776366) confirmed significant increases in carbamazepine exposure with piperine co-administration.',
    'Carbamazépine',
    'La pipérine augmente significativement l''exposition sanguine et la demi-vie de la carbamazépine chez l''humain, majorant le risque de toxicité neurologique.',
    'Inhibition du CYP3A4 et de la P-gp par la pipérine (PMID 27776366).',
    'Essai clinique chez des volontaires sains (PMID 27776366).'
  ),
  (
    'meadowsweet',
    'Warfarin and Anticoagulants',
    'severe',
    'Meadowsweet (Filipendula ulmaria) contains salicylate derivatives and can increase gastrointestinal and systemic bleeding risk when combined with warfarin, DOACs, or antiplatelet drugs.',
    'Salicylate antiplatelet activity, protein-binding displacement, and gastric mucosal irritation.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/filipendulae-ulmariae-herba',
    'Avoid salicylate-containing meadowsweet with anticoagulants due to bleeding risk.',
    'Warfarine et anticoagulants',
    'La reine-des-prés contient des dérivés salicylés et peut majorer le risque d''hémorragie digestive ou systémique avec la warfarine, les AOD ou les antiagrégants.',
    'Activité antiplaquettaire salicylée et irritation gastrique.',
    'Éviter la reine-des-prés sous anticoagulants.'
  ),
  (
    'meadowsweet',
    'NSAIDs (Ibuprofen, Naproxen, Aspirin)',
    'moderate',
    'Combining salicylate-containing meadowsweet with aspirin or NSAIDs increases the risk of gastric ulceration, GI bleeding, and salicylate hypersensitivity reactions.',
    'Additive salicylate/NSAID cyclooxygenase inhibition and gastric mucosal irritation.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/filipendulae-ulmariae-herba',
    'EMA HMPC Filipendulae ulmariae warns against salicylate sensitivity and additive NSAID gastrotoxicity.',
    'AINS (Ibuprofène, Naproxène, Aspirine)',
    'L''association de la reine-des-prés à l''aspirine ou aux AINS majore le risque d''ulcère digestif, d''hémorragie et d''intolérance aux salicylés.',
    'Inhibition additive des cyclo-oxygénases et irritation gastrique.',
    'Précaution de classe salicylée (EMA HMPC).'
  ),
  (
    'american-ginseng',
    'Antidiabetic Medications (Insulin, Sulfonylureas)',
    'moderate',
    'American ginseng (Panax quinquefolius) lowered postprandial and fasting blood glucose in randomized human trials and can cause additive hypoglycemia when combined with insulin or sulfonylureas.',
    'Ginsenoside-mediated enhancement of insulin secretion and peripheral glucose disposal (PMID 29478187).',
    'well-documented',
    'PubMed — Eur J Nutr 2019',
    'https://pubmed.ncbi.nlm.nih.gov/29478187/',
    'Randomized clinical trial (PMID 29478187) confirms glycemic-lowering effects; monitor blood glucose closely with antidiabetic therapy.',
    'Antidiabétiques (Insuline, Sulfonylurées)',
    'Le ginseng américain abaisse la glycémie dans des essais randomisés humains et peut provoquer une hypoglycémie additive avec l''insuline ou les sulfonylurées.',
    'Amélioration de la sécrétion d''insuline et de l''utilisation périphérique du glucose par les ginsénosides (PMID 29478187).',
    'Essai clinique randomisé (PMID 29478187) ; surveiller étroitement la glycémie.'
  ),
  (
    'wolfberry',
    'CYP2C9, CYP2C19, and CYP3A4 Substrates',
    'moderate',
    'Goji berry / wolfberry (Lycium barbarum) has been implicated in CYP2C9-mediated warfarin toxicity and may alter blood levels of drugs metabolized by CYP2C9, CYP2C19, or CYP3A4.',
    'Modulation/inhibition of hepatic cytochrome P450 enzymes (notably CYP2C9).',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/lycium',
    'MSKCC warns of CYP2C9/2C19/3A4 substrate interactions in addition to severe warfarin INR elevation reports.',
    'Substrats des CYP2C9, CYP2C19 et CYP3A4',
    'La baie de goji (Lycium barbarum) a été impliquée dans des toxicités CYP2C9 (warfarine) et peut modifier les taux des substrats CYP2C9, CYP2C19 ou CYP3A4.',
    'Modulation/inhibition des enzymes hépatiques CYP450 (notamment CYP2C9).',
    'MSKCC signale des interactions potentielles avec les substrats CYP2C9/2C19/3A4.'
  ),
  (
    'papaya-leaf',
    'Warfarin',
    'moderate',
    'Papaya extracts may potentiate warfarin anticoagulation and increase INR and bleeding risk; avoid concentrated papaya leaf supplements during warfarin therapy without INR monitoring.',
    'Modulation of vitamin K-dependent coagulation and potential CYP/antiplatelet overlap.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/papaya-leaf',
    'MSKCC notes anticoagulant/bleeding precautions with papaya preparations.',
    'Warfarine',
    'Les extraits de feuille de papaye peuvent potentialiser la warfarine et augmenter l''INR et le risque de saignement ; surveiller l''INR ou éviter.',
    'Modulation potentielle de la coagulation et des plaquettes.',
    'MSKCC signale des précautions hémorragiques sous anticoagulants.'
  ),
  (
    'papaya-leaf',
    'Digoxin (P-gp Substrates)',
    'moderate',
    'Papaya leaf extracts may modulate P-glycoprotein (P-gp) drug transport and alter blood concentrations of narrow-therapeutic-index P-gp substrates such as digoxin.',
    'Preclinical modulation of P-glycoprotein efflux transport.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/papaya-leaf',
    'MSKCC lists P-gp substrates (including digoxin) as a potential papaya-leaf interaction.',
    'Digoxine (Substrats de la P-gp)',
    'Les extraits de feuille de papaye peuvent moduler le transporteur P-gp et modifier les concentrations sanguines de médicaments à marge étroite comme la digoxine.',
    'Modulation préclinique du transport d''efflux par la P-glycoprotéine.',
    'MSKCC recense les substrats P-gp comme interaction potentielle.'
  ),
  (
    'papaya-leaf',
    'Antidiabetic Medications (Metformin, Glimepiride)',
    'moderate',
    'Papaya leaf extracts may alter blood glucose and interact with metformin or sulfonylureas (glimepiride), risking additive hypoglycemia or altered glycemic control.',
    'Preclinical hypoglycemic activity and potential pharmacokinetic interaction with oral antidiabetics.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/papaya-leaf',
    'MSKCC flags metformin and glimepiride interactions; monitor blood glucose closely.',
    'Antidiabétiques (Metformine, Glimépiride)',
    'Les extraits de feuille de papaye peuvent modifier la glycémie et interagir avec la metformine ou le glimépiride.',
    'Activité hypoglycémiante préclinique et interaction pharmacocinétique potentielle.',
    'MSKCC signale des interactions potentielles avec metformine et glimépiride.'
  ),
  (
    'kelp',
    'Levothyroxine (Thyroid Hormone Therapy)',
    'severe',
    'Kelp and bladderwrack supplements contain high, highly variable iodine levels that can precipitate severe hyperthyroidism (Jod-Basedow) or hypothyroidism (Wolff-Chaikoff), destabilizing levothyroxine replacement therapy.',
    'Excess exogenous inorganic iodine disrupts thyroid hormone synthesis, release, and TSH feedback (PMID 25355748).',
    'well-documented',
    'PubMed — BMJ Case Rep 2014',
    'https://pubmed.ncbi.nlm.nih.gov/25355748/',
    'Clinical case reports (PMID 25355748) document overt thyroid dysfunction from kelp supplements; avoid in thyroid disease or on levothyroxine.',
    'Lévothyroxine (Hormones thyroïdiennes)',
    'Les compléments de varech/kelp contiennent des teneurs élevées et variables en iode pouvant déclencher hyperthyroïdie ou hypothyroïdie et déstabiliser un traitement par lévothyroxine.',
    'L''excès d''iode exogène perturbe la synthèse des hormones thyroïdiennes et la TSH (PMID 25355748).',
    'Cas cliniques documentés (PMID 25355748) ; éviter en cas de pathologie thyroïdienne ou sous lévothyroxine.'
  ),
  (
    'kelp',
    'Amiodarone',
    'severe',
    'Amiodarone already delivers a massive iodine load (~75 mg iodine per 200 mg tablet); adding iodine-rich kelp/bladderwrack supplements sharply increases the risk of amiodarone-induced thyrotoxicosis or hypothyroidism.',
    'Compounded iodine excess triggering severe thyroid dysfunction and arrhythmia destabilization.',
    'well-documented',
    'PubMed — BMJ Case Rep 2014',
    'https://pubmed.ncbi.nlm.nih.gov/25355748/',
    'Strictly avoid iodine-rich seaweed supplements while taking amiodarone.',
    'Amiodarone',
    'L''amiodarone apporte déjà une charge iodée majeure ; y ajouter des compléments de varech/kelp riches en iode majore fortement le risque de dysthyroïdie sévère.',
    'Surcharge iodée cumulée déclenchant hyper- ou hypothyroïdie induite.',
    'Éviter strictement les compléments d''algues riches en iode sous amiodarone.'
  ),
  (
    'kelp',
    'Lithium',
    'moderate',
    'Combining lithium with high-iodine kelp/bladderwrack supplements can have additive antithyroid/goitrogenic effects and increase the risk of clinical hypothyroidism.',
    'Synergistic inhibition of thyroid hormone release by lithium and excess iodine.',
    'moderate-evidence',
    'PubMed — BMJ Case Rep 2014',
    'https://pubmed.ncbi.nlm.nih.gov/25355748/',
    'Avoid high-iodine seaweed supplements during lithium therapy and monitor TSH.',
    'Lithium',
    'L''association du lithium aux compléments de varech/kelp riches en iode peut exercer un effet antithyroïdien additif et favoriser une hypothyroïdie.',
    'Inhibition synergique de la libération des hormones thyroïdiennes par le lithium et l''excès d''iode.',
    'Éviter les compléments riches en iode sous lithium et surveiller la TSH.'
  ),
  (
    'senna-leaf',
    'Thiazide and Loop Diuretics',
    'severe',
    'Chronic or excessive senna stimulant laxative use compounds potassium loss caused by thiazide or loop diuretics (furosemide, hydrochlorothiazide), risking severe hypokalemia, muscle weakness, and cardiac arrhythmias.',
    'Additive intestinal (anthraquinone laxative) and renal (diuretic) potassium wasting.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/sennae-folium',
    'EMA HMPC Sennae folium explicitly flags concomitant diuretics as an electrolyte-depletion hazard; cap senna at <=7 days.',
    'Diurétiques thiazidiques et de l''anse',
    'L''usage excessif ou prolongé de séné aggrave la fuite potassique induite par les diurétiques thiazidiques ou de l''anse, exposant à une hypokaliémie sévère et des arythmies.',
    'Pertes potassiques digestives et rénales additives.',
    'Interaction explicitement mentionnée dans la monographie EMA Sennae folium (limiter le séné à <=7 jours).'
  ),
  (
    'senna-leaf',
    'Corticosteroids (Prednisone)',
    'moderate',
    'Combining stimulant senna laxatives with systemic corticosteroids (prednisone, dexamethasone) increases the risk of hypokalemia and electrolyte imbalance.',
    'Additive mineralocorticoid renal potassium loss and laxative GI potassium loss.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/sennae-folium',
    'EMA HMPC Sennae folium warns of enhanced potassium deficiency with adrenocorticosteroids.',
    'Corticoïdes (Prednisone)',
    'L''association du séné aux corticoïdes systémiques augmente le risque d''hypokaliémie et de déséquilibre électrolytique.',
    'Pertes potassiques rénales et intestinales additives.',
    'Signalé dans la monographie EMA Sennae folium.'
  ),
  (
    'red-yeast-rice',
    'Fibrates (Gemfibrozil, Fenofibrate)',
    'severe',
    'Red yeast rice contains monacolin K (chemically identical to prescription lovastatin); combining it with fibrates—especially gemfibrozil—dramatically increases the risk of severe myopathy, rhabdomyolysis, and acute kidney injury.',
    'Gemfibrozil inhibits OATP1B1 uptake and glucuronidation of lovastatin/monacolin K acid, sharply elevating systemic muscle exposure.',
    'well-documented',
    'NCCIH',
    'https://www.nccih.nih.gov/health/red-yeast-rice',
    'Carries the same FDA/NCCIH myopathy/rhabdomyolysis interaction warnings as prescription lovastatin.',
    'Fibrates (Gemfibrozil, Fénofibrate)',
    'La levure de riz rouge contient de la monacoline K (chimiquement identique à la lovastatine) : l''association aux fibrates—en particulier le gemfibrozil—majore fortement le risque de myopathie grave et de rhabdomyolyse.',
    'Inhibition de l''OATP1B1 et de la glucuronidation augmentant fortement l''exposition musculaire à la monacoline K.',
    'Mêmes précautions de rhabdomyolyse que la lovastatine sur ordonnance (NCCIH).'
  ),
  (
    'red-yeast-rice',
    'Alcohol (Chronic Heavy Intake)',
    'moderate',
    'Heavy alcohol consumption combined with monacolin K (lovastatin) in red yeast rice increases the risk of hepatotoxicity and elevated liver enzymes.',
    'Additive hepatocellular toxicity with HMG-CoA reductase inhibitor exposure.',
    'well-documented',
    'NCCIH',
    'https://www.nccih.nih.gov/health/red-yeast-rice',
    'NCCIH advises avoiding heavy alcohol use and monitoring liver safety when taking red yeast rice.',
    'Alcool (Consommation importante)',
    'Une consommation importante d''alcool associée à la monacoline K de la levure de riz rouge augmente le risque d''hépatotoxicité et d''élévation des transaminases.',
    'Toxicité hépatocellulaire additive avec un inhibiteur de l''HMG-CoA réductase.',
    'Le NCCIH recommande d''éviter l''alcool excessif sous levure de riz rouge.'
  ),
  (
    'griffonia-simplicifolia',
    'Carbidopa (Levodopa/Carbidopa)',
    'severe',
    'Carbidopa blocks peripheral decarboxylation of 5-HTP, markedly increasing CNS serotonin exposure and having caused rare scleroderma-like skin hardening (morphea), rapid speech, anxiety, and aggressiveness when co-administered.',
    'Peripheral aromatic L-amino acid decarboxylase (AAAD) inhibition by carbidopa diverts excess 5-HTP into the CNS and alters peripheral kynurenine/serotonin metabolism (PMID 1605525).',
    'well-documented',
    'PubMed — Ann Dermatol Venereol 1992',
    'https://pubmed.ncbi.nlm.nih.gov/1605525/',
    'Documented clinical cases (PMID 1605525) link 5-HTP + carbidopa to scleroderma-like cutaneous reactions and neuropsychiatric excess; avoid unsupervised use.',
    'Carbidopa (Lévodopa/Carbidopa)',
    'La carbidopa bloque la décarboxylation périphérique du 5-HTP, augmentant fortement l''exposition sérotoninergique centrale et ayant provoqué des syndromes sclérodermiformes cutanés ainsi qu''anxiété/agitation.',
    'L''inhibition périphérique de la décarboxylase par la carbidopa dévie un excès de 5-HTP vers le SNC (PMID 1605525).',
    'Cas cliniques documentés (PMID 1605525) ; éviter l''association sans supervision neurologique.'
  ),
  (
    'griffonia-simplicifolia',
    'Dextromethorphan and Tramadol',
    'severe',
    'Combining 5-HTP (Griffonia simplicifolia) with serotonergic opioids or cough suppressants (tramadol, meperidine, dextromethorphan) risks life-threatening serotonin syndrome (agitation, hyperthermia, clonus, tachycardia, rigidity).',
    'Additive central serotonin synthesis (5-HTP) combined with serotonin reuptake inhibition by tramadol or dextromethorphan (PMID 26218943).',
    'well-documented',
    'PubMed — Pain Physician 2015',
    'https://pubmed.ncbi.nlm.nih.gov/26218943/',
    'Avoid combining 5-HTP supplements with tramadol, dextromethorphan, triptans, or serotonergic antidepressants.',
    'Dextrométhorphane et Tramadol',
    'L''association du 5-HTP (Griffonia) au tramadol ou au dextrométhorphane expose à un syndrome sérotoninergique potentiellement mortel (agitation, fièvre, tachycardie, myoclonies).',
    'Synthèse accrue de sérotonine (5-HTP) cumulée à l''inhibition de recapture de la sérotonine (PMID 26218943).',
    'Éviter d''associer le 5-HTP au tramadol, au dextrométhorphane ou aux antidépresseurs sérotoninergiques.'
  ),
  (
    'pomegranate-peel',
    'Warfarin',
    'moderate',
    'Pomegranate preparations have been associated with altered warfarin INR and CYP2C9 inhibition in case reports and laboratory studies; avoid concentrated pomegranate peel extracts during warfarin therapy.',
    'Inhibition of CYP2C9-mediated warfarin clearance by ellagitannins/polyphenols.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/pomegranate',
    'MSKCC warns of potential warfarin/CYP2C9 interactions (and notes pomegranate peel itself is unsafe to eat in large amounts).',
    'Warfarine',
    'Les préparations de grenade ont été associées à des variations de l''INR sous warfarine et une inhibition du CYP2C9 ; éviter les extraits d''écorce de grenade sous warfarine.',
    'Inhibition potentielle du CYP2C9 par les ellagitanins et polyphénols.',
    'MSKCC signale une interaction potentielle avec la warfarine et déconseille la consommation d''écorce de grenade.'
  ),
  (
    'club-moss',
    'Cholinesterase Inhibitors (Donepezil, Rivastigmine, Galantamine)',
    'severe',
    'Huperzia serrata contains huperzine A, a potent reversible acetylcholinesterase inhibitor; combining it with prescription Alzheimer''s cholinesterase inhibitors causes additive cholinergic toxicity (bradycardia, syncope, severe nausea/vomiting, bronchospasm, seizures).',
    'Duplicate pharmacodynamic inhibition of acetylcholinesterase causing excessive synaptic acetylcholine.',
    'well-documented',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/huperzia-serrata',
    'MSKCC warns against stacking huperzine A / Huperzia serrata with donepezil, rivastigmine, or galantamine.',
    'Inhibiteurs de la cholinestérase (Donépézil, Rivastigmine, Galantamine)',
    'Huperzia serrata contient de l''huperzine A, puissant inhibiteur de l''acétylcholinestérase : l''association au donépézil, à la rivastigmine ou à la galantamine expose à une toxicité cholinergique grave (bradycardie, syncope, convulsions).',
    'Inhibition pharmacodynamique redondante de l''acétylcholinestérase.',
    'MSKCC déconseille formellement ce cumul.'
  ),
  (
    'club-moss',
    'Anticholinergics (Atropine, Benztropine, Oxybutynin)',
    'moderate',
    'Huperzine A from Huperzia serrata directly opposes anticholinergic medications (oxybutynin, tolterodine, benztropine, scopolamine), reducing their therapeutic efficacy.',
    'Direct pharmacodynamic antagonism (cholinergic elevation vs muscarinic blockade).',
    'well-documented',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/huperzia-serrata',
    'MSKCC notes opposing pharmacologic actions between huperzine A and anticholinergic drugs.',
    'Anticholinergiques (Atropine, Benztropine, Oxybutynine)',
    'L''huperzine A s''oppose directement aux effets des médicaments anticholinergiques et peut en réduire l''efficacité thérapeutique.',
    'Antagonisme pharmacodynamique direct (cholinergique vs anticholinergique).',
    'MSKCC signale un antagonisme pharmacologique direct.'
  ),
  (
    'angelica-root',
    'Photosensitizing Drugs (Doxycycline, Amiodarone, Methotrexate)',
    'moderate',
    'Angelica archangelica root contains phototoxic furanocoumarins (psoralens/bergapten); combining it with photosensitizing drugs markedly increases risks of severe UV sunburn, blistering, and phytophotodermatitis.',
    'Additive UV-activated DNA cross-linking and phototoxic skin injury from furanocoumarins (PMID 10630112).',
    'moderate-evidence',
    'PubMed — Planta Med 1999',
    'https://pubmed.ncbi.nlm.nih.gov/10630112/',
    'Avoid intense UV exposure and photosensitizing medications during angelica use (PMID 10630112).',
    'Médicaments photosensibilisants (Doxycycline, Amiodarone, Méthotrexate)',
    'La racine d''angélique contient des furanocoumarines phototoxiques : l''association aux médicaments photosensibilisants majore fortement le risque de brûlures et cloques aux UV.',
    'Phototoxicité cutanée additive aux UV due aux furanocoumarines (PMID 10630112).',
    'Éviter le soleil intense et les médicaments photosensibilisants (PMID 10630112).'
  ),
  (
    'angelica-root',
    'Warfarin',
    'moderate',
    'Angelica root contains natural coumarin derivatives that may increase bleeding risk or alter INR when combined with warfarin or other anticoagulants.',
    'Additive coumarin/antiplatelet modulation of coagulation pathways.',
    'limited-evidence',
    'PubMed — Ann Ital Med Int 2000',
    'https://pubmed.ncbi.nlm.nih.gov/10920504/',
    'Monitor INR closely or avoid medicinal angelica root with warfarin (PMID 10920504).',
    'Warfarine',
    'La racine d''angélique renferme des dérivés coumariniques pouvant accroître le risque de saignement ou modifier l''INR sous warfarine.',
    'Modulation coumarinique/antiplaquettaire potentielle de la coagulation.',
    'Surveiller l''INR ou éviter sous warfarine (PMID 10920504).'
  ),
  (
    'bergamot-orange',
    'Photosensitizing Drugs (Doxycycline, Amiodarone, Methotrexate)',
    'moderate',
    'Cold-pressed bergamot peel oil is rich in bergapten (5-methoxypsoralen) and causes severe blistering phytophotodermatitis on UV exposure, sharply compounded by photosensitizing medications.',
    'Additive UV-activated phototoxic skin injury from bergapten (use only certified bergapten-free/FCF products topically).',
    'well-documented',
    'PubMed — N Engl J Med 2024',
    'https://pubmed.ncbi.nlm.nih.gov/39602632/',
    'Avoid UV exposure with non-FCF bergamot oil and photosensitizing drugs (PMID 39602632).',
    'Médicaments photosensibilisants (Doxycycline, Amiodarone, Méthotrexate)',
    'L''huile de bergamote pressée à froid est riche en bergaptène et provoque une phytophotodermatite sévère aux UV, aggravée par les médicaments photosensibilisants.',
    'Phototoxicité cutanée additive au bergaptène (n''utiliser que des formes sans bergaptène FCF).',
    'Éviter toute exposition UV avec des médicaments photosensibilisants (PMID 39602632).'
  ),
  (
    'bergamot-orange',
    'CYP3A4 Substrates',
    'moderate',
    'Whole bergamot juice and non-FCF peel oil contain bergamottin, a potent irreversible inhibitor of intestinal CYP3A4 (similar to grapefruit) that can raise levels of statins, calcium-channel blockers, and immunosuppressants.',
    'Mechanism-based CYP3A4 inactivation by bergamottin and furanocoumarins (PMID 31941150).',
    'moderate-evidence',
    'PubMed — Int J Mol Sci 2020',
    'https://pubmed.ncbi.nlm.nih.gov/31941150/',
    'Bergamottin is a potent CYP3A4 inhibitor (PMID 31941150); check whether bergamot products are furanocoumarin-free.',
    'Substrats du CYP3A4',
    'Le jus et l''huile de bergamote non dépourvus de furanocoumarines contiennent de la bergamottine, puissant inhibiteur du CYP3A4 intestinal (comme le pamplemousse).',
    'Inactivation irréversible du CYP3A4 par la bergamottine (PMID 31941150).',
    'Vérifier l''absence de furanocoumarines en cas de traitement métabolisé par le CYP3A4 (PMID 31941150).'
  ),
  (
    'apium-graveolens',
    'Warfarin and Anticoagulants',
    'moderate',
    'Concentrated celery seed extracts contain coumarins and antiplatelet phthalides that may increase bleeding risk with warfarin, DOACs, aspirin, or clopidogrel.',
    'Additive antiplatelet and coumarin-related hemostatic modulation.',
    'limited-evidence',
    'PubMed — Ann Ital Med Int 2000',
    'https://pubmed.ncbi.nlm.nih.gov/10920504/',
    'Avoid high-dose celery seed supplements with anticoagulants without INR/bleeding monitoring (culinary celery stalks are distinct).',
    'Warfarine et anticoagulants',
    'Les extraits concentrés de graines de céleri contiennent des coumarines et phtalides antiplaquettaires pouvant majorer le risque hémorragique sous warfarine, AOD ou aspirine.',
    'Modulation antiplaquettaire et coumarinique potentielle.',
    'Surveillance hémorragique requise pour les extraits concentrés (distincts du légume culinaire).'
  ),
  (
    'apium-graveolens',
    'Lithium',
    'moderate',
    'Medicinal celery seed has mild diuretic activity that may decrease renal lithium excretion and raise lithium levels into the toxic range.',
    'Diuretic-induced sodium/fluid depletion enhances proximal tubular lithium reabsorption.',
    'limited-evidence',
    'PubMed — Drugs 2005',
    'https://pubmed.ncbi.nlm.nih.gov/15916450/',
    'Monitor serum lithium closely or avoid diuretic herbal extracts while taking lithium (PMID 15916450).',
    'Lithium',
    'L''effet diurétique des graines médicinales de céleri peut réduire l''élimination rénale du lithium et exposer à un surdosage.',
    'La déplétion hydrosodée diurétique accroît la réabsorption tubulaire du lithium.',
    'Éviter les extraits diurétiques ou surveiller la lithémie (PMID 15916450).'
  ),
  (
    'apium-graveolens',
    'Photosensitizing Drugs',
    'moderate',
    'Celery contains linear furanocoumarins (psoralens) that enter plasma after heavy ingestion and can trigger severe UV phytophotodermatitis when combined with photosensitizing medications.',
    'Additive UV-activated psoralen phototoxicity (PMID 8161113).',
    'moderate-evidence',
    'PubMed — Ann Dermatol Venereol 1993',
    'https://pubmed.ncbi.nlm.nih.gov/8161113/',
    'Documented systemic psoralen levels after heavy celery ingestion (PMID 8161113); avoid intense UV/PUVA with concentrated extracts.',
    'Médicaments photosensibilisants',
    'Le céleri contient des furanocoumarines (psoralènes) pouvant déclencher une phytophotodermatite sévère aux UV en association avec des médicaments photosensibilisants.',
    'Phototoxicité additive aux UV par les psoralènes (PMID 8161113).',
    'Éviter les expositions UV intenses avec des extraits concentrés (PMID 8161113).'
  ),
  (
    'carthamus-tinctorius',
    'Warfarin and Antiplatelets (Anticoagulants)',
    'severe',
    'Medicinal safflower flower (Carthamus tinctorius / Hong Hua) potently inhibits platelet aggregation and is contraindicated by WHO Vol. 3 in hemorrhagic disorders and alongside warfarin, DOACs, aspirin, or clopidogrel due to serious bleeding risk.',
    'Hydroxysafflor yellow A and safflower flavonoids inhibit PAF-induced platelet aggregation and prolong clotting time (PMID 32560514).',
    'moderate-evidence',
    'WHO Monographs Vol. 3 / PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/32560514/',
    'Avoid medicinal safflower flower extracts with all anticoagulants/antiplatelets and stop >=2 weeks before surgery (distinct from culinary safflower cooking oil).',
    'Warfarine et antiagrégants (Anticoagulants)',
    'Les fleurs médicinales de carthame inhibent fortement l''agrégation plaquettaire et sont contre-indiquées (OMS Vol. 3) avec la warfarine, les AOD, l''aspirine ou le clopidogrel en raison du risque hémorragique.',
    'Inhibition de l''agrégation plaquettaire et allongement du temps de saignement par les flavonoïdes du carthame (PMID 32560514).',
    'Éviter avec tout anticoagulant/antiagrégant et arrêter >=2 semaines avant chirurgie.'
  ),
  (
    'nutmeg',
    'MAO Inhibitors (Phenelzine, Tranylcypromine)',
    'severe',
    'High-dose nutmeg contains myristicin and elemicin (weak MAOI and sympathomimetic/hallucinogenic phenylpropanoids); combining medicinal/high-dose nutmeg with prescription MAOIs risks severe CNS toxicity, hypertensive crisis, agitation, and coma.',
    'Additive monoamine oxidase inhibition and sympathomimetic/anticholinergic neurotoxicity (PMID 39850188).',
    'limited-evidence',
    'PubMed — Cureus 2024',
    'https://pubmed.ncbi.nlm.nih.gov/39850188/',
    'Culinary spice pinches are distinct, but NEVER take supplemental or large doses of nutmeg with MAOIs (PMID 39850188).',
    'IMAO (Phénelzine, Tranylcypromine)',
    'La muscade à forte dose contient de la myristicine et de l''élémicine : l''association aux IMAO expose à une toxicité neurologique sévère, crise hypertensive, agitation ou coma.',
    'Inhibition additive de la monoamine-oxydase et neurotoxicité sympathomimétique (PMID 39850188).',
    'Hors pincée culinaire, ne jamais prendre de muscade en supplément sous IMAO.'
  ),
  (
    'nutmeg',
    'Sedatives and CNS Depressants',
    'moderate',
    'Excess nutmeg produces severe CNS depression, confusion, hallucinations, or coma that is dangerously compounded by alcohol, benzodiazepines, opioids, or sedatives.',
    'Additive central nervous system depression and anticholinergic-like delirium (PMID 39850188).',
    'limited-evidence',
    'PubMed — Cureus 2024',
    'https://pubmed.ncbi.nlm.nih.gov/39850188/',
    'Case reports document reversible coma from nutmeg/mace ingestion (PMID 39850188); avoid non-culinary doses with CNS depressants.',
    'Sédatifs et dépresseurs du SNC',
    'Un excès de muscade provoque confusion, hallucinations ou coma, gravement majorés par l''alcool, les benzodiazépines, les opioïdes ou les sédatifs.',
    'Dépression additive du SNC et syndrome confusionnel (PMID 39850188).',
    'Éviter toute dose non culinaire avec des dépresseurs du SNC.'
  ),
  (
    'yerba-mate',
    'MAO Inhibitors (Phenelzine, Tranylcypromine)',
    'severe',
    'Yerba mate contains substantial caffeine and xanthine stimulants; combining high-caffeine mate preparations with MAOIs can trigger severe hypertension, tachycardia, and arrhythmias.',
    'Inhibition of catecholamine breakdown magnifies caffeine-mediated sympathetic stimulation.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/mate-folium',
    'EMA HMPC Mate folium warns against concurrent use with MAOIs and sympathomimetic stimulants.',
    'IMAO (Phénelzine, Tranylcypromine)',
    'Le maté contient une teneur importante en caféine : l''association aux IMAO peut déclencher une poussée hypertensive sévère, une tachycardie ou des arythmies.',
    'L''inhibition du catabolisme des catécholamines amplifie la stimulation sympathique de la caféine.',
    'Signalé dans la monographie EMA Mate folium.'
  ),
  (
    'yerba-mate',
    'Stimulants (Amphetamines, Ephedrine)',
    'moderate',
    'Combining caffeinated yerba mate with prescription or OTC stimulants (amphetamines, methylphenidate, ephedrine, pseudoephedrine) increases risks of palpitations, elevated blood pressure, anxiety, and arrhythmias.',
    'Additive CNS and cardiovascular adrenergic stimulation.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/mate-folium',
    'EMA HMPC Mate folium advises avoiding concurrent sympathomimetic stimulants.',
    'Stimulants (Amphétamines, Éphédrine)',
    'L''association du maté caféiné aux stimulants augmente les risques de palpitations, d''hypertension, d''anxiété et d''arythmies.',
    'Stimulation adrénergique centrale et cardiovasculaire additive.',
    'Déconseillé dans la monographie EMA Mate folium.'
  ),
  (
    'yerba-mate',
    'Lithium',
    'moderate',
    'Caffeine in yerba mate increases renal lithium excretion; abruptly stopping or changing daily mate/caffeine intake can cause serum lithium concentrations to spike into the toxic range.',
    'Caffeine-induced increase in glomerular/tubular lithium clearance creates rebound toxicity upon caffeine reduction.',
    'well-documented',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/mate-folium',
    'Keep daily caffeine intake consistent and monitor lithium levels when starting or stopping yerba mate.',
    'Lithium',
    'La caféine du maté augmente l''élimination rénale du lithium : l''arrêt brutal ou une variation de consommation peut provoquer un surdosage en lithium.',
    'Modification de la clairance rénale du lithium par la caféine.',
    'Maintenir un apport constant ou surveiller la lithémie.'
  ),
  (
    'fo-ti-prepared',
    'Hepatotoxic Drugs (Acetaminophen, Statins, Isoniazid, Methotrexate)',
    'severe',
    'Fo-ti (Polygonum multiflorum / He Shou Wu) is a LiverTox Likelihood Score A hepatotoxin linked to severe acute hepatitis, liver transplantation, and death (~10% fatal/transplant in severe cohorts); strictly avoid combining with hepatotoxic drugs.',
    'Immune-mediated and anthraquinone/stilbene-driven hepatocellular injury compounded by co-administered hepatotoxins (PMID 38953108).',
    'well-documented',
    'PubMed — Front Pharmacol 2024',
    'https://pubmed.ncbi.nlm.nih.gov/38953108/',
    'Comprehensive toxicology reviews (PMID 38953108) and LiverTox Score A establish severe liver-injury risk; stop immediately if jaundice or dark urine occur.',
    'Médicaments hépatotoxiques (Paracétamol, Statines, Isoniazide, Méthotrexate)',
    'Le fo-ti (Polygonum multiflorum) est un hépatotoxique avéré (LiverTox A) associé à des hépatites aiguës graves, greffes et décès ; éviter strictement toute association à des médicaments hépatotoxiques.',
    'Atteinte hépatocellulaire immuno-allergique et directe aggravée par les hépatotoxiques (PMID 38953108).',
    'Revue toxicologique (PMID 38953108) et LiverTox score A.'
  ),
  (
    'guduchi',
    'Hepatotoxic Drugs (Acetaminophen, Statins, Isoniazid, Methotrexate)',
    'severe',
    'Guduchi / Giloy (Tinospora cordifolia) is a LiverTox Likelihood Score A hepatotoxin associated with >50 documented cases of acute autoimmune-like hepatitis including fatal liver failure; strictly avoid combining with hepatotoxic medications.',
    'Idiosyncratic autoimmune-like hepatocellular injury compounded by hepatotoxic co-medications (PMID 37273324).',
    'well-documented',
    'PubMed — Cureus 2023',
    'https://pubmed.ncbi.nlm.nih.gov/37273324/',
    'Case series and LiverTox Score A (PMID 37273324) confirm serious autoimmune-like liver injury; avoid in liver disease or with hepatotoxins.',
    'Médicaments hépatotoxiques (Paracétamol, Statines, Isoniazide, Méthotrexate)',
    'Le guduchi / giloy (Tinospora cordifolia) est un hépatotoxique avéré (LiverTox A) associé à plus de 50 cas d''hépatite aiguë auto-immune parfois mortels ; éviter strictement avec tout médicament hépatotoxique.',
    'Hépatite aiguë idiosyncrasique de type auto-immun aggravée par les hépatotoxiques (PMID 37273324).',
    'Série de cas (PMID 37273324) et LiverTox score A.'
  ),
  (
    'dong-quai',
    'Warfarin',
    'severe',
    'Dong quai (Angelica sinensis) contains natural coumarins and has caused clinically documented, marked elevations in INR and serious bleeding in patients stabilized on warfarin; avoid concurrent use.',
    'Additive coumarin anticoagulation, antiplatelet activity, and potential CYP2C9 inhibition.',
    'well-documented',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/dong-quai',
    'MSKCC specifically warns patients on warfarin to avoid dong quai due to documented INR elevation and hemorrhage.',
    'Warfarine',
    'Le dong quai (Angelica sinensis) contient des coumarines naturelles et a provoqué des élévations marquées de l''INR et des hémorragies graves chez des patients sous warfarine ; association à éviter.',
    'Effet coumarinique et antiplaquettaire additif avec inhibition potentielle du CYP2C9.',
    'MSKCC déconseille formellement le dong quai sous warfarine.'
  ),
  (
    'dong-quai',
    'Antiplatelets and NSAIDs (Aspirin, Clopidogrel, Ibuprofen)',
    'moderate',
    'Dong quai inhibits platelet aggregation and may increase bruising or gastrointestinal bleeding when combined with aspirin, clopidogrel, or NSAIDs; stop >=2 weeks before surgery.',
    'Ferulic acid and coumarin constituents inhibit platelet aggregation.',
    'moderate-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/dong-quai',
    'MSKCC advises avoiding dong quai with antiplatelet medications or NSAIDs.',
    'Antiagrégants et AINS (Aspirine, Clopidogrel, Ibuprofène)',
    'Le dong quai inhibe l''agrégation plaquettaire et peut augmenter le risque d''ecchymoses ou d''hémorragie digestive avec aspirine, clopidogrel ou AINS ; arrêter >=2 semaines avant chirurgie.',
    'Inhibition de l''agrégation plaquettaire par l''acide férulique et les coumarines.',
    'MSKCC déconseille l''association aux antiagrégants et AINS.'
  ),
  (
    'evening-primrose',
    'Lopinavir / Ritonavir (Kaletra)',
    'moderate',
    'Evening primrose oil significantly increased lopinavir blood levels in a documented clinical case report, risking antiretroviral toxicity; consult an HIV specialist before combining.',
    'Potential inhibition of CYP3A4/P-gp-mediated lopinavir clearance.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/evening-primrose-oil',
    'MSKCC specifically flags lopinavir/ritonavir elevation as a clinical interaction with evening primrose oil.',
    'Lopinavir / Ritonavir (Kaletra)',
    'L''huile d''onagre a significativement augmenté les taux sanguins de lopinavir dans un cas clinique documenté, exposant à une toxicité antirétrovirale ; avis spécialisé requis.',
    'Inhibition potentielle de l''élimination du lopinavir via le CYP3A4/P-gp.',
    'Interaction explicitement signalée par MSKCC.'
  ),
  (
    'cinchona-calisaya',
    'Warfarin',
    'severe',
    'Quinine alkaloids in Cinchona calisaya bark can potentiate warfarin and other oral anticoagulants, causing hypoprothrombinemia, elevated INR, immune thrombocytopenia, and serious bleeding.',
    'Depression of hepatic synthesis of vitamin K-dependent clotting factors plus quinine-induced thrombocytopenia (PMID 21043926).',
    'well-documented',
    'PubMed — Platelets 1991',
    'https://pubmed.ncbi.nlm.nih.gov/21043926/',
    'FDA quinine boxed warnings and clinical hematology reports (PMID 21043926) document severe bleeding and thrombocytopenia; do not self-administer cinchona bark.',
    'Warfarine',
    'Les alcaloïdes de quinine de Cinchona calisaya potentialisent la warfarine et exposent à une hypoprothrombinémie, une thrombopénie immuno-allergique et des hémorragies graves.',
    'Diminution de la synthèse hépatique des facteurs de coagulation et thrombopénie induite par la quinine (PMID 21043926).',
    'Avertissement encadré FDA sur la quinine (PMID 21043926) ; ne pas utiliser l''écorce en automédication.'
  ),
  (
    'strophanthus-hispidus',
    'Calcium Supplements (High-Dose/IV) and Quinidine',
    'contraindicated',
    'Strophanthus hispidus contains potent cardiac glycosides (ouabain/strophanthin); combining with intravenous/high-dose calcium or quinidine dramatically precipitates lethal ventricular arrhythmias and severe glycoside toxicity.',
    'Hypercalcemia directly amplifies cardiac-glycoside myocardial excitability, while quinidine displaces glycosides and halves clearance (PMID 2412751).',
    'well-documented',
    'PubMed — Clin Pharm 1985',
    'https://pubmed.ncbi.nlm.nih.gov/2412751/',
    'Classic lethal cardiac-glycoside drug interactions (PMID 2412751); Strophanthus is a quarantined poisonous plant.',
    'Calcium (Forte dose/IV) et Quinidine',
    'Strophanthus hispidus contient des glycosides cardiaques puissants (ouabaïne/strophanthine) : l''association au calcium IV/forte dose ou à la quinidine peut déclencher des arythmies ventriculaires mortelles.',
    'L''hypercalcémie amplifie l''excitabilité myocardique et la quinidine réduit l''élimination des glycosides cardiaques (PMID 2412751).',
    'Interactions majeures classiques des glycosides cardiaques (PMID 2412751) ; plante toxique en quarantaine.'
  ),
  (
    'citrullus-colocynthis',
    'Digoxin',
    'contraindicated',
    'Colocynth (Citrullus colocynthis) is a violent, FDA-banned purgative causing severe bloody diarrhea and acute potassium depletion (hypokalemia), which can trigger lethal digoxin arrhythmias.',
    'Acute purgative hypokalemia sensitizes myocardium to digoxin toxicity (PMID 35821084).',
    'well-documented',
    'PubMed — Am J Emerg Med 2022',
    'https://pubmed.ncbi.nlm.nih.gov/35821084/',
    'FDA banned colocynth in 1991; acute toxic colitis and electrolyte loss (PMID 35821084) make digoxin co-use life-threatening.',
    'Digoxine',
    'La coloquinte (Citrullus colocynthis) est un purgatif violent interdit par la FDA provoquant diarrhées sanglantes et hypokaliémie aiguë, exposant à des arythmies mortelles sous digoxine.',
    'L''hypokaliémie aiguë majore gravement la toxicité myocardique de la digoxine (PMID 35821084).',
    'Interdite par la FDA (PMID 35821084) ; association potentiellement mortelle.'
  ),
  (
    'citrullus-colocynthis',
    'Warfarin',
    'severe',
    'Colocynth causes severe hemorrhagic colitis and mucosal ulceration, creating an extreme risk of gastrointestinal hemorrhage in patients taking warfarin or other anticoagulants.',
    'Direct cucurbitacin-induced necrotizing/hemorrhagic colonic mucosal injury compounding anticoagulation (PMID 35821084).',
    'well-documented',
    'PubMed — Am J Emerg Med 2022',
    'https://pubmed.ncbi.nlm.nih.gov/35821084/',
    'Toxic hemorrhagic gastroenteritis (PMID 35821084) poses extreme GI bleeding danger with anticoagulants.',
    'Warfarine',
    'La coloquinte provoque des colites hémorragiques et ulcérations muqueuses sévères, créant un risque majeur d''hémorragie digestive sous warfarine ou anticoagulants.',
    'Lésions coliques nécrotiques/hémorragiques induites par les cucurbitacines (PMID 35821084).',
    'Risque hémorragique digestif majeur (PMID 35821084).'
  ),
  (
    'citrullus-colocynthis',
    'Diuretics (Thiazide and Loop Diuretics)',
    'severe',
    'Combining toxic purgative colocynth with thiazide or loop diuretics compounds life-threatening dehydration, severe hypokalemia, and acute kidney injury.',
    'Synergistic GI and renal fluid/potassium depletion (PMID 35821084).',
    'well-documented',
    'PubMed — Am J Emerg Med 2022',
    'https://pubmed.ncbi.nlm.nih.gov/35821084/',
    'Quarantined toxic plant (PMID 35821084); do not ingest.',
    'Diurétiques (Thiazidiques et de l''anse)',
    'L''association de la coloquinte purgative toxique aux diurétiques aggrave gravement déshydratation, hypokaliémie sévère et insuffisance rénale aiguë.',
    'Déplétion hydrique et potassique digestive et rénale synergique (PMID 35821084).',
    'Plante toxique en quarantaine (PMID 35821084).'
  ),
  (
    'broom-herb',
    'MAO Inhibitors (Phenelzine, Tranylcypromine)',
    'contraindicated',
    'Scotch broom (Cytisus scoparius) contains tyramine and cardiotoxic quinolizidine alkaloids (sparteine); combining with MAO inhibitors risks severe hypertensive crisis and life-threatening arrhythmias.',
    'Tyramine-mediated catecholamine surge (blocked from breakdown by MAOIs) plus sparteine cardiac conduction toxicity (PMID 36731966).',
    'well-documented',
    'PubMed — Alkaloids Chem Biol 2023',
    'https://pubmed.ncbi.nlm.nih.gov/36731966/',
    'Sparteine/tyramine toxicity (PMID 36731966) makes MAOI co-exposure contraindicated; quarantined toxic plant.',
    'IMAO (Phénelzine, Tranylcypromine)',
    'Le genêt à balais (Cytisus scoparius) contient de la tyramine et de la spartéine cardiotoxique : l''association aux IMAO expose à une crise hypertensive sévère et des arythmies mortelles.',
    'Libération massive de catécholamines par la tyramine sous IMAO et toxicité cardiaque de la spartéine (PMID 36731966).',
    'Plante toxique en quarantaine (PMID 36731966) ; association contre-indiquée.'
  ),
  (
    'dandelion',
    'Lithium',
    'moderate',
    'Dandelion''s diuretic activity may impair renal clearance of lithium, increasing serum lithium concentrations and the risk of lithium toxicity.',
    'Diuretic-induced sodium loss enhances renal tubular lithium reabsorption.',
    'moderate-evidence',
    'EMA HMPC / MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/dandelion',
    'Avoid diuretic herbal extracts with lithium or require physician lithium-level monitoring.',
    'Lithium',
    'L''effet diurétique du pissenlit peut réduire l''élimination rénale du lithium et augmenter le risque de surdosage.',
    'La perte sodée diurétique accroît la réabsorption tubulaire du lithium.',
    'Éviter ou surveiller étroitement la lithémie.'
  ),
  (
    'dandelion',
    'Diuretics (Potassium-Sparing and Loop/Thiazide)',
    'moderate',
    'Combining medicinal dandelion with prescription diuretics can cause additive fluid/electrolyte imbalances (note: potassium-rich dandelion leaves combined with potassium-sparing diuretics like spironolactone may raise potassium, while loop/thiazides risk dehydration).',
    'Additive diuresis and altered renal electrolyte handling.',
    'limited-evidence',
    'EMA HMPC / MSKCC About Herbs',
    'https://www.ema.europa.eu/en/medicines/herbal/taraxaci-radix-cum-herba',
    'Monitor hydration and electrolytes if combining medicinal dandelion with prescription diuretics.',
    'Diurétiques (Épargneurs de potassium, Thiazidiques et de l''anse)',
    'L''association du pissenlit médicinal aux diurétiques prescrits peut provoquer un déséquilibre hydro-électrolytique additif.',
    'Diurèse additive et modification de l''équilibre potassique.',
    'Surveiller l''hydratation et l''ionogramme.'
  ),
  (
    'dandelion',
    'CYP1A2 and CYP3A4 Substrates',
    'moderate',
    'Preclinical studies cited by MSKCC show dandelion extracts can inhibit CYP1A2 and CYP3A4, theoretically elevating blood levels of prescription medications cleared by these enzymes.',
    'Inhibition of hepatic cytochrome P450 1A2 and 3A4 observed in animal/in vitro models.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/dandelion',
    'MSKCC notes preclinical CYP1A2/3A4 inhibition as a precaution for narrow-therapeutic-index drugs.',
    'Substrats des CYP1A2 et CYP3A4',
    'Des études précliniques (MSKCC) indiquent que le pissenlit peut inhiber les CYP1A2 et CYP3A4 et théoriquement élever les taux des médicaments éliminés par ces voies.',
    'Inhibition préclinique des cytochromes hépatiques CYP1A2 et CYP3A4.',
    'Précaution signalée par MSKCC pour les médicaments à marge étroite.'
  ),
  (
    'milk-thistle',
    'CYP2C9 and OATP Substrates (Losartan, Warfarin, Simeprevir)',
    'moderate',
    'Controlled human pharmacokinetic studies show silymarin can reduce losartan conversion to its active metabolite via CYP2C9 inhibition and elevate exposure of OATP1B1 substrates such as simeprevir; monitor clinical response or INR.',
    'Inhibition of CYP2C9 metabolism and hepatic OATP1B1 uptake transporters by silymarin flavanolignans.',
    'moderate-evidence',
    'EMA HMPC / NCCIH',
    'https://www.ema.europa.eu/en/medicines/herbal/silybi-mariani-fructus',
    'NCCIH and EMA note clinically observed CYP2C9 (losartan) and OATP transporter interactions despite generally low interaction risk overall.',
    'Substrats des CYP2C9 et OATP (Losartan, Warfarine, Siméprévir)',
    'Des études pharmacocinétiques humaines montrent que la silymarine peut réduire l''activation du losartan (CYP2C9) et augmenter l''exposition aux substrats OATP1B1 ; surveiller la réponse clinique ou l''INR.',
    'Inhibition du CYP2C9 et des transporteurs hépatiques OATP1B1 par les flavanolignanes.',
    'Interactions pharmacocinétiques observées chez l''humain (NCCIH / EMA).'
  ),
  (
    'sweet-annie',
    'CYP2B6 and CYP3A4 Substrates',
    'moderate',
    'Artemisinin constituents in Artemisia annua (sweet annie) induce CYP2B6 and CYP3A4, potentially accelerating clearance and reducing efficacy of prescription drugs metabolized by these enzymes.',
    'Auto-induction and hepatic induction of CYP2B6 and CYP3A4 by artemisinin.',
    'moderate-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/artemisia-annua',
    'MSKCC notes CYP2B6/CYP3A4 induction alongside cholestatic hepatitis warnings for Artemisia annua supplements.',
    'Substrats des CYP2B6 et CYP3A4',
    'L''artémisinine d''Artemisia annua induit les CYP2B6 et CYP3A4, pouvant accélérer l''élimination et réduire l''efficacité des médicaments métabolisés par ces enzymes.',
    'Induction hépatique des CYP2B6 et CYP3A4 par l''artémisinine.',
    'Signalé par MSKCC en plus du risque d''hépatite cholestatique.'
  ),
  (
    'echinacea',
    'Immunosuppressants (Cyclosporine, Tacrolimus, Corticosteroids)',
    'moderate',
    'Echinacea has immunostimulatory effects and is contraindicated by EMA HMPC in patients receiving immunosuppressant therapy (cyclosporine, tacrolimus, mycophenolate, systemic corticosteroids) due to theoretical risk of antagonizing immunosuppression.',
    'Pharmacodynamic immune-cell stimulation opposing prescribed immunosuppressive regimens.',
    'moderate-evidence',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/echinaceae-purpureae-herba',
    'EMA HMPC Echinaceae purpureae herba explicitly contraindicates use during immunosuppression.',
    'Immunosuppresseurs (Ciclosporine, Tacrolimus, Corticoïdes)',
    'L''échinacée possède un effet immunostimulant et est contre-indiquée par l''EMA chez les patients sous immunosuppresseurs (risque théorique d''antagonisme thérapeutique).',
    'Stimulation immunitaire s''opposant à l''effet des traitements immunosuppresseurs.',
    'Contre-indication explicite dans la monographie EMA Echinaceae purpureae herba.'
  )

),
ins AS (
  INSERT INTO public.drug_interactions (
    herb_id,
    drug_name,
    severity,
    description,
    mechanism,
    evidence_level,
    source,
    source_url,
    evidence_note,
    translations
  )
  SELECT
    h.id,
    s.drug_name,
    s.severity::public.interaction_severity,
    s.description,
    s.mechanism,
    s.evidence_level,
    s.source,
    s.source_url,
    s.evidence_note,
    jsonb_build_object(
      'fr',
      jsonb_build_object(
        'drug_name', s.fr_drug_name,
        'description', s.fr_description,
        'mechanism', s.fr_mechanism,
        'evidence_note', s.fr_evidence_note
      )
    )
  FROM seed s
  JOIN public.herbs h ON h.slug = s.herb_slug
  WHERE h.is_published = true
    AND NOT EXISTS (
      SELECT 1
      FROM public.drug_interactions di
      WHERE di.herb_id = h.id
        AND (
          lower(di.drug_name) = lower(s.drug_name)
          OR pg_temp.drug_slug_00117(di.drug_name) = pg_temp.drug_slug_00117(s.drug_name)
        )
    )
  RETURNING herb_id
)
INSERT INTO pg_temp.touched_herbs_00117 (slug)
SELECT DISTINCT h.slug
FROM ins
JOIN public.herbs h ON h.id = ins.herb_id
ON CONFLICT DO NOTHING;

-- =====================================================================
-- SECTION 3: Mark Touched Herbs needs_re_review & Refresh Page Bundles
-- =====================================================================

UPDATE public.herbs h
SET
  provenance = (COALESCE(h.provenance, '{}'::jsonb) - 'last_verified_at') || jsonb_build_object(
    'review_status', 'needs_re_review',
    'review_notes', 'Nov 22 cross-check Batch 4 drug-interaction remediation (00117, 2026-12-08); awaiting personal human sign-off.'
  ),
  updated_at = now()
FROM pg_temp.touched_herbs_00117 t
WHERE h.slug = t.slug
  AND h.slug <> 'chamomile';

DO $$
DECLARE
  v_count int;
BEGIN
  IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
    INSERT INTO public.herb_bundle_dirty (slug, queued_at)
    SELECT slug, now()
    FROM pg_temp.touched_herbs_00117
    ON CONFLICT (slug) DO UPDATE SET queued_at = excluded.queued_at;
  END IF;

  IF to_regprocedure('public.refresh_herb_page_bundles(integer)') IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM pg_temp.touched_herbs_00117;
    IF v_count > 0 THEN
      PERFORM public.refresh_herb_page_bundles(GREATEST(v_count + 10, 120));
    END IF;
  END IF;
END $$;

COMMIT;
