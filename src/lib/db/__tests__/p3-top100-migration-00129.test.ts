import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATION_REL =
  "supabase/migrations/00129_p3_top100_interaction_evidence_and_citations.sql";
const RUNNER_REL = "scripts/apply-pending-migrations.sh";

describe("00129 Phase 3A Top-100 primary-source interaction & LNHPD URL cleanup migration", () => {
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

  it("upgrades all 10 replaced citations and all 4 empty LNHPD API IDs to live-verified URLs", () => {
    for (const url of [
      "https://pubmed.ncbi.nlm.nih.gov/16133554/",
      "https://pubmed.ncbi.nlm.nih.gov/21870106/",
      "https://pubmed.ncbi.nlm.nih.gov/10999016/",
      "https://pubmed.ncbi.nlm.nih.gov/40198642/",
      "https://www.nccih.nih.gov/health/ginger",
      "https://pubmed.ncbi.nlm.nih.gov/11740713/",
      "https://pubmed.ncbi.nlm.nih.gov/14663455/",
      "https://pubmed.ncbi.nlm.nih.gov/15001970/",
      "https://pubmed.ncbi.nlm.nih.gov/17010102/",
      "https://www.ema.europa.eu/en/medicines/herbal/ginkgo-folium",
      "https://www.mskcc.org/cancer-care/integrative-medicine/herbs/andrographis",
      "https://www.ema.europa.eu/en/medicines/herbal/foeniculi-dulcis-fructus",
      "https://www.ema.europa.eu/en/medicines/herbal/plantaginis-ovatae-seminis-tegumentum",
      "https://www.ema.europa.eu/en/medicines/herbal/absinthii-herba",
      "https://www.ema.europa.eu/en/medicines/herbal/hyperici-herba",
    ]) {
      expect(noComments).toContain(url);
    }

    for (const badId of ["7665372", "5954637", "24002316", "25381668"]) {
      expect(noComments).toContain(badId);
    }
  });

  it("is registered in apply-pending-migrations.sh EXPAND_MIGRATIONS with post-00129 postconditions", () => {
    expect(runner).toContain(`"${MIGRATION_REL}"`);
    expect(runner).toContain("post-00129");
  });
});
