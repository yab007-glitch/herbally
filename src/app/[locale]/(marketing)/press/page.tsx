import type { Metadata } from "next";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { getLocale } from "@/lib/i18n/page-locale";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { siteUrl } from "@/lib/seo/site-url";
import { fitTitle } from "@/lib/seo/fit-title";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { FaqSectionWithSchema } from "@/components/seo/faq-accordion";
import { buildEditorPersonSchema } from "@/lib/seo/editor-person";
import {
  OPEN_DATA_DATASET_VERSION,
  getOpenDataSnapshot,
} from "@/lib/open-data/snapshot";
import {
  EDITOR_ORCID_ID,
  EDITOR_ORCID_URL,
  OPEN_DATA_ZENODO_CONCEPT_DOI,
  OPEN_DATA_ZENODO_CONCEPT_DOI_URL,
  OPEN_DATA_ZENODO_DOI,
  OPEN_DATA_ZENODO_DOI_URL,
} from "@/lib/open-data/version";

export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  const fr = locale === "fr";
  const baseUrl = siteUrl();
  const canonical = `${baseUrl}${addLocalePrefix("/press", locale)}`;
  const title = fr
    ? "Espace presse & journalistes santé — HerbAlly"
    : "Press Kit & Journalist Fact Sheet — HerbAlly";
  const description = fr
    ? "Fiche technique bilingue, statistiques en direct, licence CC BY 4.0, DOI Zenodo et repères éditoriaux pour journalistes et bibliothécaires."
    : "Verified bilingual facts, live dataset counts, CC BY 4.0 licensing, Zenodo DOI citation, and editorial boundaries for health journalists and librarians.";

  return {
    title: fitTitle([title]),
    description,
    alternates: {
      canonical,
      languages: {
        en: `${baseUrl}/press`,
        fr: `${baseUrl}/fr/press`,
        "x-default": `${baseUrl}/press`,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      siteName: "HerbAlly",
      locale: fr ? "fr_CA" : "en_US",
      alternateLocale: fr ? ["en_US"] : ["fr_CA"],
      images: [
        {
          url: `${baseUrl}/opengraph-image`,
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
      images: [`${baseUrl}/twitter-image`],
    },
  };
}

export default async function PressKitPage() {
  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  const fr = locale === "fr";
  const baseUrl = siteUrl();
  const pageUrl = `${baseUrl}${addLocalePrefix("/press", locale)}`;
  const snapshot = await getOpenDataSnapshot();

  const publishedHerbs = snapshot.stats.totalHerbs || 3103;
  const sourceCheckedHerbs = snapshot.stats.sourceCheckedHerbs || 3071;
  const totalPairs =
    snapshot.activePairs.length || snapshot.stats.totalInteractions || 655;
  const totalMeds =
    snapshot.medications.length || snapshot.stats.totalMedications || 183;
  const quarantinedCount = snapshot.quarantinedBotanicals.length || 116;
  const clinicianSigned = snapshot.stats.clinicianApprovedInteractions ?? 0;

  const title = fr
    ? "Espace presse & fiche technique HerbAlly"
    : "Press Kit & Journalist Reference Sheet";
  const description = fr
    ? "Données vérifiables, portée éditoriale, licence ouverte CC BY 4.0 et coordonnées médias pour journalistes, chercheurs et bibliothèques universitaires."
    : "Verifiable public figures, editorial boundaries, CC BY 4.0 Open Data citation links, and media contact details for journalists, researchers, and health librarians.";

  const pressFaqs = fr
    ? [
        {
          question:
            "Comment citer HerbAlly avec précision dans un article ou guide universitaire ?",
          answer: `Décrivez HerbAlly comme une référence éducative bilingue et gratuite compilée par Yasser Bheekun, T.M. (OPTMQ · SCSLM, ORCID ${EDITOR_ORCID_ID}), sous licence CC BY 4.0 (version ${OPEN_DATA_DATASET_VERSION}, DOI ${OPEN_DATA_ZENODO_DOI}), précisant que ${clinicianSigned} interaction sur ${totalPairs} possède à ce jour une signature clinique indépendante.`,
        },
        {
          question:
            "HerbAlly affiche-t-il des publicités, liens affiliés ou commandites payantes ?",
          answer:
            "Non. HerbAlly fonctionne actuellement à coût zéro sans aucune publicité active (ADS_LAUNCH_GATE=false), sans liens affiliés ni placements payants.",
        },
        {
          question:
            "Quels jeux de données ouverts les journalistes de données peuvent-ils télécharger ?",
          answer:
            "Toutes les tables publiques (interactions, médicaments, plantes en quarantaine toxique, métadonnées Croissant 1.0 et Frictionless Data Package) sont accessibles librement sur /open-data avec sommes SHA-256.",
        },
      ]
    : [
        {
          question:
            "How should journalists or librarians accurately cite HerbAlly?",
          answer: `Cite HerbAlly as a free, bilingual educational botanical & herb–drug interaction reference maintained by Yasser Bheekun, MLT (OPTMQ · CSMLS, ORCID ${EDITOR_ORCID_ID}), published under CC BY 4.0 (release v${OPEN_DATA_DATASET_VERSION}, DOI ${OPEN_DATA_ZENODO_DOI}), with ${clinicianSigned}/${totalPairs} clinician-signed interactions to date.`,
        },
        {
          question:
            "Does HerbAlly accept paid placements, ads, or affiliate supplement commissions?",
          answer:
            "No. HerbAlly runs with advertising disabled (ADS_LAUNCH_GATE=false), zero supplement affiliate links, and zero paid editorial placements.",
        },
        {
          question: "Which machine-readable files can data journalists verify?",
          answer:
            "Every public table — interactions, medications, toxic quarantined botanicals, Top-50 review CSV, Croissant 1.0 JSON-LD, and Frictionless Data Package metadata — is mirrored live on /open-data with SHA-256 checksums.",
        },
      ];

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6 sm:py-14">
      <WebPageSchema
        type="WebPage"
        title={title}
        description={description}
        url={pageUrl}
        inLanguage={fr ? "fr" : "en"}
        editor={buildEditorPersonSchema(locale, baseUrl)}
      />
      <BreadcrumbListSchema
        items={[
          {
            name: fr ? "Accueil" : "Home",
            url: `${baseUrl}${fr ? "/fr" : ""}`,
          },
          { name: fr ? "Presse" : "Press", url: pageUrl },
        ]}
      />

      <Breadcrumbs
        items={[
          { name: fr ? "Accueil" : "Home", href: "/" },
          { name: fr ? "Espace presse" : "Press Kit" },
        ]}
      />

      <header className="space-y-3">
        <p className="eyebrow text-primary">
          {fr
            ? `Données publiques CC BY 4.0 · v${OPEN_DATA_DATASET_VERSION}`
            : `Open Public Resource · CC BY 4.0 · v${OPEN_DATA_DATASET_VERSION}`}
        </p>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {description}
        </p>
      </header>

      <section
        aria-labelledby="press-facts-heading"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <h2 id="press-facts-heading" className="sr-only">
          {fr ? "Chiffres clés en direct" : "Live Verified Key Figures"}
        </h2>
        <div className="herbarium-card p-4">
          <p className="text-xs text-muted-foreground">
            {fr ? "Plantes publiées" : "Published Botanicals"}
          </p>
          <p className="mt-1 font-serif text-2xl font-medium tabular-nums text-foreground">
            {publishedHerbs.toLocaleString(fr ? "fr-CA" : "en-US")}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {sourceCheckedHerbs.toLocaleString(fr ? "fr-CA" : "en-US")}{" "}
            {fr ? "sourcées" : "source-checked"}
          </p>
        </div>
        <div className="herbarium-card p-4">
          <p className="text-xs text-muted-foreground">
            {fr ? "Paires plante–médicament" : "Interaction Pairs"}
          </p>
          <p className="mt-1 font-serif text-2xl font-medium tabular-nums text-foreground">
            {totalPairs.toLocaleString(fr ? "fr-CA" : "en-US")}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {totalMeds} {fr ? "médicaments & classes" : "medications & classes"}
          </p>
        </div>
        <div className="herbarium-card p-4">
          <p className="text-xs text-muted-foreground">
            {fr ? "Quarantaine toxique" : "Toxic Quarantine"}
          </p>
          <p className="mt-1 font-serif text-2xl font-medium tabular-nums text-foreground">
            {quarantinedCount}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {fr
              ? "CAPQ 1-800-463-5060 affiché"
              : "Poison Control banners active"}
          </p>
        </div>
        <div className="herbarium-card p-4">
          <p className="text-xs text-muted-foreground">
            {fr ? "Signatures cliniciens" : "Clinician Sign-Off"}
          </p>
          <p className="mt-1 font-serif text-2xl font-medium tabular-nums text-foreground">
            {clinicianSigned} / {totalPairs}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {fr ? "Transparence complète" : "Transparent open intake"}
          </p>
        </div>
      </section>

      <section
        aria-labelledby="press-attribution-heading"
        className="herbarium-card space-y-4 p-6"
      >
        <h2
          id="press-attribution-heading"
          className="font-serif text-xl font-medium text-foreground"
        >
          {fr
            ? "Identité éditoriale, DOI Zenodo et contact presse"
            : "Editorial Attribution, Zenodo DOI & Media Contact"}
        </h2>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>
            <strong className="text-foreground">
              {fr ? "Responsable éditorial :" : "Maintainer & Editorial Lead:"}
            </strong>{" "}
            {fr
              ? "Yasser Bheekun, technologiste médical certifié OPTMQ · SCSLM (Montréal, QC, Canada). Curation éditoriale éducative — non un avis médical ni une validation par pharmacien ou médecin."
              : "Yasser Bheekun, certified MLT (OPTMQ · CSMLS, Montreal, QC, Canada). Educational curation — explicitly distinct from licensed physician or pharmacist clinical sign-off."}
          </li>
          <li>
            <strong className="text-foreground">ORCID :</strong>{" "}
            <a
              href={EDITOR_ORCID_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-primary underline underline-offset-4"
            >
              {EDITOR_ORCID_ID}
            </a>
          </li>
          <li>
            <strong className="text-foreground">
              {fr
                ? `DOI Zenodo (v${OPEN_DATA_DATASET_VERSION}) :`
                : `Zenodo Version DOI (v${OPEN_DATA_DATASET_VERSION}):`}
            </strong>{" "}
            <a
              href={OPEN_DATA_ZENODO_DOI_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-primary underline underline-offset-4"
            >
              {OPEN_DATA_ZENODO_DOI}
            </a>{" "}
            (
            <a
              href={OPEN_DATA_ZENODO_CONCEPT_DOI_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-primary underline underline-offset-4"
            >
              {fr ? "Concept DOI" : "Concept DOI"}:{" "}
              {OPEN_DATA_ZENODO_CONCEPT_DOI}
            </a>
            )
          </li>
          <li>
            <strong className="text-foreground">
              {fr
                ? "Contact médias & corrections :"
                : "Press & Corrections Desk:"}
            </strong>{" "}
            <a
              href="mailto:info@herbally.app"
              className="font-medium text-primary underline underline-offset-4"
            >
              info@herbally.app
            </a>
          </li>
        </ul>

        <div className="flex flex-wrap gap-2.5 pt-2 text-xs font-medium">
          <Link
            href="/open-data"
            className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-primary hover:underline sm:min-h-9"
          >
            {fr ? "Portail Open Data (SHA-256)" : "Open Data Portal (SHA-256)"}
          </Link>
          <a
            href="/open-data/croissant.json"
            className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 font-mono text-primary hover:underline sm:min-h-9"
          >
            croissant.json
          </a>
          <a
            href="/open-data/datapackage.json"
            className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 font-mono text-primary hover:underline sm:min-h-9"
          >
            datapackage.json
          </a>
          <Link
            href="/methodology"
            className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-primary hover:underline sm:min-h-9"
          >
            {fr ? "Méthodologie & hiérarchie" : "Methodology & Evidence"}
          </Link>
          <Link
            href="/editorial-policy"
            className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-primary hover:underline sm:min-h-9"
          >
            {fr ? "Politique éditoriale" : "Editorial Policy"}
          </Link>
          <Link
            href="/widgets"
            className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-primary hover:underline sm:min-h-9"
          >
            {fr ? "Widget & kit bibliothèques" : "Embed & Librarian Kit"}
          </Link>
        </div>
      </section>

      <FaqSectionWithSchema
        headingId="press-kit-faq"
        locale={locale}
        items={pressFaqs}
      />
    </div>
  );
}
