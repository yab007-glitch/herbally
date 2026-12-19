import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATION_REL =
  "supabase/migrations/00130b_cleanup_sibling_broken_citations.sql";
const PREV_MIGRATION_REL =
  "supabase/migrations/00130_p2_top100_citations_grading_and_fr_safety.sql";
const RUNNER_REL = "scripts/apply-pending-migrations.sh";

describe("00130b forward-only sibling citation cleanup migration", () => {
  const sql = fs.readFileSync(path.join(process.cwd(), MIGRATION_REL), "utf8");
  const runner = fs.readFileSync(path.join(process.cwd(), RUNNER_REL), "utf8");
  const noComments = sql
    .replace(/--[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");

  it("uses balanced BEGIN/COMMIT, PG16-safe syntax, protects fixtures, and never claims clinical sign-off", () => {
    expect(noComments).not.toMatch(/\(\?<[=!]/);
    expect(noComments).not.toMatch(/\\b/);
    expect(noComments).not.toMatch(/\bDROP\s+TABLE\b/i);
    expect(noComments).not.toMatch(/human_reviewed/i);
    expect(noComments).not.toMatch(/clinician_approved/i);
    expect(noComments).not.toMatch(/publication_status\s*=\s*'published'/i);
    expect(noComments).toMatch(/'needs_re_review'/);
    expect(noComments).toContain("'chamomile', 'fennel', 'senna-leaf'");
    expect(noComments).toContain("44444444-4444-4444-4444-444444444444");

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

  it("replaces sibling broken URLs across all affected herbs with live-verified URLs", () => {
    for (const slug of [
      "bitter-orange",
      "nerium-oleander",
      "black-garlic",
      "dong-quai",
      "echinacea-angustifolia",
      "echinacea-pallida",
    ]) {
      expect(noComments).toContain(`h.slug = '${slug}'`);
    }

    for (const url of [
      "https://www.nccih.nih.gov/health/bitter-orange",
      "https://pubmed.ncbi.nlm.nih.gov/20438743/",
      "https://www.nccih.nih.gov/health/garlic",
      "https://www.mskcc.org/cancer-care/integrative-medicine/herbs/dong-quai",
      "https://www.ema.europa.eu/en/medicines/herbal/echinaceae-angustifoliae-radix",
      "https://www.ema.europa.eu/en/medicines/herbal/echinaceae-pallidae-radix",
    ]) {
      expect(noComments).toContain(url);
    }
  });

  it("is registered in apply-pending-migrations.sh immediately after 00130", () => {
    const prevIdx = runner.indexOf(`"${PREV_MIGRATION_REL}"`);
    const curIdx = runner.indexOf(`"${MIGRATION_REL}"`);
    expect(prevIdx).toBeGreaterThan(-1);
    expect(curIdx).toBeGreaterThan(prevIdx);
    expect(runner).toContain("post-00130");
  });
});
