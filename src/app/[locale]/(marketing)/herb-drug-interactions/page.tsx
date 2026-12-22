import dynamic from "next/dynamic";
import { buildPageMetadata } from "@/lib/i18n/metadata";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  AlertTriangle,
  ArrowRight,
  Layers,
  Pill,
  Search,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { ToolsMessagesProvider } from "@/components/i18n/tools-messages-provider";
import { siteUrl } from "@/lib/seo/site-url";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { WebApplicationSchema } from "@/components/seo/web-app-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { InteractionExplainer } from "@/components/herbs/interaction-explainer";
import { EmbedSnippet } from "@/components/embed/embed-snippet";
import { ClinicalSupportCallout } from "@/components/shared/clinical-support-callout";
import { FaqSectionWithSchema } from "@/components/seo/faq-accordion";
import { NewsletterSignup } from "@/components/marketing/newsletter-signup";
import { OPEN_DATA_DATASET_VERSION } from "@/lib/open-data/snapshot";
import { buildEditorPersonSchema } from "@/lib/seo/editor-person";
import { buttonVariants } from "@/components/ui/button-variants";
import { InteractionChecker } from "../interaction-checker";
import { BotanicalSpecimenStage } from "@/components/graphics/botanical-specimen-stage";

const StackChecker = dynamic(
  () =>
    import("@/components/interactions/stack-checker").then(
      (m) => m.StackChecker
    ),
  {
    loading: () => (
      <section
        id="stack-checker"
        aria-busy="true"
        className="herbarium-card min-h-[460px] scroll-mt-24 animate-pulse p-5 sm:p-6"
      >
        <div className="h-4 w-28 rounded bg-muted/60" />
        <div className="mt-3 h-7 w-2/3 rounded bg-muted/60" />
        <div className="mt-2 h-4 w-4/5 rounded bg-muted/40" />
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-48 rounded-xl border border-border/60 bg-secondary/25" />
          <div className="h-48 rounded-xl border border-border/60 bg-secondary/25" />
        </div>
        <div className="mt-4 h-11 w-48 rounded-xl bg-muted/50" />
      </section>
    ),
  }
);

export const revalidate = 21600;

export const generateMetadata = () =>
  buildPageMetadata({
    titleKey: "herbDrugInteractions",
    descKey: "herbDrugInteractionsDesc",
    path: "/herb-drug-interactions",
  });

const COMMON_HERBS = [
  { slug: "st-johns-wort", nameKey: "cStJohnsWort" },
  { slug: "garlic", nameKey: "cGarlic" },
  { slug: "turmeric", nameKey: "cTurmeric" },
  { slug: "ginger", nameKey: "cGinger" },
  { slug: "ginkgo-biloba", nameKey: "cGinkgo" },
  { slug: "kava", nameKey: "cKava" },
  { slug: "milk-thistle", nameKey: "cMilkThistle" },
  { slug: "ashwagandha", nameKey: "cAshwagandha" },
] as const;

export default async function HerbDrugInteractionsPage() {
  const locale = await getLocale();
  const t = await getTranslations({
    locale,
    namespace: "herbDrugInteractionsPage",
  });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  const fr = locale === "fr";
  const baseUrl = siteUrl();
  const url = `${baseUrl}${fr ? "/fr" : ""}/herb-drug-interactions`;
  const toolFaqs = fr
    ? [
        {
          question:
            "Comment fonctionne le vérificateur multi-plantes et médicaments ?",
          answer:
            "Sélectionnez jusqu'à 10 plantes et 10 médicaments ou classes thérapeutiques. Le moteur croise 655 fiches sourcées (Santé Canada, EMA, NIH NCCIH/LiverTox, PubMed) et signale 7 chevauchements pharmacologiques cumulatifs (saignement, sérotonine, QT/digoxine, foie, hypoglycémie, sédation, CYP/P-gp).",
        },
        {
          question:
            "Si aucune interaction n'apparaît, la combinaison est-elle garantie sûre ?",
          answer:
            "Non : l'absence de fiche ne démontre jamais l'innocuité clinique. Par ailleurs, 0 / 655 paires actives portent actuellement la signature d'un clinicien licencié — utilisez la fiche imprimable ou le code QR pour faire valider votre bilan par un pharmacien.",
        },
        {
          question:
            "Mes sélections de plantes et de médicaments quittent-elles mon appareil ?",
          answer:
            "Votre liste active reste dans le fragment d'URL (#s=v1:) et le code QR hors ligne, sans envoi de liste personnelle vers nos serveurs via les paramètres de requête et sans aucun témoin publicitaire (conforme Loi 25 Québec).",
        },
      ]
    : [
        {
          question: "How does the multi-herb stack interaction checker work?",
          answer:
            "Add up to 10 botanicals and 10 prescription drugs or classes. The checker screens 655 cited pairs (Health Canada LNHPD, EMA HMPC, NIH NCCIH/LiverTox, PubMed) and flags 7 cumulative pathway overlaps (bleeding, serotonin, QT/cardiac, hepatotoxicity, hypoglycemia, CNS sedation, CYP/P-gp).",
        },
        {
          question:
            "Does a result of no interaction mean a combination is guaranteed safe?",
          answer:
            "No — absence of a listed pair never proves clinical safety, and 0 / 655 active records currently carry external licensed clinician sign-off. Bring the printed sheet or offline QR wallet card to your pharmacist or prescriber.",
        },
        {
          question:
            "Are my selected herbs and medications saved on HerbAlly servers?",
          answer:
            "No advertising cookies or account trackers run on this checker; shareable links store state inside the client-only URL #s=v1: fragment alongside local .txt/.json brief export and offline SVG QR codes.",
        },
      ];

  return (
    <ToolsMessagesProvider locale={locale}>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <WebPageSchema
          type="WebPage"
          title={t("heading")}
          description={t("intro")}
          url={url}
        />
        <WebApplicationSchema
          name={t("heading")}
          description={t("intro")}
          url={url}
          locale={fr ? "fr" : "en"}
          featureList={
            fr
              ? [
                  "Vérification par paire plante-médicament",
                  "Analyse multi-plantes et classes thérapeutiques",
                  "Détection de 7 voies pharmacologiques cumulatives",
                  "Résumé clinique imprimable et export JSON Open Data",
                ]
              : [
                  "Single herb-drug interaction lookup",
                  "Multi-herb & multi-medication stack analysis",
                  "7 cumulative pharmacology pathway detectors",
                  "Printable consultation brief & CC BY 4.0 open dataset",
                ]
          }
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Dataset",
              name: t("heading"),
              description: t("intro"),
              url,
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
                  contentUrl: `${baseUrl}/open-data/privacy-manifest.json`,
                },
                {
                  "@type": "DataDownload",
                  encodingFormat: "application/json",
                  contentUrl: `${baseUrl}/open-data/review-queue.json`,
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
                    "Nom de la plante",
                    "Médicament ou classe thérapeutique",
                    "Gravité potentielle de l'interaction",
                    "Niveau de preuve et statut de révision clinique",
                  ]
                : [
                    "Herb Name",
                    "Medication or Drug Class",
                    "Potential Interaction Severity",
                    "Evidence Level & Clinician Review Status",
                  ],
            }).replace(/</g, "\\u003c"),
          }}
        />
        <BreadcrumbListSchema
          items={[
            { name: "Home", url: "/" },
            { name: t("heading"), url: "/herb-drug-interactions" },
          ]}
        />

        <Breadcrumbs
          items={[
            { name: tCommon("breadcrumbHome"), href: "/" },
            { name: t("heading") },
          ]}
        />

        <header className="mt-5 space-y-3">
          <p className="eyebrow inline-flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
            <AlertTriangle className="size-4" aria-hidden="true" />
            <span>
              {fr
                ? "Pharmacovigilance & interactions"
                : "Herb–Drug Clinical Checker"}
            </span>
          </p>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {t("heading")}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t("intro")}
          </p>
          <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <AlertTriangle
              className="size-3.5 shrink-0 text-amber-700 dark:text-amber-400"
              aria-hidden="true"
            />
            <Link
              href="/methodology"
              className="underline underline-offset-4 hover:text-foreground"
            >
              {fr
                ? "Référence éducative issue de monographies publiques — fiches héritées non révisées par un clinicien"
                : "Educational reference compiled from public monographs — legacy interaction rows lack clinician sign-off"}
            </Link>
          </p>
          <p className="text-xs text-muted-foreground">
            <Link
              href="/editorial-policy"
              className="underline underline-offset-4 hover:text-foreground"
            >
              {fr
                ? "Compilation éditoriale : Yasser Bheekun, T.M. (OPTMQ · SCSLM) · Ne remplace pas l'avis d'un pharmacien ou médecin"
                : "Editorial compilation: Yasser Bheekun, MLT (OPTMQ · CSMLS) · Distinct from pharmacist or physician review"}
            </Link>
          </p>
        </header>

        <BotanicalSpecimenStage
          src="/media/hero-interactions-apothecary.webp"
          alt={
            fr
              ? "Mise en scène d'apothicaire sur pierre naturelle : flacon ambré non étiqueté, fleurs d'Hypericum perforatum, feuille de Ginkgo biloba et mortier en grès"
              : "Editorial apothecary scene on travertine stone with an unlabelled amber glass vessel, fresh Hypericum perforatum blossoms, Ginkgo biloba leaf, and stoneware mortar"
          }
          caption="Fig. IV — Hypericum perforatum & Ginkgo biloba · Apothecary Reference"
          width={1200}
          height={520}
          sizes="(max-width: 768px) 100vw, 1024px"
          aspectClassName="aspect-[21/9] sm:aspect-[24/7]"
          className="mt-6"
        />

        {/* Clear Mode Selector so first-time visitors immediately see both checking modes */}
        <nav
          aria-label={
            fr
              ? "Choisir un mode de vérification"
              : "Choose interaction check mode"
          }
          className="mt-7 grid grid-cols-1 gap-3.5 sm:grid-cols-2"
        >
          <a
            href="#single-checker"
            className="herbarium-card group flex flex-col justify-between p-4 transition-all hover:-translate-y-0.5 hover:border-primary/50 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Search className="size-3.5" aria-hidden="true" />
                </span>
                {fr ? "Mode 1 · Paire unique" : "Mode 1 · Single Pair Lookup"}
              </span>
              <ArrowRight
                className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                aria-hidden="true"
              />
            </div>
            <span className="mt-3 font-serif text-base font-medium text-foreground">
              {fr ? "1 plante + 1 médicament" : "1 herb + 1 medication"}
            </span>
            <span className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {fr
                ? "Recherche structurée immédiate dans nos 655 paires sourcées."
                : "Instant structured lookup across 655 cited pairs."}
            </span>
          </a>
          <a
            href="#stack-checker"
            className="herbarium-card group flex flex-col justify-between p-4 transition-all hover:-translate-y-0.5 hover:border-primary/50 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Layers className="size-3.5" aria-hidden="true" />
                </span>
                {fr
                  ? "Mode 2 · Bilan multi-plantes"
                  : "Mode 2 · Full Supplement Stack"}
              </span>
              <ArrowRight
                className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                aria-hidden="true"
              />
            </div>
            <span className="mt-3 font-serif text-base font-medium text-foreground">
              {fr
                ? "Plusieurs plantes + plusieurs médicaments"
                : "Multiple herbs + multiple medications"}
            </span>
            <span className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {fr
                ? "Détecte les risques cumulatifs + résumé local imprimable."
                : "Checks combined overlap warnings + printable local summary."}
            </span>
          </a>
        </nav>

        {/* The checker itself, on the page.
          This used to be a card explaining that the checker lives on the
          homepage, with a button that sent the visitor there — on the one page
          whose subject is checking a combination. */}
        <section id="single-checker" className="mt-10 scroll-mt-24 no-print">
          <h2 className="mb-3 font-serif text-xl font-medium text-foreground">
            {t("checkerCtaTitle")}
          </h2>
          <InteractionChecker showBrowseLink={false} />
        </section>

        <div className="mt-10">
          <StackChecker />
        </div>

        {/* Companion clinical safety tools in a balanced 3-column strip */}
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3 no-print">
          <section className="herbarium-card flex flex-col justify-between p-5">
            <div>
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
              <h2 className="mt-3 font-serif text-base font-medium text-foreground">
                {t("npnBannerTitle")}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {t("npnBannerBody")}
              </p>
            </div>
            <div className="mt-4">
              <Link
                href="/npn-checker"
                className={buttonVariants({
                  size: "sm",
                  className: "min-h-10 w-full justify-between",
                })}
              >
                {t("npnBannerButton")}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </section>

          <section className="herbarium-card flex flex-col justify-between p-5">
            <div>
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Pill className="size-4" aria-hidden="true" />
              </span>
              <h2 className="mt-3 font-serif text-base font-medium text-foreground">
                {t("medicationsBannerTitle")}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {t("medicationsBannerBody")}
              </p>
            </div>
            <div className="mt-4">
              <Link
                href="/medications"
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "min-h-10 w-full justify-between",
                })}
              >
                {t("medicationsBannerButton")}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </section>

          <section className="herbarium-card flex flex-col justify-between p-5">
            <div>
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Stethoscope className="size-4" aria-hidden="true" />
              </span>
              <h2 className="mt-3 font-serif text-base font-medium text-foreground">
                {t("surgeryBannerTitle")}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {t("surgeryBannerBody")}
              </p>
            </div>
            <div className="mt-4">
              <Link
                href="/surgery-planner"
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "min-h-10 w-full justify-between",
                })}
              >
                {t("surgeryBannerButton")}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>

        <div className="mt-10 no-print">
          <InteractionExplainer />
        </div>

        <section className="mt-10 space-y-3 no-print">
          <h2 className="font-serif text-xl font-medium text-foreground">
            {t("commonHeading")}
          </h2>
          <div className="flex flex-wrap gap-2">
            {COMMON_HERBS.map((h) => (
              <Link
                key={h.slug}
                href={`/herbs/${h.slug}`}
                className="glass-pill inline-flex min-h-10 items-center rounded-full px-3.5 py-1.5 text-sm font-medium text-foreground hover:text-primary"
              >
                {t(h.nameKey)}
              </Link>
            ))}
          </div>
        </section>

        <section className="herbarium-card mt-10 p-6 no-print">
          <h2 className="font-serif text-xl font-medium text-foreground">
            {t("ctaTitle")}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {t("ctaBody")}
          </p>
          <div className="mt-4">
            <Link
              href="/herbalist"
              className={buttonVariants({ className: "min-h-11" })}
            >
              {t("ctaButton")}
              <ArrowRight className="ml-1 size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Segregated audience section for clinicians & developers */}
        <section
          aria-labelledby="for-clinicians-developers-heading"
          className="herbarium-card mt-10 space-y-3 p-5 sm:p-6 no-print"
        >
          <h2
            id="for-clinicians-developers-heading"
            className="text-base font-semibold text-foreground"
          >
            {fr
              ? "Pour les cliniciens et les développeurs"
              : "For clinicians & developers"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {fr
              ? "Détails pharmacologiques techniques, schéma OpenAPI, code d'intégration et révision clinique — séparés des conseils aux patients."
              : "Technical pathway taxonomy, OpenAPI feeds, embed code, and clinician stewardship — kept separate from patient guidance."}
          </p>

          <details id="stack-capabilities" className="herbarium-card px-4 py-3">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-foreground">
              {fr
                ? "Pour cliniciens & développeurs : 7 classes pharmacologiques, Consultation Brief & Open Data"
                : "For clinicians & developers: 7-class pathway taxonomy, Consultation Brief & Open Data"}
            </summary>
            <div className="mt-3 space-y-3 border-t border-border/60 pt-3">
              <p className="text-xs text-muted-foreground">
                {fr
                  ? "En plus des vérifications par paire (y compris anticoagulants AOD : rivaroxaban, dabigatran, apixaban, édoxaban et clopidogrel), le vérificateur multi-plantes détecte automatiquement 7 classes de risque cumulatif :"
                  : "Beyond pair-by-pair lookups (including DOAC anticoagulants rivaroxaban, dabigatran, apixaban, edoxaban, and clopidogrel), the multi-herb checker detects 7 cumulative pharmacological overlap classes:"}
              </p>
              <ul className="grid grid-cols-1 gap-2 text-xs text-muted-foreground sm:grid-cols-2">
                {[
                  {
                    code: "bleeding_overlap",
                    sev: fr ? "Grave" : "Severe",
                    en: "Cumulative bleeding risk (anticoagulants, DOACs, antiplatelets, NSAIDs)",
                    fr: "Risque hémorragique cumulatif (anticoagulants, AOD, antiplaquettaires, AINS)",
                  },
                  {
                    code: "serotonin_overlap",
                    sev: fr ? "Grave" : "Severe",
                    en: "Cumulative serotonergic overload signal (SSRIs, SNRIs, MAOIs, triptans)",
                    fr: "Surcharge sérotoninergique cumulative (ISRS, IRSN, IMAO, triptans)",
                  },
                  {
                    code: "qt_cardiac_overlap",
                    sev: fr ? "Grave" : "Severe",
                    en: "Cardiac rhythm, digoxin & electrolyte-depletion overlap",
                    fr: "Chevauchement cardiaque, digoxine et déplétion potassique",
                  },
                  {
                    code: "hepatotoxicity_overlap",
                    sev: fr ? "Modéré" : "Moderate",
                    en: "Additive hepatic metabolism & liver-stress signal",
                    fr: "Signal cumulatif de charge ou toxicité hépatique",
                  },
                  {
                    code: "hypoglycemia_overlap",
                    sev: fr ? "Modéré" : "Moderate",
                    en: "Cumulative blood-glucose lowering overlap",
                    fr: "Effet cumulatif d'hypoglycémie (insuline, metformine, sulfonylurées)",
                  },
                  {
                    code: "sedation_overlap",
                    sev: fr ? "Modéré" : "Moderate",
                    en: "Cumulative CNS sedation & fall-risk overlap",
                    fr: "Sédation et somnolence cumulatives du SNC",
                  },
                  {
                    code: "cyp_enzyme_overlap",
                    sev: fr ? "Modéré" : "Moderate",
                    en: "Overlapping CYP3A4 / CYP2C9 / CYP2C19 / CYP2D6 / P-gp / UGT modulation",
                    fr: "Interactions multiples sur les enzymes et transporteurs (CYP / P-gp / UGT)",
                  },
                ].map((rule) => (
                  <li
                    key={rule.code}
                    className="rounded-lg border border-border/80 bg-background p-2.5"
                  >
                    <span className="font-mono font-semibold text-foreground">
                      {rule.code}
                    </span>{" "}
                    <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:text-amber-300">
                      {rule.sev}
                    </span>
                    <p className="mt-1">{fr ? rule.fr : rule.en}</p>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">
                <strong className="text-foreground">
                  {fr
                    ? "Export local confidentiel (.txt / .json) :"
                    : "Browser-Local Consultation Brief (.txt / .json):"}
                </strong>{" "}
                {fr
                  ? "Chaque bilan multi-plantes peut être téléchargé en texte brut (.txt) ou JSON structuré (.json) directement dans votre navigateur, sans aucun envoi ni conservation de données de santé sur nos serveurs."
                  : "Every multi-herb screening run exports formatted .txt and structured .json consultation briefs generated 100% locally in your browser with zero server upload or PHI storage."}
              </p>
              <p className="flex flex-wrap gap-3 text-xs font-medium">
                <a
                  href="/open-data/review-queue.json"
                  className="text-primary underline underline-offset-4"
                >
                  /open-data/review-queue.json
                </a>
                <a
                  href="/open-data/privacy-manifest.json"
                  className="text-primary underline underline-offset-4"
                >
                  /open-data/privacy-manifest.json
                </a>
                <a
                  href="/open-data/schema.json"
                  className="text-primary underline underline-offset-4"
                >
                  /open-data/schema.json (OpenAPI 3.1)
                </a>
              </p>
            </div>
          </details>

          <details
            id="clinician-developer-embed"
            className="herbarium-card px-4 py-3"
          >
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-foreground">
              {fr
                ? "Pour les développeurs : intégrer le widget vérificateur"
                : "For developers: Embed this checker widget"}
            </summary>
            <div className="mt-3 space-y-2 border-t border-border/60 pt-3">
              <p className="text-sm text-muted-foreground">{t("embedBody")}</p>
              <EmbedSnippet />
              <p className="text-xs">
                <Link
                  href="/widgets"
                  className="font-medium text-primary hover:underline"
                >
                  {t("widgetsHubLink")} →
                </Link>
              </p>
            </div>
          </details>

          <details
            id="clinician-stewardship"
            className="herbarium-card px-4 py-3"
          >
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-foreground">
              {fr
                ? "Pour cliniciens & partenaires : validation clinique et soutien"
                : "For clinicians & partners: Clinical review & sponsorship"}
            </summary>
            <div className="mt-2">
              <ClinicalSupportCallout locale={locale} />
            </div>
          </details>
        </section>

        <NewsletterSignup locale={fr ? "fr" : "en"} />

        <FaqSectionWithSchema
          items={toolFaqs}
          locale={fr ? "fr" : "en"}
          headingId="interaction-checker-faq-heading"
          className="mt-8 no-print"
        />
      </div>
    </ToolsMessagesProvider>
  );
}
