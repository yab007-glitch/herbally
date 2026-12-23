import { createHash } from "node:crypto";
import { DANGEROUS_HERB_SLUGS } from "@/lib/data/dangerous-herb-slugs";
import { pairPath } from "@/lib/interactions/pair-url";
import { SEVERITY_WEIGHT } from "@/lib/interactions/stack";
import {
  OPEN_DATA_DATASET_VERSION,
  type OpenDataAtomicSnapshot,
} from "@/lib/open-data/snapshot";
import {
  EDITOR_ORCID_URL,
  OPEN_DATA_ZENODO_CONCEPT_DOI,
  OPEN_DATA_ZENODO_CONCEPT_DOI_URL,
  OPEN_DATA_ZENODO_DOI,
  OPEN_DATA_ZENODO_DOI_URL,
  OPEN_DATA_ZENODO_RECORD_URL,
} from "@/lib/open-data/version";

export const OPEN_DATA_HTTP_CACHE_POLICY = {
  cacheControl:
    "public, max-age=60, s-maxage=3600, stale-while-revalidate=86400",
  corsAllowOrigin: "*",
  isrRevalidateSeconds: 3600,
} as const;

/** Canonical pretty-printed JSON serializer shared across routes & manifest SHA-256 digests. */
export function serializeOpenDataJson(payload: unknown): string {
  return JSON.stringify(payload, null, 2);
}

export function buildCatalogPayload(
  snapshot: OpenDataAtomicSnapshot,
  baseUrl: string
) {
  const { stats, activePairs, medications, quarantinedBotanicals } = snapshot;

  const publishedInteractionPairs =
    activePairs.length > 0 ? activePairs.length : stats.totalInteractions;
  const medicationsAndClasses =
    medications.length > 0 ? medications.length : stats.totalMedications;
  const clinicianSignedInteractions =
    activePairs.length > 0
      ? activePairs.filter(
          (p) => p.clinicalActionStatus === "clinician_approved"
        ).length
      : stats.clinicianApprovedInteractions;
  const legacyUnreviewedInteractions = Math.max(
    0,
    publishedInteractionPairs - clinicianSignedInteractions
  );

  return {
    service: "HerbAlly",
    url: baseUrl,
    datasetVersion: OPEN_DATA_DATASET_VERSION,
    snapshotId: snapshot.snapshotId,
    generatedAt: snapshot.generatedAt,
    httpCachePolicy: OPEN_DATA_HTTP_CACHE_POLICY,
    editorialContact: "info@herbally.app",
    license:
      "CC BY 4.0 for HerbAlly compilation metadata; cited regulatory excerpts retain publisher licences (see /methodology)",
    citation: {
      cffUrl:
        "https://github.com/yab007-glitch/herbally/blob/main/CITATION.cff",
      zenodoMetadataUrl:
        "https://github.com/yab007-glitch/herbally/blob/main/.zenodo.json",
      licenseUrl: "https://github.com/yab007-glitch/herbally/blob/main/LICENSE",
      curator: "Yasser Bheekun, MLT (OPTMQ · CSMLS)",
      curatorOrcid: EDITOR_ORCID_URL,
      doi: OPEN_DATA_ZENODO_DOI,
      doiUrl: OPEN_DATA_ZENODO_DOI_URL,
      conceptDoi: OPEN_DATA_ZENODO_CONCEPT_DOI,
      conceptDoiUrl: OPEN_DATA_ZENODO_CONCEPT_DOI_URL,
      zenodoRecordUrl: OPEN_DATA_ZENODO_RECORD_URL,
      zenodoDoiStatus: "published",
    },
    countsAvailable: stats.available,
    counts: {
      publishedHerbs: stats.totalHerbs,
      sourceCheckedHerbs: stats.sourceCheckedHerbs,
      clinicianSignedHerbs: stats.clinicallyReviewedHerbs,
      publishedInteractionPairs,
      medicationsAndClasses,
      clinicianSignedInteractions,
      legacyUnreviewedInteractions,
      quarantinedToxicBotanicals: quarantinedBotanicals.length,
    },
    privacyGuarantees: {
      zeroThirdPartyAdTrackers: true,
      zeroMarketingCookiesOnClinicalRoutes: true,
      guestChatRetentionDays: 30,
      guestChatPersistenceDefault: "opt_in",
      clientSideOnlyConsultationExport: true,
      adsLaunchGateEnabled: false,
      privacyContact: "privacy@herbally.app",
      privacyPolicyUrl: `${baseUrl}/privacy`,
      privacyManifestUrl: `${baseUrl}/open-data/privacy-manifest.json`,
    },
    evidenceHierarchy: {
      tier1:
        "National regulatory monographs (Health Canada LNHPD/NHP, EMA HMPC) & systematic reviews/RCTs",
      tier2: "Human pharmacokinetic & clinical interaction studies",
      tier3: "Clinical case reports & pharmacovigilance signals",
      tier4:
        "Preclinical in vitro / animal mechanistic studies (explicitly labelled)",
      conflictResolutionRule:
        "Higher human clinical evidence overrides preclinical speculation; unresolved source conflicts are surfaced simultaneously or held in quarantined_collision status; absence of a record never implies safety.",
    },
    sources: [
      {
        name: "Health Canada LNHPD & NHP Monographs",
        licence: "Open Government Licence – Canada (OGL-Canada)",
        url: "https://health-products.canada.ca/lnhpd-bdpsnh/",
      },
      {
        name: "EMA HMPC Monographs",
        licence: "EMA Legal Notice (attribution required)",
        url: "https://www.ema.europa.eu/en/human-regulatory-overview/herbal-medicinal-products",
      },
      {
        name: "NIH NCCIH / ODS / LiverTox",
        licence: "US Federal Public Domain (17 U.S.C. §105)",
        url: "https://nccih.nih.gov/",
      },
      {
        name: "PubMed & PubChem (NCBI)",
        licence: "NLM Data Terms / Metadata & CIDs",
        url: "https://pubmed.ncbi.nlm.nih.gov/",
      },
      {
        name: "ClinicalTrials.gov (NIH/NLM)",
        licence: "US Federal Public Domain (17 U.S.C. §105)",
        url: "https://clinicaltrials.gov/",
      },
      {
        name: "Europe PMC (EMBL-EBI)",
        licence: "Open Access / Bibliographic Metadata (CC BY 4.0)",
        url: "https://europepmc.org/",
      },
      {
        name: "GBIF Backbone & Wikidata",
        licence: "CC BY 4.0 (GBIF) / CC0 1.0 (Wikidata)",
        url: "https://www.gbif.org/",
      },
    ],
    endpoints: {
      llmsTxt: `${baseUrl}/llms.txt`,
      llmsFullTxt: `${baseUrl}/llms-full.txt`,
      sitemap: `${baseUrl}/sitemap.xml`,
      rss: `${baseUrl}/rss.xml`,
      medications: `${baseUrl}/medications`,
      medicationsJson: `${baseUrl}/open-data/medications.json`,
      interactionsJson: `${baseUrl}/open-data/interactions.json`,
      quarantineJson: `${baseUrl}/open-data/quarantine.json`,
      privacyManifestJson: `${baseUrl}/open-data/privacy-manifest.json`,
      reviewQueueJson: `${baseUrl}/open-data/review-queue.json`,
      reviewQueueCsv: `${baseUrl}/open-data/review-queue.csv`,
      manifestJson: `${baseUrl}/open-data/manifest.json`,
      openApiSchemaJson: `${baseUrl}/open-data/schema.json`,
      croissantJson: `${baseUrl}/open-data/croissant.json`,
      datapackageJson: `${baseUrl}/open-data/datapackage.json`,
      releaseBundleV315Json: `${baseUrl}/open-data/v3-15-0.json`,
      releaseBundleJson: `${baseUrl}/open-data/v3-16-0.json`,
      sourceMonitorLatestJson: `${baseUrl}/open-data/source-monitor-latest.json`,
      securityTxt: `${baseUrl}/.well-known/security.txt`,
      trustCenter: `${baseUrl}/trust`,
      openDataPortal: `${baseUrl}/open-data`,
      openDataPortalFr: `${baseUrl}/fr/open-data`,
      interactionChecker: `${baseUrl}/herb-drug-interactions`,
      npnDecoder: `${baseUrl}/npn-checker`,
      widgets: `${baseUrl}/widgets`,
      clinicalReview: `${baseUrl}/clinical-review`,
      editorialPolicy: `${baseUrl}/editorial-policy`,
      methodology: `${baseUrl}/methodology`,
    },
  };
}

export function buildMedicationsPayload(
  snapshot: OpenDataAtomicSnapshot,
  baseUrl: string
) {
  const { medications, activePairs } = snapshot;

  const totalInteractionPairs =
    activePairs.length > 0
      ? activePairs.length
      : medications.reduce((sum, m) => sum + m.totalInteractions, 0);

  return {
    service: "HerbAlly",
    dataset: "medications",
    url: `${baseUrl}/open-data/medications.json`,
    datasetVersion: OPEN_DATA_DATASET_VERSION,
    snapshotId: snapshot.snapshotId,
    generatedAt: snapshot.generatedAt,
    license:
      "CC BY 4.0 for HerbAlly compilation metadata; primary sources retain publisher licences (see /methodology)",
    totalMedications: medications.length,
    totalInteractionPairs,
    medications: medications.map((m) => ({
      drugSlug: m.drugSlug,
      drugName: m.drugName,
      url: `${baseUrl}/medications/${m.drugSlug}`,
      urlFr: `${baseUrl}/fr/medications/${m.drugSlug}`,
      totalInteractions: m.totalInteractions,
      clinicianSignedCount: m.clinicianApprovedCount,
      legacyUnreviewedCount: Math.max(
        0,
        m.totalInteractions - m.clinicianApprovedCount
      ),
      reviewStatus:
        m.clinicianApprovedCount > 0 &&
        m.clinicianApprovedCount === m.totalInteractions
          ? "clinician_reviewed"
          : "awaiting_clinical_review",
      highestSeverity: m.highestSeverity,
      countsBySeverity: m.countsBySeverity,
      sampleHerbs: m.sampleHerbs,
    })),
  };
}

export function buildInteractionsPayload(
  snapshot: OpenDataAtomicSnapshot,
  baseUrl: string
) {
  const { activePairs } = snapshot;

  const clinicianSignedPairs = activePairs.filter(
    (p) => p.clinicalActionStatus === "clinician_approved"
  ).length;

  return {
    service: "HerbAlly",
    dataset: "herb_drug_interactions",
    url: `${baseUrl}/open-data/interactions.json`,
    datasetVersion: OPEN_DATA_DATASET_VERSION,
    snapshotId: snapshot.snapshotId,
    generatedAt: snapshot.generatedAt,
    license:
      "CC BY 4.0 for HerbAlly compilation metadata; cited primary sources retain publisher licences (see /methodology)",
    totalPairs: activePairs.length,
    clinicianSignedPairs,
    legacyUnreviewedPairs: Math.max(
      0,
      activePairs.length - clinicianSignedPairs
    ),
    interactions: activePairs.map((p) => ({
      id: p.id,
      herbSlug: p.herbSlug,
      herbName: p.herbName,
      herbScientificName: p.herbScientificName,
      drugSlug: p.drugSlug,
      drugName: p.drugName,
      url: `${baseUrl}${pairPath(p.herbSlug, p.drugName)}`,
      urlFr: p.hasFr
        ? `${baseUrl}/fr${pairPath(p.herbSlug, p.drugName)}`
        : null,
      severity: p.severity,
      evidenceLevel: p.evidenceLevel,
      evidenceTier: p.evidenceTier ?? "unknown",
      extrapolationScope: p.extrapolationScope ?? "unverified",
      evidenceConsistency: p.evidenceConsistency ?? "unassessed",
      mechanism: p.mechanism,
      description: p.description,
      source: p.source,
      sourceUrl: p.sourceUrl,
      evidenceNote: p.evidenceNote,
      publicationStatus: p.publicationStatus ?? "legacy_unreviewed",
      clinicalActionStatus: p.clinicalActionStatus ?? "unreviewed_blocked",
      clinicianSigned: p.clinicalActionStatus === "clinician_approved",
      hasFr: p.hasFr,
      updatedAt: p.updatedAt,
    })),
  };
}

export function buildQuarantinePayload(
  snapshot: OpenDataAtomicSnapshot,
  baseUrl: string
) {
  const records = snapshot.quarantinedBotanicals;

  return {
    service: "HerbAlly",
    dataset: "toxic_botanical_quarantine",
    url: `${baseUrl}/open-data/quarantine.json`,
    datasetVersion: OPEN_DATA_DATASET_VERSION,
    snapshotId: snapshot.snapshotId,
    generatedAt: snapshot.generatedAt,
    policy:
      "Permanent toxic botanical quarantine: no therapeutic use, dosing, FAQ, supplement claims, or ads.",
    license:
      "CC BY 4.0 for HerbAlly compilation metadata; primary sources retain publisher licences (see /methodology)",
    emergencyContacts: {
      usPoisonControl: "1-800-222-1222",
      canadaPoisonControl: "1-844-764-7669",
      quebecPoisonControl: "1-800-463-5060",
      emergency: "911",
    },
    totalQuarantinedBotanicals: records.length,
    botanicals: records.map((r) => ({
      slug: r.slug,
      url: `${baseUrl}/herbs/${r.slug}`,
      urlFr: `${baseUrl}/fr/herbs/${r.slug}`,
      quarantineStatus: "permanent_toxic_quarantine",
      affectedParts: r.parts,
      hazardEn: r.reason,
      hazardFr: r.reasonFr,
    })),
  };
}

export function buildOpenApiSchemaPayload(baseUrl: string) {
  return {
    openapi: "3.1.0",
    info: {
      title: "HerbAlly Open Botanical Safety Data & Interaction API",
      version: OPEN_DATA_DATASET_VERSION,
      summary:
        "Machine-readable bilingual botanical reference, herb–drug interaction lookup, toxic quarantine registry, cryptographic Open Data manifest, and Health Canada NPN lookup endpoints.",
      description:
        "Educational reference APIs and CC BY 4.0 compilation datasets published by HerbAlly. Absence of an interaction record never implies safety; legacy records without licensed clinical sign-off carry explicit clinical review blockers.",
      contact: {
        name: "HerbAlly Editorial & Privacy Desk",
        email: "info@herbally.app",
        url: `${baseUrl}/trust`,
      },
      license: {
        name: "CC BY 4.0 (compilation metadata)",
        url: "https://creativecommons.org/licenses/by/4.0/",
      },
    },
    servers: [
      {
        url: baseUrl,
        description: "HerbAlly Production",
      },
    ],
    paths: {
      "/open-data/catalog.json": {
        get: {
          operationId: "getOpenDataCatalog",
          summary:
            "Live governance counts, privacy guarantees, evidence hierarchy, source licences, and endpoints",
          responses: {
            "200": {
              description: "CORS-enabled Open Data catalog snapshot",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CatalogResponse" },
                },
              },
            },
          },
        },
      },
      "/open-data/medications.json": {
        get: {
          operationId: "getOpenDataMedications",
          summary: "All documented medications and drug classes",
          responses: {
            "200": {
              description: "CORS-enabled reverse medication lookup dataset",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/MedicationsDataset" },
                },
              },
            },
          },
        },
      },
      "/open-data/interactions.json": {
        get: {
          operationId: "getOpenDataInteractions",
          summary:
            "All active curated herb–drug interaction pairs with citations and review flags",
          responses: {
            "200": {
              description: "CORS-enabled curated interaction pair dataset",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/InteractionsDataset" },
                },
              },
            },
          },
        },
      },
      "/open-data/quarantine.json": {
        get: {
          operationId: "getOpenDataQuarantine",
          summary:
            "Permanently quarantined toxic botanicals and Poison Control emergency numbers",
          responses: {
            "200": {
              description: "CORS-enabled toxic botanical quarantine registry",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/QuarantineDataset" },
                },
              },
            },
          },
        },
      },
      "/open-data/privacy-manifest.json": {
        get: {
          operationId: "getOpenDataPrivacyManifest",
          summary:
            "Machine-readable Quebec Law 25 / PIPEDA privacy, cookie, retention, and sub-processor registry",
          responses: {
            "200": {
              description:
                "CORS-enabled structured privacy and sub-processor manifest",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/PrivacyManifestResponse",
                  },
                },
              },
            },
          },
        },
      },
      "/open-data/review-queue.json": {
        get: {
          operationId: "getOpenDataReviewQueue",
          summary:
            "Prioritized queue of unreviewed contraindicated and severe interaction pairs for PharmD/RPh/MD intake",
          responses: {
            "200": {
              description:
                "CORS-enabled clinical review priority queue sharing unified snapshotId",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ReviewQueueResponse" },
                },
              },
            },
          },
        },
      },
      "/open-data/manifest.json": {
        get: {
          operationId: "getOpenDataManifest",
          summary:
            "Cryptographic SHA-256 digests, byte lengths, and record counts across all atomic Open Data files",
          responses: {
            "200": {
              description:
                "CORS-enabled SHA-256 integrity manifest sharing unified snapshotId",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ManifestResponse" },
                },
              },
            },
          },
        },
      },
      "/open-data/schema.json": {
        get: {
          operationId: "getOpenApiSchema",
          summary: "OpenAPI 3.1.0 machine-readable specification",
          responses: {
            "200": {
              description: "OpenAPI 3.1.0 JSON document",
              content: {
                "application/json": {
                  schema: { type: "object" },
                },
              },
            },
          },
        },
      },
      "/open-data/source-monitor-latest.json": {
        get: {
          operationId: "getSourceMonitorLatestReport",
          summary:
            "Verified Source & OpenAPI Monitor JSON artifact plus live GitHub Actions workflow run links",
          responses: {
            "200": {
              description: "Verified source monitor JSON report",
              content: {
                "application/json": {
                  schema: { type: "object" },
                },
              },
            },
          },
        },
      },
      "/open-data/v3-15-0.json": {
        get: {
          operationId: "getOpenDataReleaseV315",
          summary:
            "Compatibility Release v3.15.0 bundle alias serving live v3.16.0 verification digests and citation metadata",
          responses: {
            "200": {
              description: "CORS-enabled Open Data compatibility bundle",
              content: {
                "application/json": {
                  schema: { type: "object" },
                },
              },
            },
          },
        },
      },
      "/open-data/v3-16-0.json": {
        get: {
          operationId: "getOpenDataReleaseV316",
          summary:
            "Unified Open Data Release v3.16.0 verification bundle with SHA-256 digests and citation metadata",
          responses: {
            "200": {
              description: "CORS-enabled unified v3.16.0 Open Data bundle",
              content: {
                "application/json": {
                  schema: { type: "object" },
                },
              },
            },
          },
        },
      },
      "/open-data/croissant.json": {
        get: {
          operationId: "getOpenDataCroissant",
          summary:
            "MLCommons Croissant 1.0 JSON-LD machine-readable dataset descriptor (CC BY 4.0, Zenodo DOI 10.5281/zenodo.25345309)",
          responses: {
            "200": {
              description: "CORS-enabled MLCommons Croissant 1.0 metadata",
              content: {
                "application/ld+json": {
                  schema: { type: "object" },
                },
              },
            },
          },
        },
      },
      "/open-data/datapackage.json": {
        get: {
          operationId: "getOpenDataFrictionlessPackage",
          summary:
            "Frictionless Data Package v1 specification with live Open Data resources and SHA-256 hashes",
          responses: {
            "200": {
              description: "CORS-enabled Frictionless Data Package descriptor",
              content: {
                "application/json": {
                  schema: { type: "object" },
                },
              },
            },
          },
        },
      },
      "/.well-known/security.txt": {
        get: {
          operationId: "getSecurityTxt",
          summary: "RFC 9116 vulnerability disclosure policy contact file",
          responses: {
            "200": {
              description: "Plaintext RFC 9116 security.txt metadata",
              content: {
                "text/plain": { schema: { type: "string" } },
              },
            },
          },
        },
      },
      "/api/interactions/check": {
        get: {
          operationId: "checkSingleInteraction",
          summary: "Check one herb against one medication or drug class",
          parameters: [
            {
              name: "herb",
              in: "query",
              required: true,
              schema: { type: "string", minLength: 2, maxLength: 200 },
              example: "turmeric",
            },
            {
              name: "drug",
              in: "query",
              required: true,
              schema: { type: "string", minLength: 2, maxLength: 200 },
              example: "warfarin",
            },
            {
              name: "locale",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["en", "fr"], default: "en" },
            },
          ],
          responses: {
            "200": {
              description:
                "Lookup completed (found=true for curated record, found=false when absent or withheld=true on retracted citation)",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/InteractionCheckResponse",
                  },
                },
              },
            },
            "400": {
              description: "Invalid or too-short/too-long query parameters",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            "429": {
              description:
                "Sliding-window rate limit exceeded (Retry-After: 60)",
              headers: {
                "Retry-After": {
                  schema: { type: "integer", example: 60 },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            "503": {
              description: "Database unavailable (unavailable=true)",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/interactions/check-stack": {
        post: {
          operationId: "checkInteractionStack",
          summary: "Check up to 10 herbs against up to 10 medications",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/StackCheckRequest" },
              },
            },
          },
          responses: {
            "200": {
              description:
                "Matrix evaluation of matches, conflicts, withheld citations, 7-class overlap alerts, and unrecorded combinations",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/StackCheckResponse" },
                },
              },
            },
            "400": {
              description: "Malformed JSON or invalid herb/drug array lengths",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            "413": {
              description: "Request payload exceeds 16 KB limit",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            "429": {
              description:
                "Sliding-window rate limit exceeded (Retry-After: 60)",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            "503": {
              description: "Database unavailable",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/npn/lookup": {
        get: {
          operationId: "lookupHealthCanadaNpn",
          summary:
            "Look up an 8-digit Health Canada NPN / DIN-HM in LNHPD (licence status vs market status)",
          parameters: [
            {
              name: "npn",
              in: "query",
              required: true,
              schema: { type: "string", pattern: "^[0-9]{8}$" },
              example: "80000001",
            },
          ],
          responses: {
            "200": {
              description: "Health Canada LNHPD licence and ingredient payload",
              content: {
                "application/json": { schema: { type: "object" } },
              },
            },
            "400": {
              description: "NPN must be exactly 8 digits",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            "404": {
              description: "NPN not found in LNHPD",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            "429": {
              description: "Rate limit exceeded",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/open-data/review-queue.csv": {
        get: {
          operationId: "getClinicalReviewQueueCsv",
          summary:
            "Download Top-50 (up to 200) priority contraindicated & severe unreviewed pairs as formula-safe RFC 4180 CSV for PharmD capstone & academic peer review",
          parameters: [
            {
              name: "limit",
              in: "query",
              required: false,
              schema: {
                type: "integer",
                minimum: 1,
                maximum: 200,
                default: 50,
              },
              example: 50,
            },
          ],
          responses: {
            "200": {
              description:
                "RFC 4180 UTF-8 CSV priority review packet with spreadsheet formula-injection protection",
              content: {
                "text/csv": {
                  schema: { type: "string" },
                },
              },
            },
          },
        },
      },
    },
    components: {
      schemas: {
        CatalogResponse: {
          type: "object",
          required: [
            "service",
            "url",
            "datasetVersion",
            "snapshotId",
            "generatedAt",
            "counts",
            "sources",
            "endpoints",
          ],
          properties: {
            service: { type: "string" },
            url: { type: "string", format: "uri" },
            datasetVersion: { type: "string" },
            snapshotId: { type: "string" },
            generatedAt: { type: "string", format: "date-time" },
            httpCachePolicy: { type: "object" },
            editorialContact: { type: "string", format: "email" },
            license: { type: "string" },
            citation: { type: "object" },
            countsAvailable: { type: "boolean" },
            counts: {
              type: "object",
              properties: {
                publishedHerbs: { type: "integer" },
                sourceCheckedHerbs: { type: "integer" },
                clinicianSignedHerbs: { type: "integer" },
                publishedInteractionPairs: { type: "integer" },
                medicationsAndClasses: { type: "integer" },
                clinicianSignedInteractions: { type: "integer" },
                legacyUnreviewedInteractions: { type: "integer" },
                quarantinedToxicBotanicals: { type: "integer" },
              },
            },
            privacyGuarantees: { type: "object" },
            evidenceHierarchy: { type: "object" },
            sources: { type: "array", items: { type: "object" } },
            endpoints: { type: "object" },
          },
        },
        ManifestResponse: {
          type: "object",
          required: [
            "service",
            "dataset",
            "datasetVersion",
            "snapshotId",
            "generatedAt",
            "algorithm",
            "files",
          ],
          properties: {
            service: { type: "string" },
            dataset: { type: "string" },
            url: { type: "string", format: "uri" },
            datasetVersion: { type: "string" },
            snapshotId: { type: "string" },
            generatedAt: { type: "string", format: "date-time" },
            license: { type: "string" },
            httpCachePolicy: { type: "object" },
            algorithm: { type: "string", enum: ["sha256"] },
            files: { type: "object" },
          },
        },
        MedicationsDataset: {
          type: "object",
          required: [
            "service",
            "dataset",
            "datasetVersion",
            "snapshotId",
            "generatedAt",
            "totalMedications",
            "medications",
          ],
          properties: {
            service: { type: "string" },
            dataset: { type: "string" },
            url: { type: "string", format: "uri" },
            datasetVersion: { type: "string" },
            snapshotId: { type: "string" },
            generatedAt: { type: "string", format: "date-time" },
            license: { type: "string" },
            totalMedications: { type: "integer" },
            totalInteractionPairs: { type: "integer" },
            medications: { type: "array", items: { type: "object" } },
          },
        },
        InteractionsDataset: {
          type: "object",
          required: [
            "service",
            "dataset",
            "datasetVersion",
            "snapshotId",
            "generatedAt",
            "totalPairs",
            "clinicianSignedPairs",
            "interactions",
          ],
          properties: {
            service: { type: "string" },
            dataset: { type: "string" },
            url: { type: "string", format: "uri" },
            datasetVersion: { type: "string" },
            snapshotId: { type: "string" },
            generatedAt: { type: "string", format: "date-time" },
            license: { type: "string" },
            totalPairs: { type: "integer" },
            clinicianSignedPairs: { type: "integer" },
            legacyUnreviewedPairs: { type: "integer" },
            interactions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  herbSlug: { type: "string" },
                  drugSlug: { type: "string" },
                  severity: {
                    type: "string",
                    enum: ["mild", "moderate", "severe", "contraindicated"],
                  },
                  evidenceTier: { type: "string" },
                  extrapolationScope: { type: "string" },
                  evidenceConsistency: {
                    type: "string",
                    enum: [
                      "consistent",
                      "mixed_or_conflicting",
                      "negative_clinical_study",
                      "single_report_only",
                      "unassessed",
                    ],
                  },
                  clinicalActionStatus: { type: "string" },
                  clinicianSigned: { type: "boolean" },
                },
              },
            },
          },
        },
        QuarantineDataset: {
          type: "object",
          required: [
            "service",
            "dataset",
            "datasetVersion",
            "snapshotId",
            "generatedAt",
            "emergencyContacts",
            "totalQuarantinedBotanicals",
            "botanicals",
          ],
          properties: {
            service: { type: "string" },
            dataset: { type: "string" },
            url: { type: "string", format: "uri" },
            datasetVersion: { type: "string" },
            snapshotId: { type: "string" },
            generatedAt: { type: "string", format: "date-time" },
            policy: { type: "string" },
            emergencyContacts: {
              type: "object",
              properties: {
                usPoisonControl: { type: "string" },
                canadaPoisonControl: { type: "string" },
                emergency: { type: "string" },
              },
            },
            totalQuarantinedBotanicals: { type: "integer" },
            botanicals: { type: "array", items: { type: "object" } },
          },
        },
        InteractionCheckResponse: {
          type: "object",
          required: ["found"],
          properties: {
            found: { type: "boolean" },
            quarantined: { type: "boolean" },
            withheld: { type: "boolean" },
            status: { type: "string" },
            ambiguous: { type: "boolean" },
            unavailable: { type: "boolean" },
            rateLimited: { type: "boolean" },
            herb: { type: ["object", "null"] },
            pair: { type: ["object", "null"] },
            quarantine: { type: ["object", "null"] },
          },
        },
        StackCheckRequest: {
          type: "object",
          required: ["herbs", "drugs"],
          properties: {
            herbs: {
              type: "array",
              minItems: 1,
              maxItems: 10,
              items: { type: "string", minLength: 2, maxLength: 120 },
            },
            drugs: {
              type: "array",
              minItems: 1,
              maxItems: 10,
              items: { type: "string", minLength: 2, maxLength: 120 },
            },
            locale: { type: "string", enum: ["en", "fr"], default: "en" },
          },
        },
        StackCheckResponse: {
          type: "object",
          required: ["checkedAt", "locale", "herbs", "drugs", "summary"],
          properties: {
            checkedAt: { type: "string", format: "date-time" },
            locale: { type: "string", enum: ["en", "fr"] },
            herbs: { type: "array", items: { type: "object" } },
            drugs: { type: "array", items: { type: "string" } },
            summary: { type: "object" },
            matches: { type: "array", items: { type: "object" } },
            conflicts: { type: "array", items: { type: "object" } },
            quarantinedHerbs: { type: "array", items: { type: "object" } },
            withheld: { type: "array", items: { type: "object" } },
            unrecorded: { type: "array", items: { type: "object" } },
            stackAlerts: { type: "array", items: { type: "object" } },
          },
        },
        ErrorResponse: {
          type: "object",
          properties: {
            found: { type: "boolean" },
            unavailable: { type: "boolean" },
            rateLimited: { type: "boolean" },
            error: { type: "string" },
            message: { type: "string" },
          },
        },
        PrivacyManifestResponse: {
          type: "object",
          required: [
            "service",
            "dataset",
            "datasetVersion",
            "snapshotId",
            "generatedAt",
            "privacyOfficer",
            "guarantees",
            "subprocessors",
          ],
          properties: {
            service: { type: "string" },
            dataset: { type: "string" },
            url: { type: "string", format: "uri" },
            datasetVersion: { type: "string" },
            snapshotId: { type: "string" },
            generatedAt: { type: "string", format: "date-time" },
            jurisdictions: { type: "array", items: { type: "string" } },
            privacyOfficer: { type: "object" },
            guarantees: { type: "object" },
            cookies: { type: "array", items: { type: "object" } },
            subprocessors: { type: "array", items: { type: "object" } },
          },
        },
        ReviewQueueResponse: {
          type: "object",
          required: [
            "service",
            "dataset",
            "datasetVersion",
            "snapshotId",
            "generatedAt",
            "advisoryBoard",
            "summary",
            "priorityQueue",
          ],
          properties: {
            service: { type: "string" },
            dataset: { type: "string" },
            url: { type: "string", format: "uri" },
            datasetVersion: { type: "string" },
            snapshotId: { type: "string" },
            generatedAt: { type: "string", format: "date-time" },
            onboardingPortalUrl: { type: "string", format: "uri" },
            onboardingPortalUrlFr: { type: "string", format: "uri" },
            governanceProtocolUrl: { type: "string", format: "uri" },
            advisoryBoard: { type: "object" },
            summary: { type: "object" },
            priorityQueue: { type: "array", items: { type: "object" } },
          },
        },
      },
    },
  };
}

export function buildPrivacyManifestPayload(
  snapshot: OpenDataAtomicSnapshot,
  baseUrl: string
) {
  return {
    service: "HerbAlly",
    dataset: "privacy_and_subprocessor_manifest",
    url: `${baseUrl}/open-data/privacy-manifest.json`,
    datasetVersion: OPEN_DATA_DATASET_VERSION,
    snapshotId: snapshot.snapshotId,
    generatedAt: snapshot.generatedAt,
    license:
      "CC BY 4.0 for HerbAlly compilation metadata; cited regulatory policies apply where noted",
    jurisdictions: [
      "Quebec Law 25 (Act respecting the protection of personal information in the private sector)",
      "Canada PIPEDA",
    ],
    privacyOfficer: {
      name: "Yasser Bheekun",
      email: "privacy@herbally.app",
      editorialEmail: "info@herbally.app",
      responseSlaDays: 30,
      breachNotificationAuthority:
        "Commission d'accès à l'information du Québec (CAI)",
    },
    guarantees: {
      zeroThirdPartyAdTrackers: true,
      adsLaunchGateEnabled: false,
      zeroMarketingCookiesOnClinicalRoutes: true,
      clientSideOnlyConsultationExport: true,
      guestChatRetentionDays: 30,
      guestChatPersistenceDefault: "opt_in",
      aiResponseCacheDays: 7,
      phiPermitted: false,
    },
    cookies: [
      {
        name: "herbally-locale",
        purpose: "Stores explicit EN/FR UI language selection.",
        essential: true,
        httpOnly: false,
        maxAge: "1 year",
      },
      {
        name: "herbally-guest-id",
        purpose:
          "Pseudonymous UUID anchoring optional guest saved herbs and explicitly opted-in 30-day chat history.",
        essential: true,
        httpOnly: true,
        maxAge: "1 year",
      },
      {
        name: "sb-*-auth-token",
        purpose:
          "Supabase Auth session tokens for optional signed-in accounts.",
        essential: true,
        httpOnly: false,
        maxAge: "Session / refresh lifecycle",
      },
      {
        name: "herbally-linkedin-reviewer",
        purpose:
          "AES-GCM encrypted short-lived cookie scoped strictly to /clinical-review LinkedIn OIDC SSO.",
        essential: true,
        httpOnly: true,
        maxAge: "8 hours",
      },
      {
        name: "herbally-li-oauth-state",
        purpose:
          "Transient CSRF/nonce state cookie used only during /clinical-review LinkedIn OIDC callback verification.",
        essential: true,
        httpOnly: true,
        maxAge: "10 minutes",
      },
    ],
    subprocessors: [
      {
        name: "Supabase (PostgreSQL)",
        region: "Montreal, Quebec, Canada",
        crossBorder: false,
        status: "active",
        purpose:
          "Reference catalog, optional user accounts, explicitly opted-in 30-day guest chat sessions (stateless by default), and LinkedIn SSO edit queue (no PHI permitted).",
        retention:
          "30 days (opted-in guest chat_sessions.retention_expires_at purged daily via pg_cron); 7 days (public ai_response_cache purged daily); account deletion via privacy@herbally.app.",
      },
      {
        name: "Cloudflare",
        region: "Global Edge CDN / WAF",
        crossBorder: true,
        status: "active",
        purpose: "DNS, WAF, DDoS mitigation, and public asset caching.",
        retention:
          "Transient edge security metadata; zero herbal/chat body storage.",
      },
      {
        name: "Application Runtime Server (KVM)",
        region: "Self-managed production host (Montreal, QC)",
        crossBorder: false,
        status: "active",
        purpose:
          "Executes Next.js SSR, API handlers, scrubbed error logs, and bounded in-memory sliding-window rate limiting with zero external Redis transfer.",
        retention:
          "Rotating operational logs without personal query strings; ephemeral in-memory rate counters.",
      },
      {
        name: "Ollama Cloud",
        region: "External AI Inference Endpoint",
        crossBorder: true,
        status: "active",
        purpose:
          "Stateless LLM inference for Virtual Herbalist educational responses without user name, email, or account ID.",
        retention:
          "No HerbAlly-retained user identity; opted-in session storage stays in Montreal PostgreSQL.",
      },
      {
        name: "Health Canada LNHPD API",
        region: "Canada",
        crossBorder: false,
        status: "active_public_registry",
        purpose:
          "Queries public 8-digit NPN/DIN-HM licences via /api/npn/lookup.",
        retention: "1-hour public licence cache; zero user identifiers sent.",
      },
      {
        name: "Sentry",
        region: "Cloud Error Telemetry",
        crossBorder: true,
        status: "active",
        purpose:
          "Runtime error diagnostics pre-scrubbed to strip cookies, query parameters, and health terms.",
        retention: "Standard scrubbed technical error retention window.",
      },
      {
        name: "Stripe",
        region: "United States / Global",
        crossBorder: true,
        status: "active_on_donate_only",
        purpose: "Voluntary donation processing on /donate only.",
        retention:
          "Tax/accounting ledger records; zero card storage by HerbAlly.",
      },
      {
        name: "Zoho Mail",
        region: "Mail Hosting",
        crossBorder: true,
        status: "active",
        purpose:
          "Handles inbound support and privacy correspondence to info@herbally.app and privacy@herbally.app.",
        retention: "Deleted upon verified privacy request.",
      },
      {
        name: "LinkedIn OpenID Connect",
        region: "United States / Global",
        crossBorder: true,
        status: "active_opt_in_only",
        purpose:
          "Optional reviewer sign-in (name, OpenID sub, verified email) strictly on /clinical-review.",
        retention:
          "Edit attribution retained in audit log; deletable on request.",
      },
      {
        name: "Google AdSense",
        region: "Global",
        crossBorder: true,
        status: "disabled_launch_gate_false",
        purpose:
          "Currently inactive (ADS_LAUNCH_GATE=false). Permanently forbidden on /embed/*, quarantined toxic plants, and all clinical tools.",
        retention:
          "Zero ad requests or cookies emitted while launch gate is false.",
      },
    ],
  };
}

export function buildReviewQueuePayload(
  snapshot: OpenDataAtomicSnapshot,
  baseUrl: string
) {
  const { activePairs } = snapshot;

  const bySeverity = {
    contraindicated: 0,
    severe: 0,
    moderate: 0,
    mild: 0,
  };
  let clinicianSignedPairs = 0;

  for (const p of activePairs) {
    bySeverity[p.severity] = (bySeverity[p.severity] ?? 0) + 1;
    if (p.clinicalActionStatus === "clinician_approved") {
      clinicianSignedPairs += 1;
    }
  }

  const priorityPairs = activePairs
    .filter(
      (p) =>
        p.clinicalActionStatus !== "clinician_approved" &&
        (p.severity === "contraindicated" || p.severity === "severe")
    )
    .sort((a, b) => {
      // Surface clinically actionable non-quarantined OTC pairs first; toxic
      // quarantined botanicals already trigger banner-wide avoidance regardless of drug.
      const aQuarantined = DANGEROUS_HERB_SLUGS.has(a.herbSlug) ? 1 : 0;
      const bQuarantined = DANGEROUS_HERB_SLUGS.has(b.herbSlug) ? 1 : 0;
      if (aQuarantined !== bQuarantined) return aQuarantined - bQuarantined;
      const sevDiff =
        (SEVERITY_WEIGHT[b.severity] ?? 0) - (SEVERITY_WEIGHT[a.severity] ?? 0);
      if (sevDiff !== 0) return sevDiff;
      const herbDiff = a.herbSlug.localeCompare(b.herbSlug);
      if (herbDiff !== 0) return herbDiff;
      return a.drugSlug.localeCompare(b.drugSlug);
    });

  return {
    service: "HerbAlly",
    dataset: "clinical_review_priority_queue",
    url: `${baseUrl}/open-data/review-queue.json`,
    datasetVersion: OPEN_DATA_DATASET_VERSION,
    snapshotId: snapshot.snapshotId,
    generatedAt: snapshot.generatedAt,
    license:
      "CC BY 4.0 for HerbAlly compilation metadata; primary sources retain publisher licences (see /methodology)",
    onboardingPortalUrl: `${baseUrl}/clinical-review`,
    onboardingPortalUrlFr: `${baseUrl}/fr/clinical-review`,
    governanceProtocolUrl: `${baseUrl}/editorial-policy#clinical-governance-protocol`,
    advisoryBoard: {
      seatsFilled: 0,
      seatsTotal: 3,
      targetRoles: [
        "PharmD / RPh (Clinical Pharmacist)",
        "MD / DO (Physician)",
        "Clinical Toxicologist / Pharmacognosy Researcher",
      ],
    },
    summary: {
      totalActivePairs: activePairs.length,
      clinicianSignedPairs,
      awaitingReviewPairs: Math.max(
        0,
        activePairs.length - clinicianSignedPairs
      ),
      bySeverity,
      priorityQueueCount: priorityPairs.length,
    },
    priorityQueue: priorityPairs.map((p) => ({
      id: p.id,
      herbSlug: p.herbSlug,
      herbName: p.herbName,
      drugSlug: p.drugSlug,
      drugName: p.drugName,
      severity: p.severity,
      evidenceLevel: p.evidenceLevel,
      source: p.source,
      sourceUrl: p.sourceUrl,
      publicationStatus: p.publicationStatus ?? "legacy_unreviewed",
      pairUrl: `${baseUrl}${pairPath(p.herbSlug, p.drugName)}`,
      reviewSubmitUrl: `${baseUrl}/clinical-review?targetType=interaction&slug=${encodeURIComponent(p.herbSlug)}&drug=${encodeURIComponent(p.drugName)}`,
    })),
  };
}

export const OPEN_DATA_RESPONSE_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": OPEN_DATA_HTTP_CACHE_POLICY.cacheControl,
  "Access-Control-Allow-Origin": OPEN_DATA_HTTP_CACHE_POLICY.corsAllowOrigin,
} as const;

const FORMULA_INJECTION_PREFIX = /^[=+\-@\t\r]/;

function escapeCsvCell(raw: unknown): string {
  const str = raw == null ? "" : String(raw);
  const trimmedLeading = str.replace(/^ +/, "");
  const neutralized =
    FORMULA_INJECTION_PREFIX.test(str) ||
    FORMULA_INJECTION_PREFIX.test(trimmedLeading)
      ? `'${str}`
      : str;
  if (/[",\r\n]/.test(neutralized) || neutralized !== str) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

const REVIEW_QUEUE_CSV_HEADERS = [
  "rank",
  "id",
  "herb_slug",
  "herb_name",
  "drug_slug",
  "drug_name",
  "severity",
  "evidence_level",
  "publication_status",
  "source",
  "source_url",
  "pair_url",
  "review_submit_url",
  "dataset_version",
  "snapshot_id",
] as const;

export function buildReviewQueueCsv(
  snapshot: OpenDataAtomicSnapshot,
  baseUrl: string,
  limit = 50
): string {
  const safeLimit = Number.isFinite(limit)
    ? Math.min(200, Math.max(1, Math.floor(limit)))
    : 50;
  const payload = buildReviewQueuePayload(snapshot, baseUrl);
  const rows = payload.priorityQueue.slice(0, safeLimit);

  const lines: string[] = [REVIEW_QUEUE_CSV_HEADERS.join(",")];
  for (let i = 0; i < rows.length; i += 1) {
    const item = rows[i];
    const row = [
      i + 1,
      item.id,
      item.herbSlug,
      item.herbName,
      item.drugSlug,
      item.drugName,
      item.severity,
      item.evidenceLevel ?? "",
      item.publicationStatus,
      item.source ?? "",
      item.sourceUrl ?? "",
      item.pairUrl,
      item.reviewSubmitUrl,
      payload.datasetVersion,
      payload.snapshotId,
    ].map(escapeCsvCell);
    lines.push(row.join(","));
  }
  return lines.join("\n");
}

function manifestDigestEntry(
  path: string,
  payload: unknown,
  recordCount: number | null
) {
  const serialized = serializeOpenDataJson(payload);
  return {
    path,
    sha256: createHash("sha256").update(serialized, "utf8").digest("hex"),
    bytes: Buffer.byteLength(serialized, "utf8"),
    recordCount,
  };
}

export function buildIntegrityManifestPayload(
  snapshot: OpenDataAtomicSnapshot,
  baseUrl: string
) {
  const catalog = buildCatalogPayload(snapshot, baseUrl);
  const medications = buildMedicationsPayload(snapshot, baseUrl);
  const interactions = buildInteractionsPayload(snapshot, baseUrl);
  const quarantine = buildQuarantinePayload(snapshot, baseUrl);
  const privacyManifest = buildPrivacyManifestPayload(snapshot, baseUrl);
  const reviewQueue = buildReviewQueuePayload(snapshot, baseUrl);
  const schema = buildOpenApiSchemaPayload(baseUrl);

  return {
    service: "HerbAlly",
    dataset: "open_data_integrity_manifest",
    url: `${baseUrl}/open-data/manifest.json`,
    datasetVersion: OPEN_DATA_DATASET_VERSION,
    snapshotId: snapshot.snapshotId,
    generatedAt: snapshot.generatedAt,
    license:
      "CC BY 4.0 for HerbAlly compilation metadata; primary sources retain publisher licences (see /methodology)",
    httpCachePolicy: OPEN_DATA_HTTP_CACHE_POLICY,
    algorithm: "sha256" as const,
    files: {
      "/open-data/catalog.json": manifestDigestEntry(
        "/open-data/catalog.json",
        catalog,
        null
      ),
      "/open-data/medications.json": manifestDigestEntry(
        "/open-data/medications.json",
        medications,
        medications.totalMedications
      ),
      "/open-data/interactions.json": manifestDigestEntry(
        "/open-data/interactions.json",
        interactions,
        interactions.totalPairs
      ),
      "/open-data/quarantine.json": manifestDigestEntry(
        "/open-data/quarantine.json",
        quarantine,
        quarantine.totalQuarantinedBotanicals
      ),
      "/open-data/privacy-manifest.json": manifestDigestEntry(
        "/open-data/privacy-manifest.json",
        privacyManifest,
        privacyManifest.subprocessors.length
      ),
      "/open-data/review-queue.json": manifestDigestEntry(
        "/open-data/review-queue.json",
        reviewQueue,
        reviewQueue.summary.priorityQueueCount
      ),
      "/open-data/schema.json": manifestDigestEntry(
        "/open-data/schema.json",
        schema,
        Object.keys(schema.paths).length
      ),
    },
  };
}

export function buildCroissantPayload(
  snapshot: OpenDataAtomicSnapshot,
  baseUrl: string
) {
  const { activePairs, medications, quarantinedBotanicals } = snapshot;
  const interactionsCount =
    activePairs.length > 0
      ? activePairs.length
      : snapshot.stats.totalInteractions;
  const clinicianSignedCount =
    activePairs.length > 0
      ? activePairs.filter(
          (p) => p.clinicalActionStatus === "clinician_approved"
        ).length
      : (snapshot.stats.clinicianApprovedInteractions ?? 0);
  const medicationsCount =
    medications.length > 0
      ? medications.length
      : snapshot.stats.totalMedications;

  const manifest = buildIntegrityManifestPayload(snapshot, baseUrl);
  const distribution = Object.values(manifest.files).map((entry) => ({
    "@type": "cr:FileObject",
    "@id": `${baseUrl}${entry.path}`,
    name: entry.path.replace(/^\/open-data\//, ""),
    contentUrl: `${baseUrl}${entry.path}`,
    encodingFormat: "application/json",
    contentSize: `${entry.bytes} B`,
    sha256: entry.sha256,
  }));

  const reviewQueueCsv = buildReviewQueueCsv(snapshot, baseUrl, 50);
  const reviewQueueCsvBytes = Buffer.byteLength(reviewQueueCsv, "utf8");
  const reviewQueueCsvSha256 = createHash("sha256")
    .update(reviewQueueCsv, "utf8")
    .digest("hex");

  distribution.push({
    "@type": "cr:FileObject",
    "@id": `${baseUrl}/open-data/review-queue.csv`,
    name: "review-queue.csv",
    contentUrl: `${baseUrl}/open-data/review-queue.csv`,
    encodingFormat: "text/csv",
    contentSize: `${reviewQueueCsvBytes} B`,
    sha256: reviewQueueCsvSha256,
  });

  return {
    "@context": {
      "@language": "en",
      "@vocab": "https://schema.org/",
      citeAs: "cr:citeAs",
      column: "cr:column",
      conformsTo: "dct:conformsTo",
      cr: "http://mlcommons.org/croissant/",
      data: { "@id": "cr:data", "@type": "@json" },
      dct: "http://purl.org/dc/terms/",
      examples: { "@id": "cr:examples", "@type": "@json" },
      extract: "cr:extract",
      field: "cr:field",
      fileObject: "cr:fileObject",
      fileProperty: "cr:fileProperty",
      fileSet: "cr:fileSet",
      format: "cr:format",
      includes: "cr:includes",
      isLiveDataset: "cr:isLiveDataset",
      jsonPath: "cr:jsonPath",
      key: "cr:key",
      parentField: "cr:parentField",
      path: "cr:path",
      recordSet: "cr:recordSet",
      references: "cr:references",
      regex: "cr:regex",
      repeated: "cr:repeated",
      replace: "cr:replace",
      sc: "https://schema.org/",
      separator: "cr:separator",
      source: "cr:source",
      subField: "cr:subField",
      transform: "cr:transform",
    },
    "@type": "sc:Dataset",
    conformsTo: "http://mlcommons.org/croissant/1.0",
    isLiveDataset: true,
    name: "HerbAlly Open Botanical Safety & Herb-Drug Interaction Reference",
    alternateName: `HerbAlly Open Data v${OPEN_DATA_DATASET_VERSION}`,
    description:
      "Bilingual (English/French-Canada) educational botanical monograph and herb–drug interaction dataset with primary citations, toxic quarantine registry, zero PII, and transparent clinician sign-off status.",
    url: `${baseUrl}/open-data`,
    sameAs: [
      OPEN_DATA_ZENODO_DOI_URL,
      OPEN_DATA_ZENODO_CONCEPT_DOI_URL,
      OPEN_DATA_ZENODO_RECORD_URL,
    ],
    identifier: OPEN_DATA_ZENODO_DOI,
    version: OPEN_DATA_DATASET_VERSION,
    datePublished: snapshot.generatedAt,
    dateModified: snapshot.generatedAt,
    inLanguage: ["en", "fr"],
    license: "https://creativecommons.org/licenses/by/4.0/",
    citeAs: `Bheekun, Y. (MLT, OPTMQ · CSMLS; ORCID ${EDITOR_ORCID_URL}). (2026). HerbAlly Open Botanical Safety & Herb–Drug Interaction Reference (v${OPEN_DATA_DATASET_VERSION}). Zenodo. https://doi.org/${OPEN_DATA_ZENODO_DOI}`,
    creator: [
      {
        "@type": "sc:Person",
        name: "Yasser Bheekun",
        sameAs: EDITOR_ORCID_URL,
      },
    ],
    publisher: {
      "@type": "sc:Organization",
      name: "HerbAlly",
      url: baseUrl,
    },
    keywords: [
      "herb-drug interactions",
      "pharmacovigilance",
      "medicinal plants",
      "Health Canada LNHPD",
      "bilingual",
      "CC BY 4.0",
    ],
    distribution,
    recordSet: [
      {
        "@type": "cr:RecordSet",
        "@id": "interactions",
        name: "herb_drug_interactions",
        description: `Curated active herb-drug interactions (${interactionsCount} pairs, ${clinicianSignedCount} clinician-signed).`,
        field: [
          {
            "@type": "cr:Field",
            "@id": "interactions/id",
            name: "id",
            description: "Stable interaction pair UUID",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/interactions.json` },
              extract: { jsonPath: "$.interactions[*].id" },
            },
          },
          {
            "@type": "cr:Field",
            "@id": "interactions/herbSlug",
            name: "herbSlug",
            description: "Canonical botanical slug",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/interactions.json` },
              extract: { jsonPath: "$.interactions[*].herbSlug" },
            },
          },
          {
            "@type": "cr:Field",
            "@id": "interactions/drugSlug",
            name: "drugSlug",
            description: "Canonical medication or drug-class slug",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/interactions.json` },
              extract: { jsonPath: "$.interactions[*].drugSlug" },
            },
          },
          {
            "@type": "cr:Field",
            "@id": "interactions/severity",
            name: "severity",
            description: "Interaction severity grade",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/interactions.json` },
              extract: { jsonPath: "$.interactions[*].severity" },
            },
          },
          {
            "@type": "cr:Field",
            "@id": "interactions/evidenceTier",
            name: "evidenceTier",
            description: "Primary evidence study hierarchy tier",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/interactions.json` },
              extract: { jsonPath: "$.interactions[*].evidenceTier" },
            },
          },
          {
            "@type": "cr:Field",
            "@id": "interactions/evidenceConsistency",
            name: "evidenceConsistency",
            description:
              "Cross-study consistency rating (consistent, mixed_or_conflicting, negative_clinical_study, single_report_only, unassessed)",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/interactions.json` },
              extract: { jsonPath: "$.interactions[*].evidenceConsistency" },
            },
          },
          {
            "@type": "cr:Field",
            "@id": "interactions/clinicalActionStatus",
            name: "clinicalActionStatus",
            description: "Governance review & clinical sign-off status",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/interactions.json` },
              extract: { jsonPath: "$.interactions[*].clinicalActionStatus" },
            },
          },
        ],
      },
      {
        "@type": "cr:RecordSet",
        "@id": "medications",
        name: "medication_hubs",
        description: `Reverse-lookup prescription drugs and therapeutic classes (${medicationsCount} entries).`,
        field: [
          {
            "@type": "cr:Field",
            "@id": "medications/drugSlug",
            name: "drugSlug",
            description: "Canonical medication or therapeutic class slug",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/medications.json` },
              extract: { jsonPath: "$.medications[*].drugSlug" },
            },
          },
          {
            "@type": "cr:Field",
            "@id": "medications/drugName",
            name: "drugName",
            description: "Medication or drug class display label",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/medications.json` },
              extract: { jsonPath: "$.medications[*].drugName" },
            },
          },
          {
            "@type": "cr:Field",
            "@id": "medications/highestSeverity",
            name: "highestSeverity",
            description:
              "Highest severity interaction documented for medication",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/medications.json` },
              extract: { jsonPath: "$.medications[*].highestSeverity" },
            },
          },
        ],
      },
      {
        "@type": "cr:RecordSet",
        "@id": "quarantine",
        name: "quarantined_toxic_botanicals",
        description: `Permanently quarantined toxic plants (${quarantinedBotanicals.length} botanicals).`,
        field: [
          {
            "@type": "cr:Field",
            "@id": "quarantine/slug",
            name: "slug",
            description: "Quarantined toxic botanical slug",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/quarantine.json` },
              extract: { jsonPath: "$.botanicals[*].slug" },
            },
          },
          {
            "@type": "cr:Field",
            "@id": "quarantine/scientificName",
            name: "scientificName",
            description: "Linnaean binomial species name",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/quarantine.json` },
              extract: { jsonPath: "$.botanicals[*].scientificName" },
            },
          },
        ],
      },
      {
        "@type": "cr:RecordSet",
        "@id": "review_queue",
        name: "priority_review_queue_csv",
        description: `Top-50 prioritized contraindicated & severe unreviewed pairs CSV (${reviewQueueCsv.trimEnd().split("\n").length - 1} rows).`,
        field: [
          {
            "@type": "cr:Field",
            "@id": "review_queue/rank",
            name: "rank",
            description: "Priority order rank (1..50)",
            dataType: "sc:Integer",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/review-queue.csv` },
              extract: { column: "rank" },
            },
          },
          {
            "@type": "cr:Field",
            "@id": "review_queue/id",
            name: "id",
            description: "Interaction UUID",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/review-queue.csv` },
              extract: { column: "id" },
            },
          },
          {
            "@type": "cr:Field",
            "@id": "review_queue/herb_slug",
            name: "herb_slug",
            description: "Canonical botanical slug",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/review-queue.csv` },
              extract: { column: "herb_slug" },
            },
          },
          {
            "@type": "cr:Field",
            "@id": "review_queue/drug_slug",
            name: "drug_slug",
            description: "Canonical medication or class slug",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/review-queue.csv` },
              extract: { column: "drug_slug" },
            },
          },
          {
            "@type": "cr:Field",
            "@id": "review_queue/severity",
            name: "severity",
            description: "Severity classification",
            dataType: "sc:Text",
            source: {
              fileObject: { "@id": `${baseUrl}/open-data/review-queue.csv` },
              extract: { column: "severity" },
            },
          },
        ],
      },
    ],
  };
}

const FRICTIONLESS_RESOURCE_DESCRIPTIONS: Readonly<Record<string, string>> = {
  catalog:
    "Master Open Data catalog with live herb/interaction counts, evidence hierarchy, source licences, and public endpoints.",
  medications:
    "Reverse-lookup registry of documented medications and therapeutic classes mapped to herb interaction counts and highest severity.",
  interactions:
    "All curated active herb-drug interaction pairs with severity, mechanisms, evidence tiers, primary citations, and clinician sign-off status.",
  quarantine:
    "Permanently quarantined toxic botanicals withheld from dosing tools, with Poison Control emergency contacts.",
  "privacy-manifest":
    "Quebec Law 25 / PIPEDA cookie inventory, 30-day retention schedules, and sub-processor disclosure manifest.",
  "review-queue":
    "Prioritized unreviewed contraindicated and severe interaction queue awaiting licensed PharmD/RPh/MD sign-off.",
  schema:
    "OpenAPI 3.1.0 machine-readable specification for all public HerbAlly Open Data and clinical lookup endpoints.",
};

export function buildFrictionlessDataPackagePayload(
  snapshot: OpenDataAtomicSnapshot,
  baseUrl: string
) {
  const manifest = buildIntegrityManifestPayload(snapshot, baseUrl);
  const resources = Object.values(manifest.files).map((entry) => {
    const resourceName = entry.path
      .replace(/^\/open-data\//, "")
      .replace(/\.json$/, "");
    return {
      name: resourceName,
      path: `${baseUrl}${entry.path}`,
      description:
        FRICTIONLESS_RESOURCE_DESCRIPTIONS[resourceName] ??
        `HerbAlly Open Data resource (${resourceName}).`,
      profile: "data-resource",
      format: "json",
      mediatype: "application/json",
      encoding: "utf-8",
      bytes: entry.bytes,
      hash: `sha256:${entry.sha256}`,
      recordCount: entry.recordCount,
    };
  });

  const reviewQueuePayload = buildReviewQueuePayload(snapshot, baseUrl);
  const reviewQueueCsv = buildReviewQueueCsv(snapshot, baseUrl, 50);
  const reviewQueueCsvBytes = Buffer.byteLength(reviewQueueCsv, "utf8");
  const reviewQueueCsvSha256 = createHash("sha256")
    .update(reviewQueueCsv, "utf8")
    .digest("hex");

  resources.push({
    name: "review-queue-csv",
    path: `${baseUrl}/open-data/review-queue.csv`,
    description:
      "Top-50 unreviewed contraindicated & severe herb-drug interaction pairs formatted as RFC 4180 CSV with formula-injection protection.",
    profile: "tabular-data-resource",
    format: "csv",
    mediatype: "text/csv",
    encoding: "utf-8",
    bytes: reviewQueueCsvBytes,
    hash: `sha256:${reviewQueueCsvSha256}`,
    recordCount: Math.min(50, reviewQueuePayload.priorityQueue.length),
  });

  return {
    profile: "data-package",
    name: "herbally-botanical-interactions",
    id: OPEN_DATA_ZENODO_DOI_URL,
    title: "HerbAlly Open Botanical Safety & Herb–Drug Interaction Dataset",
    description:
      "Bilingual EN/FR-CA botanical safety monographs, herb–drug interactions, reverse medication hubs, and toxic quarantine list (educational compilation, zero PII).",
    version: OPEN_DATA_DATASET_VERSION,
    snapshotId: snapshot.snapshotId,
    created: snapshot.generatedAt,
    homepage: `${baseUrl}/open-data`,
    doi: OPEN_DATA_ZENODO_DOI,
    conceptDoi: OPEN_DATA_ZENODO_CONCEPT_DOI,
    licenses: [
      {
        name: "CC-BY-4.0",
        title: "Creative Commons Attribution 4.0 International",
        path: "https://creativecommons.org/licenses/by/4.0/",
      },
    ],
    contributors: [
      {
        title: "Yasser Bheekun, MLT (OPTMQ · CSMLS)",
        role: "author",
        path: EDITOR_ORCID_URL,
      },
    ],
    sources: buildCatalogPayload(snapshot, baseUrl).sources.map((s) => ({
      title: s.name,
      path: s.url,
    })),
    resources,
  };
}
