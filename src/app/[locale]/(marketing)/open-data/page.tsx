import type { Metadata } from "next";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { getLocale } from "@/lib/i18n/page-locale";
import { siteUrl } from "@/lib/seo/site-url";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { CopyTextButton } from "@/components/shared/copy-text-button";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { getOpenDataSnapshot } from "@/lib/open-data/snapshot";
import {
  buildIntegrityManifestPayload,
  OPEN_DATA_HTTP_CACHE_POLICY,
} from "@/lib/open-data/builders";
import {
  EDITOR_ORCID_ID,
  EDITOR_ORCID_URL,
  OPEN_DATA_DATASET_VERSION,
  OPEN_DATA_ZENODO_CONCEPT_DOI,
  OPEN_DATA_ZENODO_CONCEPT_DOI_URL,
  OPEN_DATA_ZENODO_DOI,
  OPEN_DATA_ZENODO_DOI_URL,
  OPEN_DATA_ZENODO_RECORD_URL,
} from "@/lib/open-data/version";
import { buildEditorPersonSchema } from "@/lib/seo/editor-person";
import { FaqSectionWithSchema } from "@/components/seo/faq-accordion";
import { NewsletterSignup } from "@/components/marketing/newsletter-signup";

export const revalidate = 3600;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  const fr = locale === "fr";
  const baseUrl = siteUrl();
  const path = addLocalePrefix("/open-data", locale);
  const title = fr
    ? "Portail Open Data et intégrité SHA-256"
    : "Open Data & SHA-256 Integrity Portal";
  const description = fr
    ? "Téléchargez les flux JSON Open Data atomiques de HerbAlly, le schéma OpenAPI 3.1 et les empreintes SHA-256 (plantes, interactions, quarantaines)."
    : "Download HerbAlly's atomic Open Data JSON feeds, OpenAPI 3.1 schema, and SHA-256 checksums covering herbs, interactions, and toxic quarantines.";

  return {
    title,
    description,
    alternates: {
      canonical: `${baseUrl}${path}`,
      languages: {
        en: `${baseUrl}/open-data`,
        fr: `${baseUrl}/fr/open-data`,
        "x-default": `${baseUrl}/open-data`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${baseUrl}${path}`,
      type: "website",
      siteName: "HerbAlly",
      locale: fr ? "fr_CA" : "en_US",
      alternateLocale: fr ? ["en_US"] : ["fr_CA"],
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/twitter-image"],
    },
  };
}

const FEED_META: Record<
  string,
  { nameEn: string; nameFr: string; descEn: string; descFr: string }
> = {
  "/open-data/catalog.json": {
    nameEn: "Master Catalog Summary",
    nameFr: "Résumé du catalogue maître",
    descEn:
      "Aggregate herb/pair counts, evidence hierarchy, primary regulatory sources, and privacy guarantees.",
    descFr:
      "Totaux agrégés plantes/paires, hiérarchie des preuves, sources réglementaires et garanties de confidentialité.",
  },
  "/open-data/medications.json": {
    nameEn: "Medications & Drug Classes Index",
    nameFr: "Index des médicaments et classes",
    descEn:
      "Curated medication classes and active substances mapped against documented herb interaction pairs.",
    descFr:
      "Médicaments et classes thérapeutiques associés aux paires d'interactions documentées.",
  },
  "/open-data/interactions.json": {
    nameEn: "Herb–Drug Interaction Registry",
    nameFr: "Registre des interactions plante–médicament",
    descEn:
      "Bilingual herb–drug interaction records with severity, mechanisms, evidence grades, and citations.",
    descFr:
      "Fiches d'interactions bilingues avec gravité, mécanismes, niveaux de preuve et citations.",
  },
  "/open-data/quarantine.json": {
    nameEn: "Toxic Botanical Quarantine Registry",
    nameFr: "Registre de quarantaine toxicologique",
    descEn:
      "Permanently quarantined poisonous plants withheld from dosing tools and AI advisories.",
    descFr:
      "Plantes toxiques en quarantaine permanente exclues des outils posologiques et avis d'IA.",
  },
  "/open-data/privacy-manifest.json": {
    nameEn: "Privacy & Subprocessor Manifest",
    nameFr: "Manifeste de confidentialité et sous-traitants",
    descEn:
      "Cookie inventory, retention schedules, Quebec Law 25 / PIPEDA alignment, and active subprocessors.",
    descFr:
      "Inventaire des témoins, durées de conservation, conformité Loi 25 / LPRPDE et sous-traitants.",
  },
  "/open-data/review-queue.json": {
    nameEn: "Clinical Review Priority Queue",
    nameFr: "File prioritaire de révision clinique",
    descEn:
      "Open queue of high-severity interactions awaiting independent licensed clinician sign-off.",
    descFr:
      "File ouverte des interactions graves en attente de validation par un clinicien agréé.",
  },
  "/open-data/schema.json": {
    nameEn: "OpenAPI 3.1 Specification",
    nameFr: "Spécification OpenAPI 3.1",
    descEn:
      "Machine-readable API & Open Data contract for all public HerbAlly endpoints.",
    descFr:
      "Contrat OpenAPI 3.1 lisible par machine pour les points d'accès publics HerbAlly.",
  },
};

export default async function OpenDataPortalPage() {
  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  const fr = locale === "fr";
  const baseUrl = siteUrl();
  const pageUrl = `${baseUrl}${fr ? "/fr" : ""}/open-data`;

  const snapshot = await getOpenDataSnapshot();
  const manifest = buildIntegrityManifestPayload(snapshot, baseUrl);
  const filesList = Object.values(manifest.files);
  const clinicianSignedCount =
    snapshot.stats.clinicianApprovedInteractions ?? 0;
  const totalPairsCount =
    manifest.files["/open-data/interactions.json"]?.recordCount ?? 655;

  const title = fr
    ? "Portail Open Data et intégrité SHA-256"
    : "Open Data & SHA-256 Integrity Portal";
  const description = fr
    ? "Flux JSON publics synchronisés sur un instantané atomique partagé, vérifiables par empreinte SHA-256 et contrat OpenAPI 3.1."
    : "Public JSON feeds synchronized to a single atomic snapshotId, independently verifiable via SHA-256 digests and an OpenAPI 3.1 schema.";

  const cliVerifySnippet = `curl -fsSL ${baseUrl}/open-data/manifest.json | jq .files\ncurl -fsSL ${baseUrl}/open-data/interactions.json | shasum -a 256`;
  const bibtexSnippet = `@dataset{bheekun_2026_herbally_3_16_0,\n  author       = {Bheekun, Yasser},\n  title        = {{HerbAlly: Bilingual Open Botanical Safety & Herb-Drug Interaction Reference}},\n  year         = {2026},\n  month        = dec,\n  version      = {${OPEN_DATA_DATASET_VERSION}},\n  publisher    = {Zenodo / HerbAlly},\n  doi          = {${OPEN_DATA_ZENODO_DOI}},\n  url          = {${OPEN_DATA_ZENODO_DOI_URL}},\n  note         = {CC BY 4.0 compilation; editorial curation by Yasser Bheekun, MLT (OPTMQ / CSMLS, ORCID ${EDITOR_ORCID_ID}); ${snapshot.stats.clinicianApprovedInteractions}/${manifest.files["/open-data/interactions.json"]?.recordCount ?? 655} pairs clinician-signed; canonical portal ${baseUrl}/open-data}\n}`;
  const textCitation = fr
    ? `Bheekun, Y. (T.M., OPTMQ · SCSLM ; ORCID : ${EDITOR_ORCID_ID}). (2026). HerbAlly : Référence ouverte bilingue sur l'innocuité des plantes et les interactions plante–médicament (version ${OPEN_DATA_DATASET_VERSION}, instantané ${snapshot.snapshotId}). Zenodo / HerbAlly. CC BY 4.0. ${OPEN_DATA_ZENODO_DOI_URL} (${baseUrl}/open-data)`
    : `Bheekun, Y. (MLT, OPTMQ · CSMLS; ORCID: ${EDITOR_ORCID_ID}). (2026). HerbAlly: Bilingual Open Botanical Safety & Herb–Drug Interaction Reference (version ${OPEN_DATA_DATASET_VERSION}, snapshot ${snapshot.snapshotId}). Zenodo / HerbAlly. CC BY 4.0. ${OPEN_DATA_ZENODO_DOI_URL} (${baseUrl}/open-data)`;

  const dataCatalogSchema = {
    "@context": "https://schema.org",
    "@type": "DataCatalog",
    name: fr
      ? "Catalogue de données ouvertes sur la sécurité des plantes HerbAlly"
      : "HerbAlly Open Botanical Safety Data Catalog",
    description,
    url: pageUrl,
    identifier: OPEN_DATA_ZENODO_DOI_URL,
    sameAs: [OPEN_DATA_ZENODO_RECORD_URL, OPEN_DATA_ZENODO_CONCEPT_DOI_URL],
    inLanguage: fr ? "fr" : "en",
    isAccessibleForFree: true,
    isPartOf: { "@id": `${baseUrl}/#website` },
    license: "https://creativecommons.org/licenses/by/4.0/",
    editor: buildEditorPersonSchema(locale, baseUrl),
    publisher: {
      "@id": `${baseUrl}/#organization`,
      "@type": "Organization",
      name: "HerbAlly",
      url: baseUrl,
    },
    dataset: [
      ...filesList.map((file) => {
        const meta = FEED_META[file.path];
        return {
          "@type": "Dataset",
          name: fr ? (meta?.nameFr ?? file.path) : (meta?.nameEn ?? file.path),
          description: fr
            ? (meta?.descFr ?? file.path)
            : (meta?.descEn ?? file.path),
          url: `${baseUrl}${file.path}`,
          license: "https://creativecommons.org/licenses/by/4.0/",
          creator: {
            "@id": `${baseUrl}/#organization`,
            "@type": "Organization",
            name: "HerbAlly",
            url: baseUrl,
          },
          version: OPEN_DATA_DATASET_VERSION,
          dateModified: snapshot.generatedAt,
          distribution: {
            "@type": "DataDownload",
            encodingFormat: "application/json",
            contentUrl: `${baseUrl}${file.path}`,
            contentSize: `${file.bytes} bytes`,
          },
        };
      }),
      {
        "@type": "Dataset",
        name: fr
          ? "Descripteur MLCommons Croissant 1.0"
          : "MLCommons Croissant 1.0 Dataset Descriptor",
        description: fr
          ? "Descripteur structuré JSON-LD Croissant 1.0 reliant le DOI Zenodo 10.5281/zenodo.25345309 et tous les flux SHA-256."
          : "Machine-readable MLCommons Croissant 1.0 JSON-LD descriptor linking Zenodo DOI 10.5281/zenodo.25345309 and SHA-256 resources.",
        url: `${baseUrl}/open-data/croissant.json`,
        license: "https://creativecommons.org/licenses/by/4.0/",
        version: OPEN_DATA_DATASET_VERSION,
        dateModified: snapshot.generatedAt,
        distribution: {
          "@type": "DataDownload",
          encodingFormat: "application/ld+json",
          contentUrl: `${baseUrl}/open-data/croissant.json`,
        },
      },
      {
        "@type": "Dataset",
        name: fr
          ? "Feuille de révision clinique Top-50 (CSV)"
          : "Top-50 Clinical Review Priority Worksheet (CSV)",
        description: fr
          ? "Export tabulaire RFC 4180 des 50 paires contre-indiquées ou graves prioritaires en attente de signature clinique."
          : "RFC 4180 tabular worksheet of the Top-50 prioritized contraindicated and severe interaction pairs awaiting clinical sign-off.",
        url: `${baseUrl}/open-data/review-queue.csv`,
        license: "https://creativecommons.org/licenses/by/4.0/",
        version: OPEN_DATA_DATASET_VERSION,
        dateModified: snapshot.generatedAt,
        distribution: {
          "@type": "DataDownload",
          encodingFormat: "text/csv",
          contentUrl: `${baseUrl}/open-data/review-queue.csv`,
        },
      },
      {
        "@type": "Dataset",
        name: fr
          ? `Offre unifiée Open Data v${OPEN_DATA_DATASET_VERSION}`
          : `Unified Open Data Release v${OPEN_DATA_DATASET_VERSION}`,
        description: fr
          ? "Paquet unifié regroupant empreintes SHA-256, métadonnées Zenodo et preuve automatisée des sources."
          : "Unified Open Data release bundle pairing SHA-256 digests, Zenodo DOI citation metadata, and verified Source Monitor output.",
        url: `${baseUrl}/open-data/v3-16-0.json`,
        license: "https://creativecommons.org/licenses/by/4.0/",
        version: OPEN_DATA_DATASET_VERSION,
        dateModified: snapshot.generatedAt,
        distribution: {
          "@type": "DataDownload",
          encodingFormat: "application/json",
          contentUrl: `${baseUrl}/open-data/v3-16-0.json`,
        },
      },
      {
        "@type": "Dataset",
        name: fr
          ? "Spécification Frictionless Data Package"
          : "Frictionless Data Package v1",
        description: fr
          ? "Manifeste Frictionless Data Package avec hachages SHA-256 et ressources JSON/CSV."
          : "Frictionless Data Package descriptor with SHA-256 resource hashes and CSV/JSON metadata.",
        url: `${baseUrl}/open-data/datapackage.json`,
        license: "https://creativecommons.org/licenses/by/4.0/",
        version: OPEN_DATA_DATASET_VERSION,
        dateModified: snapshot.generatedAt,
        distribution: {
          "@type": "DataDownload",
          encodingFormat: "application/json",
          contentUrl: `${baseUrl}/open-data/datapackage.json`,
        },
      },
    ],
  };

  const openDataFaqs = fr
    ? [
        {
          question: `Quelle licence s'applique aux données ouvertes de HerbAlly (v${OPEN_DATA_DATASET_VERSION}) ?`,
          answer: `Les métadonnées compilées par HerbAlly (index des plantes, paires d'interactions, quarantaine toxique, manifestes SHA-256, Croissant 1.0 et Frictionless Data Package) sont publiées sous licence CC BY 4.0 avec DOI Zenodo ${OPEN_DATA_ZENODO_DOI} (Concept DOI ${OPEN_DATA_ZENODO_CONCEPT_DOI}). Les monographies citées conservent la licence de leur éditeur (Santé Canada, EMA HMPC, NIH).`,
        },
        {
          question: "Comment vérifier l'intégrité d'un miroir téléchargé ?",
          answer:
            "Chaque fichier possède une somme SHA-256 synchronisée dans /open-data/manifest.json sur un même snapshotId atomique. Téléchargez croissant.json ou datapackage.json et comparez les empreintes localement via shasum -a 256.",
        },
        {
          question:
            "Les données ouvertes contiennent-elles des données patients (PII/PHI) ou des dossiers signés par clinicien ?",
          answer: `Aucune donnée personnelle ni dossier patient n'est inclus. Le nombre d'interactions validées par un clinicien indépendant est publié en temps réel (actuellement ${clinicianSignedCount}/${totalPairsCount}).`,
        },
      ]
    : [
        {
          question: `Under what licence are HerbAlly Open Data v${OPEN_DATA_DATASET_VERSION} exports published?`,
          answer: `HerbAlly's compiled metadata, interaction tables, toxic quarantine registry, SHA-256 manifest, Croissant 1.0 descriptor, and Frictionless Data Package are published under CC BY 4.0 (Zenodo DOI ${OPEN_DATA_ZENODO_DOI}, Concept DOI ${OPEN_DATA_ZENODO_CONCEPT_DOI}). Cited primary monographs keep their publisher licences (Health Canada, EMA HMPC, NIH).`,
        },
        {
          question:
            "How can mirrors verify file synchronization and checksums?",
          answer:
            "Every core endpoint shares one atomic snapshotId with cryptographic digests published in /open-data/manifest.json, /open-data/croissant.json, and /open-data/datapackage.json so downloads can be checked via shasum -a 256.",
        },
        {
          question:
            "Does this dataset contain personal data (PII) or pretend to carry clinician sign-off?",
          answer: `No. Exports contain zero PII/PHI and zero clinician-approval fabrications, reporting the live count of independently signed interaction pairs verbatim (currently ${clinicianSignedCount}/${totalPairsCount}).`,
        },
      ];

  return (
    <div className="mx-auto max-w-4xl overflow-x-clip px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <WebPageSchema title={title} description={description} url={pageUrl} />
      <BreadcrumbListSchema
        items={[
          { name: "Home", url: "/" },
          {
            name: fr ? "Portail Open Data" : "Open Data Portal",
            url: "/open-data",
          },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(dataCatalogSchema).replace(/</g, "\\u003c"),
        }}
      />

      <Breadcrumbs
        items={[
          { name: fr ? "Accueil" : "Home", href: "/" },
          { name: fr ? "Portail Open Data" : "Open Data Portal" },
        ]}
      />

      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          {fr
            ? "Jeux de données ouverts · CC BY 4.0"
            : "Public Open Data · CC BY 4.0"}
        </p>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {description}
        </p>
      </header>

      <section
        aria-labelledby="open-data-snapshot-heading"
        className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        <h2 id="open-data-snapshot-heading" className="sr-only">
          {fr ? "Métadonnées de l'instantané" : "Atomic Snapshot Metadata"}
        </h2>
        <div className="herbarium-card p-4">
          <p className="text-xs text-muted-foreground">snapshotId</p>
          <p className="mt-1 break-words font-mono text-[11px] font-semibold leading-relaxed text-foreground">
            {snapshot.snapshotId}
          </p>
        </div>
        <div className="herbarium-card p-4">
          <p className="text-xs text-muted-foreground">
            {fr ? "Version / Horodatage" : "Dataset Version / Generated"}
          </p>
          <p className="mt-1 font-mono text-[11px] font-semibold leading-relaxed text-foreground">
            <span className="block">v{OPEN_DATA_DATASET_VERSION}</span>
            <span className="block text-muted-foreground">
              {snapshot.generatedAt}
            </span>
          </p>
        </div>
        <div className="herbarium-card p-4">
          <p className="text-xs text-muted-foreground">
            {fr ? "Politique de cache HTTP & CORS" : "HTTP Cache & CORS Policy"}
          </p>
          <p className="mt-1 font-mono text-[11px] font-semibold leading-relaxed text-foreground">
            <span className="block">
              {OPEN_DATA_HTTP_CACHE_POLICY.cacheControl}
            </span>
            <span className="block text-muted-foreground">
              ACAO: {OPEN_DATA_HTTP_CACHE_POLICY.corsAllowOrigin}
            </span>
          </p>
        </div>
      </section>

      <section
        aria-labelledby="open-data-feeds-heading"
        className="mt-10 space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="open-data-feeds-heading"
            className="text-2xl font-semibold text-foreground"
          >
            {fr
              ? "Flux JSON vérifiés et empreintes SHA-256"
              : "Verified JSON Feeds & SHA-256 Digests"}
          </h2>
          <a
            href="/open-data/manifest.json"
            className="text-sm font-medium text-primary underline underline-offset-4"
          >
            /open-data/manifest.json
          </a>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label={
            fr
              ? "Tableau des ensembles de données ouvertes"
              : "Open datasets table"
          }
          className="glass-panel-hero overflow-x-auto rounded-2xl focus-visible:outline-2 focus-visible:outline-ring"
        >
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <th scope="col" className="px-4 py-3">
                  {fr ? "Flux / Endpoint" : "Feed / Endpoint"}
                </th>
                <th scope="col" className="px-4 py-3">
                  {fr ? "Entrées" : "Records"}
                </th>
                <th scope="col" className="px-4 py-3">
                  {fr ? "Taille" : "Size"}
                </th>
                <th scope="col" className="px-4 py-3">
                  SHA-256
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filesList.map((file) => {
                const meta = FEED_META[file.path];
                return (
                  <tr key={file.path} className="align-top">
                    <td className="px-4 py-3">
                      <a
                        href={file.path}
                        className="font-mono text-xs font-semibold text-primary underline underline-offset-4"
                      >
                        {file.path}
                      </a>
                      {meta && (
                        <>
                          <p className="mt-1 text-xs font-medium text-foreground">
                            {fr ? meta.nameFr : meta.nameEn}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {fr ? meta.descFr : meta.descEn}
                          </p>
                        </>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-foreground">
                      {file.recordCount !== null
                        ? file.recordCount.toLocaleString(
                            fr ? "fr-CA" : "en-US"
                          )
                        : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">
                      {formatBytes(file.bytes)}
                    </td>
                    <td className="px-4 py-3">
                      <code className="block max-w-[16rem] break-all font-mono text-[11px] text-foreground">
                        {file.sha256}
                      </code>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="herbarium-card mt-4 p-5 text-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                {fr
                  ? "Paquet de révision Pharm.D. · Format CSV RFC 4180"
                  : "PharmD Capstone Review Packet · RFC 4180 CSV"}
              </p>
              <h3 className="text-base font-semibold text-foreground">
                {fr
                  ? "File prioritaire Top 50 pour révision universitaire (/open-data/review-queue.csv)"
                  : "Top-50 Priority Contraindicated & Severe Review CSV (/open-data/review-queue.csv)"}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {fr
                  ? `Exportation tabulaire prête pour Excel/R/Python avec protection contre l'injection de formules et liens directs vers /clinical-review (${snapshot.stats.clinicianApprovedInteractions}/${snapshot.stats.totalInteractions} paires actuellement signées par clinicien). Option ?limit=1..200 disponible.`
                  : `Formula-safe spreadsheet export pre-scoped to top contraindicated and severe pairs awaiting clinician sign-off (${snapshot.stats.clinicianApprovedInteractions}/${snapshot.stats.totalInteractions} pairs currently clinician-signed). Supports optional ?limit=1..200.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/open-data/review-queue.csv"
                download="herbally-pharmd-review-queue-top50.csv"
                className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                {fr ? "Télécharger CSV Top 50" : "Download Top-50 CSV"}
              </a>
              <Link
                href="/clinical-review"
                className="inline-flex min-h-11 items-center rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                {fr ? "Portail de révision" : "Review Portal"}
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
          <div className="herbarium-card p-5 text-sm">
            <h3 className="font-semibold text-foreground">
              {fr
                ? "Surveillance & manifests complémentaires"
                : "Additional Feeds & Machine Indexes"}
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs">
              <li>
                <a
                  href="/open-data/manifest.json"
                  className="font-mono text-primary underline underline-offset-4"
                >
                  /open-data/manifest.json
                </a>{" "}
                —{" "}
                {fr
                  ? "manifeste maître SHA-256"
                  : "master SHA-256 integrity manifest"}
              </li>
              <li>
                <a
                  href="/open-data/v3-16-0.json"
                  className="font-mono text-primary underline underline-offset-4"
                >
                  /open-data/v3-16-0.json
                </a>{" "}
                —{" "}
                {fr
                  ? "instantané complet de publication v3.16.0"
                  : "unified v3.16.0 release verification bundle"}
              </li>
              <li>
                <a
                  href="/open-data/source-monitor-latest.json"
                  className="font-mono text-primary underline underline-offset-4"
                >
                  /open-data/source-monitor-latest.json
                </a>{" "}
                —{" "}
                {fr
                  ? "dernier audit PubMed / OpenAPI"
                  : "latest PubMed retraction & OpenAPI audit"}
              </li>
              <li>
                <a
                  href="/llms.txt"
                  className="font-mono text-primary underline underline-offset-4"
                >
                  /llms.txt
                </a>{" "}
                &amp;{" "}
                <a
                  href="/llms-full.txt"
                  className="font-mono text-primary underline underline-offset-4"
                >
                  /llms-full.txt
                </a>{" "}
                —{" "}
                {fr
                  ? "index texte pour assistants IA"
                  : "plain-text LLM retrieval index"}
              </li>
              <li>
                <a
                  href="/open-data/croissant.json"
                  className="font-mono text-primary underline underline-offset-4"
                >
                  /open-data/croissant.json
                </a>{" "}
                &amp;{" "}
                <a
                  href="/open-data/datapackage.json"
                  className="font-mono text-primary underline underline-offset-4"
                >
                  /open-data/datapackage.json
                </a>{" "}
                —{" "}
                {fr
                  ? "descripteurs standards Croissant 1.0 & Frictionless Data Package"
                  : "MLCommons Croissant 1.0 & Frictionless Data Package manifests"}
              </li>
              <li>
                <a
                  href="/rss.xml"
                  className="font-mono text-primary underline underline-offset-4"
                >
                  /rss.xml
                </a>{" "}
                —{" "}
                {fr
                  ? "flux de syndication des fiches et guides"
                  : "syndication feed for curated monographs and guides"}
              </li>
            </ul>
          </div>

          <div className="herbarium-card p-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-foreground">
                {fr
                  ? "Vérification locale en ligne de commande"
                  : "Verify Checksums Locally (CLI)"}
              </h3>
              <CopyTextButton
                text={cliVerifySnippet}
                label={fr ? "Copier" : "Copy CLI"}
                copiedLabel={fr ? "Copié" : "Copied"}
              />
            </div>
            <pre
              tabIndex={0}
              role="region"
              aria-label={
                fr
                  ? "Commandes CLI de vérification SHA-256"
                  : "CLI commands to verify SHA-256 checksums"
              }
              className="mt-2 overflow-x-auto rounded-lg border border-border/70 bg-muted/40 p-3 font-mono text-[11px] leading-relaxed text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              {cliVerifySnippet}
            </pre>
            <div className="mt-3 flex flex-wrap gap-3 text-xs font-medium">
              <Link href="/trust" className="text-primary hover:underline">
                {fr ? "Centre de sécurité (/trust)" : "Security & Trust Center"}{" "}
                →
              </Link>
              <Link
                href="/methodology"
                className="text-primary hover:underline"
              >
                {fr ? "Méthodologie des preuves" : "Evidence Methodology"} →
              </Link>
              <Link
                href="/editorial-policy"
                className="text-primary hover:underline"
              >
                {fr ? "Politique éditoriale" : "Editorial Policy"} →
              </Link>
            </div>
          </div>
        </div>

        <section
          id="cite-open-data"
          aria-labelledby="cite-open-data-heading"
          className="herbarium-card space-y-4 p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                CITATION.cff · .zenodo.json · CC BY 4.0
              </p>
              <h2
                id="cite-open-data-heading"
                className="text-lg font-semibold text-foreground sm:text-xl"
              >
                {fr
                  ? "Comment citer ce jeu de données (BibTeX · CFF · Zenodo)"
                  : "How to Cite This Dataset (BibTeX · CFF · Zenodo)"}
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {fr
                  ? `Curation éditoriale et maintenance : Yasser Bheekun, T.M. (OPTMQ · SCSLM, ORCID ${EDITOR_ORCID_ID}, rôle éditorial — non une validation clinique ; ${clinicianSignedCount}/${totalPairsCount} paires signées par un clinicien agréé). Archive Zenodo : DOI ${OPEN_DATA_ZENODO_DOI} · Concept DOI ${OPEN_DATA_ZENODO_CONCEPT_DOI}.`
                  : `Editorial curation and maintenance: Yasser Bheekun, MLT (OPTMQ · CSMLS, ORCID ${EDITOR_ORCID_ID}, non-clinical editorial stewardship; ${clinicianSignedCount}/${totalPairsCount} pairs signed by a licensed clinician). Zenodo archive: DOI ${OPEN_DATA_ZENODO_DOI} · Concept DOI ${OPEN_DATA_ZENODO_CONCEPT_DOI}.`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-medium">
              <a
                href={OPEN_DATA_ZENODO_DOI_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-pill rounded-full px-3 py-1 font-mono text-primary hover:underline"
              >
                DOI: {OPEN_DATA_ZENODO_DOI}
              </a>
              <a
                href={OPEN_DATA_ZENODO_CONCEPT_DOI_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-pill rounded-full px-3 py-1 font-mono text-primary hover:underline"
              >
                Concept DOI: {OPEN_DATA_ZENODO_CONCEPT_DOI}
              </a>
              <a
                href={EDITOR_ORCID_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-pill rounded-full px-3 py-1 font-mono text-primary hover:underline"
              >
                ORCID: {EDITOR_ORCID_ID}
              </a>
              <a
                href="https://github.com/yab007-glitch/herbally/blob/main/CITATION.cff"
                target="_blank"
                rel="noopener noreferrer"
                className="glass-pill rounded-full px-3 py-1 font-mono text-primary hover:underline"
              >
                CITATION.cff
              </a>
              <a
                href="https://github.com/yab007-glitch/herbally/blob/main/LICENSE"
                target="_blank"
                rel="noopener noreferrer"
                className="glass-pill rounded-full px-3 py-1 font-mono text-primary hover:underline"
              >
                LICENSE (MIT / CC BY 4.0)
              </a>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                BibTeX
              </h3>
              <CopyTextButton
                text={bibtexSnippet}
                label={fr ? "Copier BibTeX" : "Copy BibTeX"}
                copiedLabel={fr ? "Copié" : "Copied"}
              />
            </div>
            <pre
              tabIndex={0}
              role="region"
              aria-label={fr ? "Citation BibTeX" : "BibTeX citation"}
              className="overflow-x-auto rounded-lg border border-border/70 bg-muted/40 p-3 font-mono text-[11px] leading-relaxed text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              {bibtexSnippet}
            </pre>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {fr ? "Référence bibliographique" : "Plain-Text Citation"}
              </h3>
              <CopyTextButton
                text={textCitation}
                label={fr ? "Copier la citation" : "Copy Citation"}
                copiedLabel={fr ? "Copié" : "Copied"}
              />
            </div>
            <p className="rounded-lg border border-border/70 bg-muted/40 p-3 text-xs leading-relaxed text-foreground">
              {textCitation}
            </p>
          </div>
        </section>

        <FaqSectionWithSchema
          headingId="open-data-faq"
          locale={locale}
          items={openDataFaqs}
          className="mt-8 no-print"
        />

        <div className="mt-6">
          <NewsletterSignup locale={locale} />
        </div>
      </section>
    </div>
  );
}
