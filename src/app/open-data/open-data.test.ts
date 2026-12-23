import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { InteractionPair } from "@/lib/interactions/pairs";

const { mockStats, mockGetInteractionPairs } = vi.hoisted(() => ({
  mockStats: {
    available: true,
    generatedAt: "2026-11-27T17:00:00.000Z",
    totalHerbs: 3122,
    sourceCheckedHerbs: 3089,
    clinicallyReviewedHerbs: 0,
    totalInteractions: 515,
    totalMedications: 145,
    clinicianApprovedInteractions: 0,
    legacyUnreviewedInteractions: 515,
    corrections: [],
  },
  mockGetInteractionPairs: vi.fn(async (): Promise<InteractionPair[]> => {
    const mod =
      await import("@/lib/interactions/__tests__/fixtures/canonical-142-medications.json");
    return mod.default as unknown as InteractionPair[];
  }),
}));

vi.mock("next/cache", () => ({
  unstable_cache: (fn: () => unknown) => fn,
}));

vi.mock("@/lib/governance/coverage-stats", () => ({
  getGovernanceCoverageStats: vi.fn().mockResolvedValue(mockStats),
}));

vi.mock("@/lib/interactions/pairs", () => ({
  getInteractionPairs: mockGetInteractionPairs,
}));

import { GET as getCatalogJson } from "@/app/open-data/catalog.json/route";
import { GET as getInteractionsJson } from "@/app/open-data/interactions.json/route";
import { GET as getManifestJson } from "@/app/open-data/manifest.json/route";
import { GET as getMedicationsJson } from "@/app/open-data/medications.json/route";
import { GET as getPrivacyManifestJson } from "@/app/open-data/privacy-manifest.json/route";
import { GET as getQuarantineJson } from "@/app/open-data/quarantine.json/route";
import { GET as getReviewQueueJson } from "@/app/open-data/review-queue.json/route";
import { GET as getReviewQueueCsv } from "@/app/open-data/review-queue.csv/route";
import { GET as getSchemaJson } from "@/app/open-data/schema.json/route";
import { buildReviewQueueCsv } from "@/lib/open-data/builders";
import { getOpenDataSnapshot } from "@/lib/open-data/snapshot";
import { GET as getSourceMonitorLatestJson } from "@/app/open-data/source-monitor-latest.json/route";
import { GET as getReleaseBundleJson } from "@/app/open-data/v3-16-0.json/route";
import { GET as getCroissantJson } from "@/app/open-data/croissant.json/route";
import { GET as getDataPackageJson } from "@/app/open-data/datapackage.json/route";
import {
  EDITOR_ORCID_URL,
  OPEN_DATA_ZENODO_CONCEPT_DOI,
  OPEN_DATA_ZENODO_DOI,
  OPEN_DATA_ZENODO_DOI_URL,
} from "@/lib/open-data/version";
import { DANGEROUS_HERB_SLUGS } from "@/lib/data/dangerous-herb-slugs";
import { getAllDangerousHerbs } from "@/lib/data/dangerous-herbs";
import { WebApplicationSchema } from "@/components/seo/web-app-schema";

describe("A3/A4: Atomic Open Botanical Safety Data Suite, SHA-256 Manifest & OpenAPI 3.1", () => {
  it("exports all dangerous herbs deterministically sorted by slug", () => {
    const records = getAllDangerousHerbs();
    expect(records.length).toBeGreaterThan(20);
    const slugs = records.map((r) => r.slug);
    expect(slugs).toContain("abrus-precatorius");
    expect([...slugs].sort((a, b) => a.localeCompare(b))).toEqual(slugs);
  });

  it("shares one atomic snapshotId, SHA-256 manifest digests, and reconciled totals across all Open Data exports", async () => {
    const [
      catalogRes,
      medsRes,
      ixRes,
      qRes,
      privacyRes,
      reviewQueueRes,
      schemaRes,
      manifestRes,
    ] = await Promise.all([
      getCatalogJson(),
      getMedicationsJson(),
      getInteractionsJson(),
      getQuarantineJson(),
      getPrivacyManifestJson(),
      getReviewQueueJson(),
      getSchemaJson(),
      getManifestJson(),
    ]);

    for (const res of [
      catalogRes,
      medsRes,
      ixRes,
      qRes,
      privacyRes,
      reviewQueueRes,
      schemaRes,
      manifestRes,
    ]) {
      expect(res.status).toBe(200);
      expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
      expect(res.headers.get("Cache-Control")).toContain("s-maxage=3600");
    }

    const [
      catalogRaw,
      medsRaw,
      ixRaw,
      qRaw,
      privacyRaw,
      reviewQueueRaw,
      schemaRaw,
      manifestRaw,
    ] = await Promise.all([
      catalogRes.text(),
      medsRes.text(),
      ixRes.text(),
      qRes.text(),
      privacyRes.text(),
      reviewQueueRes.text(),
      schemaRes.text(),
      manifestRes.text(),
    ]);

    const catalog = JSON.parse(catalogRaw) as {
      datasetVersion: string;
      snapshotId: string;
      generatedAt: string;
      httpCachePolicy: { cacheControl: string; corsAllowOrigin: string };
      counts: Record<string, number>;
      privacyGuarantees: {
        zeroThirdPartyAdTrackers: boolean;
        clientSideOnlyConsultationExport: boolean;
        privacyManifestUrl: string;
      };
      evidenceHierarchy: { conflictResolutionRule: string };
      sources: Array<{ name: string; licence: string; url: string }>;
      endpoints: Record<string, string>;
    };
    const meds = JSON.parse(medsRaw) as {
      datasetVersion: string;
      snapshotId: string;
      generatedAt: string;
      totalMedications: number;
      totalInteractionPairs: number;
      medications: Array<{
        drugSlug: string;
        url: string;
        urlFr: string;
        reviewStatus: string;
        totalInteractions: number;
      }>;
    };
    const ix = JSON.parse(ixRaw) as {
      datasetVersion: string;
      snapshotId: string;
      generatedAt: string;
      totalPairs: number;
      clinicianSignedPairs: number;
      interactions: Array<{
        id: string;
        clinicianSigned: boolean;
        sourceUrl: string | null;
        url: string;
      }>;
    };
    const quarantine = JSON.parse(qRaw) as {
      datasetVersion: string;
      snapshotId: string;
      generatedAt: string;
      totalQuarantinedBotanicals: number;
      emergencyContacts: {
        usPoisonControl: string;
        canadaPoisonControl: string;
        emergency: string;
      };
      botanicals: Array<{ slug: string; quarantineStatus: string }>;
    };
    const privacyManifest = JSON.parse(privacyRaw) as {
      datasetVersion: string;
      snapshotId: string;
      generatedAt: string;
      subprocessors: Array<{ name: string }>;
      guarantees: { zeroThirdPartyAdTrackers: boolean };
    };
    const reviewQueue = JSON.parse(reviewQueueRaw) as {
      datasetVersion: string;
      snapshotId: string;
      generatedAt: string;
      advisoryBoard: { seatsFilled: number; seatsTotal: number };
      summary: { totalActivePairs: number; priorityQueueCount: number };
      priorityQueue: Array<{
        herbSlug: string;
        severity: string;
        reviewSubmitUrl: string;
      }>;
    };
    const schema = JSON.parse(schemaRaw) as {
      openapi: string;
      info: { version: string };
      paths: Record<string, unknown>;
      components: { schemas: Record<string, unknown> };
    };
    const manifest = JSON.parse(manifestRaw) as {
      datasetVersion: string;
      snapshotId: string;
      generatedAt: string;
      httpCachePolicy: { cacheControl: string };
      algorithm: string;
      files: Record<
        string,
        { sha256: string; bytes: number; recordCount: number | null }
      >;
    };

    // Atomic consistency across all exports
    expect(catalog.snapshotId).toMatch(/^herbally-open-data-3\.16\.0-/);
    expect(meds.snapshotId).toBe(catalog.snapshotId);
    expect(ix.snapshotId).toBe(catalog.snapshotId);
    expect(quarantine.snapshotId).toBe(catalog.snapshotId);
    expect(privacyManifest.snapshotId).toBe(catalog.snapshotId);
    expect(reviewQueue.snapshotId).toBe(catalog.snapshotId);
    expect(manifest.snapshotId).toBe(catalog.snapshotId);
    expect(catalog.httpCachePolicy.cacheControl).toContain("s-maxage=3600");
    expect(manifest.httpCachePolicy.cacheControl).toContain("s-maxage=3600");

    expect(meds.generatedAt).toBe(catalog.generatedAt);
    expect(ix.generatedAt).toBe(catalog.generatedAt);
    expect(quarantine.generatedAt).toBe(catalog.generatedAt);
    expect(privacyManifest.generatedAt).toBe(catalog.generatedAt);
    expect(reviewQueue.generatedAt).toBe(catalog.generatedAt);
    expect(manifest.generatedAt).toBe(catalog.generatedAt);

    // SHA-256 verification against exact response payloads
    expect(manifest.algorithm).toBe("sha256");
    const rawByPath: Record<string, string> = {
      "/open-data/catalog.json": catalogRaw,
      "/open-data/medications.json": medsRaw,
      "/open-data/interactions.json": ixRaw,
      "/open-data/quarantine.json": qRaw,
      "/open-data/privacy-manifest.json": privacyRaw,
      "/open-data/review-queue.json": reviewQueueRaw,
      "/open-data/schema.json": schemaRaw,
    };
    for (const [p, raw] of Object.entries(rawByPath)) {
      const digest = createHash("sha256").update(raw, "utf8").digest("hex");
      expect(manifest.files[p].sha256).toBe(digest);
      expect(manifest.files[p].bytes).toBe(Buffer.byteLength(raw, "utf8"));
    }

    // Exact cross-endpoint count reconciliation
    expect(catalog.counts.publishedInteractionPairs).toBe(515);
    expect(ix.totalPairs).toBe(515);
    expect(meds.totalInteractionPairs).toBe(515);
    expect(
      meds.medications.reduce((sum, m) => sum + m.totalInteractions, 0)
    ).toBe(515);

    expect(catalog.counts.medicationsAndClasses).toBe(145);
    expect(meds.totalMedications).toBe(145);
    expect(meds.medications).toHaveLength(145);
    for (const med of meds.medications) {
      expect(med.reviewStatus).toBe("awaiting_clinical_review");
      expect(med.url).toContain(`/medications/${med.drugSlug}`);
      expect(med.urlFr).toContain(`/fr/medications/${med.drugSlug}`);
    }

    expect(catalog.counts.clinicianSignedInteractions).toBe(0);
    expect(ix.clinicianSignedPairs).toBe(0);
    expect(ix.interactions.every((p) => p.clinicianSigned === false)).toBe(
      true
    );
    const validConsistencies = new Set([
      "consistent",
      "mixed_or_conflicting",
      "negative_clinical_study",
      "single_report_only",
      "unassessed",
    ]);
    expect(
      ix.interactions.every((p) => {
        const consistency = (p as { evidenceConsistency?: string })
          .evidenceConsistency;
        return (
          typeof consistency === "string" && validConsistencies.has(consistency)
        );
      })
    ).toBe(true);
    expect(privacyManifest.subprocessors.length).toBeGreaterThanOrEqual(10);
    expect(privacyManifest.guarantees.zeroThirdPartyAdTrackers).toBe(true);
    expect(reviewQueue.advisoryBoard.seatsFilled).toBe(0);
    expect(reviewQueue.summary.totalActivePairs).toBe(515);
    expect(reviewQueue.summary.priorityQueueCount).toBeGreaterThan(50);
    expect(
      reviewQueue.priorityQueue.every(
        (q) => q.severity === "contraindicated" || q.severity === "severe"
      )
    ).toBe(true);
    const firstQuarantinedIdx = reviewQueue.priorityQueue.findIndex((q) =>
      DANGEROUS_HERB_SLUGS.has(q.herbSlug)
    );
    if (firstQuarantinedIdx >= 0) {
      expect(
        reviewQueue.priorityQueue
          .slice(firstQuarantinedIdx)
          .every((q) => DANGEROUS_HERB_SLUGS.has(q.herbSlug))
      ).toBe(true);
    }

    expect(catalog.counts.quarantinedToxicBotanicals).toBe(
      getAllDangerousHerbs().length
    );
    expect(quarantine.totalQuarantinedBotanicals).toBe(
      getAllDangerousHerbs().length
    );
    expect(quarantine.emergencyContacts.usPoisonControl).toBe("1-800-222-1222");
    expect(quarantine.emergencyContacts.canadaPoisonControl).toBe(
      "1-844-764-7669"
    );
    expect(quarantine.emergencyContacts.emergency).toBe("911");
    expect(
      quarantine.botanicals.find((b) => b.slug === "abrus-precatorius")
        ?.quarantineStatus
    ).toBe("permanent_toxic_quarantine");

    expect(catalog.privacyGuarantees.zeroThirdPartyAdTrackers).toBe(true);
    expect(catalog.privacyGuarantees.clientSideOnlyConsultationExport).toBe(
      true
    );
    expect(catalog.privacyGuarantees.privacyManifestUrl).toContain(
      "/open-data/privacy-manifest.json"
    );
    expect(catalog.evidenceHierarchy.conflictResolutionRule).toContain(
      "quarantined_collision"
    );
    expect(catalog.sources.map((s) => s.name)).toEqual(
      expect.arrayContaining([
        "ClinicalTrials.gov (NIH/NLM)",
        "Europe PMC (EMBL-EBI)",
      ])
    );
    expect(catalog.endpoints.manifestJson).toContain(
      "/open-data/manifest.json"
    );
    expect(catalog.endpoints.privacyManifestJson).toContain(
      "/open-data/privacy-manifest.json"
    );
    expect(catalog.endpoints.reviewQueueJson).toContain(
      "/open-data/review-queue.json"
    );
    expect(catalog.endpoints.securityTxt).toContain(
      "/.well-known/security.txt"
    );
    expect(catalog.endpoints.trustCenter).toContain("/trust");
    expect((catalog as { citation?: Record<string, string> }).citation).toEqual(
      expect.objectContaining({
        curatorOrcid: EDITOR_ORCID_URL,
        doi: OPEN_DATA_ZENODO_DOI,
        doiUrl: OPEN_DATA_ZENODO_DOI_URL,
        conceptDoi: OPEN_DATA_ZENODO_CONCEPT_DOI,
        zenodoDoiStatus: "published",
      })
    );

    expect(schema.openapi).toBe("3.1.0");
    expect(schema.info.version).toBe("3.16.0");
    for (const p of [
      "/open-data/catalog.json",
      "/open-data/medications.json",
      "/open-data/interactions.json",
      "/open-data/quarantine.json",
      "/open-data/privacy-manifest.json",
      "/open-data/review-queue.json",
      "/open-data/review-queue.csv",
      "/open-data/manifest.json",
      "/open-data/schema.json",
      "/open-data/source-monitor-latest.json",
      "/open-data/v3-16-0.json",
      "/.well-known/security.txt",
      "/api/interactions/check",
      "/api/interactions/check-stack",
      "/api/npn/lookup",
    ]) {
      expect(schema.paths[p]).toBeDefined();
    }
    expect(schema.components.schemas.ManifestResponse).toBeDefined();
    expect(schema.components.schemas.InteractionsDataset).toBeDefined();
    expect(schema.components.schemas.PrivacyManifestResponse).toBeDefined();
    expect(schema.components.schemas.ReviewQueueResponse).toBeDefined();
  });

  it("serves verified GitHub Actions source-monitor JSON artifact plus live workflow status fields", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 403 }));
    try {
      const res = await getSourceMonitorLatestJson();
      expect(res.status).toBe(200);
      expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
      expect(res.headers.get("Cache-Control")).toContain("s-maxage=3600");
      const body = (await res.json()) as {
        verificationProvenance: { sourceMonitorRunId: string };
        liveGitHubWorkflowRuns: { fetchedAt: string; sourceMonitor: unknown };
        report: {
          counts?: { interactions?: number };
          citations: {
            totalUniqueUrls: number;
            uniquePmids: number;
            retractedPmids: string[];
            brokenUrls: unknown[];
          };
        };
      };
      expect(body.verificationProvenance.sourceMonitorRunId).toMatch(/^\d+$/);
      expect(body.liveGitHubWorkflowRuns.fetchedAt).toBeTruthy();
      expect(body.report.counts?.interactions).toBeGreaterThanOrEqual(650);
      expect(body.report.citations.totalUniqueUrls).toBeGreaterThanOrEqual(240);
      expect(body.report.citations.uniquePmids).toBeGreaterThanOrEqual(70);
      expect(body.report.citations.retractedPmids).toEqual([]);
      expect(body.report.citations.brokenUrls).toEqual([]);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("serves unified Release 3.16.0 bundle at /open-data/v3-16-0.json matching manifest SHA-256 digests and verified Source Monitor Run", async () => {
    const [bundleRes, manifestRes] = await Promise.all([
      getReleaseBundleJson(),
      getManifestJson(),
    ]);
    expect(bundleRes.status).toBe(200);
    expect(bundleRes.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(bundleRes.headers.get("Cache-Control")).toContain("s-maxage=3600");

    const bundle = (await bundleRes.json()) as {
      datasetVersion: string;
      snapshotId: string;
      counts: {
        publishedInteractionPairs: number;
        medicationsAndClasses: number;
      };
      sha256Manifest: {
        files: Record<string, { sha256: string; bytes: number }>;
      };
      sourceMonitorVerification: {
        provenance: { sourceMonitorRunId: string };
        report: { datasetVersion: string; manifestVerified: boolean };
      };
    };
    const manifest = (await manifestRes.json()) as {
      snapshotId: string;
      files: Record<string, { sha256: string; bytes: number }>;
    };

    expect(bundle.datasetVersion).toBe("3.16.0");
    expect(bundle.snapshotId).toBe(manifest.snapshotId);
    expect(bundle.counts.publishedInteractionPairs).toBe(515);
    expect(bundle.counts.medicationsAndClasses).toBe(145);
    expect(
      bundle.sourceMonitorVerification.provenance.sourceMonitorRunId
    ).toMatch(/^\d+$/);
    expect(bundle.sourceMonitorVerification.report.datasetVersion).toMatch(
      /^3\.(?:15|16)\.0$/
    );
    expect(bundle.sourceMonitorVerification.report.manifestVerified).toBe(true);
    for (const key of Object.keys(manifest.files)) {
      expect(bundle.sha256Manifest.files[key].sha256).toBe(
        manifest.files[key].sha256
      );
    }
  });

  it("uses force-dynamic on all snapshot-backed Open Data routes to prevent per-route ISR snapshotId drift", () => {
    const snapshotRoutes = [
      "src/app/open-data/catalog.json/route.ts",
      "src/app/open-data/medications.json/route.ts",
      "src/app/open-data/interactions.json/route.ts",
      "src/app/open-data/quarantine.json/route.ts",
      "src/app/open-data/privacy-manifest.json/route.ts",
      "src/app/open-data/review-queue.json/route.ts",
      "src/app/open-data/review-queue.csv/route.ts",
      "src/app/open-data/manifest.json/route.ts",
      "src/app/open-data/v3-15-0.json/route.ts",
      "src/app/open-data/v3-16-0.json/route.ts",
      "src/app/open-data/croissant.json/route.ts",
      "src/app/open-data/datapackage.json/route.ts",
    ];
    for (const rel of snapshotRoutes) {
      const src = fs.readFileSync(path.resolve(process.cwd(), rel), "utf8");
      expect(src, `${rel} must export dynamic = "force-dynamic"`).toContain(
        'export const dynamic = "force-dynamic"'
      );
      expect(src, `${rel} must not export per-route revalidate`).not.toMatch(
        /export\s+const\s+revalidate\s*=/
      );
    }
  });

  it("renders valid free HealthApplication Schema.org JSON-LD via WebApplicationSchema", () => {
    const html = renderToStaticMarkup(
      createElement(WebApplicationSchema, {
        name: "Health Canada NPN Decoder",
        description: "Verify 8-digit Natural Product Numbers",
        url: "https://herbally.app/npn-checker",
        featureList: ["Live LNHPD lookup"],
      })
    );
    expect(html).toContain('"@type":"WebApplication"');
    expect(html).toContain('"isAccessibleForFree":true');
    expect(html).toContain('"price":"0"');
    expect(html).toContain('"priceCurrency":"CAD"');
  });

  it("exports Top-50 PharmD Capstone CSV at /open-data/review-queue.csv with CORS and formula-injection protection", async () => {
    const res = await getReviewQueueCsv(
      new Request("https://herbally.app/open-data/review-queue.csv")
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(res.headers.get("Cache-Control")).toContain("s-maxage=3600");

    const csv = await res.text();
    const lines = csv.trimEnd().split("\n");
    expect(lines[0]).toBe(
      "rank,id,herb_slug,herb_name,drug_slug,drug_name,severity,evidence_level,publication_status,source,source_url,pair_url,review_submit_url,dataset_version,snapshot_id"
    );
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.length).toBeLessThanOrEqual(51);

    const limitedRes = await getReviewQueueCsv(
      new Request("https://herbally.app/open-data/review-queue.csv?limit=5")
    );
    const limitedCsv = await limitedRes.text();
    expect(limitedCsv.trimEnd().split("\n")).toHaveLength(6);

    const snap = await getOpenDataSnapshot();
    const injectedSnap = {
      ...snap,
      activePairs: [
        {
          ...snap.activePairs[0],
          id: "formula-test-id",
          herbSlug: "st-johns-wort",
          herbName: "=CMD('calc')",
          drugSlug: "warfarin",
          drugName: "+1+1",
          severity: "contraindicated" as const,
          source: "@SUM(A1:A2)",
          sourceUrl: "-bad-url",
          clinicalActionStatus: "legacy_unreviewed" as const,
          publicationStatus: "legacy_unreviewed" as const,
        },
      ],
    };
    const safeCsv = buildReviewQueueCsv(
      injectedSnap,
      "https://herbally.app",
      10
    );
    expect(safeCsv).toContain("\"'=CMD('calc')\"");
    expect(safeCsv).toContain('"\'+1+1"');
    expect(safeCsv).toContain('"\'@SUM(A1:A2)"');
    expect(safeCsv).toContain('"\'-bad-url"');
  });

  it("serves MLCommons Croissant 1.0 (/open-data/croissant.json) and Frictionless Data Package (/open-data/datapackage.json) linked to Zenodo DOI with byte-exact CSV digests", async () => {
    const [catalogRes, schemaRes, croissantRes, dpRes, csvRes] =
      await Promise.all([
        getCatalogJson(),
        getSchemaJson(),
        getCroissantJson(),
        getDataPackageJson(),
        getReviewQueueCsv(
          new Request("https://herbally.app/open-data/review-queue.csv")
        ),
      ]);
    for (const res of [croissantRes, dpRes, csvRes]) {
      expect(res.status).toBe(200);
      expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
      expect(res.headers.get("Cache-Control")).toContain("s-maxage=3600");
    }

    const csvText = await csvRes.text();
    const expectedCsvBytes = Buffer.byteLength(csvText, "utf8");
    const expectedCsvSha256 = createHash("sha256")
      .update(csvText, "utf8")
      .digest("hex");
    const expectedCsvRows = csvText.trimEnd().split("\n").length - 1;

    const croissant = JSON.parse(await croissantRes.text()) as {
      conformsTo: string;
      identifier: string;
      license: string;
      distribution: Array<{
        "@id": string;
        contentUrl: string;
        contentSize: string;
        sha256: string;
      }>;
      recordSet: Array<{
        "@id": string;
        field?: Array<{
          source?: { fileObject?: { "@id": string } };
        }>;
      }>;
    };
    expect(croissant.conformsTo).toBe("http://mlcommons.org/croissant/1.0");
    expect(croissant.identifier).toBe(OPEN_DATA_ZENODO_DOI);
    expect(croissant.license).toContain("creativecommons.org/licenses/by/4.0");
    expect(croissant.distribution.length).toBeGreaterThanOrEqual(8);

    const distIds = new Set(croissant.distribution.map((d) => d["@id"]));
    const croissantCsv = croissant.distribution.find((d) =>
      d.contentUrl.endsWith("/open-data/review-queue.csv")
    );
    expect(croissantCsv).toBeDefined();
    expect(croissantCsv?.sha256).toBe(expectedCsvSha256);
    expect(croissantCsv?.contentSize).toBe(`${expectedCsvBytes} B`);
    for (const rs of croissant.recordSet) {
      expect(rs.field?.length).toBeGreaterThanOrEqual(2);
      for (const f of rs.field ?? []) {
        const refId = f.source?.fileObject?.["@id"];
        expect(refId && distIds.has(refId)).toBe(true);
      }
    }

    const dp = JSON.parse(await dpRes.text()) as {
      profile: string;
      doi: string;
      conceptDoi: string;
      contributors: Array<{ path: string }>;
      resources: Array<{
        name: string;
        path: string;
        description?: string;
        bytes: number;
        hash: string;
        recordCount: number | null;
      }>;
    };
    expect(dp.profile).toBe("data-package");
    expect(dp.doi).toBe(OPEN_DATA_ZENODO_DOI);
    expect(dp.conceptDoi).toBe(OPEN_DATA_ZENODO_CONCEPT_DOI);
    expect(dp.contributors[0]?.path).toBe(EDITOR_ORCID_URL);
    expect(dp.resources.length).toBeGreaterThanOrEqual(8);
    for (const r of dp.resources) {
      expect(typeof r.description).toBe("string");
      expect((r.description ?? "").trim().length).toBeGreaterThan(15);
    }
    const dpCsv = dp.resources.find((r) => r.name === "review-queue-csv");
    expect(dpCsv).toBeDefined();
    expect(dpCsv?.bytes).toBe(expectedCsvBytes);
    expect(dpCsv?.hash).toBe(`sha256:${expectedCsvSha256}`);
    expect(dpCsv?.recordCount).toBe(expectedCsvRows);

    const catalog = JSON.parse(await catalogRes.text()) as {
      endpoints: Record<string, string>;
    };
    expect(catalog.endpoints.reviewQueueCsv).toContain(
      "/open-data/review-queue.csv"
    );
    expect(catalog.endpoints.croissantJson).toContain(
      "/open-data/croissant.json"
    );
    expect(catalog.endpoints.datapackageJson).toContain(
      "/open-data/datapackage.json"
    );
    expect(catalog.endpoints.releaseBundleV315Json).toContain(
      "/open-data/v3-15-0.json"
    );

    const schema = JSON.parse(await schemaRes.text()) as {
      paths: Record<string, unknown>;
    };
    expect(schema.paths["/open-data/v3-15-0.json"]).toBeDefined();
    expect(schema.paths["/open-data/croissant.json"]).toBeDefined();
    expect(schema.paths["/open-data/datapackage.json"]).toBeDefined();
  });
});
