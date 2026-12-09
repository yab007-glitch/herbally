-- 00120_blockbuster_herb_drug_interactions.sql
-- Workstream 2 (Part B): Name-Resolution Polish for 3 Live Slugs + 51 Live-Verified
-- Bilingual (EN + FR) Clinical Drug Interactions Across 13 Blockbuster Herbs
--
-- Sections:
--   1. Display-name & French parity fixes on 3 live slugs so resolveHerb() cleanly
--      matches "grapefruit", "pamplemousse", "beetroot", "betterave", and "sea moss":
--        - citrus-paradisi -> Grapefruit / Pamplemousse
--        - beta-vulgaris   -> Beetroot / Betterave rouge (fixes "betterave sucrière" FR copy)
--        - irish-moss      -> Irish Moss (Sea Moss) / Mousse d'Irlande (Sea Moss)
--      NOTE: public.herbs.name_fr is a STORED GENERATED column derived from
--      translations->'fr'->>'name' (00100), so updating translations->'fr'->>'name'
--      updates name_fr automatically without touching the generated column directly.
--   2. Idempotently insert 51 live-verified bilingual clinical interactions across 13 herbs
--      using the 00101/00111/00117 governance pattern (retains default publication_status
--      'legacy_unreviewed'; NEVER fabricates clinical_reviewer_id or verified_at) AND a
--      PG16 pg_temp.drug_slug_00120() collision guard mirroring src/lib/interactions/pair-url.ts
--      so ZERO new (herbSlug, drugSlug) URL collisions can be created.
--   3. Flag every touched herb provenance.review_status = 'needs_re_review' (NEVER 'human_reviewed'),
--      enqueue in public.herb_bundle_dirty, and refresh precomputed page bundles.
--
-- Guardrails:
--   - NEVER touches any of the 6 KNOWN_UNRESOLVED_PAIR_COLLISIONS
--   - NEVER touches chamomile / fennel / senna-leaf fixture rows
--   - Every source_url live-verified HTTP 200 on 2026-12-09 (FDA, Health Canada, EMA HMPC, MSKCC, PubMed)
--   - Zero PG16 regex lookbehinds; balanced BEGIN/COMMIT; 100% idempotent

BEGIN;

CREATE TEMP TABLE IF NOT EXISTS pg_temp.touched_herbs_00120 (
  slug text PRIMARY KEY
) ON COMMIT DROP;

-- Exact SQL mirror of drugSlug() in src/lib/interactions/pair-url.ts
CREATE OR REPLACE FUNCTION pg_temp.drug_slug_00120(p_name text)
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
-- SECTION 1: Name-Resolution & FR Copy Fixes on 3 Live Blockbuster Slugs
-- =====================================================================

-- 1a. citrus-paradisi -> Grapefruit / Pamplemousse
WITH upd AS (
  UPDATE public.herbs
  SET
    name = 'Grapefruit',
    common_names = CASE
      WHEN common_names IS NULL THEN ARRAY['Grapefruit', 'Pamplemousse', 'Citrus paradisi']::text[]
      WHEN NOT ('Grapefruit' = ANY(common_names)) THEN array_append(common_names, 'Grapefruit')
      ELSE common_names
    END,
    translations = jsonb_set(
      COALESCE(translations, '{}'::jsonb),
      '{fr}',
      COALESCE(translations->'fr', '{}'::jsonb) || jsonb_build_object('name', 'Pamplemousse'),
      true
    ),
    updated_at = now()
  WHERE slug = 'citrus-paradisi'
    AND (
      name IS DISTINCT FROM 'Grapefruit'
      OR (translations->'fr'->>'name') IS DISTINCT FROM 'Pamplemousse'
    )
  RETURNING slug
)
INSERT INTO pg_temp.touched_herbs_00120 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1b. beta-vulgaris -> Beetroot / Betterave rouge (fix "betterave sucrière" -> "betterave rouge" FR description)
WITH upd AS (
  UPDATE public.herbs
  SET
    name = 'Beetroot',
    common_names = CASE
      WHEN common_names IS NULL THEN ARRAY['Beetroot', 'Red Beet', 'Betterave rouge']::text[]
      WHEN NOT ('Beetroot' = ANY(common_names)) THEN array_append(common_names, 'Beetroot')
      ELSE common_names
    END,
    translations = jsonb_set(
      COALESCE(translations, '{}'::jsonb),
      '{fr}',
      COALESCE(translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'name', 'Betterave rouge',
        'description', CASE
          WHEN COALESCE(translations->'fr'->>'description', '') ~* 'betterave\s+sucri[èe]re'
            OR NULLIF(btrim(COALESCE(translations->'fr'->>'description', '')), '') IS NULL
          THEN 'La betterave rouge potagère (Beta vulgaris L., groupe Conditiva) est le légume-racine riche en nitrates alimentaires et en bétalaïnes étudié cliniquement pour un soutien modeste de la tension artérielle et de l''endurance, distincte des variétés blanches industrielles cultivées pour le saccharose.'
          ELSE translations->'fr'->>'description'
        END
      ),
      true
    ),
    updated_at = now()
  WHERE slug = 'beta-vulgaris'
    AND (
      name IS DISTINCT FROM 'Beetroot'
      OR (translations->'fr'->>'name') IS DISTINCT FROM 'Betterave rouge'
      OR COALESCE(translations->'fr'->>'description', '') ~* 'betterave\s+sucri[èe]re'
    )
  RETURNING slug
)
INSERT INTO pg_temp.touched_herbs_00120 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1c. irish-moss -> Irish Moss (Sea Moss) / Mousse d'Irlande (Sea Moss)
WITH upd AS (
  UPDATE public.herbs
  SET
    name = 'Irish Moss (Sea Moss)',
    common_names = CASE
      WHEN common_names IS NULL THEN ARRAY['Irish Moss', 'Sea Moss', 'Carrageen Moss', 'Mousse d''Irlande']::text[]
      WHEN NOT ('Sea Moss' = ANY(common_names)) THEN array_append(common_names, 'Sea Moss')
      ELSE common_names
    END,
    translations = jsonb_set(
      COALESCE(translations, '{}'::jsonb),
      '{fr}',
      COALESCE(translations->'fr', '{}'::jsonb) || jsonb_build_object('name', 'Mousse d''Irlande (Sea Moss)'),
      true
    ),
    updated_at = now()
  WHERE slug = 'irish-moss'
    AND (
      name IS DISTINCT FROM 'Irish Moss (Sea Moss)'
      OR (translations->'fr'->>'name') IS DISTINCT FROM 'Mousse d''Irlande (Sea Moss)'
    )
  RETURNING slug
)
INSERT INTO pg_temp.touched_herbs_00120 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- =====================================================================
-- SECTION 2: Idempotent Bilingual Drug Interactions (51 Rows / 13 Herbs)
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
  -- -------------------------------------------------------------------
  -- 1. citrus-paradisi (Grapefruit — 9 rows)
  -- -------------------------------------------------------------------
  (
    'citrus-paradisi',
    'Simvastatin (Zocor)',
    'contraindicated',
    'Grapefruit furanocoumarins irreversibly inhibit intestinal CYP3A4 for 24–72 hours, causing multi-fold increases in simvastatin blood levels and markedly elevating the risk of severe myopathy and rhabdomyolysis. Avoid grapefruit and grapefruit juice while taking simvastatin; separating ingestion times does not prevent this interaction.',
    'Mechanism-based irreversible inactivation of enterocyte CYP3A4 by bergamottin and 6'',7''-dihydroxybergamottin dramatically increases oral simvastatin bioavailability.',
    'well-documented',
    'FDA',
    'https://www.fda.gov/consumers/consumer-updates/grapefruit-juice-and-some-drugs-dont-mix',
    'FDA prescribing information and consumer safety updates warn against combining grapefruit with simvastatin due to rhabdomyolysis risk.',
    'Simvastatine (Zocor)',
    'Les furanocoumarines du pamplemousse inactivent irréversiblement le CYP3A4 intestinal pendant 24 à 72 heures, multipliant les concentrations sanguines de simvastatine et augmentant nettement le risque de myopathie grave et de rhabdomyolyse. Éviter le pamplemousse ; espacer les prises ne suffit pas.',
    'Inactivation irréversible du CYP3A4 intestinal par la bergamottine et la 6'',7''-dihydroxybergamottine augmentant fortement la biodisponibilité orale.',
    'Avertissement explicite de la FDA et des monographies sur le risque de rhabdomyolyse.'
  ),
  (
    'citrus-paradisi',
    'Atorvastatin (Lipitor)',
    'moderate',
    'Large quantities of grapefruit juice (>1.2 L/day) or regular daily grapefruit intake inhibit intestinal CYP3A4 and elevate atorvastatin systemic exposure, increasing the risk of muscle pain, elevated creatine kinase, or liver enzyme changes. Discuss safe limits or statin alternatives with a pharmacist.',
    'Irreversible inhibition of intestinal CYP3A4 slows first-pass metabolism of atorvastatin.',
    'well-documented',
    'PubMed / CMAJ',
    'https://pubmed.ncbi.nlm.nih.gov/23184849/',
    'Bailey et al. (CMAJ 2013, PMID 23184849) classify atorvastatin as a documented CYP3A4 grapefruit interaction of moderate clinical magnitude.',
    'Atorvastatine (Lipitor)',
    'Une consommation importante ou régulière de jus de pamplemousse inhibe le CYP3A4 intestinal et élève l''exposition à l''atorvastatine, majorant le risque de douleurs musculaires ou d''élévation enzymatique. Vérifier la conduite à tenir avec un pharmacien.',
    'Inhibition irréversible du CYP3A4 intestinal ralentissant le métabolisme de premier passage de l''atorvastatine.',
    'Interaction CYP3A4 bien documentée de magnitude modérée (Bailey et al., CMAJ 2013, PMID 23184849).'
  ),
  (
    'citrus-paradisi',
    'Cyclosporine',
    'severe',
    'Grapefruit inhibits intestinal CYP3A4 and P-glycoprotein, substantially raising cyclosporine blood concentrations and increasing the risk of acute nephrotoxicity, neurotoxicity, hypertension, and hyperkalemia. Transplant recipients should avoid grapefruit and related furanocoumarin citrus fruits.',
    'Irreversible enterocyte CYP3A4 inactivation and P-gp inhibition increase oral cyclosporine bioavailability.',
    'well-documented',
    'FDA',
    'https://www.fda.gov/consumers/consumer-updates/grapefruit-juice-and-some-drugs-dont-mix',
    'FDA explicitly highlights organ-transplant rejection drugs such as cyclosporine as high-risk grapefruit interactions.',
    'Ciclosporine',
    'Le pamplemousse inhibe le CYP3A4 intestinal et la glycoprotéine P, élevant nettement les taux sanguins de ciclosporine avec risque de néphrotoxicité, de neurotoxicité et d''hypertension. Éviter le pamplemousse et les agrumes apparentés après une greffe.',
    'Inactivation irréversible du CYP3A4 intestinal et inhibition de la P-gp augmentant la biodisponibilité de la ciclosporine.',
    'Interaction à haut risque soulignée explicitement par la FDA chez les patients greffés.'
  ),
  (
    'citrus-paradisi',
    'Tacrolimus',
    'severe',
    'Grapefruit blocks intestinal CYP3A4 first-pass metabolism of tacrolimus, triggering sharp spikes in trough concentrations that risk nephrotoxicity, tremor, neurotoxicity, and QT prolongation. Avoid grapefruit products completely unless directed by a transplant team with therapeutic drug monitoring.',
    'Mechanism-based enterocyte CYP3A4 inhibition increases systemic oral tacrolimus exposure.',
    'well-documented',
    'PubMed / CMAJ',
    'https://pubmed.ncbi.nlm.nih.gov/23184849/',
    'Documented narrow-therapeutic-index calcineurin inhibitor interaction (PMID 23184849).',
    'Tacrolimus',
    'Le pamplemousse bloque le métabolisme intestinal CYP3A4 du tacrolimus, provoquant des pics de concentration sanguine qui exposent à une néphrotoxicité, des tremblements et une neurotoxicité. Éviter le pamplemousse sous traitement antirejet.',
    'Inhibition irréversible du CYP3A4 intestinal augmentant l''exposition systémique au tacrolimus.',
    'Interaction documentée sur un immunosuppresseur à marge thérapeutique étroite (PMID 23184849).'
  ),
  (
    'citrus-paradisi',
    'Amlodipine and Calcium Channel Blockers',
    'moderate',
    'Grapefruit inhibits intestinal CYP3A4 breakdown of dihydropyridine calcium channel blockers (strongest with felodipine and nifedipine, modest with amlodipine), potentially causing exaggerated blood-pressure drops, dizziness, peripheral edema, flushing, or reflex tachycardia. Monitor blood pressure and confirm specific CCB risk with a pharmacist.',
    'Irreversible intestinal CYP3A4 inhibition increases oral bioavailability of dihydropyridine calcium channel blockers.',
    'well-documented',
    'FDA',
    'https://www.fda.gov/consumers/consumer-updates/grapefruit-juice-and-some-drugs-dont-mix',
    'FDA consumer safety guidance and clinical pharmacology trials document elevated blood levels and hypotension across CYP3A4-dependent calcium channel blockers.',
    'Amlodipine et inhibiteurs calciques',
    'Le pamplemousse inhibe la dégradation intestinale CYP3A4 des inhibiteurs calciques dihydropyridiniques (effet le plus marqué avec félodipine et nifédipine, plus modéré avec l''amlodipine), pouvant entraîner hypotension, vertiges, bouffées vasomotrices ou œdèmes.',
    'Inhibition irréversible du CYP3A4 intestinal augmentant la biodisponibilité des inhibiteurs calciques.',
    'Documenté par la FDA et les essais cliniques sur les inhibiteurs calciques dépendants du CYP3A4.'
  ),
  (
    'citrus-paradisi',
    'Amiodarone',
    'contraindicated',
    'Grapefruit inhibits CYP3A4 conversion of amiodarone to N-desethylamiodarone and raises parent amiodarone exposure by roughly 50%, increasing the risk of QT prolongation, torsades de pointes, bradycardia, and organ toxicity. Avoid grapefruit and grapefruit juice during amiodarone therapy.',
    'Enterocyte CYP3A4 inactivation increases systemic amiodarone concentrations while altering active-metabolite formation.',
    'well-documented',
    'FDA',
    'https://www.fda.gov/consumers/consumer-updates/grapefruit-juice-and-some-drugs-dont-mix',
    'FDA and Bailey et al. (CMAJ 2013, PMID 23184849) classify amiodarone + grapefruit as high risk for serious arrhythmias.',
    'Amiodarone',
    'Le pamplemousse inhibe le métabolisme CYP3A4 de l''amiodarone et élève nettement l''exposition à la molécule mère, augmentant le risque d''allongement de l''intervalle QT, de torsades de pointes et de toxicité. Éviter le pamplemousse pendant le traitement.',
    'Inactivation du CYP3A4 intestinal augmentant l''exposition systémique à l''amiodarone.',
    'Classé à haut risque d''arythmies graves par la FDA et Bailey et al. (PMID 23184849).'
  ),
  (
    'citrus-paradisi',
    'Triazolam and Oral Midazolam',
    'severe',
    'Grapefruit inhibits intestinal CYP3A4 metabolism of oral triazolam, oral midazolam, and buspirone, markedly increasing peak levels and prolonging excessive sedation, psychomotor impairment, falls, and respiratory depression. Avoid grapefruit with CYP3A4-metabolized oral benzodiazepines.',
    'Irreversible enterocyte CYP3A4 inhibition dramatically increases oral bioavailability of triazolam and midazolam.',
    'well-documented',
    'PubMed / CMAJ',
    'https://pubmed.ncbi.nlm.nih.gov/23184849/',
    'Controlled human pharmacokinetic studies document multi-fold AUC increases and heightened sedation with oral triazolam and midazolam (PMID 23184849).',
    'Triazolam et midazolam oral',
    'Le pamplemousse inhibe le métabolisme CYP3A4 intestinal du triazolam oral, du midazolam oral et de la buspirone, augmentant nettement la sédation excessive, les troubles psychomoteurs, le risque de chute et la dépression respiratoire. Éviter le pamplemousse.',
    'Inhibition irréversible du CYP3A4 intestinal accroissant fortement la biodisponibilité du triazolam et du midazolam.',
    'Études pharmacocinétiques humaines contrôlées confirmant une sédation majorée (PMID 23184849).'
  ),
  (
    'citrus-paradisi',
    'Fexofenadine (Allegra)',
    'moderate',
    'Unlike CYP3A4 interactions that raise drug levels, grapefruit juice blocks intestinal OATP1A2 uptake transporters and significantly reduces fexofenadine absorption, lowering allergy-relief efficacy. Take fexofenadine with plain water and avoid grapefruit, orange, or apple juice around dosing.',
    'Inhibition of intestinal organic anion-transporting polypeptide OATP1A2 by grapefruit flavonoids (naringin) decreases drug influx.',
    'well-documented',
    'PubMed / FDA',
    'https://pubmed.ncbi.nlm.nih.gov/14641551/',
    'Human pharmacokinetic studies (PMID 14641551) and FDA labeling document markedly decreased fexofenadine bioavailability with fruit juices.',
    'Fexofénadine (Allegra)',
    'À l''inverse des interactions CYP3A4, le jus de pamplemousse bloque le transporteur intestinal OATP1A2 et diminue nettement l''absorption de la fexofénadine, réduisant son efficacité antiallergique. Prendre la fexofénadine avec de l''eau plate.',
    'Inhibition du transporteur intestinal d''influx OATP1A2 par les flavonoïdes du pamplemousse (naringine).',
    'Réduction de biodisponibilité confirmée chez l''humain (PMID 14641551) et mentionnée par la FDA.'
  ),
  (
    'citrus-paradisi',
    'Clopidogrel (Plavix)',
    'severe',
    'A randomized crossover clinical trial showed that grapefruit juice markedly reduces formation of clopidogrel''s active antiplatelet metabolite and weakens platelet inhibition, potentially compromising cardiovascular stent or stroke protection. Avoid grapefruit juice during clopidogrel therapy.',
    'Inhibition of intestinal CYP3A4/CYP2C19-mediated metabolic bioactivation of the clopidogrel prodrug by grapefruit furanocoumarins.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/24067745/',
    'Randomized human pharmacokinetic/pharmacodynamic crossover trial (Holmberg et al., Clin Pharmacol Ther 2014, PMID 24067745).',
    'Clopidogrel (Plavix)',
    'Un essai clinique croisé randomisé a démontré que le jus de pamplemousse réduit fortement la formation du métabolite actif du clopidogrel et diminue son effet antiplaquettaire, au risque de compromettre la protection cardiovasculaire. Éviter le jus de pamplemousse.',
    'Inhibition de la bioactivation métabolique intestinale du promédicament clopidogrel par les furanocoumarines.',
    'Essai clinique humain croisé randomisé (Holmberg et al., 2014, PMID 24067745).'
  ),

  -- -------------------------------------------------------------------
  -- 2. cbd-analgesic (CBD / Cannabidiol — 7 rows)
  -- -------------------------------------------------------------------
  (
    'cbd-analgesic',
    'Warfarin (Coumadin)',
    'severe',
    'Cannabidiol (CBD) inhibits CYP2C9 and CYP3A4 enzymes responsible for warfarin clearance and has caused clinically significant INR elevations and bleeding episodes requiring warfarin dose reductions. Monitor INR closely whenever starting, stopping, or changing any CBD product.',
    'Inhibition of hepatic CYP2C9 and CYP3A4 slows clearance of S- and R-warfarin.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/33016308/',
    'Clinical case reports and systematic reviews document rising INR and warfarin dose adjustments during CBD titration (PMID 33016308, PMID 38868665).',
    'Warfarine (Coumadin)',
    'Le cannabidiol (CBD) inhibe les enzymes CYP2C9 et CYP3A4 qui éliminent la warfarine et a provoqué des élévations cliniques de l''INR nécessitant une baisse de dose pour prévenir les saignements. Surveiller étroitement l''INR lors de tout changement de CBD.',
    'Inhibition hépatique des CYP2C9 et CYP3A4 ralentissant la clairance de la S- et de la R-warfarine.',
    'Rapports cliniques et revues systématiques documentant des hausses d''INR (PMID 33016308).'
  ),
  (
    'cbd-analgesic',
    'Clobazam (Onfi)',
    'severe',
    'CBD strongly inhibits CYP2C19, increasing exposure to clobazam''s active metabolite (N-desmethylclobazam) roughly three-fold and substantially raising the risk of excessive somnolence, sedation, ataxia, and pneumonia. Prescriber monitoring and clobazam dose reduction are often required.',
    'Potent CYP2C19 inhibition by cannabidiol impairs clearance of active N-desmethylclobazam.',
    'well-documented',
    'FDA Epidiolex Label',
    'https://www.accessdata.fda.gov/drugsatfda_docs/label/2018/210365lbl.pdf',
    'FDA Epidiolex prescribing information documents ~3-fold N-desmethylclobazam elevation and increased somnolence.',
    'Clobazam (Onfi)',
    'Le CBD inhibe fortement le CYP2C19, multipliant environ par trois l''exposition au métabolite actif du clobazam (N-desméthylclobazam) et majorant fortement la somnolence, la sédation et le risque de pneumonie. Un ajustement médical de la dose est souvent nécessaire.',
    'Inhibition puissante du CYP2C19 bloquant l''élimination du N-desméthylclobazam actif.',
    'Monographie officielle FDA d''Epidiolex documentant un triplement du métabolite actif.'
  ),
  (
    'cbd-analgesic',
    'Valproic Acid (Depakote)',
    'severe',
    'Co-administering CBD with valproate substantially increases the incidence of hepatocellular liver injury (ALT/AST elevations >3x upper limit of normal), particularly when combined with clobazam. Baseline and periodic liver-function tests are required, and dose adjustment or discontinuation may be necessary.',
    'Synergistic hepatocellular transaminase elevation without major changes in systemic valproate concentrations.',
    'well-documented',
    'FDA Epidiolex Label',
    'https://www.accessdata.fda.gov/drugsatfda_docs/label/2018/210365lbl.pdf',
    'FDA Epidiolex prescribing information highlights concomitant valproate as the strongest clinical risk factor for CBD-associated transaminase elevations.',
    'Acide valproïque (Depakote)',
    'L''association du CBD à l''acide valproïque augmente nettement la fréquence des élévations de transaminases hépatiques (ALT/AST > 3x la normale), en particulier avec le clobazam. Une surveillance hépatique biologique régulière est indispensable.',
    'Risque synergique d''élévation des transaminases hépatocellulaires.',
    'Facteur de risque hépatique majeur documenté dans la monographie FDA d''Epidiolex.'
  ),
  (
    'cbd-analgesic',
    'Tacrolimus',
    'severe',
    'CBD inhibits CYP3A4 and P-glycoprotein metabolism of tacrolimus, causing steep elevations in trough levels in both clinical trials and kidney-transplant case reports and risking acute nephrotoxicity or neurotoxicity. Avoid unsupervised CBD use during tacrolimus therapy.',
    'Inhibition of hepatic/intestinal CYP3A4 and P-gp reduces tacrolimus clearance.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/39601108/',
    'Phase I pharmacokinetic trial (PMID 39601108) and transplant clinical reports (PMID 31012522) confirm clinically significant tacrolimus exposure increases with CBD.',
    'Tacrolimus',
    'Le CBD inhibe le CYP3A4 et la glycoprotéine P impliqués dans l''élimination du tacrolimus, entraînant des hausses marquées des taux résiduels avec risque de néphrotoxicité ou de neurotoxicité. Éviter toute prise non encadrée de CBD sous tacrolimus.',
    'Inhibition du CYP3A4 et de la P-gp réduisant la clairance du tacrolimus.',
    'Essai pharmacocinétique de phase I (PMID 39601108) et observations cliniques en transplantation.'
  ),
  (
    'cbd-analgesic',
    'Cyclosporine',
    'severe',
    'CBD inhibits CYP3A4 and P-glycoprotein pathways critical for cyclosporine elimination, which can raise blood cyclosporine levels and precipitate kidney toxicity, hypertension, or neurologic adverse effects. Transplant patients should avoid CBD unless managed with close therapeutic drug monitoring.',
    'Inhibition of CYP3A4 and P-gp efflux slows cyclosporine clearance.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/38868665/',
    'Systematic review of cannabinoid drug interactions (PMID 38868665) flags calcineurin inhibitors including cyclosporine as high-risk CYP3A4/P-gp interactions.',
    'Ciclosporine',
    'Le CBD inhibe les voies CYP3A4 et P-gp essentielles à l''élimination de la ciclosporine, pouvant élever les taux sanguins et provoquer néphrotoxicité, hypertension ou effets neurologiques. Éviter le CBD sans suivi thérapeutique spécialisé.',
    'Inhibition du CYP3A4 et de la P-gp ralentissant l''élimination de la ciclosporine.',
    'Revue systématique des interactions des cannabinoïdes (PMID 38868665).'
  ),
  (
    'cbd-analgesic',
    'CNS Depressants and Sedatives',
    'moderate',
    'Combining CBD with alcohol, benzodiazepines, opioids, sleep medications, or sedating antihistamines increases drowsiness, dizziness, fatigue, and psychomotor impairment. Avoid driving or hazardous tasks until individual response is known.',
    'Additive pharmacodynamic central nervous system depression, compounded by CYP inhibition for selected sedatives.',
    'well-documented',
    'Health Canada',
    'https://www.canada.ca/en/health-canada/services/drugs-medication/cannabis/about/cannabidiol.html',
    'Health Canada and FDA labeling warn of additive sedation and impairment when combining CBD with CNS depressants or alcohol.',
    'Dépresseurs du SNC et sédatifs',
    'L''association du CBD à l''alcool, aux benzodiazépines, aux opioïdes, aux somnifères ou aux antihistaminiques sédatifs accentue la somnolence, les étourdissements et la baisse de vigilance. Éviter de conduire en cas d''association.',
    'Effet dépresseur additif sur le système nerveux central, parfois renforcé par une inhibition CYP.',
    'Mise en garde explicite de Santé Canada et de la FDA sur la sédation cumulative.'
  ),
  (
    'cbd-analgesic',
    'Omeprazole and CYP2C19 Substrates',
    'moderate',
    'CBD inhibits CYP2C19 and can increase systemic exposure of CYP2C19-metabolized drugs — including proton pump inhibitors (omeprazole, esomeprazole), citalopram/escitalopram, and diazepam — or alter bioactivation of prodrugs like clopidogrel. Review CYP2C19 prescriptions with a pharmacist before starting regular CBD.',
    'Competitive and time-dependent inhibition of hepatic CYP2C19 by cannabidiol.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/34861907/',
    'Clinical pharmacology and pharmacogenomic evaluations highlight CYP2C19 as a primary CBD drug-interaction enzyme (PMID 34861907).',
    'Oméprazole et substrats du CYP2C19',
    'Le CBD inhibe le CYP2C19 et peut augmenter l''exposition aux médicaments éliminés par cette voie (oméprazole, ésoméprazole, citalopram/escitalopram, diazépam) ou perturber l''activation de promédicaments comme le clopidogrel. Valider avec un pharmacien.',
    'Inhibition hépatique du CYP2C19 par le cannabidiol.',
    'Évaluation pharmacocinétique et pharmacogénomique du CYP2C19 (PMID 34861907).'
  ),

  -- -------------------------------------------------------------------
  -- 3. beta-vulgaris (Beetroot — 3 rows)
  -- -------------------------------------------------------------------
  (
    'beta-vulgaris',
    'PDE5 Inhibitors (Sildenafil, Tadalafil)',
    'moderate',
    'Concentrated nitrate-rich beetroot juices and powders elevate endogenous nitric oxide and may produce additive vasodilation and lightheadedness when stacked with PDE5 inhibitors (sildenafil, tadalafil, vardenafil). Ordinary food servings are generally tolerated, but concentrated nitrate shots warrant blood-pressure caution.',
    'Dietary inorganic nitrate converts via the enterosalivary pathway to nitric oxide, amplifying cGMP-mediated vasodilation preserved by PDE5 inhibition.',
    'limited-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/39069465/',
    'Mechanistic vasodilation overlap based on clinical blood-pressure lowering of nitrate-rich beetroot juice (PMID 39069465) and nitric oxide–cGMP physiology.',
    'Inhibiteurs de la PDE5 (Sildénafil, Tadalafil)',
    'Les jus et poudres concentrés de betterave rouge riches en nitrates augmentent l''oxyde nitrique endogène et peuvent provoquer une vasodilatation additive (étourdissements, hypotension) avec les inhibiteurs de la PDE5. L''usage alimentaire courant reste distinct des concentrés.',
    'Conversion des nitrates alimentaires en oxyde nitrique renforçant la voie vasodilatatrice GMPc préservée par les inhibiteurs de la PDE5.',
    'Chevauchement mécaniste appuyé par l''effet hypotenseur clinique du jus de betterave (PMID 39069465).'
  ),
  (
    'beta-vulgaris',
    'Antihypertensive Medications',
    'moderate',
    'Randomized clinical trials and meta-analyses show nitrate-rich beetroot juice modestly reduces systolic blood pressure; combining concentrated beetroot shots or powders with prescription antihypertensives (ACE inhibitors, ARBs, CCBs, beta-blockers, diuretics) may cause additive hypotension or dizziness. Monitor home blood pressure.',
    'Dietary nitrate-derived nitric oxide promotes endothelial smooth-muscle relaxation additive to antihypertensive drugs.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/39069465/',
    'Meta-analyses of human randomized controlled trials confirm modest systolic blood-pressure reductions with beetroot juice (PMID 39069465).',
    'Antihypertenseurs',
    'Les essais cliniques randomisés montrent que le jus de betterave rouge riche en nitrates abaisse modestement la tension systolique ; l''associer sous forme concentrée aux antihypertenseurs peut provoquer une hypotension additive ou des vertiges. Surveiller la tension.',
    'Vasodilatation endothéliale médiée par l''oxyde nitrique issu des nitrates alimentaires s''ajoutant aux antihypertenseurs.',
    'Méta-analyses d''essais contrôlés chez l''humain confirmant un effet hypotenseur modeste (PMID 39069465).'
  ),
  (
    'beta-vulgaris',
    'Organic Nitrates (Nitroglycerin, Isosorbide)',
    'moderate',
    'Concentrated high-nitrate beetroot supplements supply inorganic nitrate that generates nitric oxide; stacking concentrated doses with prescription organic nitrates (nitroglycerin, isosorbide mononitrate/dinitrate) may increase headache, flushing, or orthostatic hypotension. Discuss concentrated nitrate products with a cardiologist or pharmacist.',
    'Additive nitric oxide donor vasodilation across inorganic dietary nitrate and pharmaceutical organic nitrate pathways.',
    'limited-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/22491087/',
    'Pharmacological review comparing organic and inorganic nitrate vasodilatory pathways (PMID 22491087); clinical interaction data with high-dose supplements remain limited.',
    'Dérivés nitrés organiques (Nitroglycérine, Isosorbide)',
    'Les concentrés de betterave riches en nitrates fournissent des précurseurs d''oxyde nitrique pouvant majorer céphalées, bouffées vasomotrices ou hypotension orthostatique lorsqu''ils sont associés aux dérivés nitrés prescrits. Valider avec un médecin ou pharmacien.',
    'Vasodilatation additive via les voies des nitrates inorganiques alimentaires et des nitrates organiques médicamenteux.',
    'Chevauchement pharmacologique documenté (PMID 22491087) ; données cliniques directes limitées.'
  ),

  -- -------------------------------------------------------------------
  -- 4. oregano (Oregano — 3 rows)
  -- -------------------------------------------------------------------
  (
    'oregano',
    'Anticoagulants and Antiplatelets (Warfarin, Aspirin)',
    'moderate',
    'Concentrated oil of oregano and standardized extracts rich in carvacrol and thymol exhibit antiplatelet activity and have been linked to clinical bleeding reports; combining concentrated oregano supplements with warfarin, DOACs, aspirin, or clopidogrel may increase bruising or hemorrhage risk (ordinary culinary seasoning is distinct).',
    'Carvacrol and thymol inhibit platelet aggregation and thromboxane signaling, with potential CYP2C9 modulation in preclinical models.',
    'limited-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/39793412/',
    'Clinical hemorrhagic case report (PMID 39793412) and preclinical antiplatelet studies; applies to concentrated extracts/oils rather than culinary amounts.',
    'Anticoagulants et antiagrégants (Warfarine, Aspirine)',
    'L''huile d''origan concentrée et les extraits riches en carvacrol et thymol possèdent une activité antiplaquettaire associée à un signal clinique de saignement ; leur prise avec warfarine, AOD, aspirine ou clopidogrel peut majorer le risque hémorragique (l''usage culinaire est distinct).',
    'Inhibition de l''agrégation plaquettaire par le carvacrol et le thymol et modulation CYP2C9 théorique.',
    'Observation clinique de risque hémorragique (PMID 39793412) et données précliniques sur les extraits concentrés.'
  ),
  (
    'oregano',
    'Antidiabetic Medications (Insulin, Sulfonylureas)',
    'moderate',
    'Concentrated Origanum vulgare extracts have shown blood-glucose-lowering activity in preclinical studies; taking high-dose oregano capsules or oil alongside insulin or sulfonylureas could theoretically cause additive hypoglycemia. Monitor blood sugar if starting concentrated oregano supplements.',
    'Polyphenol and rosmarinic-acid fractions inhibit alpha-glucosidase and enhance glucose uptake in animal/in vitro models.',
    'limited-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/33629672/',
    'Based on preclinical hypoglycemic findings (PMID 33629672); robust human interaction trials are lacking.',
    'Antidiabétiques (Insuline, Sulfonylurées)',
    'Les extraits concentrés d''Origanum vulgare montrent un effet hypoglycémiant dans des études précliniques ; associés à l''insuline ou aux sulfonylurées, ils pourraient théoriquement favoriser une baisse glycémique additive. Surveiller la glycémie.',
    'Inhibition préclinique de l''alpha-glucosidase et modulation du métabolisme glucidique par les polyphénols.',
    'Données précliniques (PMID 33629672) ; absence d''essais cliniques d''interaction chez l''humain.'
  ),
  (
    'oregano',
    'Lithium',
    'mild',
    'Limited evidence suggests that concentrated herbal extracts with mild diuretic or gastrointestinal-irritant properties — including high-dose oregano oil — could theoretically shift hydration or renal sodium handling and alter narrow-therapeutic-index lithium levels. Avoid unmonitored concentrated oregano supplements while taking lithium.',
    'Theoretical alteration of fluid balance or renal tubular lithium clearance.',
    'limited-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/33629672/',
    'Theoretical precaution with limited direct human evidence; applies to concentrated extracts rather than culinary oregano.',
    'Lithium',
    'Des données limitées invitent à la prudence avec les extraits concentrés d''origan sous lithium, un déséquilibre hydrique ou digestif pouvant théoriquement modifier la lithémie. Éviter les concentrés non encadrés (l''usage culinaire ne pose pas ce problème).',
    'Modification théorique de l''équilibre hydrosodé et de la clairance rénale du lithium.',
    'Précaution théorique avec preuves humaines directes limitées (extrait concentré vs usage culinaire).'
  ),

  -- -------------------------------------------------------------------
  -- 5. shilajit-mineral (Shilajit — 3 evidence-honest limited-evidence rows)
  -- -------------------------------------------------------------------
  (
    'shilajit-mineral',
    'Antidiabetic Medications (Insulin, Sulfonylureas)',
    'mild',
    'Limited preclinical data suggest purified shilajit humic/fulvic acid fractions may modestly lower blood glucose; while human interaction trials are lacking, monitor blood sugar when combining shilajit supplements with insulin or oral hypoglycemic drugs.',
    'Preclinical modulation of glucose homeostasis and insulin sensitivity by fulvic-acid complexes.',
    'limited-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/38133965/',
    'Limited evidence primarily from preclinical and compositional reviews (PMID 38133965); no controlled human drug-interaction trials exist.',
    'Antidiabétiques (Insuline, Sulfonylurées)',
    'Des données précliniques limitées suggèrent que le shilajit purifié pourrait abaisser légèrement la glycémie ; malgré l''absence d''essais d''interaction chez l''humain, surveiller la glycémie en cas d''association à l''insuline ou aux antidiabétiques oraux.',
    'Modulation préclinique de la sensibilité à l''insuline par les acides fulviques et humiques.',
    'Preuves limitées issues de revues précliniques (PMID 38133965) ; aucun essai humain contrôlé.'
  ),
  (
    'shilajit-mineral',
    'Antihypertensive Medications',
    'mild',
    'Limited preclinical and traditional reports suggest shilajit may influence vascular tone and blood pressure; because clinical interaction studies are lacking and mineral purity varies across commercial resins, monitor blood pressure closely if using shilajit alongside antihypertensive drugs.',
    'Theoretical vasomodulatory and autonomic effects observed in experimental models.',
    'limited-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/38133965/',
    'Limited experimental evidence (PMID 38133965); unpurified shilajit also carries heavy-metal contamination risks.',
    'Antihypertenseurs',
    'Des données expérimentales limitées suggèrent que le shilajit pourrait influencer le tonus vasculaire et la tension artérielle ; en l''absence d''études cliniques d''interaction et vu la variabilité de pureté, surveiller la tension sous antihypertenseurs.',
    'Effets vasomodulateurs théoriques observés dans des modèles expérimentaux.',
    'Preuves expérimentales limitées (PMID 38133965) ; vigilance également sur les métaux lourds.'
  ),
  (
    'shilajit-mineral',
    'Iron Supplements and Chelators',
    'mild',
    'Shilajit naturally contains trace minerals including iron alongside metal-binding fulvic and humic acids; limited evidence cautions against unsupervised combination with therapeutic iron supplements, iron-overload disorders (hemochromatosis), or oral metal chelators due to altered iron absorption or additive iron load. Separate dosing by at least 2 hours and consult a clinician.',
    'Direct trace-iron content combined with metal-complexation properties of fulvic/humic substances in the GI tract.',
    'limited-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/38133965/',
    'Based on chemical composition analyses of shilajit mineral/fulvic complexes (PMID 38133965); clinical pharmacokinetic data in humans are limited.',
    'Suppléments de fer et chélateurs',
    'Le shilajit contient naturellement des minéraux traces dont du fer ainsi que des acides fulviques chélateurs ; des données limitées invitent à la prudence avec les suppléments de fer, les chélateurs oraux ou l''hémochromatose. Espacer d''au moins 2 heures et consulter.',
    'Apport minéral en fer combiné au pouvoir complexant des acides fulviques et humiques.',
    'Basé sur l''analyse chimique du shilajit (PMID 38133965) ; données cliniques humaines limitées.'
  ),

  -- -------------------------------------------------------------------
  -- 6. mullein (Mullein — 2 evidence-honest limited-evidence rows)
  -- -------------------------------------------------------------------
  (
    'mullein',
    'Oral Medications (Absorption Spacing)',
    'mild',
    'EMA HMPC monographs for mullein flower (Verbasci flos) record no confirmed clinical drug interactions; however, because mullein contains soothing mucilage polysaccharides, a precautionary 1–2 hour spacing from narrow-therapeutic-index oral medications is reasonable based on limited mechanistic evidence.',
    'Theoretical physical slowing of gastrointestinal absorption by water-soluble plant mucilage (no human clinical interaction confirmed).',
    'limited-evidence',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/verbasci-flos',
    'Evidence-honest note: EMA HMPC Verbasci flos reports no documented drug interactions; precaution is strictly theoretical based on mucilage content.',
    'Médicaments oraux (Espacement d''absorption)',
    'La monographie EMA HMPC de la fleur de molène (Verbasci flos) ne rapporte aucune interaction médicamenteuse clinique confirmée ; toutefois, par mesure de prudence liée à sa teneur en mucilages, un espacement de 1 à 2 heures reste raisonnable pour les médicaments oraux sensibles.',
    'Ralentissement physique théorique de l''absorption digestive par les mucilages (non confirmé chez l''humain).',
    'Précaution strictement théorique : aucune interaction clinique documentée dans la monographie EMA Verbasci flos.'
  ),
  (
    'mullein',
    'Antidiabetic Medications',
    'mild',
    'Clinical evidence of a mullein–diabetes drug interaction is very limited and currently rests on preliminary in vitro and animal studies suggesting weak antioxidant or alpha-glucosidase effects; monitor blood glucose routinely if adding concentrated mullein extracts alongside diabetes medications.',
    'Preliminary preclinical enzyme-inhibition signals without confirmed human glycemic clinical trials.',
    'limited-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/35088467/',
    'Limited preclinical evidence only (PMID 35088467); no human clinical reports confirm a clinically significant hypoglycemic interaction.',
    'Antidiabétiques',
    'Les preuves d''une interaction entre la molène et les antidiabétiques sont très limitées et reposent uniquement sur des données précliniques préliminaires ; une surveillance glycémique habituelle suffit par prudence lors de l''ajout d''extraits concentrés.',
    'Signaux précliniques préliminaires sans essai clinique humain confirmé.',
    'Preuves précliniques limitées uniquement (PMID 35088467) ; aucun cas clinique humain établi.'
  ),

  -- -------------------------------------------------------------------
  -- 7. marshmallow-root (2 non-colliding rows; 00117 already has oral-medications)
  -- -------------------------------------------------------------------
  (
    'marshmallow-root',
    'Lithium',
    'moderate',
    'Viscous marshmallow root (Althaea officinalis) mucilage coats the stomach and small intestine and may delay or reduce oral absorption of narrow-therapeutic-index medications such as lithium, potentially causing subtherapeutic levels. Separate marshmallow root from lithium by at least 2 hours.',
    'Physical gastrointestinal coating and delayed dissolution/absorption caused by high-molecular-weight mucilage polysaccharides.',
    'limited-evidence',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/althaeae-radix',
    'EMA HMPC Althaeae radix monograph warns that absorption of concomitantly taken oral medicines may be retarded; spacing is especially important for lithium.',
    'Lithium',
    'Le mucilage visqueux de la racine de guimauve (Althaea officinalis) tapisse la muqueuse digestive et peut retarder ou diminuer l''absorption orale du lithium, un médicament à marge thérapeutique étroite. Espacer la guimauve du lithium d''au moins 2 heures.',
    'Barrière physique mucilagineuse retardant la dissolution et l''absorption gastro-intestinale.',
    'La monographie EMA Althaeae radix signale un retard potentiel d''absorption des médicaments oraux.'
  ),
  (
    'marshmallow-root',
    'Levothyroxine (Synthroid)',
    'moderate',
    'Levothyroxine absorption is highly sensitive to viscous fibers and mucilage; taking marshmallow root preparations in the same dosing window may reduce thyroid hormone absorption and elevate TSH. Separate marshmallow root from levothyroxine by at least 2–4 hours.',
    'Intraluminal physical binding and delayed intestinal absorption of oral levothyroxine by viscous mucilage.',
    'moderate-evidence',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/althaeae-radix',
    'EMA HMPC Althaeae radix monograph advises spacing oral medicines due to mucilage-delayed absorption, a well-known vulnerability of levothyroxine.',
    'Lévothyroxine (Synthroid)',
    'L''absorption de la lévothyroxine est très sensible aux fibres visqueuses et mucilages ; prendre de la racine de guimauve dans la même fenêtre horaire peut réduire l''absorption hormonale et faire monter la TSH. Espacer de 2 à 4 heures.',
    'Rétention physique intraluminale et retard d''absorption intestinale par le mucilage de guimauve.',
    'Précaution d''espacement fondée sur la monographie EMA Althaeae radix et la sensibilité connue de la lévothyroxine.'
  ),

  -- -------------------------------------------------------------------
  -- 8. turkey-tail (Trametes / Coriolus versicolor — 3 rows)
  -- -------------------------------------------------------------------
  (
    'turkey-tail',
    'Immunosuppressants (Cyclosporine, Tacrolimus)',
    'moderate',
    'Turkey tail mushroom (Trametes / Coriolus versicolor) polysaccharides (PSK, PSP) stimulate natural killer cell, T-cell, and cytokine immune activity and could theoretically antagonize prescribed immunosuppressive therapy in transplant or autoimmune patients. Avoid unsupervised use with cyclosporine, tacrolimus, or systemic immunosuppressants.',
    'Pharmacodynamic immunostimulation by beta-glucan polysaccharopeptides opposing pharmacological immunosuppression.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/coriolus-versicolor',
    'MSKCC About Herbs monograph documents immune-stimulating PSK/PSP activity that warrants caution during immunosuppressive therapy.',
    'Immunosuppresseurs (Ciclosporine, Tacrolimus)',
    'Les polysaccharides (PSK, PSP) du champignon queue de dinde (Trametes versicolor) stimulent l''activité immunitaire cellulaire et pourraient théoriquement contrecarrer l''effet des immunosuppresseurs prescrits après greffe ou maladie auto-immune. Éviter sans avis spécialisé.',
    'Immunostimulation pharmacodynamique par les bêta-glucanes s''opposant au traitement immunosuppresseur.',
    'Monographie MSKCC About Herbs documentant l''activité immunomodulatrice des extraits PSK/PSP.'
  ),
  (
    'turkey-tail',
    'Antidiabetic Medications (Insulin, Sulfonylureas)',
    'mild',
    'Preclinical studies suggest Trametes versicolor polysaccharides may modestly lower blood glucose and improve insulin sensitivity; although clinical interaction data in humans are limited, monitor blood sugar when adding concentrated turkey tail extracts to insulin or oral hypoglycemics.',
    'Preclinical polysaccharide modulation of glucose metabolism and insulin signaling.',
    'limited-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/32466253/',
    'Based on limited preclinical metabolic findings (PMID 32466253); controlled human interaction studies are lacking.',
    'Antidiabétiques (Insuline, Sulfonylurées)',
    'Des études précliniques suggèrent que les polysaccharides de Trametes versicolor pourraient abaisser légèrement la glycémie ; malgré des données humaines limitées, surveiller la glycémie lors de l''ajout d''extraits concentrés à un traitement antidiabétique.',
    'Modulation préclinique du métabolisme glucidique par les polysaccharides fongiques.',
    'Données précliniques limitées (PMID 32466253) ; absence d''essais cliniques d''interaction.'
  ),
  (
    'turkey-tail',
    'Warfarin (Coumadin)',
    'mild',
    'Limited preclinical data indicate Coriolus versicolor extracts may modulate hepatic cytochrome P450 enzymes or platelet pathways; because warfarin has a narrow therapeutic window, check INR when starting or stopping concentrated turkey tail supplements.',
    'Theoretical hepatic CYP modulation and mild antiplatelet signals reported in preclinical fungal-extract studies.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/coriolus-versicolor',
    'MSKCC About Herbs notes potential enzyme/clinical monitoring precautions; direct clinical warfarin case evidence remains limited.',
    'Warfarine (Coumadin)',
    'Des données précliniques limitées suggèrent que les extraits de Coriolus versicolor pourraient moduler certaines enzymes hépatiques ; compte tenu de la marge étroite de la warfarine, vérifier l''INR lors de l''introduction ou de l''arrêt d''un extrait concentré.',
    'Modulation enzymatique hépatique théorique issue d''études précliniques.',
    'Précaution de suivi signalée par MSKCC About Herbs ; données cliniques directes limitées.'
  ),

  -- -------------------------------------------------------------------
  -- 9. velvet-bean (Mucuna pruriens — 6 rows, CRITICAL L-DOPA herb)
  -- -------------------------------------------------------------------
  (
    'velvet-bean',
    'Levodopa and Carbidopa',
    'severe',
    'Velvet bean (Mucuna pruriens) seeds naturally contain substantial, highly variable quantities of L-DOPA (levodopa). Combining Mucuna supplements with prescription levodopa/carbidopa risks unpredictable dopaminergic overdose, severe dyskinesias, nausea, orthostatic hypotension, hallucinations, or erratic motor fluctuations. Never combine without neurologist supervision.',
    'Direct additive supply of exogenous L-DOPA (dopamine precursor) compounding prescription levodopa therapy.',
    'well-documented',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/35939305/',
    'NIH DSLD chemical analysis (PMID 35939305) demonstrated wide, mislabeled L-DOPA variability across commercial Mucuna pruriens supplements.',
    'Lévodopa et carbidopa',
    'Les graines de pois mascate (Mucuna pruriens) renferment naturellement des quantités notables et très variables de L-DOPA. Les associer à la lévodopa/carbidopa prescrite expose à un surdosage dopaminergique imprévisible (dyskinésies sévères, hypotension orthostatique, hallucinations). Ne jamais associer sans suivi neurologique.',
    'Apport exogène additif de L-DOPA (précurseur direct de la dopamine) majorant le traitement antiparkinsonien.',
    'Analyse du NIH DSLD confirmant une forte variabilité en L-DOPA dans les suppléments commerciaux (PMID 35939305).'
  ),
  (
    'velvet-bean',
    'MAO Inhibitors (Phenelzine, Tranylcypromine)',
    'contraindicated',
    'Because velvet bean (Mucuna pruriens) delivers active L-DOPA, combining it with non-selective monoamine oxidase inhibitors (phenelzine, tranylcypromine, isocarboxazid, or linezolid) can precipitate a life-threatening hypertensive crisis and severe catecholamine excess. Strictly contraindicated during MAOI therapy and for at least 14 days after stopping an irreversible MAOI.',
    'Inhibition of monoamine oxidase prevents breakdown of dopamine and norepinephrine formed from Mucuna-derived L-DOPA.',
    'well-documented',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/35939305/',
    'Established pharmacological contraindication of L-DOPA-containing Mucuna pruriens with non-selective MAOIs (PMID 35939305).',
    'Inhibiteurs de la MAO (Phénelzine, Tranylcypromine)',
    'Comme le pois mascate (Mucuna pruriens) fournit de la L-DOPA active, son association avec les inhibiteurs non sélectifs de la MAO (phénelzine, tranylcypromine, linézolide) peut déclencher une crise hypertensive potentiellement mortelle par excès de catécholamines. Strictement contre-indiqué (délai minimal de 14 jours).',
    'L''inhibition de la monoamine oxydase bloque la dégradation de la dopamine et de la noradrénaline issues de la L-DOPA.',
    'Contre-indication pharmacologique établie entre la L-DOPA de Mucuna pruriens et les IMAO non sélectifs (PMID 35939305).'
  ),
  (
    'velvet-bean',
    'Antipsychotics (Dopamine Antagonists)',
    'severe',
    'Antipsychotic medications (such as haloperidol, risperidone, olanzapine, or quetiapine) act by blocking central dopamine D2 receptors, directly opposing the L-DOPA supplied by Mucuna pruriens. Co-administration can destabilize psychiatric control, worsen psychosis or agitation, and blunt the effect of both agents.',
    'Direct pharmacodynamic antagonism between exogenous L-DOPA (dopamine precursor) and dopamine D2 receptor antagonists.',
    'well-documented',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/33194526/',
    'Established pharmacodynamic antagonism between L-DOPA-bearing Mucuna pruriens and antipsychotic dopamine blockers (PMID 33194526).',
    'Antipsychotiques (Antagonistes dopaminergiques)',
    'Les antipsychotiques (halopéridol, rispéridone, olanzapine, quétiapine) bloquent les récepteurs dopaminergiques D2 et s''opposent directement à la L-DOPA contenue dans Mucuna pruriens, risquant de déstabiliser les symptômes psychiatriques et d''annuler mutuellement les effets.',
    'Antagonisme pharmacodynamique direct entre la L-DOPA exogène et les antagonistes des récepteurs dopaminergiques D2.',
    'Antagonisme pharmacologique établi entre la L-DOPA de Mucuna pruriens et les antipsychotiques (PMID 33194526).'
  ),
  (
    'velvet-bean',
    'Antihypertensive Medications',
    'moderate',
    'L-DOPA in velvet bean (Mucuna pruriens) can induce peripheral vasodilation and orthostatic hypotension; combining Mucuna supplements with prescription antihypertensives may produce additive drops in blood pressure, dizziness, fainting, and falls. Monitor sitting and standing blood pressure carefully.',
    'Dopaminergic vasodilation and central sympathetic modulation from Mucuna-derived L-DOPA additive to antihypertensive drugs.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/40860042/',
    'Clinical Parkinson''s trials of Mucuna pruriens document classic L-DOPA-like cardiovascular and orthostatic effects (PMID 40860042).',
    'Antihypertenseurs',
    'La L-DOPA du pois mascate (Mucuna pruriens) peut induire une hypotension orthostatique ; son association aux antihypertenseurs prescrits expose à des chutes tensionnelles additives, étourdissements et malaises au lever. Surveiller la tension.',
    'Vasodilatation dopaminergique et hypotension orthostatique induite par la L-DOPA s''ajoutant aux antihypertenseurs.',
    'Effets orthostatiques de type L-DOPA rapportés dans les essais cliniques sur Mucuna pruriens (PMID 40860042).'
  ),
  (
    'velvet-bean',
    'Antidiabetic Medications (Insulin, Sulfonylureas)',
    'moderate',
    'Mucuna pruriens extracts demonstrate blood-glucose-lowering activity in preclinical studies; combining concentrated velvet bean supplements with insulin or oral hypoglycemic agents may increase the risk of additive hypoglycemia. Monitor blood glucose closely.',
    'Preclinical insulin-mimetic and hypoglycemic activity of Mucuna seed alkaloids and D-chiro-inositol fractions.',
    'limited-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/33194526/',
    'Supported by preclinical hypoglycemic reviews (PMID 33194526); human clinical interaction trials are limited.',
    'Antidiabétiques (Insuline, Sulfonylurées)',
    'Les extraits de Mucuna pruriens montrent une activité hypoglycémiante dans des études précliniques ; associés à l''insuline ou aux antidiabétiques oraux, ils peuvent exposer à une hypoglycémie additive. Surveiller étroitement la glycémie.',
    'Effets hypoglycémiants précliniques attribués aux fractions de graines de Mucuna.',
    'Revue pharmacologique de Mucuna pruriens (PMID 33194526) ; essais humains d''interaction limités.'
  ),
  (
    'velvet-bean',
    'General Anesthetics',
    'severe',
    'Because velvet bean (Mucuna pruriens) contains active L-DOPA with unpredictable commercial potency, taking it before surgery may interact with volatile or intravenous general anesthetics and perioperative vasopressors, triggering severe blood-pressure swings or cardiac arrhythmias. Disclose Mucuna use to your anesthesiologist well before surgery.',
    'Exogenous L-DOPA catecholamine loading sensitizes myocardium and vasculature to anesthetic agents and perioperative sympathomimetics.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/35939305/',
    'Perioperative L-DOPA/catecholamine hemodynamic risk compounded by variable L-DOPA content in commercial Mucuna supplements (PMID 35939305).',
    'Anesthésiques généraux',
    'En raison de sa teneur active et variable en L-DOPA, la prise de Mucuna pruriens avant une chirurgie peut interagir avec les anesthésiques généraux et les vasopresseurs périopératoires, provoquant des variations tensionnelles sévères ou des arythmies. Signaler toute prise à l''anesthésiste.',
    'Surcharge catécholaminergique par la L-DOPA sensibilisant le système cardiovasculaire aux agents anesthésiques.',
    'Risque hémodynamique périopératoire lié à la L-DOPA et à la variabilité des suppléments (PMID 35939305).'
  ),

  -- -------------------------------------------------------------------
  -- 10. chaga (2 non-colliding rows; 00117 already has anticoagulants & antidiabetics)
  -- -------------------------------------------------------------------
  (
    'chaga',
    'Immunosuppressants (Cyclosporine, Tacrolimus)',
    'moderate',
    'Chaga mushroom (Inonotus obliquus) contains immunomodulatory beta-glucans and polysaccharides that could theoretically oppose prescribed immunosuppressive regimens in organ-transplant or autoimmune patients — compounded by chaga''s high oxalate renal risk. Avoid chaga during calcineurin-inhibitor or immunosuppressant therapy.',
    'Immunostimulatory fungal polysaccharides may counteract pharmacologic immunosuppression while oxalates threaten transplant kidney function.',
    'limited-evidence',
    'MSKCC About Herbs',
    'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/chaga-mushroom',
    'MSKCC About Herbs highlights immunomodulatory activity alongside nephrotoxicity concerns in high-risk patients.',
    'Immunosuppresseurs (Ciclosporine, Tacrolimus)',
    'Le chaga (Inonotus obliquus) renferme des bêta-glucanes immunomodulateurs susceptibles de s''opposer aux traitements immunosuppresseurs, un risque aggravé par sa forte teneur en oxalates toxiques pour le rein. Éviter le chaga sous ciclosporine ou tacrolimus.',
    'Polysaccharides fongiques immunomodulateurs combinés au risque rénal des oxalates.',
    'Précaution immunologique et rénale documentée par MSKCC About Herbs.'
  ),
  (
    'chaga',
    'Nephrotoxic Medications (NSAIDs, Aminoglycosides)',
    'severe',
    'Chaga mushroom (Inonotus obliquus) contains extraordinarily high oxalate concentrations and has caused biopsy-proven acute and chronic oxalate nephropathy and end-stage kidney failure in human case reports. Combining concentrated chaga powder or extracts with nephrotoxic drugs (NSAIDs, aminoglycosides, calcineurin inhibitors, vancomycin) severely compounds acute kidney injury risk.',
    'Massive dietary oxalate load precipitates intratubular calcium-oxalate crystals, compounding drug-induced renal tubular injury or reduced renal perfusion.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/35451393/',
    'Multiple human case reports document severe chaga-induced oxalate nephropathy (PMID 35451393); avoid concentrated chaga with nephrotoxic medications or CKD.',
    'Médicaments néphrotoxiques (AINS, Aminosides)',
    'Le champignon chaga (Inonotus obliquus) présente une teneur exceptionnellement élevée en oxalates et a provoqué des néphropathies oxaliques graves et des insuffisances rénales documentées par biopsie. L''associer aux médicaments néphrotoxiques (AINS, aminosides, inhibiteurs de la calcineurine) majore fortement le risque d''atteinte rénale aiguë.',
    'Dépôt intratubulaire de cristaux d''oxalate de calcium aggravant la toxicité tubulaire ou la baisse de perfusion rénale induite par les médicaments.',
    'Cas cliniques humains documentés de néphropathie oxalique induite par le chaga (PMID 35451393).'
  ),

  -- -------------------------------------------------------------------
  -- 11. hibiscus-sabdariffa (Hibiscus / Roselle — 5 rows)
  -- -------------------------------------------------------------------
  (
    'hibiscus-sabdariffa',
    'Chloroquine',
    'moderate',
    'A human pharmacokinetic study showed that co-administering Hibiscus sabdariffa beverage (karkadeh/roselle) significantly reduces peak blood levels and bioavailability of oral chloroquine, risking antimalarial or rheumatologic treatment failure. Avoid hibiscus tea or extracts around chloroquine dosing.',
    'Reduced gastrointestinal absorption and altered pharmacokinetic disposition of chloroquine when taken with acidic hibiscus calyx extracts.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/8089046/',
    'Human volunteer pharmacokinetic study (Mahmoud et al., 1994, PMID 8089046) documented significant reduction in chloroquine bioavailability with Hibiscus sabdariffa.',
    'Chloroquine',
    'Une étude pharmacocinétique humaine a montré que la consommation de boisson d''Hibiscus sabdariffa (karkadé/bissap) réduit significativement la biodisponibilité et les pics sanguins de la chloroquine orale, au risque de diminuer son efficacité. Éviter l''hibiscus pendant un traitement par chloroquine.',
    'Réduction de l''absorption digestive et de la biodisponibilité de la chloroquine en présence d''extrait d''hibiscus.',
    'Étude pharmacocinétique chez des volontaires sains (Mahmoud et al., 1994, PMID 8089046).'
  ),
  (
    'hibiscus-sabdariffa',
    'Hydrochlorothiazide (HCTZ)',
    'moderate',
    'Preclinical pharmacokinetic studies show Hibiscus sabdariffa calyx extract alters hydrochlorothiazide absorption/elimination and adds diuretic and blood-pressure-lowering effects, potentially increasing dizziness, hypotension, or electrolyte shifts. Monitor blood pressure and electrolytes if consuming medicinal hibiscus regularly with thiazide diuretics.',
    'Additive natriuretic/diuretic and vasodilatory action combined with altered hydrochlorothiazide pharmacokinetic disposition.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/21480802/',
    'Experimental herb-drug interaction study (Ndu et al., 2011, PMID 21480802) documented pharmacokinetic and diuretic interaction between Hibiscus sabdariffa and HCTZ.',
    'Hydrochlorothiazide (HCTZ)',
    'Des études pharmacocinétiques montrent que l''extrait d''Hibiscus sabdariffa modifie la cinétique de l''hydrochlorothiazide et ajoute un effet diurétique et hypotenseur, exposant à des vertiges, une hypotension ou des variations électrolytiques. Surveiller la tension et l''ionogramme.',
    'Effet diurétique et vasodilatateur additif associé à une modification pharmacocinétique de l''hydrochlorothiazide.',
    'Interaction pharmacocinétique et diurétique documentée (Ndu et al., 2011, PMID 21480802).'
  ),
  (
    'hibiscus-sabdariffa',
    'Acetaminophen (Tylenol)',
    'mild',
    'A human volunteer pharmacokinetic trial found that drinking Hibiscus sabdariffa water extract (zobo/roselle) before acetaminophen slightly accelerated acetaminophen elimination kinetics without major clinical toxicity; separate medicinal hibiscus extracts from acetaminophen when predictable pain or fever control matters.',
    'Modest acceleration of acetaminophen clearance observed in human pharmacokinetic sampling.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/15151167/',
    'Controlled human volunteer study (Kolawole & Maduenyi, 2004, PMID 15151167) observed altered acetaminophen elimination kinetics after Hibiscus sabdariffa ingestion.',
    'Acétaminophène (Tylenol)',
    'Un essai pharmacocinétique chez des volontaires sains a observé que la boisson aqueuse d''Hibiscus sabdariffa accélère légèrement l''élimination de l''acétaminophène sans toxicité aiguë majeure ; espacer les prises si un contrôle prévisible de la douleur ou de la fièvre est recherché.',
    'Accélération modeste de l''élimination de l''acétaminophène observée chez l''humain.',
    'Essai pharmacocinétique chez des volontaires sains (Kolawole & Maduenyi, 2004, PMID 15151167).'
  ),
  (
    'hibiscus-sabdariffa',
    'Antihypertensive Medications',
    'moderate',
    'Systematic reviews and meta-analyses of randomized controlled trials confirm that Hibiscus sabdariffa tea and extracts lower systolic and diastolic blood pressure; combining concentrated hibiscus with ACE inhibitors, ARBs, CCBs, or beta-blockers can cause additive hypotension (preclinical data also note altered captopril/losartan kinetics). Monitor blood pressure.',
    'Anthocyanin-mediated ACE inhibition, vasodilation, and mild diuresis additive to prescription antihypertensives.',
    'well-documented',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/34927694/',
    'Meta-analysis of human RCTs (Ellis et al., Nutr Rev 2022, PMID 34927694) confirms consistent blood-pressure reduction with Hibiscus sabdariffa.',
    'Antihypertenseurs',
    'Les méta-analyses d''essais contrôlés randomisés confirment que l''infusion et les extraits d''Hibiscus sabdariffa abaissent la tension artérielle ; associés aux antihypertenseurs prescrits (IEC, ARA II, inhibiteurs calciques, bêtabloquants), ils peuvent entraîner une hypotension additive. Surveiller la tension.',
    'Inhibition de l''ECA par les anthocyanes, vasodilatation et légère diurèse s''ajoutant aux antihypertenseurs.',
    'Méta-analyse d''essais cliniques randomisés chez l''humain (Ellis et al., 2022, PMID 34927694).'
  ),
  (
    'hibiscus-sabdariffa',
    'Antidiabetic Medications (Insulin, Sulfonylureas)',
    'moderate',
    'Human trials and cardiometabolic meta-analyses suggest Hibiscus sabdariffa may modestly lower fasting blood glucose; combining concentrated hibiscus extracts with insulin or oral hypoglycemics could contribute to additive hypoglycemia. Monitor blood sugar if starting regular hibiscus supplements.',
    'Polyphenol inhibition of carbohydrate-digesting enzymes and modest insulin-sensitizing effects.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/34927694/',
    'Cardiometabolic meta-analysis (PMID 34927694) evaluates glycemic markers alongside blood pressure; monitor glucose with diabetes medications.',
    'Antidiabétiques (Insuline, Sulfonylurées)',
    'Des essais cliniques et méta-analyses cardiométaboliques suggèrent qu''Hibiscus sabdariffa peut abaisser modestement la glycémie à jeun ; associé à l''insuline ou aux antidiabétiques oraux, il justifie une surveillance glycémique pour éviter un cumul hypoglycémiant.',
    'Inhibition enzymatique glucidique et amélioration modeste de la sensibilité à l''insuline par les polyphénols.',
    'Méta-analyse cardiométabolique chez l''humain (PMID 34927694).'
  ),

  -- -------------------------------------------------------------------
  -- 12. meadowsweet (2 non-colliding rows; 00117 already has warfarin-and-anticoagulants & nsaids)
  -- -------------------------------------------------------------------
  (
    'meadowsweet',
    'Methotrexate',
    'severe',
    'Meadowsweet (Filipendula ulmaria) contains natural salicylate glycosides (salicin, methyl salicylate); salicylates compete with renal tubular secretion and plasma protein binding of methotrexate, raising the risk of serious methotrexate bone-marrow, hepatic, and mucosal toxicity. Avoid meadowsweet during methotrexate therapy.',
    'Salicylate-mediated inhibition of renal tubular methotrexate clearance and plasma protein displacement.',
    'moderate-evidence',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/filipendulae-ulmariae-herba',
    'Class-level salicylate interaction precaution grounded in EMA HMPC Filipendulae ulmariae monograph.',
    'Méthotrexate',
    'La reine-des-prés (Filipendula ulmaria) contient des dérivés salicylés naturels ; les salicylés réduisent l''élimination tubulaire rénale du méthotrexate et augmentent sa fraction libre, exposant à une toxicité hématologique, hépatique et muqueuse grave. Éviter la reine-des-prés sous méthotrexate.',
    'Inhibition par les salicylés de la sécrétion tubulaire rénale du méthotrexate et déplacement protéique.',
    'Précaution de classe salicylée appuyée sur la monographie EMA HMPC Filipendulae ulmariae.'
  ),
  (
    'meadowsweet',
    'Antiplatelet Medications (Clopidogrel)',
    'moderate',
    'Salicylate constituents in meadowsweet (Filipendula ulmaria) add antiplatelet and gastric-irritant effects when combined with antiplatelet therapies such as clopidogrel, prasugrel, or ticagrelor, increasing bruising and gastrointestinal bleeding risk. Avoid unsupervised co-administration.',
    'Additive antiplatelet activity and gastrointestinal mucosal irritation from plant salicylates.',
    'moderate-evidence',
    'EMA HMPC',
    'https://www.ema.europa.eu/en/medicines/herbal/filipendulae-ulmariae-herba',
    'EMA HMPC Filipendulae ulmariae monograph highlights salicylate-class precautions relevant to antiplatelet therapy.',
    'Antiplaquettaires (Clopidogrel)',
    'Les dérivés salicylés de la reine-des-prés (Filipendula ulmaria) ajoutent un effet antiplaquettaire et irritant gastrique lorsqu''ils sont combinés au clopidogrel, au prasugrel ou au ticagrélor, majorant le risque d''ecchymoses et de saignement digestif. Éviter l''automédication.',
    'Effet antiplaquettaire additif et irritation de la muqueuse gastrique liés aux salicylés végétaux.',
    'Précaution de classe salicylée issue de la monographie EMA HMPC Filipendulae ulmariae.'
  ),

  -- -------------------------------------------------------------------
  -- 13. irish-moss (Irish Moss / Sea Moss — Chondrus crispus — 4 rows)
  -- -------------------------------------------------------------------
  (
    'irish-moss',
    'Levothyroxine (Synthroid)',
    'moderate',
    'Irish moss / sea moss (Chondrus crispus) is a red marine alga with variable, often substantial iodine content; unpredictable iodine surges can destabilize thyroid hormone replacement (inducing either hypothyroidism via the Wolff-Chaikoff effect or hyperthyroidism), while carrageenan mucilage may also impede levothyroxine gut absorption. Avoid unstandardized sea moss supplements or monitor TSH closely and separate dosing by at least 4 hours.',
    'Excess or erratic dietary iodine alters thyroid homeostasis, while algal carrageenan polysaccharides can physically reduce levothyroxine absorption.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/33981614/',
    'Clinical reviews of seaweed iodine and thyroid dysfunction (PMID 33981614, PMID 38558700) warn that unstandardized marine algae destabilize thyroid management.',
    'Lévothyroxine (Synthroid)',
    'La mousse d''Irlande / sea moss (Chondrus crispus) est une algue rouge dont la teneur en iode est très variable ; un excès d''iode peut déstabiliser le traitement par lévothyroxine (hypo- ou hyperthyroïdie), tandis que ses carraghénanes peuvent freiner l''absorption du comprimé. Éviter les produits non standardisés ou surveiller la TSH et espacer d''au moins 4 heures.',
    'Apport iodé imprévisible perturbant l''homéostasie thyroïdienne et liaison digestive par les carraghénanes.',
    'Revues cliniques sur l''iode des algues marines et les dysthyroïdies (PMID 33981614, PMID 38558700).'
  ),
  (
    'irish-moss',
    'Antithyroid Medications (Methimazole, Propylthiouracil)',
    'moderate',
    'Variable high iodine intake from sea moss / Irish moss (Chondrus crispus) gels or capsules can interfere with antithyroid drugs (methimazole, propylthiouracil), complicating control of hyperthyroidism or Graves'' disease. Avoid marine-algae iodine supplements during antithyroid therapy unless cleared by an endocrinologist.',
    'Excess exogenous iodine supplies thyroid-hormone synthesis substrate and counteracts predictable antithyroid drug titration.',
    'moderate-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/38558700/',
    'Clinical reports of seaweed-induced thyroid dysfunction (PMID 38558700, PMID 33981614) underscore unpredictable iodine exposure in sea moss products.',
    'Antithyroïdiens de synthèse (Méthimazole, Propylthiouracile)',
    'Les apports élevés et variables en iode provenant des gels ou gélules de sea moss / mousse d''Irlande (Chondrus crispus) peuvent interférer avec les antithyroïdiens (méthimazole, propylthiouracile) et compliquer l''équilibre d''une hyperthyroïdie. Éviter sans avis d''un endocrinologue.',
    'L''apport iodé exogène imprévisible perturbe la synthèse hormonale et l''ajustement des antithyroïdiens.',
    'Cas cliniques de dysthyroïdies liées aux algues marines (PMID 38558700, PMID 33981614).'
  ),
  (
    'irish-moss',
    'Warfarin (Coumadin)',
    'mild',
    'Limited evidence notes that marine red algae such as Chondrus crispus contain sulfated polysaccharides (carrageenan) with in vitro anticoagulant properties and variable trace nutrient/vitamin K profiles across harvest batches; keep intake consistent or avoid concentrated sea moss supplements without INR monitoring.',
    'Theoretical mild anticoagulant activity of sulfated algal polysaccharides and batch-variable seaweed composition.',
    'limited-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/41730053/',
    'Limited clinical interaction data (PMID 41730053); prudent INR check advised if starting or stopping concentrated sea moss products.',
    'Warfarine (Coumadin)',
    'Des données limitées indiquent que Chondrus crispus contient des polysaccharides sulfatés (carraghénanes) à activité anticoagulante in vitro ainsi qu''une composition variable selon la récolte ; éviter les variations brusques ou vérifier l''INR sous warfarine.',
    'Activité anticoagulante préclinique théorique des polysaccharides sulfatés d''algues et variabilité des lots.',
    'Données cliniques d''interaction limitées (PMID 41730053) ; contrôle prudent de l''INR recommandé.'
  ),
  (
    'irish-moss',
    'Oral Medications (Absorption Spacing)',
    'mild',
    'Irish moss / sea moss (Chondrus crispus) gels are rich in viscous carrageenan hydrocolloids and mineral salts that may physically slow dissolution or bind co-ingested oral tablets (such as thyroid hormones, antibiotics, or iron). Separate sea moss gels or powders from oral medications by at least 2 hours.',
    'Physical gastrointestinal viscosity and potential mineral binding from carrageenan-rich marine algae.',
    'limited-evidence',
    'PubMed',
    'https://pubmed.ncbi.nlm.nih.gov/41730053/',
    'Mechanistic hydrocolloid/mineral spacing precaution (PMID 41730053); direct clinical pharmacokinetic trials are limited.',
    'Médicaments oraux (Espacement d''absorption)',
    'Les gels de mousse d''Irlande / sea moss (Chondrus crispus) sont riches en carraghénanes visqueux et minéraux marins susceptibles de freiner physiquement l''absorption de comprimés pris en même temps. Espacer la mousse d''Irlande des médicaments oraux d''au moins 2 heures.',
    'Barrière physique visqueuse des hydrocolloïdes carraghénanes et liaison minérale potentielle.',
    'Précaution mécaniste d''espacement (PMID 41730053) ; essais pharmacocinétiques directs limités.'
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
          OR pg_temp.drug_slug_00120(di.drug_name) = pg_temp.drug_slug_00120(s.drug_name)
        )
    )
  RETURNING herb_id
)
INSERT INTO pg_temp.touched_herbs_00120 (slug)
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
    'review_notes', 'Workstream 2 blockbuster herb drug-interaction expansion & display-name alignment (00120, 2026-12-09); awaiting personal human sign-off.'
  ),
  updated_at = now()
FROM pg_temp.touched_herbs_00120 t
WHERE h.slug = t.slug
  AND h.slug <> 'chamomile';

DO $$
DECLARE
  v_count int;
BEGIN
  IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
    INSERT INTO public.herb_bundle_dirty (slug, queued_at)
    SELECT slug, now()
    FROM pg_temp.touched_herbs_00120
    ON CONFLICT (slug) DO UPDATE SET queued_at = excluded.queued_at;
  END IF;

  IF to_regprocedure('public.refresh_herb_page_bundles(integer)') IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM pg_temp.touched_herbs_00120;
    IF v_count > 0 THEN
      PERFORM public.refresh_herb_page_bundles(GREATEST(v_count + 10, 40));
    END IF;
  END IF;
END $$;

COMMIT;
