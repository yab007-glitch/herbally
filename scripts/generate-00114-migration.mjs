#!/usr/bin/env node
/**
 * Generate idempotent migration 00114_pubchem_citations_and_taxonomy_backfill.sql:
 *   1. Backfill verified numeric pubchem_cid + 'PubChem' provenance source
 *   2. Backfill empty herbs.citations with verified non-retracted PubMed/Europe PMC citations
 *   3. Backfill empty herbs.common_names + 'GBIF' provenance source
 *   4. Explicitly queue all touched slugs in herb_bundle_dirty & refresh bundles
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const IN_JSON =
  "/Users/yasser/.gemini/antigravity/brain/9940652f-1445-405c-8bf9-77eb4c3301e5/scratch/phase3-harvest.json";
const OUT_SQL = path.join(
  ROOT,
  "supabase/migrations/00114_pubchem_citations_and_taxonomy_backfill.sql"
);

const data = JSON.parse(readFileSync(IN_JSON, "utf8"));
const pubchemRecords = data.pubchemRecords ?? [];
const citationRecords = data.citationRecords ?? [];
const gbifRecords = data.gbifRecords ?? [];

const sqlStr = (v) =>
  v === null || v === undefined ? "NULL" : `'${String(v).replace(/'/g, "''")}'`;
const sqlJsonb = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
const sqlTextArr = (arr) =>
  arr && arr.length > 0
    ? `ARRAY[${arr.map(sqlStr).join(", ")}]::text[]`
    : "NULL::text[]";

const allTouchedSlugs = [
  ...new Set([
    ...pubchemRecords.map((r) => r.slug),
    ...citationRecords.map((r) => r.slug),
    ...gbifRecords.map((r) => r.slug),
  ]),
].sort();

const lines = [
  "-- 00114_pubchem_citations_and_taxonomy_backfill.sql",
  `-- Backfills ${pubchemRecords.length} verified PubChem CIDs, ${citationRecords.length} verified non-retracted`,
  `-- PubMed/Europe PMC citation sets, and ${gbifRecords.length} GBIF vernacular common_names sets.`,
  "",
  "BEGIN;",
  "",
];

if (pubchemRecords.length > 0) {
  lines.push(
    "-- 1. Backfill verified numeric pubchem_cid + PubChem provenance source",
    "WITH pubchem_seed (herb_slug, pubchem_cid) AS (",
    "  VALUES",
    pubchemRecords
      .map((r) => `  (${sqlStr(r.slug)}, ${sqlStr(r.pubchem_cid)})`)
      .join(",\n"),
    ")",
    "UPDATE public.herbs h",
    "SET",
    "  pubchem_cid = COALESCE(NULLIF(trim(h.pubchem_cid), ''), s.pubchem_cid),",
    "  provenance = jsonb_set(",
    "    COALESCE(h.provenance, '{}'::jsonb),",
    "    '{sources}',",
    "    CASE",
    "      WHEN EXISTS (",
    "        SELECT 1 FROM jsonb_array_elements(COALESCE(h.provenance->'sources', '[]'::jsonb)) e",
    "        WHERE e->>'name' = 'PubChem'",
    "      ) THEN COALESCE(h.provenance->'sources', '[]'::jsonb)",
    "      ELSE COALESCE(h.provenance->'sources', '[]'::jsonb) || jsonb_build_array(",
    "        jsonb_build_object(",
    "          'name', 'PubChem',",
    "          'type', 'chemistry',",
    "          'licence', 'US Federal Public Domain (NCBI/NLM)',",
    "          'url', 'https://pubchem.ncbi.nlm.nih.gov/compound/' || s.pubchem_cid",
    "        )",
    "      )",
    "    END,",
    "    true",
    "  )",
    "FROM pubchem_seed s",
    "WHERE h.slug = s.herb_slug",
    "  AND h.is_published = true",
    "  AND (",
    "    h.pubchem_cid IS NULL",
    "    OR trim(h.pubchem_cid) = ''",
    "    OR NOT EXISTS (",
    "      SELECT 1 FROM jsonb_array_elements(COALESCE(h.provenance->'sources', '[]'::jsonb)) e",
    "      WHERE e->>'name' = 'PubChem'",
    "    )",
    "  );",
    ""
  );
}

if (citationRecords.length > 0) {
  lines.push(
    "-- 2. Backfill empty herbs.citations with verified non-retracted PubMed/Europe PMC citations",
    "WITH cite_seed (herb_slug, src_name, src_url, src_licence, citations) AS (",
    "  VALUES",
    citationRecords
      .map((r) => {
        const isEpmc = r.source === "Europe PMC";
        const srcUrl = isEpmc
          ? "https://europepmc.org/"
          : "https://pubmed.ncbi.nlm.nih.gov/";
        const srcLic = isEpmc
          ? "Open Access / Bibliographic Metadata (CC BY 4.0)"
          : "US Federal Public Domain (NCBI/NLM)";
        return `  (${sqlStr(r.slug)}, ${sqlStr(r.source)}, ${sqlStr(srcUrl)}, ${sqlStr(srcLic)}, ${sqlJsonb(r.citations)})`;
      })
      .join(",\n"),
    ")",
    "UPDATE public.herbs h",
    "SET",
    "  citations = CASE",
    "    WHEN h.citations IS NULL OR jsonb_array_length(h.citations) = 0 THEN s.citations",
    "    ELSE h.citations",
    "  END,",
    "  provenance = jsonb_set(",
    "    COALESCE(h.provenance, '{}'::jsonb),",
    "    '{sources}',",
    "    CASE",
    "      WHEN EXISTS (",
    "        SELECT 1 FROM jsonb_array_elements(COALESCE(h.provenance->'sources', '[]'::jsonb)) e",
    "        WHERE e->>'name' = s.src_name",
    "      ) THEN COALESCE(h.provenance->'sources', '[]'::jsonb)",
    "      ELSE COALESCE(h.provenance->'sources', '[]'::jsonb) || jsonb_build_array(",
    "        jsonb_build_object(",
    "          'name', s.src_name,",
    "          'type', 'literature',",
    "          'licence', s.src_licence,",
    "          'url', s.src_url",
    "        )",
    "      )",
    "    END,",
    "    true",
    "  )",
    "FROM cite_seed s",
    "WHERE h.slug = s.herb_slug",
    "  AND h.is_published = true",
    "  AND (h.citations IS NULL OR jsonb_array_length(h.citations) = 0);",
    ""
  );
}

if (gbifRecords.length > 0) {
  lines.push(
    "-- 3. Backfill empty herbs.common_names from GBIF Species Match + vernacularNames",
    "WITH gbif_seed (herb_slug, url, common_names) AS (",
    "  VALUES",
    gbifRecords
      .map(
        (r) =>
          `  (${sqlStr(r.slug)}, ${sqlStr(r.url)}, ${sqlTextArr(r.common_names)})`
      )
      .join(",\n"),
    ")",
    "UPDATE public.herbs h",
    "SET",
    "  common_names = CASE",
    "    WHEN h.common_names IS NULL OR cardinality(h.common_names) = 0 THEN s.common_names",
    "    ELSE h.common_names",
    "  END,",
    "  provenance = jsonb_set(",
    "    COALESCE(h.provenance, '{}'::jsonb),",
    "    '{sources}',",
    "    CASE",
    "      WHEN EXISTS (",
    "        SELECT 1 FROM jsonb_array_elements(COALESCE(h.provenance->'sources', '[]'::jsonb)) e",
    "        WHERE e->>'name' = 'GBIF'",
    "      ) THEN COALESCE(h.provenance->'sources', '[]'::jsonb)",
    "      ELSE COALESCE(h.provenance->'sources', '[]'::jsonb) || jsonb_build_array(",
    "        jsonb_build_object(",
    "          'name', 'GBIF',",
    "          'type', 'taxonomy',",
    "          'licence', 'CC BY 4.0 (GBIF)',",
    "          'url', s.url",
    "        )",
    "      )",
    "    END,",
    "    true",
    "  )",
    "FROM gbif_seed s",
    "WHERE h.slug = s.herb_slug",
    "  AND h.is_published = true",
    "  AND (",
    "    h.common_names IS NULL",
    "    OR cardinality(h.common_names) = 0",
    "    OR NOT EXISTS (",
    "      SELECT 1 FROM jsonb_array_elements(COALESCE(h.provenance->'sources', '[]'::jsonb)) e",
    "      WHERE e->>'name' = 'GBIF'",
    "    )",
    "  );",
    ""
  );
}

lines.push(
  "-- 4. Enqueue touched slugs in herb_bundle_dirty & refresh precomputed bundles",
  "DO $$",
  "DECLARE n int;",
  "BEGIN",
  "  IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN",
  "    INSERT INTO public.herb_bundle_dirty (slug, queued_at)",
  "    SELECT h.slug, now()",
  "    FROM public.herbs h",
  `    WHERE h.slug = ANY(${sqlTextArr(allTouchedSlugs)})`,
  "      AND h.is_published = true",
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
  `[00114-gen] Wrote ${OUT_SQL} (pubchem=${pubchemRecords.length}, citations=${citationRecords.length}, gbif=${gbifRecords.length}, touched=${allTouchedSlugs.length})`
);
