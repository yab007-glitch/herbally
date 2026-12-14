-- 00128_p2a_lnhpd_leakage_dedupe_and_related_safety.sql
-- Phase 2A remediation:
--   1. Remove multi-ingredient Health Canada LNHPD pooled-claim leakage:
--      - dulse: strip saw-palmetto BPH/prostate/collagen/probiotic/AIDS leaks
--        from herb_regulatory_evidence and replace 00084 BPH herbs.description (EN+FR).
--      - brassica-oleracea-var-viridis: strip pooled systemic lupus / diuretic /
--        false pregnancy cautions from herbs.contraindications (EN+FR), reset
--        pregnancy_safe/nursing_safe flags to NULL, add dietary vitamin K note.
--      - blainvillea-acmella: strip Apiaceae/Carrot/anethole allergy leak and
--        deduplicate repeated hypersensitivity bullets (EN+FR).
--      - Catalog-wide allowlist-guarded cleanup of Apiaceae/Carrot, BPH/prostate,
--        seaweed/brassica systemic lupus, matricaria-recutita TB/AIDS, and
--        mentha-piperita hormone-sensitive cancer leaks across herbs +
--        herb_regulatory_evidence (excluding chamomile, fennel, senna-leaf).
--   2. Consolidate 15 verified unambiguous duplicate herb slugs into canonical rows
--      matching the 00119 merge pattern (paired with 308 redirects in
--      data/herb-merge-redirects.json).
--   3. Strip all 116 quarantined dangerous botanical slugs from public.herbs.related_slugs.
--   4. Mark modified canonical herbs needs_re_review (NEVER human_reviewed), enqueue
--      herb_bundle_dirty, and refresh precomputed herb_page_bundles.
--
-- Guardrails:
--   - Compatible with BOTH Full Migration Replay (00001-latest) and
--     Targeted PG16 Migration Fixture (00097-latest).
--   - NO updated_at on herb_faqs, herb_monograph_sources, or herb_regulatory_evidence.
--   - NO ON CONFLICT (herb_id, question) on herb_faqs or (herb_slug, source) on
--     herb_monograph_sources.
--   - NEVER mutates chamomile, fennel, or senna-leaf.
--   - NEVER sets review_status = 'human_reviewed'.
--   - Zero PG16 regex lookbehinds; balanced BEGIN/COMMIT; 100% idempotent.

BEGIN;

CREATE TEMP TABLE IF NOT EXISTS pg_temp.touched_herbs_00128 (
  slug text PRIMARY KEY
) ON COMMIT DROP;

-- =====================================================================
-- SECTION 1: Fix Specific Flagship & Catalog-Wide Pooled-LNHPD Leaks
-- =====================================================================

-- 1a. dulse: replace 00084 BPH-corrupted description (EN + FR) & strip saw-palmetto/multi-herb leaks
WITH upd AS (
  UPDATE public.herbs h
  SET
    description = 'Dulse (Palmaria palmata) is an edible red marine alga harvested as a culinary sea vegetable and natural dietary source of iodine and trace minerals. Evidence supporting specific medicinal claims from human clinical trials is limited; concentrated marine-algal supplements should be discussed with a healthcare practitioner if you have thyroid conditions or take anticoagulants.',
    translations = jsonb_set(
      COALESCE(h.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(h.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'description',
        'La dulse (Palmaria palmata) est une algue marine rouge comestible utilisée comme légume marin alimentaire et source naturelle d''iode et d''oligo-éléments. Les preuves issues d''essais cliniques chez l''humain pour des allégations médicinales précises demeurent limitées ; en cas de trouble thyroïdien ou de prise d''anticoagulants, consultez un professionnel de la santé avant toute supplémentation concentrée.'
      ),
      true
    ),
    updated_at = now()
  WHERE h.slug = 'dulse'
    AND (
      COALESCE(h.description, '') ~* '\y(benign prostatic|enlarged prostate|prostate|bph|collagen formation)\y'
      OR COALESCE(h.translations->'fr'->>'description', '') ~* '\y(hyperplasie bénigne|prostate|collagène)\y'
    )
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00128 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.herb_regulatory_evidence r
  SET
    purposes = COALESCE((
      SELECT jsonb_agg(p ORDER BY first_ord)
      FROM (
        SELECT DISTINCT ON (regexp_replace(lower(trim(p)), '[^[:alnum:]]+', ' ', 'g'))
          p, min(ord) AS first_ord
        FROM jsonb_array_elements_text(COALESCE(r.purposes, '[]'::jsonb)) WITH ORDINALITY AS t(p, ord)
        WHERE p !~* '\y(benign prostatic|enlarged prostate|prostate|bph|urological symptoms|collagen formation|cartilage|probiotic|gut flora|hyperplasie bénigne|flore intestinale)\y'
        GROUP BY regexp_replace(lower(trim(p)), '[^[:alnum:]]+', ' ', 'g'), p
        ORDER BY regexp_replace(lower(trim(p)), '[^[:alnum:]]+', ' ', 'g'), min(ord)
      ) sub
    ), '[]'::jsonb),
    risks = COALESCE((
      SELECT jsonb_agg(rk ORDER BY first_ord)
      FROM (
        SELECT DISTINCT ON (regexp_replace(lower(trim(rk)), '[^[:alnum:]]+', ' ', 'g'))
          rk, min(ord) AS first_ord
        FROM jsonb_array_elements_text(COALESCE(r.risks, '[]'::jsonb)) WITH ORDINALITY AS t(rk, ord)
        WHERE rk !~* '\y(benign prostatic|enlarged prostate|prostate|bph|urological|aids|lymphoma|immunodéprimé|hyperplasie bénigne)\y'
        GROUP BY regexp_replace(lower(trim(rk)), '[^[:alnum:]]+', ' ', 'g'), rk
        ORDER BY regexp_replace(lower(trim(rk)), '[^[:alnum:]]+', ' ', 'g'), min(ord)
      ) sub
    ), '[]'::jsonb),
    translations = CASE
      WHEN jsonb_typeof(r.translations->'fr') = 'object' THEN
        jsonb_set(
          r.translations,
          '{fr}',
          (r.translations->'fr') || jsonb_build_object(
            'purposes',
            CASE
              WHEN jsonb_typeof(r.translations->'fr'->'purposes') = 'array' THEN COALESCE((
                SELECT jsonb_agg(fp ORDER BY first_ord)
                FROM (
                  SELECT DISTINCT ON (regexp_replace(lower(trim(fp)), '[^[:alnum:]]+', ' ', 'g'))
                    fp, min(ord) AS first_ord
                  FROM jsonb_array_elements_text(r.translations->'fr'->'purposes') WITH ORDINALITY AS t(fp, ord)
                  WHERE fp !~* '\y(prostate|hyperplasie|collagène|cartilage|probiotique|flore intestinale)\y'
                  GROUP BY regexp_replace(lower(trim(fp)), '[^[:alnum:]]+', ' ', 'g'), fp
                  ORDER BY regexp_replace(lower(trim(fp)), '[^[:alnum:]]+', ' ', 'g'), min(ord)
                ) sub_fp
              ), '[]'::jsonb)
              ELSE COALESCE(r.translations->'fr'->'purposes', '[]'::jsonb)
            END,
            'risks',
            CASE
              WHEN jsonb_typeof(r.translations->'fr'->'risks') = 'array' THEN COALESCE((
                SELECT jsonb_agg(frk ORDER BY first_ord)
                FROM (
                  SELECT DISTINCT ON (regexp_replace(lower(trim(frk)), '[^[:alnum:]]+', ' ', 'g'))
                    frk, min(ord) AS first_ord
                  FROM jsonb_array_elements_text(r.translations->'fr'->'risks') WITH ORDINALITY AS t(frk, ord)
                  WHERE frk !~* '\y(prostate|hyperplasie|sida|lymphome|immunodéprimé)\y'
                  GROUP BY regexp_replace(lower(trim(frk)), '[^[:alnum:]]+', ' ', 'g'), frk
                  ORDER BY regexp_replace(lower(trim(frk)), '[^[:alnum:]]+', ' ', 'g'), min(ord)
                ) sub_frk
              ), '[]'::jsonb)
              ELSE COALESCE(r.translations->'fr'->'risks', '[]'::jsonb)
            END
          ),
          true
        )
      ELSE r.translations
    END,
    retrieved_at = now()
  WHERE r.herb_slug = 'dulse'
    AND jsonb_typeof(COALESCE(r.purposes, '[]'::jsonb)) = 'array'
    AND jsonb_typeof(COALESCE(r.risks, '[]'::jsonb)) = 'array'
    AND (
      COALESCE(r.purposes, '[]'::jsonb)::text ~* '\y(benign prostatic|enlarged prostate|prostate|bph|urological|collagen formation|cartilage|probiotic)\y'
      OR COALESCE(r.risks, '[]'::jsonb)::text ~* '\y(prostate|bph|aids|lymphoma)\y'
      OR COALESCE(r.translations::text, '') ~* '\y(prostate|hyperplasie|collagène|probiotique|sida|lymphome)\y'
    )
  RETURNING r.herb_slug AS slug
)
INSERT INTO pg_temp.touched_herbs_00128 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1b. brassica-oleracea-var-viridis (collard greens): remove pooled lupus + false pregnancy flags; keep dietary vitamin K caution
WITH upd AS (
  UPDATE public.herbs h
  SET
    contraindications = ARRAY[
      'Dietary vitamin K consideration: Collard greens (Brassica oleracea var. viridis) are rich in vitamin K; keep daily intake consistent and consult a healthcare practitioner if you take vitamin K antagonist anticoagulants such as warfarin.',
      'Hypersensitivity: Discontinue use if an allergic reaction occurs.'
    ]::text[],
    pregnancy_safe = NULL,
    pregnancy_safe_oral = NULL,
    nursing_safe = NULL,
    nursing_safe_oral = NULL,
    translations = jsonb_set(
      COALESCE(h.translations, '{}'::jsonb),
      '{fr}',
      COALESCE(h.translations->'fr', '{}'::jsonb) || jsonb_build_object(
        'contraindications',
        jsonb_build_array(
          'Vitamine K alimentaire : Le chou cavalier (Brassica oleracea var. viridis) est riche en vitamine K ; maintenez un apport quotidien régulier et consultez un professionnel de la santé si vous prenez des anticoagulants antagonistes de la vitamine K tels que la warfarine.',
          'Hypersensibilité : Cesser l''utilisation en cas de réaction allergique.'
        )
      ),
      true
    ),
    updated_at = now()
  WHERE h.slug = 'brassica-oleracea-var-viridis'
    AND (
      array_to_string(COALESCE(h.contraindications, ARRAY[]::text[]), ' ') ~* '\y(lupus|pregnant|pregnancy|breastfeeding)\y'
      OR COALESCE(h.translations->'fr'->'contraindications', '[]'::jsonb)::text ~* '\y(lupus|enceinte|allaitement)\y'
      OR h.pregnancy_safe IS NOT NULL
      OR h.nursing_safe IS NOT NULL
    )
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00128 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1c. blainvillea-acmella: strip Apiaceae/Carrot/anethole leak & deduplicate hypersensitivity bullets
WITH upd AS (
  UPDATE public.herbs h
  SET
    contraindications = COALESCE((
      SELECT ARRAY(
        SELECT c FROM (
          SELECT DISTINCT ON (regexp_replace(lower(trim(c)), '[^[:alnum:]]+', ' ', 'g'))
            c, min(ord) AS first_ord
          FROM unnest(COALESCE(h.contraindications, ARRAY[]::text[])) WITH ORDINALITY AS t(c, ord)
          WHERE c !~* '\y(apiaceae|carrot|carotte|anethole|anéthole)\y'
          GROUP BY regexp_replace(lower(trim(c)), '[^[:alnum:]]+', ' ', 'g'), c
          ORDER BY regexp_replace(lower(trim(c)), '[^[:alnum:]]+', ' ', 'g'), min(ord)
        ) sub
        ORDER BY first_ord
      )
    ), ARRAY[]::text[]),
    translations = CASE
      WHEN jsonb_typeof(h.translations->'fr'->'contraindications') = 'array' THEN
        jsonb_set(
          h.translations,
          '{fr,contraindications}',
          COALESCE((
            SELECT jsonb_agg(fc ORDER BY first_ord)
            FROM (
              SELECT DISTINCT ON (regexp_replace(lower(trim(fc)), '[^[:alnum:]]+', ' ', 'g'))
                fc, min(ord) AS first_ord
              FROM jsonb_array_elements_text(h.translations->'fr'->'contraindications') WITH ORDINALITY AS t(fc, ord)
              WHERE fc !~* '\y(apiaceae|apiacées|carrot|carotte|carottes|ombellifères|anethole|anéthole)\y'
              GROUP BY regexp_replace(lower(trim(fc)), '[^[:alnum:]]+', ' ', 'g'), fc
              ORDER BY regexp_replace(lower(trim(fc)), '[^[:alnum:]]+', ' ', 'g'), min(ord)
            ) sub_fr
          ), '[]'::jsonb),
          true
        )
      ELSE h.translations
    END,
    updated_at = now()
  WHERE h.slug = 'blainvillea-acmella'
    AND (
      array_to_string(COALESCE(h.contraindications, ARRAY[]::text[]), ' ') ~* '\y(apiaceae|carrot|anethole)\y'
      OR COALESCE(h.translations->'fr'->'contraindications', '[]'::jsonb)::text ~* '\y(apiaceae|carotte|carottes|ombellifères|anéthole)\y'
      OR COALESCE(array_length(h.contraindications, 1), 0) > 3
    )
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00128 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 1d. Catalog-wide allowlist-guarded multi-ingredient LNHPD cleanup (excluding chamomile, fennel, senna-leaf)

-- (i) Apiaceae / Carrot / anethole allergy leakage on non-Apiaceae herbs.contraindications
WITH upd AS (
  UPDATE public.herbs h
  SET
    contraindications = COALESCE((
      SELECT ARRAY(
        SELECT c FROM (
          SELECT c, ord
          FROM unnest(COALESCE(h.contraindications, ARRAY[]::text[])) WITH ORDINALITY AS t(c, ord)
          WHERE c !~* '\y(apiaceae|carrot|carotte|carottes|ombellifères|anethole|anéthole)\y'
        ) sub
        ORDER BY ord
      )
    ), ARRAY[]::text[]),
    translations = CASE
      WHEN jsonb_typeof(h.translations->'fr'->'contraindications') = 'array' THEN
        jsonb_set(
          h.translations,
          '{fr,contraindications}',
          COALESCE((
            SELECT jsonb_agg(fc ORDER BY ord)
            FROM jsonb_array_elements_text(h.translations->'fr'->'contraindications') WITH ORDINALITY AS t(fc, ord)
            WHERE fc !~* '\y(apiaceae|apiacées|carrot|carotte|carottes|ombellifères|anethole|anéthole)\y'
          ), '[]'::jsonb),
          true
        )
      ELSE h.translations
    END,
    updated_at = now()
  WHERE h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND h.slug !~* '(anise|fennel|celery|carrot|parsley|dill|caraway|coriander|cumin|angelica|lovage|chervil|asafoetida|dong-quai|bupleurum|gotu-kola|centella|ligusticum|cnidium|glehnia|pimpinella|ammi|apium|daucus|foeniculum|petroselinum|coriandrum|cuminum|carum|anethum|fennel)'
    AND (
      array_to_string(COALESCE(h.contraindications, ARRAY[]::text[]), ' ') ~* '\y(apiaceae|carrot|anethole)\y'
      OR COALESCE(h.translations->'fr'->'contraindications', '[]'::jsonb)::text ~* '\y(apiaceae|apiacées|carotte|carottes|ombellifères|anéthole)\y'
    )
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00128 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- (ii) Apiaceae / Carrot / anethole leakage in herb_regulatory_evidence
WITH upd AS (
  UPDATE public.herb_regulatory_evidence r
  SET
    risks = COALESCE((
      SELECT jsonb_agg(rk ORDER BY ord)
      FROM jsonb_array_elements_text(COALESCE(r.risks, '[]'::jsonb)) WITH ORDINALITY AS t(rk, ord)
      WHERE rk !~* '\y(apiaceae|carrot|carotte|carottes|ombellifères|anethole|anéthole)\y'
    ), '[]'::jsonb),
    translations = CASE
      WHEN jsonb_typeof(r.translations->'fr'->'risks') = 'array' THEN
        jsonb_set(
          r.translations,
          '{fr,risks}',
          COALESCE((
            SELECT jsonb_agg(frk ORDER BY ord)
            FROM jsonb_array_elements_text(r.translations->'fr'->'risks') WITH ORDINALITY AS t(frk, ord)
            WHERE frk !~* '\y(apiaceae|apiacées|carrot|carotte|carottes|ombellifères|anethole|anéthole)\y'
          ), '[]'::jsonb),
          true
        )
      ELSE r.translations
    END,
    retrieved_at = now()
  WHERE r.herb_slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND r.herb_slug !~* '(anise|fennel|celery|carrot|parsley|dill|caraway|coriander|cumin|angelica|lovage|chervil|asafoetida|dong-quai|bupleurum|gotu-kola|centella|ligusticum|cnidium|glehnia|pimpinella|ammi|apium|daucus|foeniculum|petroselinum|coriandrum|cuminum|carum|anethum)'
    AND jsonb_typeof(COALESCE(r.purposes, '[]'::jsonb)) = 'array'
    AND jsonb_typeof(COALESCE(r.risks, '[]'::jsonb)) = 'array'
    AND (
      COALESCE(r.risks, '[]'::jsonb)::text ~* '\y(apiaceae|carrot|anethole)\y'
      OR COALESCE(r.translations->'fr'->'risks', '[]'::jsonb)::text ~* '\y(apiaceae|apiacées|carotte|carottes|ombellifères|anéthole)\y'
    )
  RETURNING r.herb_slug AS slug
)
INSERT INTO pg_temp.touched_herbs_00128 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- (iii) Saw-palmetto BPH / prostate cancer claim leakage on non-prostate herbs in herb_regulatory_evidence
WITH upd AS (
  UPDATE public.herb_regulatory_evidence r
  SET
    purposes = COALESCE((
      SELECT jsonb_agg(p ORDER BY ord)
      FROM jsonb_array_elements_text(COALESCE(r.purposes, '[]'::jsonb)) WITH ORDINALITY AS t(p, ord)
      WHERE p !~* '\y(benign prostatic|enlarged prostate|prostate cancer|bph|hyperplasie bénigne|hypertrophie bénigne de la prostate)\y'
    ), '[]'::jsonb),
    risks = COALESCE((
      SELECT jsonb_agg(rk ORDER BY ord)
      FROM jsonb_array_elements_text(COALESCE(r.risks, '[]'::jsonb)) WITH ORDINALITY AS t(rk, ord)
      WHERE rk !~* '\y(benign prostatic|enlarged prostate|prostate cancer|bph|hyperplasie bénigne|hypertrophie bénigne de la prostate)\y'
    ), '[]'::jsonb),
    translations = CASE
      WHEN jsonb_typeof(r.translations->'fr') = 'object' THEN
        jsonb_set(
          r.translations,
          '{fr}',
          (r.translations->'fr') || jsonb_build_object(
            'purposes',
            CASE
              WHEN jsonb_typeof(r.translations->'fr'->'purposes') = 'array' THEN COALESCE((
                SELECT jsonb_agg(fp ORDER BY ord)
                FROM jsonb_array_elements_text(r.translations->'fr'->'purposes') WITH ORDINALITY AS t(fp, ord)
                WHERE fp !~* '\y(hyperplasie bénigne|hypertrophie bénigne|cancer de la prostate|bph|prostate)\y'
              ), '[]'::jsonb)
              ELSE COALESCE(r.translations->'fr'->'purposes', '[]'::jsonb)
            END,
            'risks',
            CASE
              WHEN jsonb_typeof(r.translations->'fr'->'risks') = 'array' THEN COALESCE((
                SELECT jsonb_agg(frk ORDER BY ord)
                FROM jsonb_array_elements_text(r.translations->'fr'->'risks') WITH ORDINALITY AS t(frk, ord)
                WHERE frk !~* '\y(hyperplasie bénigne|hypertrophie bénigne|cancer de la prostate|bph|prostate)\y'
              ), '[]'::jsonb)
              ELSE COALESCE(r.translations->'fr'->'risks', '[]'::jsonb)
            END
          ),
          true
        )
      ELSE r.translations
    END,
    retrieved_at = now()
  WHERE r.herb_slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND r.herb_slug !~* '(saw-palmetto|serenoa|sabal|pygeum|prunus-african|pumpkin-seed|cucurbita|stinging-nettle|nettle-root|urtica|epilobium|fireweed|rye-pollen|secale|african-potato|hypoxis|lycopene|tomato|beta-sitosterol|vitis-rotundifolia)'
    AND jsonb_typeof(COALESCE(r.purposes, '[]'::jsonb)) = 'array'
    AND jsonb_typeof(COALESCE(r.risks, '[]'::jsonb)) = 'array'
    AND (
      COALESCE(r.purposes, '[]'::jsonb)::text ~* '\y(benign prostatic|enlarged prostate|prostate cancer|bph)\y'
      OR COALESCE(r.risks, '[]'::jsonb)::text ~* '\y(benign prostatic|enlarged prostate|prostate cancer|bph)\y'
      OR COALESCE(r.translations::text, '') ~* '\y(hyperplasie bénigne|hypertrophie bénigne|cancer de la prostate|bph)\y'
    )
  RETURNING r.herb_slug AS slug
)
INSERT INTO pg_temp.touched_herbs_00128 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- (iv) Seaweed / brassica systemic lupus leakage + matricaria-recutita TB/AIDS + mentha-piperita hormone cancer
WITH upd AS (
  UPDATE public.herbs h
  SET
    contraindications = COALESCE((
      SELECT ARRAY(
        SELECT c
        FROM unnest(COALESCE(h.contraindications, ARRAY[]::text[])) WITH ORDINALITY AS t(c, ord)
        WHERE NOT (
          (h.slug LIKE 'brassica-oleracea-%' OR h.slug IN ('alaria-esculenta', 'dulse', 'kelp', 'wakame', 'nori', 'kombu', 'chlorella', 'spirulina', 'macrocystis-pyrifera', 'laminaria-hyperborea'))
          AND c ~* '\y(systemic lupus|lupus)\y'
        )
          AND NOT (h.slug = 'matricaria-recutita' AND c ~* '\y(tuberculosis|aids|sida|tuberculose)\y')
          AND NOT (h.slug = 'mentha-piperita' AND c ~* '\y(hormone sensitive|hormone-sensitive|cancers hormono)\y')
        ORDER BY ord
      )
    ), ARRAY[]::text[]),
    translations = CASE
      WHEN jsonb_typeof(h.translations->'fr'->'contraindications') = 'array' THEN
        jsonb_set(
          h.translations,
          '{fr,contraindications}',
          COALESCE((
            SELECT jsonb_agg(fc ORDER BY ord)
            FROM jsonb_array_elements_text(h.translations->'fr'->'contraindications') WITH ORDINALITY AS t(fc, ord)
            WHERE NOT (
              (h.slug LIKE 'brassica-oleracea-%' OR h.slug IN ('alaria-esculenta', 'dulse', 'kelp', 'wakame', 'nori', 'kombu', 'chlorella', 'spirulina', 'macrocystis-pyrifera', 'laminaria-hyperborea'))
              AND fc ~* '\y(lupus|lupus érythémateux)\y'
            )
              AND NOT (h.slug = 'matricaria-recutita' AND fc ~* '\y(tuberculose|sida|aids|tuberculosis)\y')
              AND NOT (h.slug = 'mentha-piperita' AND fc ~* '\y(hormono-dépendant|hormone-dépendant|hormone sensitive)\y')
          ), '[]'::jsonb),
          true
        )
      ELSE h.translations
    END,
    updated_at = now()
  WHERE (
      (
        (h.slug LIKE 'brassica-oleracea-%' OR h.slug IN ('alaria-esculenta', 'dulse', 'kelp', 'wakame', 'nori', 'kombu', 'chlorella', 'spirulina', 'macrocystis-pyrifera', 'laminaria-hyperborea'))
        AND (
          array_to_string(COALESCE(h.contraindications, ARRAY[]::text[]), ' ') ~* '\ylupus\y'
          OR COALESCE(h.translations->'fr'->'contraindications', '[]'::jsonb)::text ~* '\ylupus\y'
        )
      )
      OR (
        h.slug = 'matricaria-recutita'
        AND (
          array_to_string(COALESCE(h.contraindications, ARRAY[]::text[]), ' ') ~* '\y(tuberculosis|aids)\y'
          OR COALESCE(h.translations->'fr'->'contraindications', '[]'::jsonb)::text ~* '\y(tuberculose|sida)\y'
        )
      )
      OR (
        h.slug = 'mentha-piperita'
        AND (
          array_to_string(COALESCE(h.contraindications, ARRAY[]::text[]), ' ') ~* '\yhormone[- ]sensitive\y'
          OR COALESCE(h.translations->'fr'->'contraindications', '[]'::jsonb)::text ~* '\yhormono[- ]dépendant\y'
        )
      )
    )
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00128 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- =====================================================================
-- SECTION 2: Consolidate 15 Unambiguous Duplicate Herb Slugs (-> 00119 pattern)
-- =====================================================================

DO $$
DECLARE
  v_pair RECORD;
  v_src RECORD;
  v_dst RECORD;
  v_moved_rows int := 0;
  v_rc int := 0;
  v_merged_citations jsonb;
  v_merged_sources jsonb;
  v_merged_verified jsonb;
  v_new_provenance jsonb;
BEGIN
  FOR v_pair IN
    SELECT *
    FROM (
      VALUES
        ('aloe-vera-l-burm-f', 'aloe-vera'),
        ('arthrospira-platensis-gomont', 'spirulina'),
        ('camellia-sinensis-l-kuntze', 'green-tea'),
        ('crataegus-laevigata-poir-dc', 'hawthorn'),
        ('linum-usitatissimum-l-subsp-sativa', 'flaxseed-oil-herb'),
        ('nardostachys-grandiflora-dc', 'jatamansi-root'),
        ('rosmarinus-officinalis-l', 'rosemary'),
        ('silybum-marianum-l-gaertn', 'milk-thistle'),
        ('tanacetum-parthenium-l-sch-bip', 'feverfew'),
        ('vaccinium-macrocarpon-aiton', 'cranberry'),
        ('poria-cocos-herb', 'poria-cocos'),
        ('prunus-amygdalus-herb', 'prunus-amygdalus'),
        ('thai-basil-herb', 'thai-basil'),
        ('sinapis-nigra', 'brassica-nigra-herb'),
        ('rhodymenia-palmata', 'dulse')
    ) AS pairs(src_slug, dst_slug)
  LOOP
    v_moved_rows := 0;

    SELECT
      id,
      slug,
      name,
      scientific_name,
      common_names,
      view_count,
      citations,
      provenance,
      is_published
    INTO v_src
    FROM public.herbs
    WHERE slug = v_pair.src_slug;

    SELECT
      id,
      slug,
      name,
      scientific_name,
      common_names,
      view_count,
      citations,
      provenance,
      is_published
    INTO v_dst
    FROM public.herbs
    WHERE slug = v_pair.dst_slug;

    IF v_src.id IS NULL OR v_dst.id IS NULL OR v_src.id = v_dst.id THEN
      CONTINUE;
    END IF;

    IF v_src.slug IN ('chamomile', 'fennel', 'senna-leaf')
       OR v_dst.slug IN ('chamomile', 'fennel', 'senna-leaf') THEN
      CONTINUE;
    END IF;

    -- 2a. Merge citations deduped by PMID / URL / title
    WITH combined AS (
      SELECT c, 1 AS src_ord, ord
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(COALESCE(v_dst.citations, '[]'::jsonb)) = 'array'
          THEN COALESCE(v_dst.citations, '[]'::jsonb)
          ELSE '[]'::jsonb
        END
      ) WITH ORDINALITY AS t(c, ord)
      UNION ALL
      SELECT c, 2 AS src_ord, ord
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(COALESCE(v_src.citations, '[]'::jsonb)) = 'array'
          THEN COALESCE(v_src.citations, '[]'::jsonb)
          ELSE '[]'::jsonb
        END
      ) WITH ORDINALITY AS t(c, ord)
    ),
    filtered AS (
      SELECT
        c,
        src_ord,
        ord,
        COALESCE(
          NULLIF(trim(c->>'pmid'), ''),
          NULLIF(trim(c->>'url'), ''),
          NULLIF(lower(trim(c->>'title')), ''),
          c::text
        ) AS dedup_key
      FROM combined
    ),
    deduped AS (
      SELECT DISTINCT ON (dedup_key) c, src_ord, ord
      FROM filtered
      ORDER BY dedup_key, src_ord, ord
    )
    SELECT COALESCE(jsonb_agg(c ORDER BY src_ord, ord), '[]'::jsonb)
    INTO v_merged_citations
    FROM deduped;

    -- 2b. Merge provenance->sources and provenance->verified_sources without duplicates
    WITH combined_sources AS (
      SELECT s, 1 AS src_ord, ord
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(COALESCE(v_dst.provenance->'sources', '[]'::jsonb)) = 'array'
          THEN COALESCE(v_dst.provenance->'sources', '[]'::jsonb)
          ELSE '[]'::jsonb
        END
      ) WITH ORDINALITY AS t(s, ord)
      UNION ALL
      SELECT s, 2 AS src_ord, ord
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(COALESCE(v_src.provenance->'sources', '[]'::jsonb)) = 'array'
          THEN COALESCE(v_src.provenance->'sources', '[]'::jsonb)
          ELSE '[]'::jsonb
        END
      ) WITH ORDINALITY AS t(s, ord)
    ),
    deduped_sources AS (
      SELECT DISTINCT ON (COALESCE(NULLIF(lower(trim(s->>'name')), ''), s::text))
        s, src_ord, ord
      FROM combined_sources
      ORDER BY COALESCE(NULLIF(lower(trim(s->>'name')), ''), s::text), src_ord, ord
    )
    SELECT COALESCE(jsonb_agg(s ORDER BY src_ord, ord), '[]'::jsonb)
    INTO v_merged_sources
    FROM deduped_sources;

    WITH combined_verified AS (
      SELECT v, 1 AS src_ord, ord
      FROM jsonb_array_elements_text(
        CASE
          WHEN jsonb_typeof(COALESCE(v_dst.provenance->'verified_sources', '[]'::jsonb)) = 'array'
          THEN COALESCE(v_dst.provenance->'verified_sources', '[]'::jsonb)
          ELSE '[]'::jsonb
        END
      ) WITH ORDINALITY AS t(v, ord)
      UNION ALL
      SELECT v, 2 AS src_ord, ord
      FROM jsonb_array_elements_text(
        CASE
          WHEN jsonb_typeof(COALESCE(v_src.provenance->'verified_sources', '[]'::jsonb)) = 'array'
          THEN COALESCE(v_src.provenance->'verified_sources', '[]'::jsonb)
          ELSE '[]'::jsonb
        END
      ) WITH ORDINALITY AS t(v, ord)
    ),
    deduped_verified AS (
      SELECT DISTINCT ON (lower(trim(v))) v, src_ord, ord
      FROM combined_verified
      WHERE trim(v) <> ''
      ORDER BY lower(trim(v)), src_ord, ord
    )
    SELECT COALESCE(jsonb_agg(to_jsonb(v) ORDER BY src_ord, ord), '[]'::jsonb)
    INTO v_merged_verified
    FROM deduped_verified;

    v_new_provenance := COALESCE(v_dst.provenance, '{}'::jsonb);
    IF jsonb_array_length(v_merged_sources) > 0 THEN
      v_new_provenance := jsonb_set(v_new_provenance, '{sources}', v_merged_sources, true);
    END IF;
    IF jsonb_array_length(v_merged_verified) > 0 THEN
      v_new_provenance := jsonb_set(v_new_provenance, '{verified_sources}', v_merged_verified, true);
      v_new_provenance := jsonb_set(
        v_new_provenance,
        '{verified_source_count}',
        to_jsonb(
          GREATEST(
            CASE
              WHEN COALESCE(v_new_provenance->>'verified_source_count', '') ~ '^[0-9]+$'
              THEN (v_new_provenance->>'verified_source_count')::int
              ELSE 0
            END,
            jsonb_array_length(v_merged_verified)
          )
        ),
        true
      );
    END IF;

    -- 2c. Update canonical destination herb metadata
    UPDATE public.herbs dst
    SET
      view_count = CASE
        WHEN v_src.is_published THEN COALESCE(dst.view_count, 0) + COALESCE(v_src.view_count, 0)
        ELSE dst.view_count
      END,
      common_names = ARRAY(
        SELECT DISTINCT x
        FROM unnest(
          COALESCE(dst.common_names, ARRAY[]::text[])
          || COALESCE(v_src.common_names, ARRAY[]::text[])
          || CASE
               WHEN v_src.name IS NOT NULL AND trim(v_src.name) <> '' AND lower(trim(v_src.name)) <> lower(trim(dst.name))
               THEN ARRAY[trim(v_src.name)]
               ELSE ARRAY[]::text[]
             END
          || CASE
               WHEN v_src.scientific_name IS NOT NULL AND trim(v_src.scientific_name) <> '' AND lower(trim(v_src.scientific_name)) <> lower(trim(dst.scientific_name))
               THEN ARRAY[trim(v_src.scientific_name)]
               ELSE ARRAY[]::text[]
             END
        ) AS x
        WHERE x IS NOT NULL AND trim(x) <> ''
        ORDER BY x
      ),
      citations = v_merged_citations,
      provenance = v_new_provenance,
      updated_at = now()
    WHERE dst.id = v_dst.id
      AND (
        v_src.is_published
        OR COALESCE(dst.citations, '[]'::jsonb) IS DISTINCT FROM v_merged_citations
        OR COALESCE(dst.provenance, '{}'::jsonb) IS DISTINCT FROM v_new_provenance
      );
    GET DIAGNOSTICS v_rc = ROW_COUNT;
    v_moved_rows := v_moved_rows + v_rc;

    -- 2d. Migrate herb_monograph_sources (NO updated_at, NO ON CONFLICT)
    DELETE FROM public.herb_monograph_sources s
    WHERE s.herb_slug = v_src.slug
      AND EXISTS (
        SELECT 1
        FROM public.herb_monograph_sources k
        WHERE k.herb_slug = v_dst.slug
          AND lower(trim(k.source)) = lower(trim(s.source))
      );

    UPDATE public.herb_monograph_sources
    SET herb_slug = v_dst.slug
    WHERE herb_slug = v_src.slug;
    GET DIAGNOSTICS v_rc = ROW_COUNT;
    v_moved_rows := v_moved_rows + v_rc;

    -- 2e. Migrate herb_regulatory_evidence (NO updated_at)
    UPDATE public.herb_regulatory_evidence
    SET herb_slug = v_dst.slug
    WHERE herb_slug = v_src.slug
      AND NOT EXISTS (
        SELECT 1
        FROM public.herb_regulatory_evidence k
        WHERE k.herb_slug = v_dst.slug
      );
    GET DIAGNOSTICS v_rc = ROW_COUNT;
    v_moved_rows := v_moved_rows + v_rc;

    DELETE FROM public.herb_regulatory_evidence
    WHERE herb_slug = v_src.slug;

    -- 2f. Migrate herb_monographs (if dst has none)
    UPDATE public.herb_monographs
    SET
      herb_id = v_dst.id,
      herb_slug = v_dst.slug,
      updated_at = now()
    WHERE herb_slug = v_src.slug
      AND NOT EXISTS (
        SELECT 1
        FROM public.herb_monographs k
        WHERE k.herb_slug = v_dst.slug OR k.herb_id = v_dst.id
      );
    GET DIAGNOSTICS v_rc = ROW_COUNT;
    v_moved_rows := v_moved_rows + v_rc;

    DELETE FROM public.herb_monographs
    WHERE herb_slug = v_src.slug;

    -- 2g. Migrate herb_pubmed_monographs (if dst has none)
    UPDATE public.herb_pubmed_monographs
    SET
      slug = v_dst.slug,
      updated_at = now()
    WHERE slug = v_src.slug
      AND NOT EXISTS (
        SELECT 1
        FROM public.herb_pubmed_monographs k
        WHERE k.slug = v_dst.slug
      );
    GET DIAGNOSTICS v_rc = ROW_COUNT;
    v_moved_rows := v_moved_rows + v_rc;

    DELETE FROM public.herb_pubmed_monographs
    WHERE slug = v_src.slug;

    -- 2h. Migrate herb_faqs (NO updated_at, NO ON CONFLICT)
    DELETE FROM public.herb_faqs d
    USING public.herb_faqs k
    WHERE d.herb_id = v_src.id
      AND k.herb_id = v_dst.id
      AND lower(trim(d.question)) = lower(trim(k.question));

    UPDATE public.herb_faqs
    SET herb_id = v_dst.id
    WHERE herb_id = v_src.id;
    GET DIAGNOSTICS v_rc = ROW_COUNT;
    v_moved_rows := v_moved_rows + v_rc;

    -- 2i. Migrate drug_interactions without colliding
    DELETE FROM public.drug_interactions d
    WHERE d.herb_id = v_src.id
      AND EXISTS (
        SELECT 1
        FROM public.drug_interactions e
        WHERE e.herb_id = v_dst.id
          AND (
            lower(trim(e.drug_name)) = lower(trim(d.drug_name))
            OR trim(both '-' from regexp_replace(lower(split_part(e.drug_name, ' (', 1)), '[^a-z0-9]+', '-', 'g'))
               = trim(both '-' from regexp_replace(lower(split_part(d.drug_name, ' (', 1)), '[^a-z0-9]+', '-', 'g'))
          )
      );

    UPDATE public.drug_interactions
    SET
      herb_id = v_dst.id,
      updated_at = now()
    WHERE herb_id = v_src.id;
    GET DIAGNOSTICS v_rc = ROW_COUNT;
    v_moved_rows := v_moved_rows + v_rc;

    -- 2j. Rewrite related_slugs references
    UPDATE public.herbs h
    SET
      related_slugs = ARRAY(
        SELECT DISTINCT CASE WHEN r = v_src.slug THEN v_dst.slug ELSE r END
        FROM unnest(COALESCE(h.related_slugs, ARRAY[]::text[])) AS r
        WHERE r IS NOT NULL
          AND trim(r) <> ''
          AND CASE WHEN r = v_src.slug THEN v_dst.slug ELSE r END <> h.slug
      ),
      updated_at = now()
    WHERE h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
      AND v_src.slug = ANY(COALESCE(h.related_slugs, ARRAY[]::text[]));

    -- 2k. Unpublish duplicate source & remove stale precomputed bundle
    UPDATE public.herbs
    SET
      is_published = false,
      updated_at = now()
    WHERE id = v_src.id
      AND is_published = true;
    GET DIAGNOSTICS v_rc = ROW_COUNT;
    v_moved_rows := v_moved_rows + v_rc;

    IF to_regclass('public.herb_page_bundles') IS NOT NULL THEN
      DELETE FROM public.herb_page_bundles WHERE slug = v_src.slug;
    END IF;

    IF v_moved_rows > 0 THEN
      INSERT INTO pg_temp.touched_herbs_00128 (slug)
      VALUES (v_dst.slug)
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
END $$;

-- =====================================================================
-- SECTION 3: Strip All 116 Quarantined Dangerous Botanical Slugs from
--            public.herbs.related_slugs (eliminates 191 toxic recs)
-- =====================================================================

DO $$
DECLARE
  v_dangerous_slugs text[] := ARRAY[
    'abrus-precatorius',
    'aconite-processed',
    'acokanthera',
    'aristolochia-clematitis',
    'aristolochia-debilis',
    'aristolochia-indica',
    'aristolochia-mollissima',
    'cipo-mil-homens',
    'ma-dou-ling',
    'cao-wu-analgesic',
    'chuan-wu-analgesic',
    'monkshood',
    'yellow-monkshood',
    'lamiaceae-pennyroyal',
    'pennyroyal-american',
    'atropa-belladonna-herb',
    'digitalis-purpurea-herb',
    'digitalis-lanata-herb',
    'conium-maculatum-herb',
    'cicuta-virosa',
    'nerium-oleander',
    'mandragora-officinarum-herb',
    'ricinus-communis',
    'strychnos-nux-vomica',
    'strychnos-ignatii',
    'taxus-baccata',
    'taxus-brevifolia',
    'taxus-chinensis',
    'colchicum-autumnale-herb',
    'colchicum-speciosum',
    'datura-stramonium',
    'datura-metel-herb',
    'henbane',
    'convallaria-majalis-herb',
    'strophanthus-gratus-herb',
    'strophanthus-hispidus',
    'veratrum-album-herb',
    'veratrum-viride',
    'veratrum-californicum',
    'gelsemium-elegans',
    'gelsemium-sempervirens',
    'podophyllum-peltatum-herb',
    'podophyllum-hexandrum-herb',
    'melanthium-virginicum',
    'amaryllis-belladonna',
    'pokeroot',
    'sassafras',
    'schoenocaulon-officinale',
    'secale-cornutum',
    'scilla-maritima',
    'senecio-aureus',
    'citrullus-colocynthis',
    'papaver-somniferum',
    'ignatia-amara',
    'duboisia-myoporoides',
    'daphne-mezereum',
    'apocynum-cannabinum',
    'pheasants-eye',
    'bittersweet-nightshade',
    'bryonia-alba',
    'calabar-bean',
    'thapsia-garganica',
    'wahoo-bark',
    'sanguinaria-canadensis-herb',
    'chenopodium-ambrosioides',
    'khat',
    'cotton-root-bark',
    'broom-herb',
    'betel-nut',
    'betel-leaf',
    'pareira-brava',
    'wild-ginger',
    'hagenia-abyssinica',
    'asclepias-syriaca',
    'piscidia-piscipula',
    'artemisia-maritima',
    'cheiranthus-cheiri',
    'cephalanthus-occidentalis',
    'christmas-rose',
    'jaborandi',
    'spigelia',
    'tripterygium-wilfordii',
    'bitter-almond',
    'cinnamomum-camphora',
    'chelidonium-majus',
    'kratom',
    'blue-cohosh-root',
    'lobelia-inflata',
    'tansy',
    'rue-herb',
    'gaulteria-wintergreen',
    'gobernadora',
    'ephedra-sinica',
    'germander',
    'corynanthe-yohimbe',
    'cinchona',
    'cinchona-calisaya',
    'prunus-serotina',
    'soapwort',
    'annona-muricata',
    'ranunculus-bulbosus',
    'anagallis-arvensis',
    'acalypha-indica',
    'stillingia-root',
    'vinca-major',
    'wild-indigo-root',
    'lycopodium-clavatum',
    'red-poppy-petals',
    'veronica-virginica',
    'leptandra-virginica',
    'european-mistletoe',
    'trailing-arbutus',
    'polygonum-punctatum',
    'aletris-farinosa',
    'false-unicorn',
    'partridge-berry'
  ]::text[];
BEGIN
  WITH upd AS (
    UPDATE public.herbs h
    SET
      related_slugs = COALESCE(ARRAY(
        SELECT r
        FROM unnest(COALESCE(h.related_slugs, ARRAY[]::text[])) WITH ORDINALITY AS t(r, ord)
        WHERE r IS NOT NULL
          AND trim(r) <> ''
          AND r <> ALL(v_dangerous_slugs)
        ORDER BY ord
      ), ARRAY[]::text[]),
      updated_at = now()
    WHERE h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
      AND EXISTS (
        SELECT 1
        FROM unnest(COALESCE(h.related_slugs, ARRAY[]::text[])) AS x
        WHERE x = ANY(v_dangerous_slugs)
      )
    RETURNING h.slug
  )
  INSERT INTO pg_temp.touched_herbs_00128 (slug)
  SELECT slug FROM upd ON CONFLICT DO NOTHING;
END $$;

-- =====================================================================
-- SECTION 4: Mark Touched Canonical Herbs needs_re_review & Refresh Bundles
-- =====================================================================

UPDATE public.herbs h
SET
  provenance = (COALESCE(h.provenance, '{}'::jsonb) - 'last_verified_at') || jsonb_build_object(
    'review_status', 'needs_re_review',
    'review_notes', 'Phase 2A LNHPD leakage cleanup, duplicate consolidation, and dangerous related_slugs removal (00128, 2026-12-14); awaiting personal human sign-off.'
  ),
  updated_at = now()
FROM pg_temp.touched_herbs_00128 t
WHERE h.slug = t.slug
  AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf');

DO $$
DECLARE
  v_count int;
BEGIN
  IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
    INSERT INTO public.herb_bundle_dirty (slug, queued_at)
    SELECT slug, now()
    FROM pg_temp.touched_herbs_00128
    ON CONFLICT (slug) DO UPDATE SET queued_at = excluded.queued_at;
  END IF;

  IF to_regprocedure('public.refresh_herb_page_bundles(integer)') IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM pg_temp.touched_herbs_00128;
    IF v_count > 0 THEN
      PERFORM public.refresh_herb_page_bundles(GREATEST(v_count + 10, 50));
    END IF;
  END IF;
END $$;

COMMIT;
