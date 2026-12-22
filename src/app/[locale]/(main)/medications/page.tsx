import type { Metadata } from "next";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  StaticArrowRightIcon,
  StaticPillIcon,
  StaticShieldCheckIcon,
} from "@/components/shared/static-icons";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { buildPageMetadata } from "@/lib/i18n/metadata";
import { siteUrl } from "@/lib/seo/site-url";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { JsonLd } from "@/components/seo/json-ld";
import { buttonVariants } from "@/components/ui/button-variants";
import { getMedicationSummaries } from "@/lib/interactions/medications";
import { OPEN_DATA_DATASET_VERSION } from "@/lib/open-data/snapshot";
import { buildEditorPersonSchema } from "@/lib/seo/editor-person";
import { MedicationDirectoryClient } from "@/components/interactions/medication-directory-client";
import { ClinicalSupportCallout } from "@/components/shared/clinical-support-callout";
import { FaqSectionWithSchema } from "@/components/seo/faq-accordion";
import { BotanicalSpecimenStage } from "@/components/graphics/botanical-specimen-stage";

export const revalidate = 86400;

export const generateMetadata = (): Promise<Metadata> =>
  buildPageMetadata({
    titleKey: "medications",
    descKey: "medicationsDesc",
    path: "/medications",
  });

export default async function MedicationsIndexPage() {
  const locale = await getLocale();
  const fr = locale === "fr";
  const tCommon = await getTranslations({ locale, namespace: "common" });
  const medications = await getMedicationSummaries(locale);

  const totalPairs = medications.reduce(
    (sum, m) => sum + m.totalInteractions,
    0
  );
  const criticalCount = medications.filter(
    (m) =>
      m.highestSeverity === "contraindicated" || m.highestSeverity === "severe"
  ).length;

  const baseUrl = siteUrl();
  const pageUrl = `${baseUrl}${fr ? "/fr" : ""}/medications`;
  const title = fr
    ? "Interactions par médicament : quelles plantes éviter"
    : "Medication Interaction Directory: Herbs to Avoid or Monitor";
  const description = fr
    ? "Recherchez votre médicament d'ordonnance ou classe thérapeutique pour consulter toutes les plantes médicinales qui interagissent avec lui, classées par gravité et sources scientifiques."
    : "Look up your prescription drug or medication class to see every medicinal herb documented to interact with it, ranked by severity with primary citations.";

  const medicationsFaqs = fr
    ? [
        {
          question: "Comment fonctionne la recherche inverse par médicament ?",
          answer:
            "Sélectionnez votre médicament (ex. warfarine, apixaban, atorvastatine, sertraline, metformine, lévothyroxine) ou classe thérapeutique (ISRS, statines, AOD, antidiabétiques) pour voir toutes les plantes documentées pouvant interagir, classées par gravité potentielle et source.",
        },
        {
          question:
            "Que signifie le statut 0/655 paires validées par clinicien ?",
          answer:
            "Les 655 paires sont compilées à partir de sources officielles (Santé Canada, NIH NCCIH, EMA HMPC, LiverTox, PubMed) et sont en attente de contre-vérification clinique indépendante. Chaque fiche affiche ce statut de manière transparente pour appuyer votre discussion avec un pharmacien.",
        },
        {
          question:
            "Comment imprimer un résumé pour mon pharmacien ou médecin ?",
          answer:
            "Ouvrez une fiche médicament ou le vérificateur multi-plantes pour imprimer un résumé propre avec les interactions classées, ou exportez une fiche de format portefeuille sans aucune donnée personnelle.",
        },
      ]
    : [
        {
          question: "How does HerbAlly's reverse medication lookup work?",
          answer:
            "Choose a prescription drug (such as warfarin, apixaban, atorvastatin, sertraline, metformin, or levothyroxine) or drug class (SSRIs, statins, DOACs, antidiabetics) to see every documented botanical interaction ranked by potential severity with source links.",
        },
        {
          question: "What does 0/655 clinician-signed interactions mean?",
          answer:
            "All 655 interaction records are editorially compiled from primary regulatory and biomedical references (Health Canada, NIH NCCIH, EMA HMPC, LiverTox, PubMed) and remain awaiting independent clinician sign-off. Prepare questions here and confirm decisions with your pharmacist.",
        },
        {
          question:
            "Can I print or share a clean supplement list for my pharmacist?",
          answer:
            "Yes. Every medication hub and the Multi-Herb Stack Checker support zero-PII browser-local printing (including a wallet card) and offline QR brief exports to bring to your pharmacy visit.",
        },
      ];

  return (
    <div className="space-y-8">
      <WebPageSchema
        type="CollectionPage"
        title={title}
        description={description}
        url={pageUrl}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Dataset",
            name: title,
            description,
            url: pageUrl,
            inLanguage: ["en", "fr"],
            isAccessibleForFree: true,
            license: "https://creativecommons.org/licenses/by/4.0/",
            version: OPEN_DATA_DATASET_VERSION,
            distribution: [
              {
                "@type": "DataDownload",
                encodingFormat: "application/json",
                contentUrl: `${baseUrl}/open-data/catalog.json`,
              },
              {
                "@type": "DataDownload",
                encodingFormat: "application/json",
                contentUrl: `${baseUrl}/open-data/medications.json`,
              },
              {
                "@type": "DataDownload",
                encodingFormat: "application/json",
                contentUrl: `${baseUrl}/open-data/interactions.json`,
              },
              {
                "@type": "DataDownload",
                encodingFormat: "application/json",
                contentUrl: `${baseUrl}/open-data/quarantine.json`,
              },
              {
                "@type": "DataDownload",
                encodingFormat: "application/json",
                contentUrl: `${baseUrl}/open-data/manifest.json`,
              },
              {
                "@type": "DataDownload",
                encodingFormat: "application/json",
                contentUrl: `${baseUrl}/open-data/schema.json`,
              },
              {
                "@type": "DataDownload",
                encodingFormat: "application/json",
                contentUrl: `${baseUrl}/open-data/source-monitor-latest.json`,
              },
              {
                "@type": "DataDownload",
                encodingFormat: "text/plain",
                contentUrl: `${baseUrl}/llms-full.txt`,
              },
            ],
            creator: {
              "@id": `${baseUrl}/#organization`,
              "@type": "Organization",
              name: "HerbAlly",
              url: baseUrl,
            },
            editor: buildEditorPersonSchema(fr ? "fr" : "en", baseUrl),
            variableMeasured: fr
              ? [
                  "Portée par médicament ou classe thérapeutique",
                  "Gravité potentielle de l'interaction plante-médicament",
                  "Statut de révision clinique",
                  "Citation bibliographique primaire",
                ]
              : [
                  "Medication or Drug Class Scope",
                  "Herb–Drug Potential Interaction Severity",
                  "Clinical Review Status",
                  "Primary Bibliographic Citation",
                ],
          }).replace(/</g, "\\u003c"),
        }}
      />
      <BreadcrumbListSchema
        items={[
          {
            name: tCommon("breadcrumbHome"),
            url: `${baseUrl}${addLocalePrefix("/", locale)}`,
          },
          {
            name: fr
              ? "Interactions plante-médicament"
              : "Herb–Drug Interactions",
            url: `${baseUrl}${addLocalePrefix("/herb-drug-interactions", locale)}`,
          },
          {
            name: fr ? "Médicaments" : "Medications",
            url: pageUrl,
          },
        ]}
      />
      <JsonLd
        id="medications-itemlist-schema"
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: title,
          description,
          numberOfItems: medications.length,
          itemListElement: medications.map((m, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: m.drugName,
            url: `${baseUrl}${addLocalePrefix(`/medications/${m.drugSlug}`, locale)}`,
          })),
        }}
      />

      <Breadcrumbs
        items={[
          { name: tCommon("breadcrumbHome"), href: "/" },
          {
            name: fr
              ? "Interactions plante-médicament"
              : "Herb–Drug Interactions",
            href: "/herb-drug-interactions",
          },
          { name: fr ? "Médicaments" : "Medications" },
        ]}
      />

      <header className="space-y-3">
        <p className="eyebrow inline-flex items-center gap-1.5 text-primary">
          <StaticPillIcon className="size-4" />
          <span>
            {fr
              ? "Recherche inverse par médicament"
              : "Reverse Medication Lookup"}
          </span>
        </p>
        <h1 className="text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {description}
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <Link
            href="/editorial-policy"
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium text-foreground hover:underline"
          >
            <StaticShieldCheckIcon className="size-3.5 text-primary" />
            <span>
              {fr
                ? "Compilation éditoriale : Yasser Bheekun — T.M., OPTMQ · SCSLM (non une validation clinique)"
                : "Editorial compilation: Yasser Bheekun — MLT, OPTMQ · CSMLS (not clinical sign-off)"}
            </span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-3 py-1 font-medium text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-200">
            {fr
              ? "Validation par clinicien indépendant : en attente"
              : "Independent licensed clinician sign-off: Pending"}
          </span>
        </div>
      </header>

      <BotanicalSpecimenStage
        src="/media/hero-medications-pharmacy.webp"
        alt={
          fr
            ? "Photographie de studio montrant millepertuis, feuille de ginkgo biloba, rhizome de curcuma tranché, flacons d'apothicaire et mortier sur ardoise"
            : "Overhead studio flatlay of dried St. John's wort, ginkgo leaf, sliced turmeric rhizome, glass apothecary vials, and marble mortar on dark slate"
        }
        caption="Fig. IV — Hypericum perforatum, Ginkgo biloba & Curcuma longa · Materia Medica"
        variant="studio"
        width={1200}
        height={520}
        sizes="(max-width: 768px) 100vw, 1024px"
        aspectClassName="aspect-[21/9] sm:aspect-[24/7]"
      />

      <dl className="glass-panel-hero grid grid-cols-1 gap-4 rounded-2xl p-5 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-[var(--glass-border)]">
        <div className="sm:pr-5">
          <dt className="text-xs font-medium text-muted-foreground">
            {fr
              ? "Médicaments et classes couverts"
              : "Medications & drug classes"}
          </dt>
          <dd className="mt-1 font-serif text-3xl font-medium tabular-nums text-foreground">
            {medications.length}
          </dd>
        </div>
        <div className="sm:px-5">
          <dt className="text-xs font-medium text-muted-foreground">
            {fr ? "Associations documentées" : "Documented herb–drug pairs"}
          </dt>
          <dd className="mt-1 font-serif text-3xl font-medium tabular-nums text-primary">
            {totalPairs}
          </dd>
        </div>
        <div className="sm:pl-5">
          <dt className="text-xs font-medium text-muted-foreground">
            {fr
              ? "Avec alerte grave ou contre-indication"
              : "With severe or contraindicated alerts"}
          </dt>
          <dd className="mt-1 font-serif text-3xl font-medium tabular-nums text-foreground">
            {criticalCount}
          </dd>
        </div>
      </dl>

      {medications.length > 0 &&
        medications.every((m) => m.publishedCount === 0) && (
          <div
            role="note"
            className="rounded-xl border border-amber-300 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200"
          >
            <p>
              {fr
                ? "Statut de révision : ces fiches héritées proviennent de compilations sourcées et attendent une validation indépendante par un clinicien agréé. Le badge ci-dessous indique la gravité maximale enregistrée pour chaque classe ou molécule, jamais que l'ensemble des fiches ont cette gravité."
                : "Review status: These legacy interaction records come from cited source compilations and await independent licensed clinician sign-off. The severity badge per row reflects the highest recorded risk in that drug entry, not that every paired herb has that severity."}
            </p>
            <p className="mt-1.5">
              {fr
                ? "Portée par classe thérapeutique : certaines entrées regroupent une classe (ex. anticoagulants ou ISRS) plutôt qu'une molécule isolée — chaque fiche individuelle précise la portée exacte et les données disponibles."
                : "Class-level entries: Some entries group a drug class (for example, anticoagulants or SSRIs) rather than a single molecule — check the specific pair page and confirm with your pharmacist before acting."}
            </p>
            <p className="mt-1.5">
              {fr
                ? `Note de couverture : les ${totalPairs} fiches reflètent la taille actuelle du catalogue documenté, et non l'exhaustivité clinique. L'absence d'un couple ne prouve pas son innocuité.`
                : `Coverage note: The ${totalPairs} documented pairs measure current catalogue size, not complete clinical coverage. Absence of an unlisted herb–drug pair never establishes safety.`}
            </p>
          </div>
        )}

      <section
        aria-labelledby="priority-med-hubs-heading"
        className="glass-card rounded-2xl p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="priority-med-hubs-heading"
            className="text-xs font-semibold uppercase tracking-wider text-primary"
          >
            {fr
              ? "Médicaments prioritaires (fiches les plus consultées)"
              : "Priority Medication Safety Hubs"}
          </h2>
          <span className="text-[11px] text-muted-foreground">
            {fr
              ? "Anticoagulants, cardiologie, immunosuppresseurs et douleur"
              : "Anticoagulants, cardiology, immunosuppressants & pain"}
          </span>
        </div>
        <ul className="mt-2.5 flex flex-wrap gap-2 text-xs">
          {[
            {
              slug: "warfarin",
              en: "Warfarin (Coumadin)",
              fr: "Warfarine (Coumadin)",
            },
            {
              slug: "apixaban",
              en: "Apixaban (Eliquis)",
              fr: "Apixaban (Eliquis)",
            },
            {
              slug: "clopidogrel",
              en: "Clopidogrel (Plavix)",
              fr: "Clopidogrel (Plavix)",
            },
            {
              slug: "ssris-snris-and-maois",
              en: "SSRIs, SNRIs & MAOIs",
              fr: "ISRS, IRSN et IMAO",
            },
            {
              slug: "prescription-statins",
              en: "Statins (Cholesterol)",
              fr: "Statines (cholestérol)",
            },
            {
              slug: "antidiabetic-medications",
              en: "Diabetes & GLP-1 Meds",
              fr: "Antidiabétiques et GLP-1",
            },
            {
              slug: "lithium",
              en: "Lithium",
              fr: "Lithium",
            },
            {
              slug: "levothyroxine",
              en: "Levothyroxine",
              fr: "Lévothyroxine",
            },
            {
              slug: "levothyroxine-and-thyroid-medications",
              en: "Thyroid Medications Class",
              fr: "Médicaments thyroïdiens (classe)",
            },
            {
              slug: "digoxin",
              en: "Digoxin (Lanoxin)",
              fr: "Digoxine (Lanoxin)",
            },
            {
              slug: "cyclosporine",
              en: "Cyclosporine & Tacrolimus",
              fr: "Cyclosporine et tacrolimus",
            },
            {
              slug: "acetaminophen",
              en: "Acetaminophen (Tylenol)",
              fr: "Acétaminophène (Tylenol)",
            },
            {
              slug: "aspirin",
              en: "Aspirin & NSAIDs (Advil)",
              fr: "Aspirine et AINS (Advil)",
            },
            {
              slug: "antihypertensives",
              en: "Blood Pressure & Diuretics",
              fr: "Antihypertenseurs et diurétiques",
            },
            {
              slug: "corticosteroids",
              en: "Prednisone & Corticosteroids",
              fr: "Prednisone et corticostéroïdes",
            },
            {
              slug: "oral-contraceptives",
              en: "Oral Contraceptives & HRT",
              fr: "Contraceptifs oraux et THS",
            },
          ].map((hub) => (
            <li key={hub.slug}>
              <Link
                href={addLocalePrefix(`/medications/${hub.slug}`, locale)}
                className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border bg-background/80 px-3 py-1 font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary"
              >
                <span>{fr ? hub.fr : hub.en}</span>
                <StaticArrowRightIcon className="size-3 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <MedicationDirectoryClient
        medications={medications.map((m) => ({
          drugSlug: m.drugSlug,
          drugName: m.drugName,
          ...(m.enDrugName !== m.drugName ? { enDrugName: m.enDrugName } : {}),
          totalInteractions: m.totalInteractions,
          ...(m.publishedCount > 0 ? { publishedCount: m.publishedCount } : {}),
          highestSeverity: m.highestSeverity,
          countsBySeverity: m.countsBySeverity,
          sampleHerbs: m.sampleHerbs.slice(0, 4).map((h) => ({
            slug: h.slug,
            name: h.name,
          })),
        }))}
        locale={locale}
      />

      {/* Server-rendered crawlable A–Z index inside a collapsible disclosure so
          all 183 /medications/[drug] links remain 1 click in SSR HTML without
          creating a wall of links on mobile. */}
      <details className="herbarium-card cv-auto group p-5 sm:p-6">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="medications-az-index-heading"
              className="font-serif text-lg font-medium text-foreground sm:text-xl"
            >
              {fr
                ? `Index alphabétique complet (${medications.length} médicaments & classes)`
                : `Complete A–Z Medication Index (${medications.length} drugs & classes)`}
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {fr
                ? "Ouvrir l'index complet pour accéder directement à chaque fiche médicament–plante."
                : "Expand to browse direct links to every documented medication and drug-class monograph."}
            </p>
          </div>
          <span className="glass-pill shrink-0 rounded-full px-3 py-1 text-xs font-medium text-primary">
            {fr ? "Afficher A–Z" : "Browse A–Z"}
          </span>
        </summary>
        <ul className="mt-4 flex flex-wrap gap-2 border-t border-border/60 pt-4">
          {[...medications]
            .sort((a, b) =>
              a.drugName.localeCompare(b.drugName, fr ? "fr" : "en")
            )
            .map((med) => (
              <li key={med.drugSlug}>
                <Link
                  href={addLocalePrefix(`/medications/${med.drugSlug}`, locale)}
                  prefetch={false}
                  className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-foreground hover:text-primary sm:min-h-10"
                >
                  <span>{med.drugName}</span>
                  <span className="tabular-nums text-[11px] text-muted-foreground">
                    ({med.totalInteractions})
                  </span>
                </Link>
              </li>
            ))}
        </ul>
      </details>

      <section className="herbarium-card flex flex-col justify-between gap-4 border-l-4 border-l-primary p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <h2 className="font-serif text-lg font-medium text-foreground">
            {fr
              ? "Vous prenez plusieurs plantes et plusieurs médicaments ?"
              : "Taking multiple herbs alongside your prescriptions?"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {fr
              ? "Testez votre combinaison complète en une seule fois dans le vérificateur multi-interactions."
              : "Screen your entire regimen at once using our Multi-Herb & Medication Stack Checker."}
          </p>
        </div>
        <Link
          href={addLocalePrefix(
            "/herb-drug-interactions#stack-checker",
            locale
          )}
          prefetch={false}
          className={buttonVariants({ className: "min-h-11 shrink-0" })}
        >
          {fr ? "Ouvrir le vérificateur multiple" : "Open Stack Checker"}
          <StaticArrowRightIcon className="ml-1 size-4" />
        </Link>
      </section>

      <p className="text-xs text-muted-foreground">
        {fr
          ? "Informations éducatives uniquement — ne constituent pas un avis médical. N'interrompez jamais un traitement prescrit sans l'avis de votre médecin ou de votre pharmacien."
          : "Educational information only — not medical advice. Never stop a prescribed medication without consulting your physician or pharmacist."}
      </p>

      <FaqSectionWithSchema
        headingId="medications-directory-faq"
        locale={locale}
        items={medicationsFaqs}
      />

      <details className="no-print herbarium-card group mt-8 px-4 py-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-foreground">
          {fr
            ? "Pour cliniciens et partenaires : Valider une fiche ou soutenir HerbAlly"
            : "For clinicians & partners: Review records or support HerbAlly"}
        </summary>
        <div className="mt-2">
          <ClinicalSupportCallout locale={locale} />
        </div>
      </details>
    </div>
  );
}
