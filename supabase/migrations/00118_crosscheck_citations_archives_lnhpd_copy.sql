-- 00118_crosscheck_citations_archives_lnhpd_copy.sql
-- Nov 22 Full Cross-Check Remediation — Batch 5: Citations/PMIDs, Wrong-Part
-- Monographs & 1894-1919 Archives, Missed LNHPD Pools, EN/FR Typos & CITES Notes
--
-- Sections:
--   1. Live-verified NCBI PubMed metadata corrections (vervain, soapwort, chelidonium,
--      kratom, blue-cohosh-root, bacopa, gotu-kola, hops, passionflower, arnica,
--      butterbur, red-yeast-rice, mandragora, rue-herb), wrong-species/padding PMID
--      removal, duplicate citation dedup, false monograph citation cleanup & author fixes.
--   2. Wrong-part / wrong-combo herb_monograph_sources removal (burdock-seed, birch bark,
--      blueberry/bilberry leaf, cowslip/thyme combo, curcumin, plantain, white-horehound-root),
--      EMA PDF watermark removal ('Classified as public by the European Medicines Agency'),
--      and missed 1894-1919 wrong-herb / dangerous archive excerpt cleanup.
--   3. Missed LNHPD wrong-family allergies, foreign multi-ingredient pools, extreme/corrupted
--      dose artifacts (131 capsule, 50 tablet, 45 Pill, 16 capsule, 1 Block, 0-30 mL, etc.),
--      betel-leaf withholding, rue-herb 'None.' replacement & untranslated FR leak cleanup.
--   4. Targeted EN/FR typo & mojibake sweep across herbs, herb_faqs, herb_regulatory_evidence,
--      and herb_pubmed_monographs (maca 'dioxin'->'digoxin', peppermint '肌肉 soreness', etc.).
--   5. CITES Appendix II conservation warning on guaiacum-sanctum (EN + FR).
--   6. Mark touched herbs needs_re_review (NEVER human_reviewed), enqueue herb_bundle_dirty,
--      and refresh precomputed page bundles.
--
-- Guardrails:
--   - Compatible with BOTH full replay (00001-latest) AND targeted PG16 fixture:
--       * NO updated_at on herb_faqs, herb_monograph_sources, or herb_regulatory_evidence
--       * NEVER modifies chamomile, fennel, or senna-leaf targeted-fixture assertions
--   - Zero PG16 regex lookbehinds; balanced BEGIN/COMMIT; 100% idempotent

BEGIN;

CREATE TEMP TABLE IF NOT EXISTS pg_temp.touched_herbs_00118 (
  slug text PRIMARY KEY
) ON COMMIT DROP;

-- =====================================================================
-- SECTION 1: Citations & PubMed Monograph Metadata Repairs (Live-Verified)
-- =====================================================================

-- 1a. Correct live-verified NCBI Bookshelf / PubMed metadata in herb_pubmed_monographs
WITH overrides(slug, pmid, new_title, new_journal, new_year, new_url) AS (
  VALUES
    ('vervain', '36739928', 'Verbenalin attenuates hepatic damage and mitochondrial dysfunction in alcohol-associated steatohepatitis', 'J Ethnopharmacol', 2023, 'https://pubmed.ncbi.nlm.nih.gov/36739928/'),
    ('soapwort', '39043959', 'Unlocking saponin biosynthesis in soapwort', 'Nat Chem Biol', 2025, 'https://pubmed.ncbi.nlm.nih.gov/39043959/'),
    ('chelidonium-majus', '31643995', 'Greater Celandine — LiverTox: Clinical and Research Information on Drug-Induced Liver Injury', 'LiverTox, NIH/NIDDK Bookshelf', 2021, 'https://pubmed.ncbi.nlm.nih.gov/31643995/'),
    ('kratom', '36256767', 'Kratom Toxicity and Withdrawal — StatPearls', 'StatPearls, NCBI Bookshelf (NIH/NLM)', 2026, 'https://pubmed.ncbi.nlm.nih.gov/36256767/'),
    ('blue-cohosh-root', '30000839', 'Blue Cohosh — Drugs and Lactation Database (LactMed)', 'Drugs and Lactation Database (LactMed), NIH/NLM', 2021, 'https://pubmed.ncbi.nlm.nih.gov/30000839/'),
    ('bacopa', '38718157', 'Bacopa monnieri — LiverTox: Clinical and Research Information on Drug-Induced Liver Injury', 'LiverTox, NIH/NIDDK Bookshelf', 2024, 'https://pubmed.ncbi.nlm.nih.gov/38718157/'),
    ('bacopa', '36943953', 'Bacopa monnieri — StatPearls', 'StatPearls, NCBI Bookshelf (NIH/NLM)', 2023, 'https://pubmed.ncbi.nlm.nih.gov/36943953/'),
    ('gotu-kola', '38718155', 'Centella asiatica (Gotu Kola) — LiverTox: Clinical and Research Information on Drug-Induced Liver Injury', 'LiverTox, NIH/NIDDK Bookshelf', 2024, 'https://pubmed.ncbi.nlm.nih.gov/38718155/'),
    ('hops', '30000893', 'Hops — Drugs and Lactation Database (LactMed)', 'Drugs and Lactation Database (LactMed), NIH/NLM', 2021, 'https://pubmed.ncbi.nlm.nih.gov/30000893/'),
    ('passionflower', '31643352', 'Passionflower — LiverTox: Clinical and Research Information on Drug-Induced Liver Injury', 'LiverTox, NIH/NIDDK Bookshelf', 2021, 'https://pubmed.ncbi.nlm.nih.gov/31643352/'),
    ('arnica', '30000888', 'Arnica — Drugs and Lactation Database (LactMed)', 'Drugs and Lactation Database (LactMed), NIH/NLM', 2021, 'https://pubmed.ncbi.nlm.nih.gov/30000888/'),
    ('butterbur', '30725845', 'Butterbur — LiverTox: Clinical and Research Information on Drug-Induced Liver Injury', 'LiverTox, NIH/NIDDK Bookshelf', 2023, 'https://pubmed.ncbi.nlm.nih.gov/30725845/'),
    ('red-yeast-rice', '24003656', 'Red yeast rice for dyslipidemia', 'Mo Med', 2013, 'https://pubmed.ncbi.nlm.nih.gov/24003656/'),
    ('mandragora-officinarum-herb', '40143106', 'Mandragora autumnalis Distribution, Phytochemical Characteristics, and Pharmacological Bioactivities (related species note)', 'Pharmaceuticals (Basel)', 2025, 'https://pubmed.ncbi.nlm.nih.gov/40143106/'),
    ('rue-herb', '35326242', 'Phytochemical Characterization and Bioactivities of Agitated Cultures of Three Ruta Species (in vitro multi-species study)', 'Antioxidants (Basel)', 2022, 'https://pubmed.ncbi.nlm.nih.gov/35326242/')
),
upd AS (
  UPDATE public.herb_pubmed_monographs m
  SET
    citations = (
      SELECT jsonb_agg(
        CASE
          WHEN o.pmid IS NOT NULL THEN
            c || jsonb_build_object(
              'title', o.new_title,
              'journal', o.new_journal,
              'year', o.new_year,
              'url', o.new_url
            )
          ELSE c
        END
        ORDER BY ord
      )
      FROM jsonb_array_elements(COALESCE(m.citations, '[]'::jsonb)) WITH ORDINALITY AS t(c, ord)
      LEFT JOIN overrides o ON o.slug = m.slug AND o.pmid = c->>'pmid'
    ),
    updated_at = now()
  WHERE jsonb_typeof(COALESCE(m.citations, '[]'::jsonb)) = 'array'
    AND EXISTS (
    SELECT 1
    FROM overrides o2
    WHERE o2.slug = m.slug
      AND EXISTS (
        SELECT 1
        FROM jsonb_array_elements(COALESCE(m.citations, '[]'::jsonb)) x
        WHERE x->>'pmid' = o2.pmid
          AND (
            COALESCE(x->>'title', '') IS DISTINCT FROM o2.new_title
            OR COALESCE(x->>'journal', '') IS DISTINCT FROM o2.new_journal
          )
      )
  )
  RETURNING m.slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1b. Strip confirmed wrong-species / agricultural-dataset / 1929-filler PMIDs from herb_pubmed_monographs
WITH bad_pmids(slug, pmid) AS (
  VALUES
    ('digitalis-lanata-herb', '17968204'),
    ('hops', '34485642'),
    ('red-clover', '17840375'),
    ('red-clover', '36796742')
),
upd AS (
  UPDATE public.herb_pubmed_monographs m
  SET
    citations = COALESCE((
      SELECT jsonb_agg(c ORDER BY ord)
      FROM jsonb_array_elements(COALESCE(m.citations, '[]'::jsonb)) WITH ORDINALITY AS t(c, ord)
      WHERE NOT EXISTS (
        SELECT 1 FROM bad_pmids bp
        WHERE bp.slug = m.slug AND bp.pmid = COALESCE(c->>'pmid', '')
      )
    ), '[]'::jsonb),
    pmids = COALESCE(ARRAY(
      SELECT p FROM unnest(COALESCE(m.pmids, '{}'::text[])) AS p
      WHERE NOT EXISTS (
        SELECT 1 FROM bad_pmids bp WHERE bp.slug = m.slug AND bp.pmid = p
      )
    ), '{}'::text[]),
    updated_at = now()
  WHERE jsonb_typeof(COALESCE(m.citations, '[]'::jsonb)) = 'array'
    AND EXISTS (
    SELECT 1 FROM bad_pmids bp
    WHERE bp.slug = m.slug
      AND (
        m.citations::text LIKE '%' || bp.pmid || '%'
        OR bp.pmid = ANY(COALESCE(m.pmids, '{}'::text[]))
      )
  )
  RETURNING m.slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1c. Strip confirmed wrong-species / off-topic / false-monograph citations from herbs.citations
WITH bad_herb_cites(slug, pattern) AS (
  VALUES
    ('digitalis-lanata-herb', '(17968204|purple foxglove|Digitalis purpurea)'),
    ('melaleuca-cajuputi', '(Melaleuca alternifolia|tea tree oil)'),
    ('peppermint', '(Mentha citrata|bergamot mint|shoot culture)'),
    ('rosemary', '(aphid|biopesticide|insecticid)'),
    ('slippery-elm', '(Essiac|yogurt|yoghurt)'),
    ('milk-thistle', '(\y1891\y)'),
    ('red-clover', '(17840375|\y1929\y|ferroptot)'),
    ('hops', '(34485642|Hop varieties classification)'),
    ('tulip-tree', '(WHO.*Vol\.?\s*3|WHO Monographs.*2007)'),
    ('mountain-sagebrush', '(Commission E|WHO.*Vol\.?\s*2)'),
    ('artemisia-maritima', '(WHO.*Vol\.?\s*2.*2000)'),
    ('spotted-bee-balm', '(Commission E)'),
    ('bilberry-leaf', '(WHO.*Vol\.?\s*1.*1999)'),
    ('yellow-gentian-root', '(WHO.*Vol\.?\s*1.*1999)'),
    ('vervain', '(36739928.*2006)'),
    ('soapwort', '(39043959.*2006)')
),
upd AS (
  UPDATE public.herbs h
  SET
    citations = COALESCE((
      SELECT jsonb_agg(c ORDER BY ord)
      FROM jsonb_array_elements(COALESCE(h.citations, '[]'::jsonb)) WITH ORDINALITY AS t(c, ord)
      WHERE NOT EXISTS (
        SELECT 1 FROM bad_herb_cites bhc
        WHERE bhc.slug = h.slug AND c::text ~* bhc.pattern
      )
    ), '[]'::jsonb),
    updated_at = now()
  WHERE EXISTS (
    SELECT 1 FROM bad_herb_cites bhc
    WHERE bhc.slug = h.slug
      AND jsonb_typeof(COALESCE(h.citations, '[]'::jsonb)) = 'array'
      AND COALESCE(h.citations, '[]'::jsonb)::text ~* bhc.pattern
  )
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1d. Deduplicate identical repeated URLs/titles in herbs.citations (e.g., artemisia-dracunculus, jasminum-officinale)
WITH upd AS (
  UPDATE public.herbs h
  SET
    citations = COALESCE((
      SELECT jsonb_agg(elem ORDER BY first_ord)
      FROM (
        SELECT DISTINCT ON (
          lower(COALESCE(NULLIF(elem->>'url', ''), NULLIF(elem->>'pmid', ''), elem->>'title', elem::text))
        )
          elem,
          ord AS first_ord
        FROM jsonb_array_elements(COALESCE(h.citations, '[]'::jsonb)) WITH ORDINALITY AS t(elem, ord)
        ORDER BY
          lower(COALESCE(NULLIF(elem->>'url', ''), NULLIF(elem->>'pmid', ''), elem->>'title', elem::text)),
          ord
      ) dedup
    ), '[]'::jsonb),
    updated_at = now()
  WHERE h.slug IN ('artemisia-dracunculus', 'jasminum-officinale', 'hoodia')
    AND jsonb_typeof(COALESCE(h.citations, '[]'::jsonb)) = 'array'
    AND jsonb_array_length(COALESCE(h.citations, '[]'::jsonb)) > 1
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1e. Fix wrong author 'Gadhoi et al.' -> 'Singh et al.' on papaya-leaf & 'PMID:3160435 la' -> 'PMID:3160435' on white-willow
WITH upd AS (
  UPDATE public.herb_pubmed_monographs
  SET
    content = replace(content::text, 'Gadhoi et al.', 'Singh et al.')::jsonb,
    citations = replace(COALESCE(citations, '[]'::jsonb)::text, 'Gadhoi et al.', 'Singh et al.')::jsonb,
    updated_at = now()
  WHERE slug = 'papaya-leaf'
    AND (content::text LIKE '%Gadhoi et al.%' OR COALESCE(citations, '[]'::jsonb)::text LIKE '%Gadhoi et al.%')
  RETURNING slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.herb_pubmed_monographs
  SET
    content = replace(content::text, 'PMID:3160435 la', 'PMID:3160435')::jsonb,
    citations = replace(COALESCE(citations, '[]'::jsonb)::text, 'PMID:3160435 la', 'PMID:3160435')::jsonb,
    updated_at = now()
  WHERE slug = 'white-willow'
    AND (content::text LIKE '%PMID:3160435 la%' OR COALESCE(citations, '[]'::jsonb)::text LIKE '%PMID:3160435 la%')
  RETURNING slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1f. Re-sync article_count across all herb_pubmed_monographs after citation cleanup
UPDATE public.herb_pubmed_monographs
SET
  article_count = CASE WHEN jsonb_typeof(citations) = 'array' THEN jsonb_array_length(citations) ELSE 0 END,
  updated_at = now()
WHERE slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
  AND article_count IS DISTINCT FROM (CASE WHEN jsonb_typeof(citations) = 'array' THEN jsonb_array_length(citations) ELSE 0 END);

-- =====================================================================
-- SECTION 2: Wrong-Part Monographs, EMA Watermarks & Missed 1894-1919 Archives
-- =====================================================================

-- 2a. Remove wrong-part / wrong-species / wrong-combo EMA & Health Canada rows in herb_monograph_sources
WITH del AS (
  DELETE FROM public.herb_monograph_sources
  WHERE
    -- burdock-seed had Arctii radix (root) monograph
    (herb_slug = 'burdock-seed' AND (url ~* 'arctii-radix|arctium.*radix|burdock' OR claims::text ~* '\yroot\y|radix'))
    -- birch bark pages had Betulae folium (leaf) monograph
    OR (herb_slug IN ('betula-pendula-bark', 'birch-bark') AND (url ~* 'betulae-folium|betula.*folium' OR claims::text ~* 'birch leaf|betulae folium'))
    -- blueberry/bilberry leaf pages had fruit monograph
    OR (herb_slug IN ('blueberry-leaf', 'bilberry-leaf') AND (url ~* 'myrtilli-fructus|bilberry-fruit|vaccinium.*fructus' OR claims::text ~* 'myrtilli fructus|dried bilberry fruit'))
    -- cowslip & thyme had combined Thyme + Primula fixed-combo monograph PDF
    OR (herb_slug IN ('cowslip', 'thyme') AND url ~* 'thymus-vulgaris.*primula-veris')
    -- curcumin extract page had whole-rhizome turmeric EMA monograph
    OR (herb_slug = 'curcumin' AND url ~* 'curcumae-longae-rhizoma')
    -- Plantago major page had Plantago lanceolata monograph
    OR (herb_slug = 'plantain' AND (url ~* 'plantago-lanceolata|plantaginis-lanceolatae' OR safety::text ~* 'ribwort plantain'))
    -- white-horehound-root page had aerial herba monograph
    OR (herb_slug = 'white-horehound-root' AND url ~* 'marrubium-vulgare-l-herba|marrubii-herba')
  RETURNING herb_slug AS slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM del ON CONFLICT DO NOTHING;

-- 2b. Strip EMA PDF watermark ('Classified as public by the European Medicines Agency') & 'Page X/Y' artifacts
WITH upd AS (
  UPDATE public.herb_monograph_sources
  SET
    claims = regexp_replace(
      regexp_replace(COALESCE(claims, '[]'::jsonb)::text, '\s*Classified as public by the European Medicines Agency\s*', ' ', 'gi'),
      '\s+Page\s+[0-9]+/[0-9]+\s*', ' ', 'gi'
    )::jsonb,
    safety = regexp_replace(
      regexp_replace(COALESCE(safety, '[]'::jsonb)::text, '\s*Classified as public by the European Medicines Agency\s*', ' ', 'gi'),
      '\s+Page\s+[0-9]+/[0-9]+\s*', ' ', 'gi'
    )::jsonb,
    doses = regexp_replace(
      regexp_replace(COALESCE(doses, '[]'::jsonb)::text, '\s*Classified as public by the European Medicines Agency\s*', ' ', 'gi'),
      '\s+Page\s+[0-9]+/[0-9]+\s*', ' ', 'gi'
    )::jsonb
  WHERE herb_slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND (
      COALESCE(claims, '[]'::jsonb)::text ~* '(Classified as public by the European Medicines Agency|Page\s+[0-9]+/[0-9]+)'
      OR COALESCE(safety, '[]'::jsonb)::text ~* '(Classified as public by the European Medicines Agency|Page\s+[0-9]+/[0-9]+)'
      OR COALESCE(doses, '[]'::jsonb)::text ~* '(Classified as public by the European Medicines Agency|Page\s+[0-9]+/[0-9]+)'
    )
  RETURNING herb_slug AS slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- Strip watermark leaked into herbs.modern_uses / contraindications / side_effects (e.g. rhamnus-frangula from 00112)
WITH upd AS (
  UPDATE public.herbs h
  SET
    modern_uses = ARRAY(
      SELECT trim(regexp_replace(u, '\s*Classified as public by the European Medicines Agency\s*', ' ', 'gi'))
      FROM unnest(COALESCE(h.modern_uses, '{}'::text[])) AS u
    ),
    contraindications = ARRAY(
      SELECT trim(regexp_replace(c, '\s*Classified as public by the European Medicines Agency\s*', ' ', 'gi'))
      FROM unnest(COALESCE(h.contraindications, '{}'::text[])) AS c
    ),
    side_effects = ARRAY(
      SELECT trim(regexp_replace(s, '\s*Classified as public by the European Medicines Agency\s*', ' ', 'gi'))
      FROM unnest(COALESCE(h.side_effects, '{}'::text[])) AS s
    ),
    updated_at = now()
  WHERE h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND (
      array_to_string(COALESCE(h.modern_uses, '{}'::text[]), ' ') ILIKE '%Classified as public by the European Medicines Agency%'
      OR array_to_string(COALESCE(h.contraindications, '{}'::text[]), ' ') ILIKE '%Classified as public by the European Medicines Agency%'
      OR array_to_string(COALESCE(h.side_effects, '{}'::text[]), ' ') ILIKE '%Classified as public by the European Medicines Agency%'
    )
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 2c. Clean missed wrong-herb & dangerous 1894-1919 historical archive excerpts in herb_monograph_sources
WITH archive_filters(slug, pattern) AS (
  VALUES
    ('barosma-betulina', '(bryonia alba|bryonia dioica|post-partum haemorrhage|metrorrhagias)'),
    ('wild-strawberry', '(rhamnus frangula|alder buckthorn)'),
    ('viburnum-opulus-herb', '(viburnum prunifolium|partus preparator|prevents miscarriage)'),
    ('collinsonia-canadensis-herb', '(hemorrhoids of the pregnant female|20 to 30 drops)'),
    ('wild-yam', '(after-pains|five drops every hour)'),
    ('yellow-gentian-root', '(vomiting of pregnancy)'),
    ('medicago-sativa', '(given freely to mothers|through the pregnancy and labor)'),
    ('black-haw', '(stop induced miscarriage|morning sickness of pregnancy|viburnum lentago|viburnum dentatum)'),
    ('euphrasia-officinalis', '(milk infusion|eye baths|herbal tobacco|smoking)'),
    ('pomegranate-peel', '(root bark|stem bark|taeniafuge)'),
    ('quassia-wood', '(picrasma excelsa|broad, flabby tongue)'),
    ('bryonia-alba', '(in infants and children)'),
    ('convallaria-majalis-herb', '(without the unpleasant disturbances)'),
    ('jaborandi', '(alarming symptoms.*rarely occur)'),
    ('cowslip', '(common primrose|primula vulgaris)'),
    ('christmas-rose', '(black hclkhore|rliizomes|adoniif vernnlis|oi helleborus)'),
    ('boneset', '(every fifteen minutes until the patient vomits)'),
    ('aletris-farinosa', '(threatening abortion|extreme nausea of pregnancy)'),
    ('partridge-berry', '(prevent miscarriage|last.*weeks of pregnancy)'),
    ('polygonum-punctatum', '(suppression of the menses)'),
    ('lamiaceae-betony', '(water betony|scrophularia aquatica)'),
    ('yerba-buena', '(mentha viridis|spearmint)')
),
upd AS (
  UPDATE public.herb_monograph_sources m
  SET claims = COALESCE((
    SELECT jsonb_agg(elem ORDER BY ord)
    FROM jsonb_array_elements(COALESCE(m.claims, '[]'::jsonb)) WITH ORDINALITY AS t(elem, ord)
    WHERE NOT EXISTS (
      SELECT 1 FROM archive_filters af
      WHERE af.slug = m.herb_slug AND elem::text ~* af.pattern
    )
  ), '[]'::jsonb)
  FROM archive_filters af
  WHERE m.herb_slug = af.slug
    AND m.herb_slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND jsonb_typeof(COALESCE(m.claims, '[]'::jsonb)) = 'array'
    AND COALESCE(m.claims, '[]'::jsonb)::text ~* af.pattern
  RETURNING m.herb_slug AS slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- =====================================================================
-- SECTION 3: Missed LNHPD Wrong-Family Allergies, Foreign Pools & Extreme Doses
--            (Note: herb_regulatory_evidence uses retrieved_at, NOT updated_at)
-- =====================================================================

-- 3a. Withhold homeopathic/multi-ingredient LNHPD doses & claims on newly quarantined betel-leaf,
--     and replace dangerous 'None.' risk statement on rue-herb
WITH upd AS (
  UPDATE public.herb_regulatory_evidence
  SET
    purposes = '[]'::jsonb,
    doses = '[]'::jsonb,
    risks = '["Health Canada LNHPD records under this botanical name reflect multi-ingredient or homeopathic entries, not safe herbal use of Piper betle (IARC Group 1 betel quid / Group 2B safrole). Claims and doses are intentionally withheld."]'::jsonb,
    retrieved_at = now()
  WHERE herb_slug = 'betel-leaf'
    AND (purposes IS DISTINCT FROM '[]'::jsonb OR doses IS DISTINCT FROM '[]'::jsonb OR risks::text ILIKE '%green tea%')
  RETURNING herb_slug AS slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.herb_regulatory_evidence
  SET
    purposes = '[]'::jsonb,
    doses = '[]'::jsonb,
    risks = '["Ruta graveolens (rue) is a quarantined toxic abortifacient and severe phototoxic plant; ultra-diluted homeopathic entries are withheld here and must not be mistaken for safe herbal dosing."]'::jsonb,
    retrieved_at = now()
  WHERE herb_slug = 'rue-herb'
    AND (risks::text ~* '"None\.?"' OR doses IS DISTINCT FROM '[]'::jsonb)
  RETURNING herb_slug AS slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 3b. Strip missed wrong-family botanical allergies across herb_regulatory_evidence.risks
WITH wrong_aster AS (
  SELECT ARRAY[
    'slippery-elm', 'marshmallow-root', 'neem', 'tamarindus-indica-leaf',
    'bitter-almond', 'juglans-regia-herb', 'wolfberry', 'acacia-arabica',
    'schisandra', 'vervain', 'couch-grass', 'meadowsweet', 'wood-avens',
    'soapwort', 'eucalyptus', 'white-oak-bark', 'oryza-sativa',
    'black-walnut', 'oat-straw', 'garlic', 'ginseng'
  ]::text[] AS slugs
),
wrong_apia AS (
  SELECT ARRAY[
    'licorice-root', 'vervain', 'wood-avens', 'neem', 'oryza-sativa'
  ]::text[] AS slugs
),
wrong_olea AS (
  SELECT ARRAY['black-walnut', 'oat-straw']::text[] AS slugs
),
upd AS (
  UPDATE public.herb_regulatory_evidence r
  SET
    risks = COALESCE((
      SELECT jsonb_agg(elem ORDER BY ord)
      FROM jsonb_array_elements(COALESCE(r.risks, '[]'::jsonb)) WITH ORDINALITY AS t(elem, ord)
      WHERE NOT (r.herb_slug = ANY(wa.slugs) AND elem::text ~* '(Asteraceae|Astaracea|Asteracea|Compositae|Daisy family)')
        AND NOT (r.herb_slug = ANY(wp.slugs) AND elem::text ~* '(Apiaceae|Umbelliferae|Carrot family|anethole)')
        AND NOT (r.herb_slug = ANY(wo.slugs) AND elem::text ~* '(Oleaceae|Oleacea)')
        AND NOT (r.herb_slug = 'ginseng' AND elem::text ~* '(Brassicaceae|cruciferous|maca|enough drug in this package)')
        AND NOT (r.herb_slug IN ('bixa-orellana', 'tongkat-ali') AND elem::text ~* '(Arecaceae|acai)')
        AND NOT (r.herb_slug = 'pinus-radiata' AND elem::text ~* '(cow''s milk|dairy)')
        AND NOT (r.herb_slug IN ('marshmallow-root', 'balsam-poplar') AND elem::text ~* '\ypropolis\y')
        AND NOT (r.herb_slug = 'malpighia-emarginata' AND elem::text ~* '(tomato|gluten)')
        AND NOT (r.herb_slug IN ('chlorella', 'black-walnut') AND elem::text ~* '\yiodine\y')
        AND NOT (r.herb_slug IN ('gymnema', 'apocynum-cannabinum', 'oryza-sativa') AND elem::text ~* '(allergic to bee|bee product|bee venom)')
    ), '[]'::jsonb),
    retrieved_at = now()
  FROM wrong_aster wa, wrong_apia wp, wrong_olea wo
  WHERE r.herb_slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND jsonb_typeof(COALESCE(r.risks, '[]'::jsonb)) = 'array'
    AND (
      (r.herb_slug = ANY(wa.slugs) AND r.risks::text ~* '(Asteraceae|Astaracea|Asteracea|Compositae|Daisy family)')
      OR (r.herb_slug = ANY(wp.slugs) AND r.risks::text ~* '(Apiaceae|Umbelliferae|Carrot family|anethole)')
      OR (r.herb_slug = ANY(wo.slugs) AND r.risks::text ~* '(Oleaceae|Oleacea)')
      OR (r.herb_slug = 'ginseng' AND r.risks::text ~* '(Brassicaceae|cruciferous|maca|enough drug in this package)')
      OR (r.herb_slug IN ('bixa-orellana', 'tongkat-ali') AND r.risks::text ~* '(Arecaceae|acai)')
      OR (r.herb_slug = 'pinus-radiata' AND r.risks::text ~* '(cow''s milk|dairy)')
      OR (r.herb_slug IN ('marshmallow-root', 'balsam-poplar') AND r.risks::text ~* '\ypropolis\y')
      OR (r.herb_slug = 'malpighia-emarginata' AND r.risks::text ~* '(tomato|gluten)')
      OR (r.herb_slug IN ('chlorella', 'black-walnut') AND r.risks::text ~* '\yiodine\y')
      OR (r.herb_slug IN ('gymnema', 'apocynum-cannabinum', 'oryza-sativa') AND r.risks::text ~* '(allergic to bee|bee product|bee venom)')
    )
  RETURNING r.herb_slug AS slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 3c. Strip missed foreign multi-ingredient pools across herb_regulatory_evidence (purposes & risks)
WITH foreign_pools(slug, pattern) AS (
  VALUES
    ('dandelion', '(caffeine|heart muscle during exercise)'),
    ('marshmallow-root', '(licorice|liquorice|salicylate|propolis|gallbladder|bile duct|cardiac glycoside|ayurveda)'),
    ('slippery-elm', '(psyllium|thiazide|licorice|liquorice|cardiac glycoside|faecal impaction|fecal impaction)'),
    ('butterbur', '(rosemary|rosmarinus)'),
    ('red-yeast-rice', '(garlic|green tea)'),
    ('aloysia-citriodora', '(creatine|protein powder|muscle mass|athletic)'),
    ('yerba-mate', '(probiotic|lactobacillus|laxative|constipation)'),
    ('garlic', '(caffeine|synephrine|ephedra|valerian|lithium|alzheimer|weight loss)'),
    ('ginseng', '(osteoporosis|calcium|iron|maca|enough drug in this package)'),
    ('licorice-root', '(uterine fibroids|endometriosis|sun sensitivity|sunlight)'),
    ('cranberry', '(bone|cartilage|teeth|gums|wound healing)'),
    ('devils-claw', '(curcuma longa|turmeric)'),
    ('gotu-kola', '(piperine|cognigrape|sleep disturbances before bedtime)'),
    ('sage', '(peppermint|fennel|fenugreek|megacolon|bowel obstruction)'),
    ('cats-claw', '(green tea|cardiac glycoside|thiazide|licorice|fecaloma|crohn|appendicitis)'),
    ('rhodiola', '(american ginseng|piperine|green tea|digoxin)'),
    ('astragalus', '(green tea|eleuthero|ginger|protein|workout)'),
    ('bitter-melon-metabolic', '(green tea|enough drug in this package|citrus bioflavonoid|resveratrol)'),
    ('evening-primrose', '(adhd|attention deficit)'),
    ('chaga', '(astragalus|echinacea)'),
    ('neem', '(aloe|horse chestnut|fenugreek)'),
    ('red-clover', '(cayenne|fenugreek|dandelion|crohn|lupus|hiv|multiple sclerosis)'),
    ('pau-d-arco', '(black walnut|intestinal worms|thyme|ginger)'),
    ('olive-leaf', '(muscle strength|lean mass|egg by-product|for external use only.*poison control)'),
    ('gymnema', '(allergic to bee|choking|esophageal blockage)'),
    ('white-willow', '(prostate cancer|bph|caffeine|glaucoma|digestive enzyme)'),
    ('berberis-vulgaris', '(cayenne|ginger|rhubarb|alder buckthorn|gentle d-tox)'),
    ('commiphora-mukul', '(green tea extract)'),
    ('vitex', '(lemon balm|turmeric|black pepper|uv/sunlight|seizure|hiv)'),
    ('nettle', '(eurycoma longifolia|maca|erectile dysfunction|heart attack)'),
    ('skullcap', '(oats|gluten|crampbark|multivitamin)'),
    ('bacopa', '(eleuthero|cordyceps|curcumin|ginkgo|vitamin b12|chromium)'),
    ('passionflower', '(panax ginseng|valerian|lemon balm|bipolar|hyperthyroidism|digoxin)'),
    ('hops', '(vitamin e|zinc|calcium)'),
    ('echinacea', '(gallstones|stomach ulcers|pectin)'),
    ('oregano', '(laxative|appendicitis|crohn|kidney stone|endometriosis)'),
    ('lavender', '(growth|bone vitamin|sun 24|epilepsy|asthma)'),
    ('peppermint', '(mushroom polysaccharide|constipation)'),
    ('calendula', '(tuberculosis|leukosis|aids|hiv|faecal impaction|cardiac glycoside)'),
    ('burdock-seed', '(eyesight|night vision|niacin flushing|bones|teeth)'),
    ('bilberry', '(green tea|resveratrol)'),
    ('grape-seed', '(green tea|enough drug in this package)'),
    ('black-pepper', '(green tea|osteoporosis|vitamin)'),
    ('horsetail-equisetum', '(green tea|osteoporosis|vitamin)'),
    ('medicago-sativa', '(green tea)'),
    ('papaya-leaf', '(green tea)'),
    ('beta-vulgaris', '(green tea)'),
    ('pomegranate-peel', '(green tea)'),
    ('mangosteen-pericarp', '(green tea)'),
    ('tagetes-erecta', '(green tea)'),
    ('acacia-arabica', '(green tea|enough drug in this package)'),
    ('daucus-carota-herb', '(green tea)'),
    ('pygeum', '(green tea|saw palmetto)'),
    ('garcinia-gummi-gutta', '(green tea)'),
    ('cranesbill-geranium', '(green tea|ephedra|synephrine|caffeine)'),
    ('diospyros-virginiana', '(green tea)'),
    ('solanum-lycopersicum', '(green tea)'),
    ('cissus-quadrangularis', '(green tea|ephedra|synephrine|caffeine)'),
    ('maitake', '(reishi|shiitake)'),
    ('meadowsweet', '(gentian)'),
    ('wood-avens', '(blessed thistle)'),
    ('hyssop-herb', '(caraway)'),
    ('tilia-cordata-herb', '(passiflore|passionflower)'),
    ('saffron', '(prostate|bph|propranolol)'),
    ('yarrow', '(prostate|bph|propranolol)'),
    ('carthamus-tinctorius', '(anthraquinone|stimulant laxative|senna)'),
    ('stellaria-media', '(anthraquinone|stimulant laxative|senna)'),
    ('thyme', '(anthraquinone|stimulant laxative|senna)'),
    ('mallow', '(senna|stimulant laxative|cascara)'),
    ('boldo-leaf', '(senna|stimulant laxative|cascara)'),
    ('codonopsis-tangshen', '(senna|stimulant laxative|thiazide|cardiac glycoside)'),
    ('griffonia-simplicifolia', '(california poppy|melatonin)'),
    ('vanilla', '(prostate|bph|homeopathic spray)'),
    ('capparis-spinosa', '(sunscreen|tanning)'),
    ('senegalese-baobab', '(ephedra|caffeine|prostate|ocotopamine|octopamine)'),
    ('lions-mane', '(ephedra|caffeine|prostate)'),
    ('irvingia-gabonensis', '(ephedra|caffeine|prostate)'),
    ('sunflower-seed', '(ephedra|caffeine|prostate|enough drug in this package)'),
    ('persea-americana', '(ephedra|caffeine|prostate)'),
    ('mango-leaf', '(enough drug in this package)'),
    ('allspice', '(enough drug in this package)'),
    ('moringa', '(enough drug in this package)'),
    ('amorphophallus', '(protein powder|bcaa|workout)'),
    ('phaseolus-vulgaris', '(protein powder|bcaa|workout)'),
    ('oryza-sativa', '(pregnant|breastfeeding|bipolar|peptic ulcer|diabetes|allergic to bee|asteraceae)')
),
upd AS (
  UPDATE public.herb_regulatory_evidence r
  SET
    purposes = COALESCE((
      SELECT jsonb_agg(p ORDER BY ord)
      FROM jsonb_array_elements(COALESCE(r.purposes, '[]'::jsonb)) WITH ORDINALITY AS t(p, ord)
      WHERE NOT EXISTS (
        SELECT 1 FROM foreign_pools fp WHERE fp.slug = r.herb_slug AND p::text ~* fp.pattern
      )
    ), '[]'::jsonb),
    risks = COALESCE((
      SELECT jsonb_agg(rk ORDER BY ord)
      FROM jsonb_array_elements(COALESCE(r.risks, '[]'::jsonb)) WITH ORDINALITY AS t(rk, ord)
      WHERE NOT EXISTS (
        SELECT 1 FROM foreign_pools fp WHERE fp.slug = r.herb_slug AND rk::text ~* fp.pattern
      )
    ), '[]'::jsonb),
    retrieved_at = now()
  FROM foreign_pools fp
  WHERE r.herb_slug = fp.slug
    AND r.herb_slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND jsonb_typeof(COALESCE(r.purposes, '[]'::jsonb)) = 'array'
    AND jsonb_typeof(COALESCE(r.risks, '[]'::jsonb)) = 'array'
    AND (
      COALESCE(r.purposes, '[]'::jsonb)::text ~* fp.pattern
      OR COALESCE(r.risks, '[]'::jsonb)::text ~* fp.pattern
    )
  RETURNING r.herb_slug AS slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 3d. Strip extreme/corrupted pooled LNHPD doses & untranslated French risk leaks on EN pages
WITH upd AS (
  UPDATE public.herb_regulatory_evidence r
  SET
    doses = COALESCE((
      SELECT jsonb_agg(d ORDER BY ord)
      FROM jsonb_array_elements(COALESCE(r.doses, '[]'::jsonb)) WITH ORDINALITY AS t(d, ord)
      WHERE COALESCE(d->>'text', '') !~* '\y(131\s+capsule|120\s+tablet|50\s+tablet|45\s+pill|16\s+capsule|1\s+block|Quantity Unit TBA|Time Unit TBA|Sub Pop to be created)\y'
        AND COALESCE(d->>'text', '') !~ '^\s*0(?:\s*[-–]\s*[0-9]+(?:\.[0-9]+)?)?\s*(Oil|mL|Salve|Dropper|Application|ampoule)\y'
        AND NOT (r.herb_slug = 'red-poppy-petals' AND COALESCE(d->>'text', '') ~* '\y9\s*g\y')
        AND NOT (r.herb_slug = 'tsuga-canadensis' AND COALESCE(d->>'text', '') ~* '\y15\s*mL\y')
        AND NOT (r.herb_slug = 'summer-savory' AND COALESCE(d->>'text', '') ~* '0\s*[-–]\s*30\s*mL')
        AND NOT (r.herb_slug = 'rheum-officinale' AND COALESCE(d->>'text', '') ~* '3500\s*mg')
    ), '[]'::jsonb),
    retrieved_at = now()
  WHERE r.herb_slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND jsonb_typeof(COALESCE(r.doses, '[]'::jsonb)) = 'array'
    AND EXISTS (
      SELECT 1
      FROM jsonb_array_elements(COALESCE(r.doses, '[]'::jsonb)) d
      WHERE COALESCE(d->>'text', '') ~* '\y(131\s+capsule|120\s+tablet|50\s+tablet|45\s+pill|16\s+capsule|1\s+block|Quantity Unit TBA|Time Unit TBA|Sub Pop to be created)\y'
         OR COALESCE(d->>'text', '') ~ '^\s*0(?:\s*[-–]\s*[0-9]+(?:\.[0-9]+)?)?\s*(Oil|mL|Salve|Dropper|Application|ampoule)\y'
         OR (r.herb_slug = 'red-poppy-petals' AND COALESCE(d->>'text', '') ~* '\y9\s*g\y')
         OR (r.herb_slug = 'tsuga-canadensis' AND COALESCE(d->>'text', '') ~* '\y15\s*mL\y')
         OR (r.herb_slug = 'summer-savory' AND COALESCE(d->>'text', '') ~* '0\s*[-–]\s*30\s*mL')
         OR (r.herb_slug = 'rheum-officinale' AND COALESCE(d->>'text', '') ~* '3500\s*mg')
    )
  RETURNING r.herb_slug AS slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- Strip untranslated French risk bullets leaked into English LNHPD evidence on audited slugs
WITH upd AS (
  UPDATE public.herb_regulatory_evidence r
  SET
    risks = COALESCE((
      SELECT jsonb_agg(rk ORDER BY ord)
      FROM jsonb_array_elements(COALESCE(r.risks, '[]'::jsonb)) WITH ORDINALITY AS t(rk, ord)
      WHERE rk::text !~* '\y(Ne pas utiliser|Consulter un praticien|si vous êtes enceinte|si les symptômes persistent|en cas d''allergie)\y'
    ), '[]'::jsonb),
    retrieved_at = now()
  WHERE r.herb_slug IN ('tsuga-canadensis', 'bee-pollen', 'pterocarpus-santalinus', 'sweet-fern', 'lobelia-inflata', 'red-poppy-petals')
    AND jsonb_typeof(COALESCE(r.risks, '[]'::jsonb)) = 'array'
    AND COALESCE(r.risks, '[]'::jsonb)::text ~* '\y(Ne pas utiliser|Consulter un praticien|si vous êtes enceinte|si les symptômes persistent|en cas d''allergie)\y'
  RETURNING r.herb_slug AS slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- =====================================================================
-- SECTION 4: Targeted EN/FR Copy Typo & Mojibake Sweep
-- =====================================================================

-- Helper to apply safe literal copy typo fixes across text strings
CREATE OR REPLACE FUNCTION pg_temp.fix_copy_typos_00118(p_text text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT
    replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(
    replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(
    replace(replace(replace(replace(
      p_text,
      '肌肉 soreness', 'muscle soreness'),
      'Astaracea', 'Asteraceae'),
      'Fanugreek', 'Fenugreek'),
      'pronanolol', 'propranolol'),
      'inflamation', 'inflammation'),
      'allertness', 'alertness'),
      'ocotopamine', 'octopamine'),
      'childrens', 'children''s'),
      'pregant', 'pregnant'),
      'theApiaceae', 'the Apiaceae'),
      'dessert-adapted', 'desert-adapted'),
      'Do not this product', 'Do not use this product'),
      'practitione rif', 'practitioner if'),
      'used of the', 'use of the'),
      'Hawthorn berry, flower and lead', 'Hawthorn berry, flower and leaf'),
      'heath care', 'health care'),
      'pracititioner', 'practitioner'),
      'homepathic', 'homeopathic'),
      'Do not sue if', 'Do not use if'),
      's¿aggravent', 's''aggravent'),
      'TRPPV1', 'TRPV1'),
      'smptoms', 'symptoms'),
      'simples bachache', 'simple backache'),
      'Sticta pulmonacea', 'Sticta pulmonaria');
$$;

-- 4a. Specific clinical typo: 'dioxin' -> 'digoxin' on maca
WITH upd AS (
  UPDATE public.herb_regulatory_evidence
  SET
    risks = replace(risks::text, 'blood thinners or dioxin', 'blood thinners or digoxin')::jsonb,
    retrieved_at = now()
  WHERE herb_slug = 'maca' AND risks::text LIKE '%blood thinners or dioxin%'
  RETURNING herb_slug AS slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.herb_faqs f
  SET answer = replace(f.answer, 'blood thinners or dioxin', 'blood thinners or digoxin')
  FROM public.herbs h
  WHERE f.herb_id = h.id
    AND h.slug = 'maca'
    AND f.answer LIKE '%blood thinners or dioxin%'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 4b. Apply copy typo sweep to herbs.description, herb_faqs.answer, herb_regulatory_evidence, herb_pubmed_monographs
WITH upd AS (
  UPDATE public.herbs h
  SET
    description = pg_temp.fix_copy_typos_00118(h.description),
    updated_at = now()
  WHERE h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND h.description IS DISTINCT FROM pg_temp.fix_copy_typos_00118(h.description)
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.herb_faqs f
  SET answer = pg_temp.fix_copy_typos_00118(f.answer)
  FROM public.herbs h
  WHERE f.herb_id = h.id
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND f.answer IS DISTINCT FROM pg_temp.fix_copy_typos_00118(f.answer)
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.herb_regulatory_evidence r
  SET
    purposes = pg_temp.fix_copy_typos_00118(COALESCE(r.purposes, '[]'::jsonb)::text)::jsonb,
    risks = pg_temp.fix_copy_typos_00118(COALESCE(r.risks, '[]'::jsonb)::text)::jsonb,
    retrieved_at = now()
  WHERE r.herb_slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND (
      COALESCE(r.purposes, '[]'::jsonb)::text IS DISTINCT FROM pg_temp.fix_copy_typos_00118(COALESCE(r.purposes, '[]'::jsonb)::text)
      OR COALESCE(r.risks, '[]'::jsonb)::text IS DISTINCT FROM pg_temp.fix_copy_typos_00118(COALESCE(r.risks, '[]'::jsonb)::text)
    )
  RETURNING r.herb_slug AS slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.herb_pubmed_monographs m
  SET
    content = pg_temp.fix_copy_typos_00118(m.content::text)::jsonb,
    updated_at = now()
  WHERE m.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND m.content::text IS DISTINCT FROM pg_temp.fix_copy_typos_00118(m.content::text)
  RETURNING m.slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- =====================================================================
-- SECTION 5: CITES Appendix II Conservation Warning on Guaiacum sanctum
-- =====================================================================

WITH upd AS (
  UPDATE public.herbs
  SET
    pregnancy_safe = false,
    nursing_safe = false,
    contraindications = ARRAY[
      'CONSERVATION / CITES APPENDIX II ENDANGERED TREE: Guaiacum sanctum (holywood lignum vitae) is a slow-growing, endangered tree listed on CITES Appendix II—do NOT purchase or harvest unsustainably sourced wild wood or resin.',
      'Avoid medicinal guaiac resin/wood during pregnancy, breastfeeding, in children, and in active GI inflammation or allergies (high doses cause severe gastroenteritis and rash; no modern clinical trials validate therapeutic efficacy).'
    ],
    translations = jsonb_set(
      COALESCE(translations, '{}'::jsonb),
      '{fr}',
      COALESCE(translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'contraindications', to_jsonb(ARRAY[
          'ESPÈCE MENACÉE (CITES ANNEXE II) : Guaiacum sanctum (gaïac) est un arbre menacé protégé par la CITES — éviter tout produit issu de bois ou résine non durable.',
          'Éviter l''usage médicinal pendant la grossesse, l''allaitement, chez l''enfant et en cas d''inflammation digestive (gastro-entérite et éruptions cutanées possibles à forte dose).'
        ])
      ),
      true
    ),
    updated_at = now()
  WHERE slug = 'guaiacum-sanctum'
  RETURNING slug
)
INSERT INTO pg_temp.touched_herbs_00118 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- =====================================================================
-- SECTION 6: Mark Touched Herbs needs_re_review & Refresh Page Bundles
-- =====================================================================

UPDATE public.herbs h
SET
  provenance = (COALESCE(h.provenance, '{}'::jsonb) - 'last_verified_at') || jsonb_build_object(
    'review_status', 'needs_re_review',
    'review_notes', 'Nov 22 cross-check Batch 5 citations, archives, LNHPD & copy remediation (00118, 2026-12-08); awaiting personal human sign-off.'
  ),
  updated_at = now()
FROM pg_temp.touched_herbs_00118 t
WHERE h.slug = t.slug
  AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf');

DO $$
DECLARE
  v_count int;
BEGIN
  IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
    INSERT INTO public.herb_bundle_dirty (slug, queued_at)
    SELECT slug, now()
    FROM pg_temp.touched_herbs_00118
    ON CONFLICT (slug) DO UPDATE SET queued_at = excluded.queued_at;
  END IF;

  IF to_regprocedure('public.refresh_herb_page_bundles(integer)') IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM pg_temp.touched_herbs_00118;
    IF v_count > 0 THEN
      PERFORM public.refresh_herb_page_bundles(GREATEST(v_count + 10, 200));
    END IF;
  END IF;
END $$;

COMMIT;
