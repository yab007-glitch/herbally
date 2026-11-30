#!/usr/bin/env node
/**
 * Generate idempotent migration 00113_clinicaltrials_nhpid_and_source_sync.sql
 * combining:
 *   1. Completed adult ClinicalTrials.gov clinical trials
 *   2. Missing Health Canada NHPID single-ingredient monographs
 *   3. Bidirectional NCCIH synonym syncing
 *   4. Provenance source array sync (including EMA/ClinicalTrials/HC/NCCIH/LiverTox)
 *   5. Explicit dirty-queue flush + refresh_herb_page_bundles for all monograph herbs
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const SCRATCH_DIR =
  "/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/scratch";
const CTGOV_PATH = path.join(SCRATCH_DIR, "clinicaltrials-harvest.json");
const HC_PATH = path.join(SCRATCH_DIR, "nhpid-gaps-harvest.json");
const OUT_SQL = path.join(
  ROOT,
  "supabase/migrations/00113_clinicaltrials_nhpid_and_source_sync.sql"
);

const sqlStr = (v) =>
  v === null || v === undefined ? "NULL" : `'${String(v).replace(/'/g, "''")}'`;
const sqlJsonb = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
const sqlTextArr = (arr) =>
  arr && arr.length > 0
    ? `ARRAY[${arr.map(sqlStr).join(", ")}]::text[]`
    : "NULL::text[]";

const todayIso = new Date().toISOString().slice(0, 10);
const ctgov = JSON.parse(readFileSync(CTGOV_PATH, "utf8")).records ?? [];
const hcGaps = JSON.parse(readFileSync(HC_PATH, "utf8")).records ?? [];

const lines = [
  "-- 00113_clinicaltrials_nhpid_and_source_sync.sql",
  `-- Seeds ${ctgov.length} ClinicalTrials.gov clinical trial summaries, ${hcGaps.length} Health Canada NHPID gap monographs,`,
  "-- bidirectional NCCIH synonym rows, provenance->sources backfill, and bundle refresh.",
  "",
  "BEGIN;",
  "",
  "-- 1. Ensure trg_herb_monograph_sources_bundle_dirty trigger is active on herb_monograph_sources",
  "DO $$",
  "BEGIN",
  "  IF to_regclass('public.herb_monograph_sources') IS NOT NULL",
  "     AND to_regprocedure('public.mark_herb_bundle_dirty()') IS NOT NULL THEN",
  "    DROP TRIGGER IF EXISTS trg_herb_monograph_sources_bundle_dirty ON public.herb_monograph_sources;",
  "    CREATE TRIGGER trg_herb_monograph_sources_bundle_dirty",
  "      AFTER INSERT OR UPDATE OR DELETE ON public.herb_monograph_sources",
  "      FOR EACH ROW EXECUTE FUNCTION public.mark_herb_bundle_dirty();",
  "  END IF;",
  "END $$;",
  "",
];

if (ctgov.length > 0) {
  lines.push(
    "-- 2. Insert ClinicalTrials.gov completed adult-eligible interventional study summaries",
    "WITH ct_seed (herb_slug, url, monograph_date, claims, safety) AS (",
    "  VALUES"
  );
  lines.push(
    ctgov
      .map(
        (r) =>
          `  (${sqlStr(r.slug)}, ${sqlStr(r.url)}, ${
            r.monograph_date
              ? `${sqlStr(r.monograph_date)}::date`
              : "NULL::date"
          }, ${sqlJsonb(r.claims)}, ${sqlJsonb(r.safety)})`
      )
      .join(",\n")
  );
  lines.push(
    ")",
    "INSERT INTO public.herb_monograph_sources (",
    "  herb_slug, source, licence, attribution, url,",
    "  claims, safety, doses, generation_method, monograph_date, retrieved_at",
    ")",
    "SELECT",
    "  s.herb_slug,",
    "  'ClinicalTrials.gov',",
    "  'public-domain',",
    "  'ClinicalTrials.gov, National Library of Medicine (NIH). US government registry records in the public domain.',",
    "  s.url,",
    "  s.claims,",
    "  s.safety,",
    "  '[]'::jsonb,",
    "  'imported-clinicaltrials-v2',",
    "  s.monograph_date,",
    `  '${todayIso}'::date`,
    "FROM ct_seed s",
    "JOIN public.herbs h ON h.slug = s.herb_slug AND h.is_published = true",
    "WHERE NOT EXISTS (",
    "  SELECT 1 FROM public.herb_monograph_sources e",
    "  WHERE e.herb_slug = s.herb_slug AND e.source = 'ClinicalTrials.gov'",
    ");",
    ""
  );
}

if (hcGaps.length > 0) {
  lines.push(
    "-- 3. Insert missing Health Canada NHPID single-ingredient monographs (non-destructive)",
    "WITH hc_seed (herb_slug, url, monograph_date, claims, safety, doses, trad_arr, allow_dose) AS (",
    "  VALUES"
  );
  lines.push(
    hcGaps
      .map((r) => {
        const trad = r.is_dangerous ? [] : (r.claims ?? []).slice(0, 5);
        return `  (${sqlStr(r.slug)}, ${sqlStr(r.url)}, ${
          r.monograph_date ? `${sqlStr(r.monograph_date)}::date` : "NULL::date"
        }, ${sqlJsonb(r.claims ?? [])}, ${sqlJsonb(r.safety ?? [])}, ${sqlJsonb(
          r.doses ?? []
        )}, ${sqlTextArr(trad)}, ${r.is_dangerous ? "false" : "true"})`;
      })
      .join(",\n")
  );
  lines.push(
    "),",
    "inserted_hc AS (",
    "  INSERT INTO public.herb_monograph_sources (",
    "    herb_slug, source, licence, attribution, url,",
    "    claims, safety, doses, generation_method, monograph_date, retrieved_at",
    "  )",
    "  SELECT",
    "    s.herb_slug,",
    "    'Health Canada',",
    "    'ogl-canada',",
    "    'Contains information licensed under the Open Government Licence - Canada.',",
    "    s.url,",
    "    s.claims,",
    "    s.safety,",
    "    s.doses,",
    "    'imported-ogl-canada',",
    "    s.monograph_date,",
    `    '${todayIso}'::date`,
    "  FROM hc_seed s",
    "  JOIN public.herbs h ON h.slug = s.herb_slug AND h.is_published = true",
    "  WHERE NOT EXISTS (",
    "    SELECT 1 FROM public.herb_monograph_sources e",
    "    WHERE e.herb_slug = s.herb_slug AND e.source IN ('Health Canada', 'Health Canada NHP', 'Health Canada LNHPD')",
    "  )",
    "  RETURNING herb_slug",
    ")",
    "UPDATE public.herbs h",
    "SET traditional_uses = s.trad_arr",
    "FROM hc_seed s",
    "WHERE h.slug = s.herb_slug",
    "  AND h.is_published = true",
    "  AND s.allow_dose",
    "  AND s.trad_arr IS NOT NULL",
    "  AND (h.traditional_uses IS NULL OR cardinality(h.traditional_uses) = 0);",
    ""
  );
}

lines.push(
  "-- 4. Bidirectional NCCIH synonym sync across botanically identical pairs",
  "WITH pairs (src_slug, dst_slug) AS (",
  "  VALUES",
  "    ('ginkgo-biloba', 'ginkgo'),",
  "    ('ginkgo', 'ginkgo-biloba'),",
  "    ('turmeric', 'curcumin'),",
  "    ('curcumin', 'turmeric'),",
  "    ('ginseng', 'korean-red-ginseng-extract'),",
  "    ('korean-red-ginseng-extract', 'ginseng'),",
  "    ('nettle', 'nettle-leaf'),",
  "    ('nettle-leaf', 'nettle')",
  ")",
  "INSERT INTO public.herb_monograph_sources (",
  "  herb_slug, source, licence, attribution, url,",
  "  claims, safety, doses, generation_method, monograph_date, retrieved_at",
  ")",
  "SELECT",
  "  p.dst_slug,",
  "  s.source,",
  "  s.licence,",
  "  s.attribution,",
  "  s.url,",
  "  s.claims,",
  "  s.safety,",
  "  s.doses,",
  "  s.generation_method,",
  "  s.monograph_date,",
  "  s.retrieved_at",
  "FROM pairs p",
  "JOIN public.herb_monograph_sources s ON s.herb_slug = p.src_slug AND s.source = 'NCCIH'",
  "JOIN public.herbs h ON h.slug = p.dst_slug AND h.is_published = true",
  "WHERE NOT EXISTS (",
  "  SELECT 1 FROM public.herb_monograph_sources e",
  "  WHERE e.herb_slug = p.dst_slug AND e.source = 'NCCIH'",
  ");",
  "",
  "-- 5. Sync modern herb_monograph_sources entries into public.herbs.provenance->'sources'",
  "WITH desired_sources AS (",
  "  SELECT",
  "    s.herb_slug,",
  "    jsonb_agg(",
  "      jsonb_build_object(",
  "        'name', s.source,",
  "        'type', CASE WHEN s.source IN ('ClinicalTrials.gov') THEN 'registry' ELSE 'regulator' END,",
  "        'licence', COALESCE(NULLIF(s.licence, ''), 'public-domain'),",
  "        'url', s.url",
  "      )",
  "      ORDER BY s.source",
  "    ) AS new_entries",
  "  FROM public.herb_monograph_sources s",
  "  WHERE s.source IN (",
  "    'European Medicines Agency (HMPC)',",
  "    'Health Canada',",
  "    'NCCIH',",
  "    'LiverTox',",
  "    'ClinicalTrials.gov'",
  "  )",
  "  GROUP BY s.herb_slug",
  "),",
  "merged AS (",
  "  SELECT",
  "    h.id,",
  "    h.provenance,",
  "    (",
  "      SELECT COALESCE(jsonb_agg(e), '[]'::jsonb)",
  "      FROM (",
  "        SELECT elem AS e",
  "        FROM jsonb_array_elements(COALESCE(h.provenance->'sources', '[]'::jsonb)) elem",
  "        UNION ALL",
  "        SELECT new_e AS e",
  "        FROM jsonb_array_elements(d.new_entries) new_e",
  "        WHERE NOT EXISTS (",
  "          SELECT 1",
  "          FROM jsonb_array_elements(COALESCE(h.provenance->'sources', '[]'::jsonb)) existing_e",
  "          WHERE existing_e->>'name' = new_e->>'name'",
  "             OR (new_e->>'name' = 'Health Canada' AND existing_e->>'name' IN ('Health Canada', 'Health Canada LNHPD', 'Health Canada NHP'))",
  "             OR (new_e->>'name' = 'European Medicines Agency (HMPC)' AND existing_e->>'name' IN ('EMA', 'EMA HMPC', 'European Medicines Agency (HMPC)'))",
  "        )",
  "      ) sub",
  "    ) AS merged_sources",
  "  FROM public.herbs h",
  "  JOIN desired_sources d ON d.herb_slug = h.slug",
  "  WHERE h.is_published = true",
  ")",
  "UPDATE public.herbs h",
  "SET provenance = jsonb_set(COALESCE(h.provenance, '{}'::jsonb), '{sources}', m.merged_sources, true)",
  "FROM merged m",
  "WHERE h.id = m.id",
  "  AND (h.provenance->'sources') IS DISTINCT FROM m.merged_sources;",
  "",
  "-- 6. Enqueue every monograph-backed herb in herb_bundle_dirty and refresh bundles",
  "DO $$",
  "DECLARE n int;",
  "BEGIN",
  "  IF to_regclass('public.herb_bundle_dirty') IS NOT NULL",
  "     AND to_regclass('public.herb_monograph_sources') IS NOT NULL THEN",
  "    INSERT INTO public.herb_bundle_dirty (slug, queued_at)",
  "    SELECT DISTINCT s.herb_slug, now()",
  "    FROM public.herb_monograph_sources s",
  "    JOIN public.herbs h ON h.slug = s.herb_slug AND h.is_published = true",
  "    ON CONFLICT (slug) DO UPDATE SET queued_at = excluded.queued_at;",
  "  END IF;",
  "",
  "  IF to_regprocedure('public.refresh_herb_page_bundles(integer)') IS NOT NULL THEN",
  "    LOOP",
  "      n := public.refresh_herb_page_bundles(500);",
  "      EXIT WHEN n = 0;",
  "    END LOOP;",
  "  END IF;",
  "END $$;",
  "",
  "COMMIT;",
  ""
);

writeFileSync(OUT_SQL, lines.join("\n"));
console.log(
  `[00113-gen] Wrote ${OUT_SQL} (ctgov=${ctgov.length}, hcGaps=${hcGaps.length})`
);
