import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATION_REL =
  "supabase/migrations/00126_p0_clinical_interaction_grading_and_citations.sql";
const RUNNER_REL = "scripts/apply-pending-migrations.sh";

function stripSqlComments(sql: string): string {
  return sql
    .replace(/--[^\n]*|/g, (m) => (m.startsWith("--") ? "" : m))
    .replace(/\/\*[\s\S]*?\*\//g, "");
}

describe("00126 P0 clinical interaction grading & primary-source citations migration", () => {
  const sql = fs.readFileSync(path.join(process.cwd(), MIGRATION_REL), "utf8");
  const runner = fs.readFileSync(path.join(process.cwd(), RUNNER_REL), "utf8");

  it("uses balanced top-level BEGIN/COMMIT, PG16-safe syntax, and never relabels human_reviewed or clinician_approved", () => {
    const noComments = sql
      .replace(/--[^\n]*/g, "")
      .replace(/\/\*[\s\S]*?\*\//g, "");

    expect(noComments).not.toMatch(/\(\?<[=!]/);
    expect(noComments).not.toMatch(/\bDELETE\s+FROM\b/i);
    expect(noComments).not.toMatch(/\bDROP\s+TABLE\b/i);
    expect(noComments).not.toMatch(/human_reviewed/i);
    expect(noComments).not.toMatch(/clinician_approved/i);
    expect(noComments).not.toMatch(
      /publication_status\s*=\s*['"]published['"]/i
    );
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

  it("upgrades key interactions to verified NCBI PMIDs and honestly marks animal-only rows", () => {
    const noComments = stripSqlComments(sql);
    expect(noComments).toContain("https://pubmed.ncbi.nlm.nih.gov/15089812/");
    expect(noComments).toContain("https://pubmed.ncbi.nlm.nih.gov/13129991/");
    expect(noComments).toContain("https://pubmed.ncbi.nlm.nih.gov/10683008/");
    expect(noComments).toContain("https://pubmed.ncbi.nlm.nih.gov/24419562/");
    expect(noComments).toContain("https://pubmed.ncbi.nlm.nih.gov/39157918/");
    expect(noComments).toContain("https://pubmed.ncbi.nlm.nih.gov/21870106/");
    expect(noComments).toContain("https://pubmed.ncbi.nlm.nih.gov/42941281/");
    expect(noComments).toContain("https://pubmed.ncbi.nlm.nih.gov/32478963/");
    expect(noComments).toContain("https://pubmed.ncbi.nlm.nih.gov/11481175/");
    expect(noComments).toContain("https://pubmed.ncbi.nlm.nih.gov/9927403/");
    expect(noComments).toContain("https://pubmed.ncbi.nlm.nih.gov/31194350/");
    expect(noComments).toContain("https://pubmed.ncbi.nlm.nih.gov/24978905/");
    expect(noComments).toContain("in_vivo_animal");
    expect(noComments).toContain("nonclinical_extrapolated");
  });

  it("is registered in apply-pending-migrations.sh EXPAND_MIGRATIONS with post-00126 postcondition checks", () => {
    expect(runner).toContain(`"${MIGRATION_REL}"`);
    expect(runner).toContain("post-00126");
  });
});
