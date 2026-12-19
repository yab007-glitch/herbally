-- 00130b_cleanup_sibling_broken_citations.sql
-- Forward-only sibling citation cleanup following 00130 (which is already
-- committed in production). Replaces remaining dead/403/archived/unreachable
-- source URLs on non-Top-100 sibling rows across the 6 botanical slugs checked
-- by verify_expand_postconditions() (post-00130).
--
-- Guardrails:
--   - Never modifies 00130 itself.
--   - Never alters publication_status, clinical_action_status,
--     clinical_reviewer_id, or verified_at (awaiting licensed clinician sign-off).
--   - Touched non-fixture herbs stay flagged provenance.review_status = 'needs_re_review'.
--   - Excludes CI fixture herbs ('chamomile', 'fennel', 'senna-leaf') & fixture UUID.
--   - Balanced top-level BEGIN/COMMIT; PG16-safe syntax; 100% idempotent.

BEGIN;

CREATE TEMP TABLE IF NOT EXISTS pg_temp.touched_herbs_00130b (
  slug TEXT PRIMARY KEY
) ON COMMIT DROP;

-- 1) bitter-orange sibling rows (Cyclosporine, Saquinavir): replace 403 ODS WeightLoss URL
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    source = 'NIH NCCIH — Bitter Orange',
    source_url = 'https://www.nccih.nih.gov/health/bitter-orange',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'bitter-orange'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND COALESCE(di.source_url, '') LIKE '%ods.od.nih.gov/factsheets/WeightLoss-HealthProfessional%'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130b (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 2) nerium-oleander sibling rows (Beta-Blockers, Diuretics): replace archived StatPearls 30725648
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    source = 'PubMed — Toxicon 2010 (Oleander Cardiac Glycoside Toxicology Review)',
    source_url = 'https://pubmed.ncbi.nlm.nih.gov/20438743/',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'nerium-oleander'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND COALESCE(di.source_url, '') ~ '/30725648/?$'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130b (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 3) black-garlic sibling rows (Anticoagulants, Metformin, Warfarin): replace unreachable webprod URL
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    source = 'NIH NCCIH — Garlic / Health Canada Warning',
    source_url = 'https://www.nccih.nih.gov/health/garlic',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'black-garlic'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND COALESCE(di.source_url, '') LIKE '%webprod.hc-sc.gc.ca%'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130b (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 4) dong-quai sibling rows (Anticoagulants, Aspirin, HRT, Oral Contraceptives): replace unreachable webprod URL
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    source = 'MSK About Herbs — Dong Quai / Health Canada Warning',
    source_url = 'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/dong-quai',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'dong-quai'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND COALESCE(di.source_url, '') LIKE '%webprod.hc-sc.gc.ca%'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130b (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 5) echinacea-angustifolia sibling rows (Caffeine, Immunosuppressants): replace unreachable webprod URL
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    source = 'EMA HMPC — Echinaceae angustifoliae radix Monograph',
    source_url = 'https://www.ema.europa.eu/en/medicines/herbal/echinaceae-angustifoliae-radix',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'echinacea-angustifolia'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND COALESCE(di.source_url, '') LIKE '%webprod.hc-sc.gc.ca%'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130b (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- 6) echinacea-pallida sibling row (Immunosuppressants): replace unreachable webprod URL
WITH upd AS (
  UPDATE public.drug_interactions di
  SET
    source = 'EMA HMPC — Echinaceae pallidae radix Monograph',
    source_url = 'https://www.ema.europa.eu/en/medicines/herbal/echinaceae-pallidae-radix',
    updated_at = now()
  FROM public.herbs h
  WHERE di.herb_id = h.id
    AND di.id <> '44444444-4444-4444-4444-444444444444'::uuid
    AND h.slug = 'echinacea-pallida'
    AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
    AND COALESCE(di.source_url, '') LIKE '%webprod.hc-sc.gc.ca%'
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00130b (slug) SELECT slug FROM upd ON CONFLICT DO NOTHING;

-- Flag every touched non-fixture herb needs_re_review and refresh bundles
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
FROM pg_temp.touched_herbs_00130b t
WHERE h.slug = t.slug
  AND h.slug NOT IN ('chamomile', 'fennel', 'senna-leaf')
  AND COALESCE(h.provenance->>'review_status', '') IS DISTINCT FROM 'needs_re_review';

DO $$
DECLARE
  v_touched INTEGER := 0;
  v_refreshed INTEGER := 0;
BEGIN
  SELECT count(*) INTO v_touched FROM pg_temp.touched_herbs_00130b;

  IF v_touched > 0 THEN
    IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
      INSERT INTO public.herb_bundle_dirty (slug, queued_at)
      SELECT slug, now()
      FROM pg_temp.touched_herbs_00130b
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
