import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { ToolsMessagesProvider } from "@/components/i18n/tools-messages-provider";
import { buildPageMetadata } from "@/lib/i18n/metadata";
import { siteUrl } from "@/lib/seo/site-url";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { WebApplicationSchema } from "@/components/seo/web-app-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { NpnCheckerClient } from "@/components/npn/npn-checker-client";
import { ClinicalSupportCallout } from "@/components/shared/clinical-support-callout";
import { FaqSectionWithSchema } from "@/components/seo/faq-accordion";
import { NewsletterSignup } from "@/components/marketing/newsletter-signup";
import { ReportIssueModal } from "@/components/governance/report-issue-modal";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { ShieldCheck } from "lucide-react";
import { BotanicalSpecimenStage } from "@/components/graphics/botanical-specimen-stage";

export const revalidate = 86400;

export const generateMetadata = () =>
  buildPageMetadata({
    titleKey: "npnChecker",
    descKey: "npnCheckerDesc",
    path: "/npn-checker",
  });

export default async function NpnCheckerPage() {
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "npnCheckerPage" });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  const fr = locale === "fr";
  const url = `${siteUrl()}${fr ? "/fr" : ""}/npn-checker`;
  const npnFaqs = fr
    ? [
        {
          question: "Qu'est-ce qu'un numéro NPN ou DIN-HM de Santé Canada ?",
          answer:
            "Le NPN (Numéro de produit naturel) ou DIN-HM (médicament homéopathique) à 8 chiffres identifie les produits homologués dans la BDPSNH (LNHPD) de Santé Canada. Notre décodeur interroge en direct ce registre officiel pour afficher les ingrédients médicinaux, leurs quantités et les mentions de risque.",
        },
        {
          question:
            "Un produit portant un NPN actif est-il forcément commercialisé ?",
          answer:
            "Non. Le statut de licence (Active, Discontinuée, Arrêt de vente, Suspension ou Annulée) indique l'autorisation réglementaire, tandis que le statut de commercialisation reflète ce que le titulaire déclare comme étant actuellement vendu sur le marché canadien.",
        },
        {
          question:
            "Un NPN garantit-il l'absence d'interaction avec mes médicaments ?",
          answer:
            "Non. L'homologation évalue l'innocuité générale selon les conditions d'emploi de l'étiquette, pas vos ordonnances individuelles. Utilisez notre dépistage rapide ou consultez un pharmacien (notre jeu de données affiche ouvertement 0 / 655 paires signées par un clinicien externe à ce jour).",
        },
        {
          question:
            "Pourquoi regarder le ratio d'extrait QBE (QCE) ou DER sur une fiche NPN ?",
          answer:
            "Une gélule affichant un extrait concentré 10:1 ou 20:1 (équivalent en plante brute / QBE élevé) délivre beaucoup plus de composés actifs qu'une tisane culinaire occasionnelle, augmentant le potentiel d'interactions médicamenteuses.",
        },
        {
          question:
            "Que faire si un supplément vendu en ligne n'affiche aucun numéro NPN à 8 chiffres ?",
          answer:
            "Au Canada, un produit de santé naturel légalement vendu doit porter un NPN ou DIN-HM valide. L'absence de NPN expose à des ingrédients non déclarés ou espèces substituées ; vérifiez auprès de votre pharmacien ou contactez le CAPQ (1-800-463-5060) en cas de symptômes.",
        },
      ]
    : [
        {
          question: "What is a Health Canada 8-digit NPN or DIN-HM?",
          answer:
            "An 8-digit Natural Product Number (NPN) or Homeopathic Medicine Number (DIN-HM) identifies products licensed in Health Canada's LNHPD registry. This tool queries LNHPD live to display active medicinal ingredients, potencies, and official risk cautions.",
        },
        {
          question:
            "Does an Active NPN licence guarantee the product is currently sold?",
          answer:
            "No. Licence status (Active, Discontinued, Stop Sale, Suspended, or Cancelled) is separate from market status (Marketed vs. Not marketed), which depends on licence-holder reporting. Always verify current availability on the official Health Canada record.",
        },
        {
          question:
            "Does a Health Canada NPN guarantee zero drug interactions?",
          answer:
            "No. Licensing evaluates label conditions for general adult use rather than your personal prescriptions. Screen ingredients against our herb–drug interaction checker and confirm combinations with a licensed pharmacist (0 / 655 pairs currently carry external clinician sign-off).",
        },
        {
          question:
            "Why check QCE (Quantity Crude Equivalent) and extract ratios inside an NPN record?",
          answer:
            "A capsule labeled 10:1 or high-QCE standardized extract delivers much stronger enzyme/platelet exposure than culinary herbs or gentle steeped teas, shifting interaction risk with prescriptions.",
        },
        {
          question:
            "What if a supplement bought online has no 8-digit NPN or DIN-HM?",
          answer:
            "Products sold in Canada without a valid NPN/DIN-HM lack Health Canada pre-market review and carry higher risks of unlisted drugs, adulteration, or misidentified plant species. Confirm with a pharmacist, or call CAPQ (1-800-463-5060) / Poison Control (1-844-764-7669) for adverse exposures.",
        },
      ];

  return (
    <ToolsMessagesProvider locale={locale}>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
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
          featureList={[
            fr
              ? "Consultation en direct de la BDPSNH (LNHPD) de Santé Canada par NPN à 8 chiffres"
              : "Live Health Canada LNHPD lookup by 8-digit NPN / DIN-HM",
            fr
              ? "Distinction explicite entre statut de licence et statut de commercialisation"
              : "Explicit distinction between regulatory licence status and market status",
            fr
              ? "Dépistage automatique des ingrédients botaniques et interactions médicament-plante"
              : "Automatic medicinal ingredient matching and herb-drug interaction screening",
          ]}
        />
        <BreadcrumbListSchema
          items={[
            { name: "Home", url: "/" },
            { name: t("heading"), url: "/npn-checker" },
          ]}
        />

        <Breadcrumbs
          items={[
            { name: tCommon("breadcrumbHome"), href: "/" },
            { name: t("heading") },
          ]}
        />

        <header className="mt-4 space-y-3">
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck className="size-5" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              {t("eyebrow")}
            </span>
          </div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {t("heading")}
          </h1>
          <p className="text-base text-muted-foreground sm:text-lg">
            {t("intro")}
          </p>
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
          src="/media/hero-npn-canadian-flora.webp"
          alt={
            fr
              ? "Planche botanique présentant une fleur séchée d'Echinacea purpurea, baies de sureau noir, canneberges, flacons ambrés et poids en laiton sur papier coton"
              : "Botanical flatlay featuring dried Echinacea purpurea flowerhead, dark elderberries, glossy cranberries, amber glass bottles, and a brass weight on cotton paper"
          }
          caption="Fig. VII — Echinacea purpurea, Sambucus nigra & Vaccinium macrocarpon · Boreal Folio"
          variant="herbarium"
          width={1200}
          height={520}
          sizes="(max-width: 768px) 100vw, 960px"
          aspectClassName="aspect-[21/9] sm:aspect-[24/7]"
          className="mt-6"
        />

        <div className="mt-6 rounded-xl border border-amber-300/70 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-100">
          <p className="font-semibold">
            {fr
              ? "Important : statut de licence Santé Canada vs statut de commercialisation"
              : "Important: Health Canada licence status vs. market status"}
          </p>
          <p className="mt-1">
            {fr
              ? "Le statut de licence (Active, Discontinuée, Suspension, Arrêt de vente ou Annulée) indique si Santé Canada a autorisé le produit en vertu du Règlement sur les produits de santé naturels. Le statut de commercialisation (Commercialisé vs Non commercialisé) est distinct : une licence active n'établit pas que le titulaire commercialise actuellement le produit en pharmacie. Vérifiez toujours le statut actuel sur la fiche officielle Santé Canada BDPSNH."
              : "Health Canada licence status (Active, Discontinued, Stop Sale, Suspended, or Cancelled) reflects regulatory product authorization under the Natural Health Products Regulations. Market status (Marketed vs. Not marketed) is separate: an active licence does not establish that the licence holder has reported the product as currently marketed on retail shelves. Always confirm current status on the linked official Health Canada LNHPD record."}
          </p>
        </div>

        <div className="mt-6">
          <NpnCheckerClient />
        </div>

        <section
          aria-labelledby="npn-workflow-steps-heading"
          className="herbarium-card no-print mt-8 space-y-4 p-5 sm:p-6"
        >
          <h2
            id="npn-workflow-steps-heading"
            className="font-serif text-xl font-medium text-foreground"
          >
            {fr
              ? "Comment vérifier votre flacon en 30 secondes"
              : "How to Decode Your Supplement Bottle in 30 Seconds"}
          </h2>
          <ol className="grid grid-cols-1 gap-3 text-xs leading-relaxed text-muted-foreground sm:grid-cols-3">
            <li className="rounded-xl border border-border/70 bg-background/60 p-3.5">
              <p className="font-semibold text-foreground">
                {fr ? "1. Repérer les 8 chiffres" : "1. Read the 8-digit code"}
              </p>
              <p className="mt-1">
                {fr
                  ? "Cherchez « NPN » ou « DIN-HM » sur la face avant du flacon, suivi de 8 chiffres sans espace."
                  : 'Locate "NPN" or "DIN-HM" on the front bottle label and enter the 8 digits without spaces above.'}
              </p>
            </li>
            <li className="rounded-xl border border-border/70 bg-background/60 p-3.5">
              <p className="font-semibold text-foreground">
                {fr
                  ? "2. Vérifier licence, marché & QBE"
                  : "2. Check licence & QCE extract"}
              </p>
              <p className="mt-1">
                {fr
                  ? "Comparez statut de licence, commercialisation et concentrations (ratio QBE) tirés directement de la BDPSNH."
                  : "Verify active licence vs. marketed status, source potency, and Quantity Crude Equivalent (QCE) from LNHPD."}
              </p>
            </li>
            <li className="rounded-xl border border-border/70 bg-background/60 p-3.5">
              <p className="font-semibold text-foreground">
                {fr
                  ? "3. Croiser avec vos ordonnances"
                  : "3. Cross-check prescriptions"}
              </p>
              <p className="mt-1">
                {fr
                  ? "Montrez le flacon au pharmacien (OPQ), surtout avec warfarine, ISRS, statines, lévothyroxine ou grossesse."
                  : "Review matched botanicals before combining with warfarin, SSRIs, statins, GLP-1s, thyroid pills, or pregnancy."}
              </p>
            </li>
          </ol>
          <div className="flex flex-wrap gap-2 text-xs font-medium">
            <Link
              href="/guides/quebec-npn-and-pharmacist-consultations"
              className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-primary hover:underline sm:min-h-9"
            >
              {fr
                ? "Guide : Pharmaciens du Québec (OPQ) & NPN"
                : "Guide: Quebec Pharmacists & NPN Reconciliation"}
            </Link>
            <Link
              href="/medications/warfarin"
              className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-foreground hover:text-primary sm:min-h-9"
            >
              {fr ? "Hub Warfarine" : "Warfarin Hub"}
            </Link>
            <Link
              href="/medications/ssris-snris-and-maois"
              className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-foreground hover:text-primary sm:min-h-9"
            >
              {fr ? "Hub ISRS / Antidépresseurs" : "SSRIs & Antidepressants"}
            </Link>
            <Link
              href="/medications/prescription-statins"
              className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-foreground hover:text-primary sm:min-h-9"
            >
              {fr ? "Hub Statines" : "Statins Hub"}
            </Link>
            <Link
              href="/pregnancy"
              className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-foreground hover:text-primary sm:min-h-9"
            >
              {fr ? "Vérificateur grossesse" : "Pregnancy Checker"}
            </Link>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {fr
              ? "Urgence exposition toxique : Québec CAPQ 1-800-463-5060 · Canada 1-844-764-7669 · Urgence 911."
              : "Toxic exposure emergency: Quebec CAPQ 1-800-463-5060 · Canada 1-844-764-7669 · US 1-800-222-1222 · 911."}
          </p>
        </section>

        <section className="herbarium-card no-print mt-10 space-y-3 p-5 sm:p-6">
          <h2 className="text-xl font-semibold text-foreground">
            {t("explainerTitle")}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("explainerBody1")}
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("explainerBody2")}
          </p>
          <div className="flex flex-wrap gap-4 pt-2 text-sm">
            <Link
              href="/guides/how-to-read-health-canada-npn"
              className="font-medium text-primary hover:underline"
            >
              {t("readNpnGuideLink")} →
            </Link>
            <Link
              href="/herb-drug-interactions#stack-checker"
              className="font-medium text-primary hover:underline"
            >
              {t("openStackCheckerLink")} →
            </Link>
          </div>
        </section>

        <details className="herbarium-card no-print mt-8 px-5 py-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-foreground">
            {locale === "fr"
              ? "Pour cliniciens et partenaires : Valider une fiche ou soutenir HerbAlly"
              : "For clinicians & partners: Review records or support HerbAlly"}
          </summary>
          <div className="mt-2">
            <ClinicalSupportCallout locale={locale} />
          </div>
        </details>

        <FaqSectionWithSchema
          items={npnFaqs}
          locale={fr ? "fr" : "en"}
          headingId="npn-checker-faq-heading"
          className="mt-8 no-print"
        />

        <div className="no-print mt-6 space-y-6">
          <div>
            <ReportIssueModal
              locale={fr ? "fr" : "en"}
              surfaceUrl="/npn-checker"
              contextLabel="Health Canada NPN / DIN-HM Decoder"
            />
          </div>
          <NewsletterSignup locale={fr ? "fr" : "en"} />
        </div>
      </div>
    </ToolsMessagesProvider>
  );
}
