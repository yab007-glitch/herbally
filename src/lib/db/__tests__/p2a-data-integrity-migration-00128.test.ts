import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DANGEROUS_HERB_SLUGS } from "@/lib/data/dangerous-herb-slugs";
import herbMergeRedirects from "../../../../data/herb-merge-redirects.json";

const MIGRATION_REL =
  "supabase/migrations/00128_p2a_lnhpd_leakage_dedupe_and_related_safety.sql";
const RUNNER_REL = "scripts/apply-pending-migrations.sh";

const EXPECTED_DUPLICATE_CONSOLIDATIONS: Array<[string, string]> = [
  ["aloe-vera-l-burm-f", "aloe-vera"],
  ["arthrospira-platensis-gomont", "spirulina"],
  ["camellia-sinensis-l-kuntze", "green-tea"],
  ["crataegus-laevigata-poir-dc", "hawthorn"],
  ["linum-usitatissimum-l-subsp-sativa", "flaxseed-oil-herb"],
  ["nardostachys-grandiflora-dc", "jatamansi-root"],
  ["rosmarinus-officinalis-l", "rosemary"],
  ["silybum-marianum-l-gaertn", "milk-thistle"],
  ["tanacetum-parthenium-l-sch-bip", "feverfew"],
  ["vaccinium-macrocarpon-aiton", "cranberry"],
  ["poria-cocos-herb", "poria-cocos"],
  ["prunus-amygdalus-herb", "prunus-amygdalus"],
  ["thai-basil-herb", "thai-basil"],
  ["sinapis-nigra", "brassica-nigra-herb"],
  ["rhodymenia-palmata", "dulse"],
];

describe("00128 Phase 2A LNHPD cleanup, duplicate consolidation & related-herbs safety migration", () => {
  const sql = fs.readFileSync(path.join(process.cwd(), MIGRATION_REL), "utf8");
  const runner = fs.readFileSync(path.join(process.cwd(), RUNNER_REL), "utf8");
  const noComments = sql
    .replace(/--[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");

  it("uses balanced BEGIN/COMMIT, PG16-safe syntax, never sets human_reviewed, and excludes protected herbs", () => {
    expect(noComments).not.toMatch(/\(\?<[=!]/);
    expect(noComments).not.toMatch(/\bDROP\s+TABLE\b/i);
    expect(noComments).not.toMatch(/human_reviewed/i);
    expect(noComments).not.toMatch(/clinician_approved/i);
    expect(noComments).toMatch(/'needs_re_review'/);
    expect(noComments).toContain("'chamomile', 'fennel', 'senna-leaf'");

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

  it("covers all 116 quarantined dangerous botanicals in related_slugs cleanup", () => {
    for (const dangerousSlug of DANGEROUS_HERB_SLUGS) {
      expect(noComments).toContain(`'${dangerousSlug}'`);
    }
  });

  it("pairs all 15 consolidated duplicates with permanent redirects in data/herb-merge-redirects.json", () => {
    const redirectMap = new Map(
      herbMergeRedirects.map((entry) => [entry.from, entry.to])
    );
    for (const [src, dst] of EXPECTED_DUPLICATE_CONSOLIDATIONS) {
      expect(noComments).toContain(`('${src}', '${dst}')`);
      expect(redirectMap.get(`/herbs/${src}`)).toBe(`/herbs/${dst}`);
    }
  });

  it("is registered in apply-pending-migrations.sh EXPAND_MIGRATIONS with post-00128 postconditions", () => {
    expect(runner).toContain(`"${MIGRATION_REL}"`);
    expect(runner).toContain("post-00128");
  });
});
