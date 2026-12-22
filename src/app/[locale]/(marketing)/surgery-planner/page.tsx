import type { Metadata } from "next";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { ArrowRight, CalendarClock, ShieldCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { buildPageMetadata } from "@/lib/i18n/metadata";
import { siteUrl } from "@/lib/seo/site-url";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { WebApplicationSchema } from "@/components/seo/web-app-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { SurgeryPlannerClient } from "@/components/interactions/surgery-planner-client";
import { ClinicalSupportCallout } from "@/components/shared/clinical-support-callout";
import { FaqSectionWithSchema } from "@/components/seo/faq-accordion";
import { BotanicalSpecimenStage } from "@/components/graphics/botanical-specimen-stage";

export const revalidate = 86400;

export const generateMetadata = (): Promise<Metadata> =>
  buildPageMetadata({
    titleKey: "surgeryPlanner",
    descKey: "surgeryPlannerDesc",
    path: "/surgery-planner",
  });

export default async function SurgeryPlannerPage() {
  const locale = await getLocale();
  const fr = locale === "fr";
  const tCommon = await getTranslations({ locale, namespace: "common" });

  const baseUrl = siteUrl();
  const url = `${baseUrl}${fr ? "/fr" : ""}/surgery-planner`;
  const heading = fr
    ? "Liste préopératoire des plantes et suppléments"
    : "Pre-Surgery Supplement Review Checklist";
  const intro = fr
    ? "Indiquez la date de votre chirurgie et les plantes que vous prenez pour préparer une liste imprimable à vérifier avec votre anesthésiste ou chirurgien."
    : "Enter your upcoming surgery date and current botanicals to prepare a printable supplement checklist for review with your surgical and anesthesia team.";
  const surgeryFaqs = fr
    ? [
        {
          question:
            "Pourquoi faut-il signaler ses plantes avant une anesthésie ou chirurgie ?",
          answer:
            "Certaines plantes peuvent prolonger le temps de saignement (ail concentré, ginkgo, gingembre, curcuma), modifier l'effet des anesthésiques ou sédatifs (valériane, kava), induire les enzymes hépatiques (millepertuis) ou déstabiliser la glycémie et la tension artérielle.",
        },
        {
          question:
            "Dois-je arrêter mes suppléments automatiquement 7 ou 14 jours avant ?",
          answer:
            "Ne modifiez jamais un traitement de votre propre chef sans avis médical. Cette liste de vérification vous aide à remettre les noms exacts, doses et dates d'utilisation à votre chirurgien, anesthésiste ou pharmacien pour qu'il décide de la conduite à tenir.",
        },
        {
          question: "Mes produits inscrits ici sont-ils envoyés à un serveur ?",
          answer:
            "Non. L'outil fonctionne à 100 % dans votre navigateur sans publicité ni suivi publicitaire, afin que vous puissiez imprimer ou copier votre bilan en toute confidentialité (Loi 25 Québec / LPRPDE).",
        },
      ]
    : [
        {
          question:
            "Why review herbal supplements before anesthesia and surgery?",
          answer:
            "Several botanicals affect bleeding tendency (garlic, ginkgo, turmeric, ginger extracts), anesthesia or CNS sedation (valerian, kava), liver drug-metabolizing enzymes (St. John's wort), or blood pressure and glucose stability.",
        },
        {
          question:
            "Should I automatically stop herbs 7 or 14 days before surgery?",
          answer:
            "Never self-discontinue prescription or clinician-directed therapy based solely on an online checklist. Bring the printed sheet showing exact herbs, forms, doses, and last-used dates to your surgical clinic, anesthesiologist, or pharmacist.",
        },
        {
          question: "Is my supplement checklist stored on HerbAlly servers?",
          answer:
            "No. This pre-operative checklist runs 100% locally in your browser with zero ads and zero ad-tracking cookies so you can print or copy it privately.",
        },
      ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <WebPageSchema
        type="WebPage"
        title={heading}
        description={intro}
        url={url}
      />
      <WebApplicationSchema
        name={heading}
        description={intro}
        url={url}
        locale={fr ? "fr" : "en"}
        featureList={[
          fr
            ? "Liste de vérification imprimable avant chirurgie et anesthésie"
            : "Printable pre-operative supplement checklist for surgical & anesthesia teams",
          fr
            ? "Références primaires ASA et NIH NCCIH (aucun ordre générique d'arrêt automatique)"
            : "ASA and NIH NCCIH citations without blanket self-discontinuation directives",
          fr
            ? "Traitement 100 % côté client sans publicité ni témoin publicitaire"
            : "100% client-side checklist with zero advertising or ad tracking cookies",
        ]}
      />
      <BreadcrumbListSchema
        items={[
          { name: "Home", url: "/" },
          { name: heading, url: "/surgery-planner" },
        ]}
      />

      <Breadcrumbs
        items={[
          { name: tCommon("breadcrumbHome"), href: "/" },
          { name: heading },
        ]}
      />

      <header className="mt-4 space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <CalendarClock className="size-4" aria-hidden="true" />
          <span>{fr ? "Sécurité préopératoire" : "Pre-Operative Safety"}</span>
        </div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          {heading}
        </h1>
        <p className="text-base text-muted-foreground sm:text-lg">{intro}</p>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            href="/editorial-policy"
            className="glass-pill inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 font-medium whitespace-normal leading-snug text-foreground/85 hover:underline"
          >
            <ShieldCheck
              className="size-3.5 text-slate-600 dark:text-slate-400"
              aria-hidden="true"
            />
            <span>
              {fr
                ? "Compilation éditoriale : Yasser Bheekun — T.M., OPTMQ · SCSLM (non une validation clinique)"
                : "Editorial compilation: Yasser Bheekun — MLT, OPTMQ · CSMLS (not clinical sign-off)"}
            </span>
          </Link>
        </div>
      </header>

      <BotanicalSpecimenStage
        src="/media/hero-surgery-preop.webp"
        alt={
          fr
            ? "Composition éditoriale montrant gousses d'ail, gingembre frais, racine de Panax ginseng, feuille de ginkgo biloba et linge stérile près d'instruments chirurgicaux"
            : "Editorial botanical arrangement showing garlic bulbs, fresh ginger root, Panax ginseng, ginkgo leaf, and sterile folded linen beside surgical steel instruments"
        }
        caption="Fig. VI — Allium sativum, Panax ginseng & Ginkgo biloba · Perioperative Plate"
        variant="studio"
        width={1200}
        height={520}
        sizes="(max-width: 768px) 100vw, 960px"
        aspectClassName="aspect-[21/9] sm:aspect-[24/7]"
        className="mt-6"
      />

      <div className="mt-8">
        <SurgeryPlannerClient />
      </div>

      <section className="herbarium-card no-print mt-10 flex flex-wrap gap-4 p-5 text-sm">
        <Link
          href="/guides/herbs-to-stop-before-surgery"
          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
        >
          <span>
            {fr
              ? "Lire le guide complet sur la chirurgie"
              : "Read the full pre-surgery guide"}
          </span>
          <ArrowRight className="size-4" />
        </Link>
        <Link
          href="/medications"
          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
        >
          <span>
            {fr
              ? "Vérifier par médicament d'ordonnance"
              : "Browse Medication Interactions A–Z"}
          </span>
          <ArrowRight className="size-4" />
        </Link>
      </section>

      <details className="herbarium-card no-print mt-8 px-5 py-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-foreground">
          {fr
            ? "Pour cliniciens et partenaires : Valider une fiche ou soutenir HerbAlly"
            : "For clinicians & partners: Review records or support HerbAlly"}
        </summary>
        <div className="mt-2">
          <ClinicalSupportCallout locale={locale} />
        </div>
      </details>

      <FaqSectionWithSchema
        items={surgeryFaqs}
        locale={fr ? "fr" : "en"}
        headingId="surgery-planner-faq-heading"
        className="mt-8 no-print"
      />
    </div>
  );
}
