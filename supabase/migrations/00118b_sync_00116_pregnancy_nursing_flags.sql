-- 00118b_sync_00116_pregnancy_nursing_flags.sql
-- Post-00116 Safety Flag Reconciliation for Live Production verify-db Integrity
--
-- Root cause:
--   Migration 00116 added EMA / NCCIH / Cochrane 2023 supplement-safety cautions
--   for pregnancy and breastfeeding to acai-berry-antioxidant, amaranth, cranberry,
--   garlic, and ginger, while omitting explicit p_pregnancy_safe / p_nursing_safe
--   overrides on those 5 rows. Because HerbAlly's boolean pregnancy_safe and
--   nursing_safe flags represent concentrated medicinal supplement safety (not
--   culinary food amounts), verify-herb-database.ts (checkSafetyConflicts) rightly
--   flags pregnancy_safe=true / nursing_safe=true when contraindications warn
--   against concentrated supplements in pregnancy or lactation.
--
-- Scope:
--   1. Set pregnancy_safe = false, nursing_safe = false, pregnancy_safe_oral = false,
--      nursing_safe_oral = false on acai-berry-antioxidant, amaranth, garlic, ginger.
--   2. Set pregnancy_safe = false, pregnancy_safe_oral = false on cranberry
--      (leaving nursing_safe untouched and leaving part2.ts untouched).
--   3. Keep provenance.review_status = 'needs_re_review' (NEVER 'human_reviewed'),
--      enqueue touched slugs in herb_bundle_dirty, and refresh herb_page_bundles.
--
-- Guardrails:
--   - 100% idempotent; compatible with both full replay (00001-latest) and
--     targeted PG16 fixture (never modifies chamomile, fennel, or senna-leaf).

BEGIN;

CREATE TEMP TABLE IF NOT EXISTS pg_temp.touched_herbs_00118b (
  slug text PRIMARY KEY
) ON COMMIT DROP;

WITH upd AS (
  UPDATE public.herbs
  SET
    pregnancy_safe = false,
    nursing_safe = false,
    pregnancy_safe_oral = false,
    nursing_safe_oral = false,
    provenance = (COALESCE(provenance, '{}'::jsonb) - 'last_verified_at') || jsonb_build_object(
      'review_status', 'needs_re_review',
      'review_notes', 'Aligned supplement pregnancy_safe/nursing_safe flags with 00116 EMA/NCCIH cautions (00118b, 2026-12-09); culinary food distinction preserved in contraindications prose; awaiting personal human sign-off.'
    ),
    updated_at = now()
  WHERE slug IN ('acai-berry-antioxidant', 'amaranth', 'garlic', 'ginger')
    AND (
      pregnancy_safe IS DISTINCT FROM false
      OR nursing_safe IS DISTINCT FROM false
      OR pregnancy_safe_oral IS DISTINCT FROM false
      OR nursing_safe_oral IS DISTINCT FROM false
    )
  RETURNING slug
)
INSERT INTO pg_temp.touched_herbs_00118b (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

WITH upd AS (
  UPDATE public.herbs
  SET
    pregnancy_safe = false,
    pregnancy_safe_oral = false,
    provenance = (COALESCE(provenance, '{}'::jsonb) - 'last_verified_at') || jsonb_build_object(
      'review_status', 'needs_re_review',
      'review_notes', 'Aligned supplement pregnancy_safe flag with 00116 Cochrane 2023/NCCIH caution (00118b, 2026-12-09); part2.ts untouched; awaiting personal human sign-off.'
    ),
    updated_at = now()
  WHERE slug = 'cranberry'
    AND (
      pregnancy_safe IS DISTINCT FROM false
      OR pregnancy_safe_oral IS DISTINCT FROM false
    )
  RETURNING slug
)
INSERT INTO pg_temp.touched_herbs_00118b (slug)
SELECT slug FROM upd ON CONFLICT DO NOTHING;

DO $$
DECLARE
  v_count int;
BEGIN
  IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
    INSERT INTO public.herb_bundle_dirty (slug, queued_at)
    SELECT slug, now()
    FROM pg_temp.touched_herbs_00118b
    ON CONFLICT (slug) DO UPDATE SET queued_at = excluded.queued_at;
  END IF;

  IF to_regprocedure('public.refresh_herb_page_bundles(integer)') IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM pg_temp.touched_herbs_00118b;
    IF v_count > 0 THEN
      PERFORM public.refresh_herb_page_bundles(GREATEST(v_count + 10, 50));
    END IF;
  END IF;
END $$;

COMMIT;
