-- 00124_backfill_missing_citation_sources.sql
-- Root-cause data fix for Sentry HERBALLY-1S:
--   Migration 00114 backfilled empty herbs.citations arrays from cite_seed
--   whose JSONB objects omitted the "source" property (for example
--   plagianthus-regius and black-cumin-anatolian, plus any unpublished rows with
--   the same shape). When CitationsList began calling
--   localizeSourceName(citation.source, locale), undefined citation.source
--   threw TypeError: Cannot read properties of undefined (reading 'trim').
--
-- This migration idempotently infers and sets "source" on every object element
-- in public.herbs.citations (published and unpublished) whose "source" key is
-- missing, non-string, or blank, preserving all existing JSON keys and array
-- ordering, keeping review_status at needs_re_review, and refreshing touched
-- herb_page_bundles.

BEGIN;

CREATE TEMP TABLE pg_temp.touched_herbs_00124 (
  slug TEXT PRIMARY KEY
) ON COMMIT DROP;

WITH upd AS (
  UPDATE public.herbs h
  SET
    citations = COALESCE((
      SELECT jsonb_agg(
        CASE
          WHEN jsonb_typeof(elem) = 'object'
            AND (
              jsonb_typeof(elem->'source') IS DISTINCT FROM 'string'
              OR length(trim(COALESCE(elem->>'source', ''))) = 0
            )
          THEN
            elem || jsonb_build_object(
              'source',
              CASE
                WHEN length(trim(COALESCE(elem->>'pmid', ''))) > 0
                  OR COALESCE(elem->>'url', '') ~* 'pubmed\.ncbi\.nlm\.nih\.gov|ncbi\.nlm\.nih\.gov/pubmed'
                  THEN 'PubMed'
                WHEN COALESCE(elem->>'url', '') ~* 'europepmc\.org'
                  THEN 'Europe PMC'
                WHEN COALESCE(elem->>'url', '') ~* 'pubchem\.ncbi\.nlm\.nih\.gov'
                  THEN 'PubChem'
                WHEN COALESCE(elem->>'url', '') ~* 'clinicaltrials\.gov'
                  THEN 'ClinicalTrials.gov'
                WHEN COALESCE(elem->>'url', '') ~* 'ema\.europa\.eu'
                  THEN 'European Medicines Agency (HMPC)'
                WHEN COALESCE(elem->>'url', '') ~* 'canada\.ca|hc-sc\.gc\.ca'
                  THEN 'Health Canada'
                WHEN COALESCE(elem->>'url', '') ~* 'nccih\.nih\.gov'
                  THEN 'NCCIH (NIH)'
                WHEN COALESCE(elem->>'url', '') ~* 'ods\.od\.nih\.gov'
                  THEN 'NIH ODS'
                WHEN COALESCE(elem->>'url', '') ~* 'ncbi\.nlm\.nih\.gov/books/NBK54'
                  THEN 'LiverTox'
                WHEN COALESCE(elem->>'url', '') ~* 'who\.int'
                  THEN 'WHO Monographs'
                ELSE 'Primary literature'
              END
            )
          ELSE elem
        END
        ORDER BY ord
      )
      FROM jsonb_array_elements(h.citations) WITH ORDINALITY AS t(elem, ord)
    ), h.citations),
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
  WHERE jsonb_typeof(h.citations) = 'array'
    AND EXISTS (
      SELECT 1
      FROM jsonb_array_elements(h.citations) AS elem
      WHERE jsonb_typeof(elem) = 'object'
        AND (
          jsonb_typeof(elem->'source') IS DISTINCT FROM 'string'
          OR length(trim(COALESCE(elem->>'source', ''))) = 0
        )
    )
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00124 (slug)
SELECT slug FROM upd
ON CONFLICT (slug) DO NOTHING;

DO $$
DECLARE
  v_touched INTEGER := 0;
  v_refreshed INTEGER := 0;
BEGIN
  SELECT count(*) INTO v_touched FROM pg_temp.touched_herbs_00124;

  IF v_touched > 0 THEN
    IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
      INSERT INTO public.herb_bundle_dirty (slug, queued_at)
      SELECT slug, now()
      FROM pg_temp.touched_herbs_00124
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
