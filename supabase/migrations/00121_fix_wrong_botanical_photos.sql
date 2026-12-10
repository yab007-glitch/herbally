-- 00121_fix_wrong_botanical_photos.sql
-- Wave 2 Workstream A: Replace 5 verified wrong botanical photos with
-- species-verified, commercial-safe (CC0 / CC BY / CC BY-SA) images and full
-- attribution metadata in provenance->'image'.
--
-- Scope (5 published herbs):
--   1. citrus-limonum (Citrus × limon / historical C. limonum):
--      Replaced Lime_Blossom.jpg (wrong species — lime blossom) with a verified
--      ripe lemon on branch photo (Vyacheslav Argenberg, CC BY 4.0, Wikimedia Commons;
--      distinct from citrus-limon / lemon-peel P1030323.JPG).
--   2. yellow-dock-root (Rumex crispus):
--      Replaced bacterial micrograph Tetrads_of_bacterium_Micrococcus_luteus_...jpg
--      with a verified Rumex crispus botanical photo (Olivier Pichard, CC BY-SA 3.0,
--      Wikimedia Commons).
--   3. pareira-brava (True Pareira brava — Chondrodendron tomentosum Ruiz & Pav.):
--      Replaced False_Pareira_Brava_(9583874682).jpg (Cissampelos pareira, wrong species)
--      with Plate 11 of R. Bentley & H. Trimen, Medicinal Plants (1880), lithographed by
--      David Blair and explicitly titled "CHONDRODENDRON TOMENTOSUM, Ruiz & Pav."
--      (Wellcome Collection L0019166 via Wikimedia Commons, CC BY 4.0).
--   4. castanea-vesca (American chestnut — Castanea dentata, historical synonym
--      Castanea vesca var. americana):
--      Replaced Castanea_sativa_001.jpg (European sweet chestnut) with a verified
--      Castanea dentata flowering branch photo from Skaneateles Conservation Area, NY
--      (Randy Nonenmacher, CC BY-SA 3.0, Wikimedia Commons).
--   5. codonopsis-tangshen (Codonopsis tangshen Oliv.):
--      Replaced Codonopsis_pilosula_flowers.jpg (different species already used on
--      codonopsis) with Smithsonian National Museum of Natural History (US National
--      Herbarium) specimen US 596847 (collected by E. H. Wilson in Xingshan, Hubei,
--      China; confirmed Codonopsis tangshen Oliver by Jun-Soo Han, Kangwon National
--      University, Jan 2014; GBIF occurrence 1802557768, CC0 1.0). Zero commercial-safe
--      wild photographs of C. tangshen exist on Wikimedia Commons or iNaturalist.
--
-- Guardrails:
--   - 100% idempotent; updates only when image_url or image attribution differs.
--   - Uses British spelling `licence` and `licence_url` matching page.tsx & contradictions.sql.
--   - Preserves provenance.review_status = 'needs_re_review' (NEVER 'human_reviewed').
--   - Compatible with both full replay (00001-latest) and targeted PG16 fixture.

BEGIN;

UPDATE public.herbs AS h
SET
  image_url = v.new_url,
  provenance = jsonb_set(
    jsonb_set(
      COALESCE(h.provenance, '{}'::jsonb) - 'last_verified_at',
      '{image}',
      v.image_meta,
      true
    ),
    '{review_status}',
    '"needs_re_review"'::jsonb,
    true
  ),
  updated_at = now()
FROM (
  VALUES
    (
      'citrus-limonum',
      'https://upload.wikimedia.org/wikipedia/commons/5/59/Lemon%2C_Lemon_tree%2C_Florence%2C_Italy.jpg',
      '{"url":"https://upload.wikimedia.org/wikipedia/commons/5/59/Lemon%2C_Lemon_tree%2C_Florence%2C_Italy.jpg","credit":"Vyacheslav Argenberg (vascoplanet.com) — CC BY 4.0","licence":"CC BY 4.0","licence_url":"https://creativecommons.org/licenses/by/4.0","source":"https://commons.wikimedia.org/wiki/File:Lemon,_Lemon_tree,_Florence,_Italy.jpg","publisher":"Wikimedia Commons","retrieved_at":"2026-12-10","file":"Lemon, Lemon tree, Florence, Italy.jpg"}'::jsonb
    ),
    (
      'yellow-dock-root',
      'https://upload.wikimedia.org/wikipedia/commons/d/d6/Rumex_crispus_vallee-de-grace-amiens_80_12062007_3.jpg',
      '{"url":"https://upload.wikimedia.org/wikipedia/commons/d/d6/Rumex_crispus_vallee-de-grace-amiens_80_12062007_3.jpg","credit":"Olivier Pichard — CC BY-SA 3.0","licence":"CC BY-SA 3.0","licence_url":"https://creativecommons.org/licenses/by-sa/3.0","source":"https://commons.wikimedia.org/wiki/File:Rumex_crispus_vallee-de-grace-amiens_80_12062007_3.jpg","publisher":"Wikimedia Commons","retrieved_at":"2026-12-10","file":"Rumex_crispus_vallee-de-grace-amiens_80_12062007_3.jpg"}'::jsonb
    ),
    (
      'pareira-brava',
      'https://upload.wikimedia.org/wikipedia/commons/f/f0/R._Bentley_%26_H._Trimen%2C_Medicinal_Plants_Wellcome_L0019166.jpg',
      '{"url":"https://upload.wikimedia.org/wikipedia/commons/f/f0/R._Bentley_%26_H._Trimen%2C_Medicinal_Plants_Wellcome_L0019166.jpg","credit":"David Blair (in R. Bentley & H. Trimen, Medicinal Plants, 1880; Wellcome Collection) — CC BY 4.0","licence":"CC BY 4.0","licence_url":"https://creativecommons.org/licenses/by/4.0","source":"https://commons.wikimedia.org/wiki/File:R._Bentley_%26_H._Trimen,_Medicinal_Plants_Wellcome_L0019166.jpg","publisher":"Wikimedia Commons","retrieved_at":"2026-12-10","file":"R._Bentley_&_H._Trimen,_Medicinal_Plants_Wellcome_L0019166.jpg"}'::jsonb
    ),
    (
      'castanea-vesca',
      'https://upload.wikimedia.org/wikipedia/commons/c/cc/Castanea_dentata_3142.jpg',
      '{"url":"https://upload.wikimedia.org/wikipedia/commons/c/cc/Castanea_dentata_3142.jpg","credit":"Randy Nonenmacher — CC BY-SA 3.0","licence":"CC BY-SA 3.0","licence_url":"https://creativecommons.org/licenses/by-sa/3.0","source":"https://commons.wikimedia.org/wiki/File:Castanea_dentata_3142.jpg","publisher":"Wikimedia Commons","retrieved_at":"2026-12-10","file":"Castanea_dentata_3142.jpg"}'::jsonb
    ),
    (
      'codonopsis-tangshen',
      'https://collections.nmnh.si.edu/media/?i=12298375&h=2000',
      '{"url":"https://collections.nmnh.si.edu/media/?i=12298375&h=2000","credit":"E. H. Wilson (US National Herbarium, Smithsonian NMNH, US 596847) — CC0","licence":"CC0","licence_url":"https://creativecommons.org/publicdomain/zero/1.0/","source":"https://www.gbif.org/occurrence/1802557768","publisher":"Smithsonian NMNH via GBIF","retrieved_at":"2026-12-10","file":"US_596847_02709782.jpg"}'::jsonb
    )
) AS v(slug, new_url, image_meta)
WHERE h.slug = v.slug
  AND (
    h.image_url IS DISTINCT FROM v.new_url
    OR h.provenance->'image' IS DISTINCT FROM v.image_meta
  );

DO $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.herbs
  WHERE slug IN (
    'citrus-limonum',
    'yellow-dock-root',
    'pareira-brava',
    'castanea-vesca',
    'codonopsis-tangshen'
  );

  IF v_count > 0 THEN
    IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
      INSERT INTO public.herb_bundle_dirty (slug, queued_at)
      SELECT slug, now()
      FROM public.herbs
      WHERE slug IN (
        'citrus-limonum',
        'yellow-dock-root',
        'pareira-brava',
        'castanea-vesca',
        'codonopsis-tangshen'
      )
      ON CONFLICT (slug) DO UPDATE SET queued_at = EXCLUDED.queued_at;
    END IF;

    IF to_regprocedure('public.refresh_herb_page_bundles(integer)') IS NOT NULL THEN
      PERFORM public.refresh_herb_page_bundles(50);
    END IF;
  END IF;
END $$;

COMMIT;
