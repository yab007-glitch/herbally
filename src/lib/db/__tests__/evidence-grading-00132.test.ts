import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATION_REL =
  "supabase/migrations/00132_complete_evidence_grading_and_notes.sql";
const RUNNER_REL = "scripts/apply-pending-migrations.sh";

describe("00132 complete evidence grading and bilingual evidence_note migration", () => {
  const sql = fs.readFileSync(path.join(process.cwd(), MIGRATION_REL), "utf8");
  const runner = fs.readFileSync(path.join(process.cwd(), RUNNER_REL), "utf8");
  const noComments = sql
    .replace(/--[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");

  it("uses balanced BEGIN/COMMIT, PG16-safe syntax, protects fixture herbs/rows, and never claims clinical sign-off", () => {
    expect(noComments).not.toMatch(/\(\?<[=!]/);
    expect(noComments).not.toMatch(/\\b/);
    expect(noComments).not.toMatch(/\bDROP\s+TABLE\b/i);
    expect(noComments).not.toMatch(/human_reviewed/i);
    expect(noComments).not.toMatch(/publication_status\s*=\s*'published'/i);
    expect(noComments).not.toMatch(
      /clinical_action_status\s*=\s*'clinician_approved'/i
    );
    expect(noComments).not.toMatch(/\bverified_at\s*=/i);
    expect(noComments).toMatch(/'needs_re_review'/);
    expect(noComments).toContain("'chamomile', 'fennel', 'senna-leaf'");
    expect(noComments).toContain("44444444-4444-4444-4444-444444444444");
    expect(noComments).toContain("44444444-4444-4444-4444-444444444445");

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

  it("grades remaining tiers cleanly, expands short mechanism/description rows, and refreshes herb bundles", () => {
    for (const tier of [
      "'regulatory_label_extrapolation'",
      "'theoretical'",
      "'in_vitro'",
      "'in_vivo_animal'",
      "'case_series_or_case_report'",
      "'systematic_review_or_rct'",
    ]) {
      expect(noComments).toContain(tier);
    }

    for (const targetId of [
      "ec101527-",
      "bda440ce-",
      "84b3cb46-",
      "f4c585b4-",
    ]) {
      expect(noComments).toContain(targetId);
    }

    expect(noComments).toContain("StatPearls PMID 31643737");
    expect(noComments).toContain("PMID 19514874");
    expect(noComments).toContain("refresh_herb_page_bundles(500)");
  });

  it("is registered in apply-pending-migrations.sh EXPAND_MIGRATIONS with post-00132 postconditions", () => {
    expect(runner).toContain(`"${MIGRATION_REL}"`);
    expect(runner).toContain("post-00132");
  });
});
