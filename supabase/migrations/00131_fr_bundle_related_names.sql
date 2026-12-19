-- 00131_fr_bundle_related_names.sql
-- Expand-safe Phase 3 localization migration:
-- Include French display names (`name_fr`) on `v_prev`, `v_next`, `v_symptom_peers`,
-- and `v_related` inside `public.build_herb_page_bundle(text)`, and refresh stored
-- `public.herb_page_bundles` rows so French `/fr/herbs/[slug]` internal link rails
-- and related-herb cards stop leaking English common names.
--
-- Guardrails:
--   - Preserves all 00100/00122 pediatric redaction filters and `redact_herb_page_bundle()`.
--   - Preserves SECURITY INVOKER + REVOKE ALL / GRANT EXECUTE TO service_role.
--   - Never modifies `human_reviewed`, `clinician_approved`, or `publication_status`.
--   - Balanced top-level BEGIN/COMMIT; PG16-safe syntax; 100% idempotent.

BEGIN;

CREATE OR REPLACE FUNCTION public.build_herb_page_bundle(p_slug text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_herb record;
  v_category jsonb;
  v_interactions jsonb;
  v_prev jsonb;
  v_next jsonb;
  v_symptom_peers jsonb;
  v_related jsonb;
  v_payload jsonb;
BEGIN
  SELECT * INTO v_herb
  FROM public.herbs
  WHERE slug = p_slug AND is_published
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF v_herb.category_id IS NOT NULL THEN
    SELECT to_jsonb(c) INTO v_category
    FROM public.herb_categories c
    WHERE c.id = v_herb.category_id
    LIMIT 1;
  END IF;

  SELECT coalesce(jsonb_agg(to_jsonb(di)), '[]'::jsonb)
  INTO v_interactions
  FROM public.drug_interactions di
  WHERE di.herb_id = v_herb.id;

  SELECT jsonb_build_object(
    'slug', p.slug,
    'name', p.name,
    'name_fr', NULLIF(btrim(COALESCE(NULLIF(p.name_fr, ''), p.translations->'fr'->>'name')), ''),
    'scientific_name', p.scientific_name
  )
  INTO v_prev
  FROM public.herbs p
  WHERE p.is_published AND p.name < v_herb.name AND p.slug <> p_slug
  ORDER BY p.name DESC
  LIMIT 1;

  SELECT jsonb_build_object(
    'slug', n.slug,
    'name', n.name,
    'name_fr', NULLIF(btrim(COALESCE(NULLIF(n.name_fr, ''), n.translations->'fr'->>'name')), ''),
    'scientific_name', n.scientific_name
  )
  INTO v_next
  FROM public.herbs n
  WHERE n.is_published AND n.name > v_herb.name AND n.slug <> p_slug
  ORDER BY n.name ASC
  LIMIT 1;

  IF v_herb.symptom_keywords IS NOT NULL AND cardinality(v_herb.symptom_keywords) > 0 THEN
    SELECT coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb)
    INTO v_symptom_peers
    FROM (
      SELECT
        h2.slug,
        h2.name,
        NULLIF(btrim(COALESCE(NULLIF(h2.name_fr, ''), h2.translations->'fr'->>'name')), '') AS name_fr,
        h2.scientific_name
      FROM public.herbs h2
      WHERE h2.is_published
        AND h2.slug <> p_slug
        AND h2.symptom_keywords @> v_herb.symptom_keywords[1:least(2, cardinality(v_herb.symptom_keywords))]
      LIMIT 6
    ) p;
  ELSE
    v_symptom_peers := '[]'::jsonb;
  END IF;

  IF v_herb.related_slugs IS NOT NULL AND cardinality(v_herb.related_slugs) > 0 THEN
    SELECT coalesce(
      jsonb_agg(
        jsonb_build_object(
          'name', r.name,
          'name_fr', NULLIF(btrim(COALESCE(NULLIF(r.name_fr, ''), r.translations->'fr'->>'name')), ''),
          'slug', r.slug,
          'scientific_name', r.scientific_name
        )
        ORDER BY array_position(v_herb.related_slugs, r.slug)
      ),
      '[]'::jsonb
    )
    INTO v_related
    FROM public.herbs r
    WHERE r.is_published AND r.slug = ANY(v_herb.related_slugs);
  END IF;

  IF v_related IS NULL OR jsonb_array_length(v_related) = 0 THEN
    SELECT coalesce(
      jsonb_agg(
        jsonb_build_object(
          'name', elem->>'name',
          'name_fr', NULLIF(elem->>'name_fr', ''),
          'slug', elem->>'slug',
          'scientific_name', elem->>'scientific_name'
        )
      ),
      '[]'::jsonb
    )
    INTO v_related
    FROM (
      SELECT elem FROM jsonb_array_elements(v_symptom_peers) AS elem LIMIT 3
    ) sub;
  END IF;

  v_payload := jsonb_build_object(
    'herb', to_jsonb(v_herb) || jsonb_build_object(
      'herb_categories', v_category,
      'drug_interactions', v_interactions
    ),
    'regulatory', (
      SELECT to_jsonb(r)
      FROM public.herb_regulatory_evidence r
      WHERE r.herb_slug = p_slug
      LIMIT 1
    ),
    'monograph', (
      SELECT to_jsonb(m)
      FROM public.herb_monographs m
      WHERE m.herb_slug = p_slug AND m.status = 'published'
      LIMIT 1
    ),
    'sources', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'source', s.source,
        'licence', s.licence,
        'attribution', s.attribution,
        'url', s.url,
        'claims', s.claims,
        'safety', s.safety,
        'doses', s.doses,
        'monograph_date', s.monograph_date,
        'translations', COALESCE(s.translations, '{}'::jsonb)
      ) ORDER BY s.source)
      FROM public.herb_monograph_sources s
      WHERE s.herb_slug = p_slug
    ), '[]'::jsonb),
    'pubmed', (
      SELECT to_jsonb(p)
      FROM public.herb_pubmed_monographs p
      WHERE p.slug = p_slug
        AND COALESCE(p.status, 'compiled') IN ('compiled', 'reviewed')
      LIMIT 1
    ),
    'faqs', coalesce((
      SELECT jsonb_agg(to_jsonb(f) ORDER BY f.sort_order)
      FROM (
        SELECT question, answer, category, translations, sort_order
        FROM public.herb_faqs
        WHERE herb_id = v_herb.id
        ORDER BY sort_order
        LIMIT 6
      ) f
    ), '[]'::jsonb),
    'related', coalesce(v_related, '[]'::jsonb),
    'neighbours', jsonb_build_object('prev', v_prev, 'next', v_next),
    'symptom_peers', v_symptom_peers
  );

  RETURN public.redact_herb_page_bundle(v_payload);
END;
$function$;

REVOKE ALL ON FUNCTION public.build_herb_page_bundle(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.build_herb_page_bundle(text) TO service_role;

DO $$
DECLARE
  v_n int;
BEGIN
  IF to_regclass('public.herb_bundle_dirty') IS NOT NULL AND to_regclass('public.herb_page_bundles') IS NOT NULL THEN
    SET LOCAL statement_timeout = '180000';
    INSERT INTO public.herb_bundle_dirty (slug, queued_at)
    SELECT h.slug, now()
    FROM public.herbs h
    WHERE h.is_published = true
    ON CONFLICT (slug) DO UPDATE SET queued_at = EXCLUDED.queued_at;

    IF to_regprocedure('public.refresh_herb_page_bundles(integer)') IS NOT NULL THEN
      LOOP
        v_n := public.refresh_herb_page_bundles(500);
        EXIT WHEN v_n = 0;
      END LOOP;
    END IF;
  END IF;
END $$;

COMMIT;
