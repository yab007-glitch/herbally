-- 00119_dedupe_berberine_shilajit_california_poppy_acai.sql
-- Consolidate remaining duplicate botanical slugs into canonical entries:
--   1. berberine-metabolic -> berberine (+ orphan 00114:487 citations from berberine-metabolic-v2)
--   2. shilajit-tibetan (and optional shilajit) -> shilajit-mineral
--   3. california-poppy-tea -> eschscholzia-californica-herb
--      (migrates its 2 drug_interactions rows + Health Canada monograph;
--       removes accidental Berberine PMID 27671811 from eschscholzia-californica-herb)
--   4. euterpe-oleracea-mart-arecaceae -> acai-berry-antioxidant
--
-- Guardrails:
--   - Compatible with BOTH full migration replay (00001-latest) AND targeted PG16 fixture:
--       * NO updated_at on herb_faqs, herb_monograph_sources, or herb_regulatory_evidence
--       * NO ON CONFLICT (herb_id, question) on herb_faqs
--       * NO ON CONFLICT (herb_slug, source) on herb_monograph_sources
--       * NEVER mutates chamomile, fennel, or senna-leaf
--       * NEVER sets review_status = 'human_reviewed' (canonical rows stay needs_re_review)
--   - Zero PG16 regex lookbehinds; balanced BEGIN/COMMIT; 100% idempotent

BEGIN;

CREATE TEMP TABLE IF NOT EXISTS pg_temp.touched_herbs_00119 (
  slug text PRIMARY KEY
) ON COMMIT DROP;

-- =====================================================================
-- SECTION 1: Consolidate Duplicate Herb Slugs into Canonical Rows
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
        ('berberine-metabolic', 'berberine'),
        ('shilajit-tibetan', 'shilajit-mineral'),
        ('shilajit', 'shilajit-mineral'),
        ('california-poppy-tea', 'eschscholzia-californica-herb'),
        ('euterpe-oleracea-mart-arecaceae', 'acai-berry-antioxidant')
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

    IF v_dst.slug IN ('chamomile', 'fennel', 'senna-leaf') THEN
      CONTINUE;
    END IF;

    -- 1a. Merge citations (deduped by PMID / URL / title; exclude known bad PMIDs on California poppy)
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
      WHERE NOT (
        v_dst.slug = 'eschscholzia-californica-herb'
        AND (
          COALESCE(c->>'pmid', '') IN ('27671811', '30839214')
          OR COALESCE(c->>'url', '') ~ 'pubmed\.ncbi\.nlm\.nih\.gov/(27671811|30839214)(/|$)'
        )
      )
    ),
    deduped AS (
      SELECT DISTINCT ON (dedup_key) c, src_ord, ord
      FROM filtered
      ORDER BY dedup_key, src_ord, ord
    )
    SELECT COALESCE(jsonb_agg(c ORDER BY src_ord, ord), '[]'::jsonb)
    INTO v_merged_citations
    FROM deduped;

    -- 1b. Merge provenance->sources and provenance->verified_sources without duplicates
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

    -- 1c. Update canonical herb metadata (add view_count ONLY while src is still published for idempotency)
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

    -- 1d. Migrate herb_monograph_sources (NO updated_at, NO ON CONFLICT (herb_slug, source))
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

    -- 1e. Migrate herb_regulatory_evidence (NO updated_at)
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

    -- 1f. Migrate herb_monographs (if dst has none)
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

    -- 1g. Migrate herb_pubmed_monographs (if dst has none)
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

    -- 1h. Migrate herb_faqs (NO updated_at, NO ON CONFLICT (herb_id, question))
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

    -- 1i. Migrate drug_interactions (dedup by exact drug_name and canonical drug slug to avoid collisions)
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

    -- 1j. Rewrite related_slugs across all herbs referencing the merged duplicate slug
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

    -- 1k. Unpublish merged duplicate row and remove any stale precomputed bundle for it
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
      INSERT INTO pg_temp.touched_herbs_00119 (slug)
      VALUES (v_dst.slug)
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
END $$;

-- =====================================================================
-- SECTION 2: Migrate Orphan Citations from berberine-metabolic-v2 (00114:487) -> berberine
-- =====================================================================

DO $$
DECLARE
  v_dst RECORD;
  v_v2_citations jsonb := '[]'::jsonb;
  v_seed_citations jsonb := '[
    {"title":"Berberine HCl and diacerein loaded dual delivery transferosomes: Formulation and optimization using Box-Behnken design","authors":"Singh S, Awasthi R","year":2024,"journal":"ADMET DMPK","pmid":"39091899","source":"PubMed","url":"https://pubmed.ncbi.nlm.nih.gov/39091899/"},
    {"title":"Polyherbal dietary supplementation for prediabetic adults: study protocol for a randomized controlled trial","authors":"Feinberg T, Wieland LS, Miller LE","year":2019,"journal":"Trials","pmid":"30616613","source":"PubMed","url":"https://pubmed.ncbi.nlm.nih.gov/30616613/"},
    {"title":"Interaction of baicalin with berberine for glucose uptake in 3T3-L1 adipocytes and HepG2 hepatocytes","authors":"Zhang CH, Yu RY, Liu YH","year":2014,"journal":"J Ethnopharmacol","pmid":"24361332","source":"PubMed","url":"https://pubmed.ncbi.nlm.nih.gov/24361332/"}
  ]'::jsonb;
  v_merged jsonb;
BEGIN
  SELECT id, slug, citations
  INTO v_dst
  FROM public.herbs
  WHERE slug = 'berberine';

  IF v_dst.id IS NULL THEN
    RETURN;
  END IF;

  SELECT COALESCE(citations, '[]'::jsonb)
  INTO v_v2_citations
  FROM public.herbs
  WHERE slug = 'berberine-metabolic-v2';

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
        WHEN jsonb_typeof(COALESCE(v_v2_citations, '[]'::jsonb)) = 'array'
        THEN COALESCE(v_v2_citations, '[]'::jsonb)
        ELSE '[]'::jsonb
      END
    ) WITH ORDINALITY AS t(c, ord)
    UNION ALL
    SELECT c, 3 AS src_ord, ord
    FROM jsonb_array_elements(v_seed_citations) WITH ORDINALITY AS t(c, ord)
  ),
  deduped AS (
    SELECT DISTINCT ON (
      COALESCE(
        NULLIF(trim(c->>'pmid'), ''),
        NULLIF(trim(c->>'url'), ''),
        NULLIF(lower(trim(c->>'title')), ''),
        c::text
      )
    ) c, src_ord, ord
    FROM combined
    ORDER BY
      COALESCE(
        NULLIF(trim(c->>'pmid'), ''),
        NULLIF(trim(c->>'url'), ''),
        NULLIF(lower(trim(c->>'title')), ''),
        c::text
      ),
      src_ord,
      ord
  )
  SELECT COALESCE(jsonb_agg(c ORDER BY src_ord, ord), '[]'::jsonb)
  INTO v_merged
  FROM deduped;

  IF COALESCE(v_dst.citations, '[]'::jsonb) IS DISTINCT FROM v_merged THEN
    UPDATE public.herbs
    SET
      citations = v_merged,
      updated_at = now()
    WHERE id = v_dst.id;

    INSERT INTO pg_temp.touched_herbs_00119 (slug)
    VALUES ('berberine')
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

-- =====================================================================
-- SECTION 3: Remove Accidental Berberine Citation (PMID 27671811, 00114:761)
--            from eschscholzia-californica-herb
-- =====================================================================

WITH upd AS (
  UPDATE public.herbs h
  SET
    citations = COALESCE((
      SELECT jsonb_agg(c ORDER BY ord)
      FROM jsonb_array_elements(COALESCE(h.citations, '[]'::jsonb)) WITH ORDINALITY AS t(c, ord)
      WHERE COALESCE(c->>'pmid', '') NOT IN ('27671811', '30839214')
        AND COALESCE(c->>'url', '') !~ 'pubmed\.ncbi\.nlm\.nih\.gov/(27671811|30839214)(/|$)'
    ), '[]'::jsonb),
    updated_at = now()
  WHERE h.slug = 'eschscholzia-californica-herb'
    AND jsonb_typeof(COALESCE(h.citations, '[]'::jsonb)) = 'array'
    AND EXISTS (
      SELECT 1
      FROM jsonb_array_elements(COALESCE(h.citations, '[]'::jsonb)) x
      WHERE COALESCE(x->>'pmid', '') IN ('27671811', '30839214')
         OR COALESCE(x->>'url', '') ~ 'pubmed\.ncbi\.nlm\.nih\.gov/(27671811|30839214)(/|$)'
    )
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00119 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.herb_pubmed_monographs m
  SET
    citations = COALESCE((
      SELECT jsonb_agg(c ORDER BY ord)
      FROM jsonb_array_elements(COALESCE(m.citations, '[]'::jsonb)) WITH ORDINALITY AS t(c, ord)
      WHERE COALESCE(c->>'pmid', '') NOT IN ('27671811', '30839214')
        AND COALESCE(c->>'url', '') !~ 'pubmed\.ncbi\.nlm\.nih\.gov/(27671811|30839214)(/|$)'
    ), '[]'::jsonb),
    pmids = COALESCE(ARRAY(
      SELECT p
      FROM unnest(COALESCE(m.pmids, '{}'::text[])) AS p
      WHERE p NOT IN ('27671811', '30839214')
    ), '{}'::text[]),
    updated_at = now()
  WHERE m.slug = 'eschscholzia-californica-herb'
    AND (
      (
        jsonb_typeof(COALESCE(m.citations, '[]'::jsonb)) = 'array'
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements(COALESCE(m.citations, '[]'::jsonb)) x
          WHERE COALESCE(x->>'pmid', '') IN ('27671811', '30839214')
             OR COALESCE(x->>'url', '') ~ 'pubmed\.ncbi\.nlm\.nih\.gov/(27671811|30839214)(/|$)'
        )
      )
      OR '27671811' = ANY(COALESCE(m.pmids, '{}'::text[]))
      OR '30839214' = ANY(COALESCE(m.pmids, '{}'::text[]))
    )
  RETURNING m.slug
)
INSERT INTO pg_temp.touched_herbs_00119 (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- =====================================================================
-- SECTION 4: Mark Canonical Touched Herbs needs_re_review & Refresh Bundles
-- =====================================================================

UPDATE public.herbs h
SET
  provenance = (COALESCE(h.provenance, '{}'::jsonb) - 'last_verified_at') || jsonb_build_object(
    'review_status', 'needs_re_review',
    'review_notes', 'Duplicate botanical slug consolidation (berberine, shilajit, California poppy, acai) and citation cleanup (00119, 2026-12-09); awaiting personal human sign-off.'
  ),
  updated_at = now()
FROM pg_temp.touched_herbs_00119 t
WHERE h.slug = t.slug
  AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf');

DO $$
DECLARE
  v_count int;
BEGIN
  IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
    INSERT INTO public.herb_bundle_dirty (slug, queued_at)
    SELECT slug, now()
    FROM pg_temp.touched_herbs_00119
    ON CONFLICT (slug) DO UPDATE SET queued_at = excluded.queued_at;
  END IF;

  IF to_regprocedure('public.refresh_herb_page_bundles(integer)') IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM pg_temp.touched_herbs_00119;
    IF v_count > 0 THEN
      PERFORM public.refresh_herb_page_bundles(GREATEST(v_count + 10, 50));
    END IF;
  END IF;
END $$;

COMMIT;
