import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATION_REL =
  "supabase/migrations/00130_p2_top100_citations_grading_and_fr_safety.sql";
const RUNNER_REL = "scripts/apply-pending-migrations.sh";

describe("00130 Phase 2 Top-100 citations, evidence grading & FR safety migration", () => {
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
    expect(noComments).not.toContain("animal_to_human");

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

  it("resolves all 13 unknown priority rows and replaces dead/archived/off-topic URLs with live-verified citations", () => {
    for (const url of [
      "https://pubmed.ncbi.nlm.nih.gov/35060168/",
      "https://www.mskcc.org/cancer-care/integrative-medicine/herbs/andrographis",
      "https://pubmed.ncbi.nlm.nih.gov/30000920/",
      "https://pubmed.ncbi.nlm.nih.gov/35656300/",
      "https://pubmed.ncbi.nlm.nih.gov/36639595/",
      "https://pubmed.ncbi.nlm.nih.gov/38445636/",
      "https://pubmed.ncbi.nlm.nih.gov/18425924/",
      "https://pubmed.ncbi.nlm.nih.gov/17495878/",
      "https://pubmed.ncbi.nlm.nih.gov/39850188/",
      "https://pubmed.ncbi.nlm.nih.gov/24072635/",
      "https://pubmed.ncbi.nlm.nih.gov/21656210/",
      "https://pubmed.ncbi.nlm.nih.gov/22392461/",
      "https://pubmed.ncbi.nlm.nih.gov/20438743/",
      "https://pubmed.ncbi.nlm.nih.gov/11740713/",
      "https://www.mskcc.org/cancer-care/integrative-medicine/herbs/dong-quai",
      "https://www.ema.europa.eu/en/medicines/herbal/echinaceae-angustifoliae-radix",
      "https://www.ema.europa.eu/en/medicines/herbal/echinaceae-pallidae-radix",
      "https://pubmed.ncbi.nlm.nih.gov/32959922/",
      "https://pubmed.ncbi.nlm.nih.gov/10546917/",
      "https://pubmed.ncbi.nlm.nih.gov/12189228/",
      "https://pubmed.ncbi.nlm.nih.gov/10683007/",
      "https://pubmed.ncbi.nlm.nih.gov/19190249/",
    ]) {
      expect(noComments).toContain(url);
    }

    expect(noComments).toContain(
      "lower(di.drug_name) = 'rivaroxaban (xarelto)'"
    );
    expect(noComments).not.toContain("WeightLoss-HealthProfessional");
    expect(noComments).not.toContain("30725648");
    expect(noComments).not.toContain("32560514");
  });

  it("is registered in apply-pending-migrations.sh EXPAND_MIGRATIONS with post-00130 postconditions", () => {
    expect(runner).toContain(`"${MIGRATION_REL}"`);
    expect(runner).toContain("post-00130");
  });

  it("uses only valid 00101 CHECK values for evidence_tier, extrapolation_scope, and evidence_consistency", () => {
    const validTiers = new Set([
      "systematic_review_or_rct",
      "clinical_trial",
      "cohort_or_case_control",
      "case_series_or_case_report",
      "regulatory_label_extrapolation",
      "in_vivo_animal",
      "in_vitro",
      "theoretical",
      "unknown",
    ]);
    const validScopes = new Set([
      "human_clinical",
      "mixed_clinical_and_preclinical",
      "nonclinical_extrapolated",
      "theoretical_only",
      "unverified",
    ]);
    const validConsistency = new Set([
      "consistent",
      "mixed_or_conflicting",
      "negative_clinical_study",
      "single_report_only",
      "unassessed",
    ]);

    for (const m of noComments.matchAll(/evidence_tier\s*=\s*'([^']+)'/g)) {
      expect(validTiers.has(m[1])).toBe(true);
    }
    for (const m of noComments.matchAll(
      /extrapolation_scope\s*=\s*'([^']+)'/g
    )) {
      expect(validScopes.has(m[1])).toBe(true);
    }
    for (const m of noComments.matchAll(
      /evidence_consistency\s*=\s*'([^']+)'/g
    )) {
      expect(validConsistency.has(m[1])).toBe(true);
    }
  });
});
