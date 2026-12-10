import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const MIGRATION_00100_PATH = path.resolve(
  process.cwd(),
  "supabase/migrations/00100_pediatric_containment_dosage_calculations.sql"
);
const MIGRATION_00125_PATH = path.resolve(
  process.cwd(),
  "supabase/migrations/00125_interactions_pairs_composite_index.sql"
);
const RUNNER_PATH = path.resolve(
  process.cwd(),
  "scripts/apply-pending-migrations.sh"
);

describe("HERBALLY-1T: 00100 lock-free guards, 00125 composite index, and migration ledger", () => {
  it("00125 defines transactional composite index (herb_id, drug_name, id) on drug_interactions", () => {
    const sql125 = fs.readFileSync(MIGRATION_00125_PATH, "utf-8");
    expect(sql125).toMatch(/^\s*BEGIN;/m);
    expect(sql125).toMatch(/^\s*COMMIT;/m);
    expect(sql125).toMatch(
      /CREATE\s+INDEX\s+IF\s+NOT\s+EXISTS\s+idx_drug_interactions_herb_drug_id\s+ON\s+public\.drug_interactions\s*\(\s*herb_id\s*,\s*drug_name\s*,\s*id\s*\)/i
    );
  });

  it("00100 guards ALTER TABLE, trigger replacement, and herb_page_bundles UPDATE so no-op deploys do not lock live herbs reads", () => {
    const sql100 = fs.readFileSync(MIGRATION_00100_PATH, "utf-8");

    expect(sql100).toMatch(
      /information_schema\.columns[\s\S]*?dosage_calculations[\s\S]*?is_legacy_pediatric_quarantined/i
    );
    expect(sql100).toMatch(
      /information_schema\.columns[\s\S]*?patient_profiles[\s\S]*?adult_dosing_eligible/i
    );
    expect(sql100).toMatch(
      /information_schema\.columns[\s\S]*?table_name\s*=\s*'herbs'[\s\S]*?name_fr/i
    );
    expect(sql100).toMatch(
      /pg_trigger[\s\S]*?trg_herbs_quarantine_pediatric[\s\S]*?DROP TRIGGER IF EXISTS trg_herbs_quarantine_pediatric/i
    );
    expect(sql100).toMatch(
      /UPDATE\s+public\.herb_page_bundles[\s\S]*?IS\s+DISTINCT\s+FROM/i
    );
  });

  it("apply-pending-migrations.sh registers 00125, verifies the index, and tracks applied expand migrations in RLS-locked ledger", () => {
    const runner = fs.readFileSync(RUNNER_PATH, "utf-8");

    expect(runner).toContain(
      '"supabase/migrations/00125_interactions_pairs_composite_index.sql"'
    );
    expect(runner).toContain("--force-reapply");
    expect(runner).toContain("FORCE_REAPPLY=");
    expect(runner).toContain("public.herbally_applied_migrations");
    expect(runner).toMatch(
      /ALTER\s+TABLE\s+public\.herbally_applied_migrations\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY/i
    );
    expect(runner).toMatch(
      /REVOKE\s+ALL\s+ON\s+TABLE\s+public\.herbally_applied_migrations\s+FROM\s+PUBLIC,\s*anon,\s*authenticated/i
    );
    expect(runner).toContain("Skipping already-applied");
    expect(runner).toContain("idx_drug_interactions_herb_drug_id");
  });
});
