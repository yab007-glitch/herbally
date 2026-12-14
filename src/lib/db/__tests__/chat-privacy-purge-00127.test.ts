import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATION_REL = "supabase/migrations/00127_chat_privacy_purge_cron.sql";
const RUNNER_REL = "scripts/apply-pending-migrations.sh";

describe("00127 chat privacy purge cron migration", () => {
  const sql = fs.readFileSync(path.join(process.cwd(), MIGRATION_REL), "utf8");
  const runner = fs.readFileSync(path.join(process.cwd(), RUNNER_REL), "utf8");

  it("uses balanced top-level BEGIN/COMMIT, PG16-safe syntax, and service_role-only execution", () => {
    const noComments = sql
      .replace(/--[^\n]*/g, "")
      .replace(/\/\*[\s\S]*?\*\//g, "");

    expect(noComments).not.toMatch(/\(\?<[=!]/);
    expect(noComments).toContain("purge_expired_chat_privacy_data");
    expect(noComments).toContain("DELETE FROM public.chat_sessions");
    expect(noComments).toContain("DELETE FROM public.ai_response_cache");
    expect(noComments).toContain("pg_extension WHERE extname = 'pg_cron'");
    expect(noComments).toContain("FROM PUBLIC, anon, authenticated");
    expect(noComments).toContain("TO service_role");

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

  it("is registered in apply-pending-migrations.sh EXPAND_MIGRATIONS with post-00127 postcondition checks", () => {
    expect(runner).toContain(`"${MIGRATION_REL}"`);
    expect(runner).toContain("post-00127");
    expect(runner).toContain("purge_expired_chat_privacy_data");
  });
});
