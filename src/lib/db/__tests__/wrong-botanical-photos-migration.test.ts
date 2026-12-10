import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATION_REL =
  "supabase/migrations/00121_fix_wrong_botanical_photos.sql";
const RUNNER_REL = "scripts/apply-pending-migrations.sh";

const TARGET_SLUGS = [
  "citrus-limonum",
  "yellow-dock-root",
  "pareira-brava",
  "castanea-vesca",
  "codonopsis-tangshen",
] as const;

const ALLOWED_IMAGE_HOSTS = new Set([
  "upload.wikimedia.org",
  "inaturalist-open-data.s3.amazonaws.com",
  "collections.nmnh.si.edu",
  "d2jcv3kl45hlgi.cloudfront.net",
  "medialib.naturalis.nl",
  "images.mobot.org",
  "bs.plantnet.org",
]);

const FORBIDDEN_URL_PATTERNS = [
  /Lime_Blossom\.jpg/i,
  /Micrococcus_luteus/i,
  /False_Pareira_Brava/i,
  /Castanea_sativa_001\.jpg/i,
  /Codonopsis_pilosula_flowers\.jpg/i,
  /P1030323\.JPG/i,
  /Cissampelos_pareira_NP\.JPG/i,
];

function stripSqlComments(sql: string): string {
  return sql.replace(/--[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
}

describe("00121 wrong botanical photos remediation migration", () => {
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

  it("updates all 5 target slugs with valid commercial-safe JSON attribution on allowed hosts", () => {
    const noComments = stripSqlComments(sql);
    const tupleRegex =
      /\(\s*'([a-z0-9-]+)'\s*,\s*'(https:\/\/[^']+)'\s*,\s*'(\{[^']+\})'::jsonb\s*\)/g;
    const matches = [...noComments.matchAll(tupleRegex)];

    expect(matches.map((m) => m[1])).toEqual([...TARGET_SLUGS]);

    const seenUrls = new Set<string>();
    for (const [, slug, newUrl, rawJson] of matches) {
      expect(seenUrls.has(newUrl)).toBe(false);
      seenUrls.add(newUrl);

      for (const bad of FORBIDDEN_URL_PATTERNS) {
        expect(newUrl, `${slug} must not use forbidden URL`).not.toMatch(bad);
      }

      const parsedUrl = new URL(newUrl);
      expect(parsedUrl.protocol).toBe("https:");
      expect(ALLOWED_IMAGE_HOSTS.has(parsedUrl.hostname)).toBe(true);

      const meta = JSON.parse(rawJson) as Record<string, string>;
      expect(meta.url).toBe(newUrl);
      expect(meta.credit?.trim().length).toBeGreaterThan(5);
      expect(meta.licence?.trim().length).toBeGreaterThan(1);
      expect(meta.licence_url).toMatch(/^https:\/\/creativecommons\.org\//);
      expect(meta.source).toMatch(/^https:\/\//);
      expect(meta.publisher?.trim().length).toBeGreaterThan(2);
      expect(meta.retrieved_at).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(meta.file?.trim().length).toBeGreaterThan(3);

      // Strictly reject non-commercial / no-derivatives / GFDL-only licences
      expect(meta.licence).not.toMatch(/\b(NC|ND|GFDL)\b/i);
      expect(meta.licence).toMatch(
        /^(CC0|Public domain|CC BY(?:-SA)? (?:2\.0|2\.5|3\.0|4\.0))$/
      );
      expect(meta).not.toHaveProperty("license");
      expect(meta).not.toHaveProperty("license_url");
    }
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

  it("is registered in apply-pending-migrations.sh EXPAND_MIGRATIONS with postcondition checks", () => {
    expect(runner).toContain(`"${MIGRATION_REL}"`);
    expect(runner).toContain("Lime_Blossom.jpg");
    expect(runner).toContain("Micrococcus_luteus");
    expect(runner).toContain("False_Pareira_Brava");
    expect(runner).toContain("Castanea_sativa_001.jpg");
    expect(runner).toContain("Codonopsis_pilosula_flowers.jpg");
    expect(runner).toContain("provenance->'image'->>'licence'");
    expect(runner).toContain("provenance->'image'->>'credit'");
  });
});
