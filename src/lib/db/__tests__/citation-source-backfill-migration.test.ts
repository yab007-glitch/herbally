import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATION_REL =
  "supabase/migrations/00124_backfill_missing_citation_sources.sql";
const RUNNER_REL = "scripts/apply-pending-migrations.sh";

function stripSqlComments(sql: string): string {
  return sql.replace(/--[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
}

describe("00124 missing citation sources backfill migration", () => {
  const sql = fs.readFileSync(path.join(process.cwd(), MIGRATION_REL), "utf8");
  const runner = fs.readFileSync(path.join(process.cwd(), RUNNER_REL), "utf8");

  it("uses balanced top-level BEGIN/COMMIT, PG16-safe syntax, and never sets human_reviewed", () => {
    const noComments = stripSqlComments(sql);
    expect(noComments).not.toMatch(/\(\?<[=!]/);
    expect(noComments).not.toMatch(/\bDELETE\s+FROM\b/i);
    expect(noComments).not.toMatch(/\bDROP\s+TABLE\b/i);
    expect(noComments).not.toMatch(/human_reviewed/i);
    expect(noComments).toMatch(/"needs_re_review"/);

    const stripped = noComments.replace(
      /\$([a-zA-Z_0-9]*)\$[\s\S]*?\$\1\$/g,
      ""
    );
    const begins = (
      stripped.match(/^\s*(?:BEGIN|START\s+TRANSACTION)\s*;/gim) ?? []
    ).length;
    const commits = (
      stripped.match(/^\s*(?:COMMIT|END\s+TRANSACTION)\s*;/gim) ?? []
    ).length;
    expect(begins).toBe(1);
    expect(commits).toBe(1);
  });

  it("backfills missing/empty citation sources while preserving existing keys and ordering", () => {
    const noComments = stripSqlComments(sql);
    expect(noComments).toContain(
      "jsonb_array_elements(h.citations) WITH ORDINALITY"
    );
    expect(noComments).toContain("elem || jsonb_build_object(");
    expect(noComments).toContain("THEN 'PubMed'");
    expect(noComments).toContain("THEN 'Europe PMC'");
    expect(noComments).toContain("THEN 'PubChem'");
    expect(noComments).toContain("THEN 'ClinicalTrials.gov'");
    expect(noComments).toContain("THEN 'European Medicines Agency (HMPC)'");
    expect(noComments).toContain("THEN 'Health Canada'");
    expect(noComments).toContain("THEN 'NCCIH (NIH)'");
    expect(noComments).toContain("THEN 'NIH ODS'");
    expect(noComments).toContain("THEN 'LiverTox'");
    expect(noComments).toContain("THEN 'WHO Monographs'");
    expect(noComments).toContain("ELSE 'Primary literature'");
  });

  it("queues dirty bundles with queued_at and guards bundle refresh safely", () => {
    const noComments = stripSqlComments(sql);
    expect(noComments).toContain("to_regclass('public.herb_bundle_dirty')");
    expect(noComments).toContain(
      "INSERT INTO public.herb_bundle_dirty (slug, queued_at)"
    );
    expect(noComments).not.toContain("marked_at");
    expect(noComments).toContain(
      "to_regprocedure('public.refresh_herb_page_bundles(integer)')"
    );
  });

  it("is registered in apply-pending-migrations.sh EXPAND_MIGRATIONS with post-00124 postcondition check", () => {
    expect(runner).toContain(`"${MIGRATION_REL}"`);
    expect(runner).toContain("v_sourceless_citations");
    expect(runner).toContain("post-00124");
  });
});
