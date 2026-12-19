import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATION_REL = "supabase/migrations/00131_fr_bundle_related_names.sql";
const RUNNER_REL = "scripts/apply-pending-migrations.sh";

describe("00131 Phase 3 French related-herb bundle localization migration", () => {
  const sql = fs.readFileSync(path.join(process.cwd(), MIGRATION_REL), "utf8");
  const runner = fs.readFileSync(path.join(process.cwd(), RUNNER_REL), "utf8");
  const noComments = sql
    .replace(/--[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");

  it("uses balanced BEGIN/COMMIT, PG16-safe syntax, and never claims clinical sign-off", () => {
    expect(noComments).not.toMatch(/\(\?<[=!]/);
    expect(noComments).not.toMatch(/\\b/);
    expect(noComments).not.toMatch(/\bDROP\s+TABLE\b/i);
    expect(noComments).not.toMatch(/human_reviewed/i);
    expect(noComments).not.toMatch(/clinician_approved/i);
    expect(noComments).not.toMatch(/publication_status\s*=\s*'published'/i);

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

  it("projects name_fr across prev, next, symptom_peers, and related arrays while preserving redact_herb_page_bundle and grants", () => {
    expect(noComments).toContain("build_herb_page_bundle(p_slug text)");
    expect(noComments).toContain("redact_herb_page_bundle(v_payload)");
    expect(noComments).toContain(
      "GRANT EXECUTE ON FUNCTION public.build_herb_page_bundle(text) TO service_role"
    );
    expect(
      (noComments.match(/'name_fr'/g) ?? []).length
    ).toBeGreaterThanOrEqual(4);
    expect(noComments).toContain("AS name_fr");
    expect(noComments).toContain("refresh_herb_page_bundles(500)");
  });

  it("is registered in apply-pending-migrations.sh EXPAND_MIGRATIONS with post-00131 postconditions", () => {
    expect(runner).toContain(`"${MIGRATION_REL}"`);
    expect(runner).toContain("post-00131");
  });
});
