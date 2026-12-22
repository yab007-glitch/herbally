import { Suspense } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { buildPageMetadata } from "@/lib/i18n/metadata";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { WebApplicationSchema } from "@/components/seo/web-app-schema";
import { siteUrl } from "@/lib/seo/site-url";
import { InteractionChecker } from "./interaction-checker";
import { HeroVisual } from "./hero-visual";
import { HowItWorks } from "./how-it-works";
import {
  BotanicalHeroMotif,
  HeroClinicalVignette,
} from "@/components/graphics/botanical-hero-motif";
import { ScrollReveal } from "@/components/shared/scroll-reveal";
import { WelcomeToast } from "@/components/auth/welcome-toast";
import { HerbImage } from "@/components/herbs/HerbImage";
import { HERB_PHOTOS } from "@/lib/herbs/photo-credits";
import { publishedGuides } from "@/lib/guides/guides";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Layers,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";

// M10 (audit 2026-06-22): the homepage previously had no generateMetadata, so
// it emitted no canonical URL or hreflang alternates — the highest-traffic
// page lacked the locale signals Google uses for en/fr routing. buildPageMetadata
// derives canonical + en/fr/x-default alternates from the path "/".
export const revalidate = 14400;

export const generateMetadata = () =>
  buildPageMetadata({ titleKey: "homeTitle", path: "/" });

const FEATURES = [
  {
    href: "/herbs",
    icon: BookOpen,
    titleKey: "home.featureHerbsTitle",
    descKey: "home.featureHerbsDescription",
  },
  {
    href: "/herb-drug-interactions",
    icon: ShieldAlert,
    titleKey: "home.featureInteractionsTitle",
    descKey: "home.featureInteractionsDescription",
  },
  {
    href: "/calculator",
    icon: Calculator,
    titleKey: "home.featureCalculatorTitle",
    descKey: "home.featureCalculatorDescription",
  },
  {
    href: "/herbalist",
    icon: MessageCircle,
    titleKey: "home.featureAiTitle",
    descKey: "home.featureAiDescription",
  },
] as const;

const POPULAR_HERBS = [
  {
    slug: "turmeric",
    nameKey: "herbDrugInteractionsPage.cTurmeric",
    binomial: "Curcuma longa",
  },
  {
    slug: "garlic",
    nameKey: "herbDrugInteractionsPage.cGarlic",
    binomial: "Allium sativum",
  },
  {
    slug: "ginger",
    nameKey: "herbDrugInteractionsPage.cGinger",
    binomial: "Zingiber officinale",
  },
  {
    slug: "ginkgo-biloba",
    nameKey: "herbDrugInteractionsPage.cGinkgo",
    binomial: "Ginkgo biloba",
  },
  {
    slug: "st-johns-wort",
    nameKey: "herbDrugInteractionsPage.cStJohnsWort",
    binomial: "Hypericum perforatum",
  },
  {
    slug: "echinacea",
    labelEn: "Echinacea",
    labelFr: "Échinacée",
    binomial: "Echinacea purpurea",
  },
  {
    slug: "milk-thistle",
    nameKey: "herbDrugInteractionsPage.cMilkThistle",
    binomial: "Silybum marianum",
  },
  {
    slug: "ashwagandha",
    nameKey: "herbDrugInteractionsPage.cAshwagandha",
    binomial: "Withania somnifera",
  },
] as const;

export default async function HomePage() {
  const locale = await getLocale();
  const t = await getTranslations({ locale });
  const tMeta = await getTranslations({ locale, namespace: "meta" });
  const fr = locale === "fr";
  const baseUrl = siteUrl();
  const pageUrl = fr ? `${baseUrl}/fr` : baseUrl;

  const homeWebAppFeatures = fr
    ? [
        "Vérification rapide des interactions plantes–médicaments sur 3 103 fiches",
        "Analyse cumulative de combinaisons multiples sur 183 médicaments et classes",
        "Niveaux de preuve clinique (A, B, C, Trad, D) et statuts grossesse/allaitement",
        "Synthèse imprimable sans création de compte",
      ]
    : [
        "Instant herb–drug interaction lookup across 3,103 published monographs",
        "Multi-herb and prescription stack screening across 183 drugs and classes",
        "Clinical evidence grades (A, B, C, Trad, D) and pregnancy/lactation verdicts",
        "Printable pharmacist consultation summary with no account required",
      ];

  const safetyPrinciples = [
    {
      num: "01",
      title: fr ? "Absence ≠ sécurité" : "Missing record ≠ safe",
      body: fr
        ? "Un couple absent de la base ne prouve jamais qu'il est sûr — vérifiez avec un pharmacien."
        : "If an herb–drug pair is absent from our table, that never proves it is safe to combine.",
    },
    {
      num: "02",
      title: fr ? "Base vs explication IA" : "Curated DB vs AI help",
      body: fr
        ? "Les fiches sourcées viennent des monographies ; l'Herboriste Virtuel est un assistant IA éducatif."
        : "Structured records cite regulatory & PubMed sources; the Virtual Herbalist is an educational AI assistant.",
    },
    {
      num: "03",
      title: fr ? "Statut de révision affiché" : "Review status upfront",
      body: fr
        ? "Chaque fiche indique si elle a été vérifiée par sources ou approuvée par un clinicien agréé."
        : "Legacy interactions clearly flag when they await independent licensed clinician sign-off.",
    },
    {
      num: "04",
      title: fr ? "Alimentaire vs extrait" : "Culinary vs extracts",
      body: fr
        ? "Épices culinaires et extraits concentrés diffèrent — destiné au public préparant une visite médicale."
        : "Food-level amounts differ from concentrated extracts; built to prepare pharmacist/doctor questions.",
    },
  ];

  const creditedPopularPhotos = POPULAR_HERBS.map((h) => ({
    herb: h,
    credit: HERB_PHOTOS[h.slug],
  })).filter(
    (
      entry
    ): entry is {
      herb: (typeof POPULAR_HERBS)[number];
      credit: NonNullable<(typeof HERB_PHOTOS)[string]>;
    } => Boolean(entry.credit)
  );

  return (
    <>
      <WebPageSchema
        title={tMeta("homeTitle")}
        description={tMeta("appDescription")}
        url={pageUrl}
        inLanguage={fr ? "fr" : "en"}
      />
      <WebApplicationSchema
        name={
          fr
            ? "HerbAlly — Vérificateur d'interactions plantes-médicaments"
            : "HerbAlly — Herb-Drug Interaction Checker"
        }
        description={tMeta("appDescription")}
        url={pageUrl}
        locale={fr ? "fr" : "en"}
        featureList={homeWebAppFeatures}
      />
      <Suspense fallback={null}>
        <WelcomeToast />
      </Suspense>

      {/* Atmospheric botanical hero band */}
      <div className="botanical-hero-wash relative overflow-x-clip border-b border-border/50">
        <BotanicalHeroMotif />
        <div className="relative mx-auto grid w-full max-w-5xl grid-cols-1 gap-5 px-4 pt-5 pb-8 sm:gap-10 sm:px-6 sm:pt-12 sm:pb-14 lg:grid-cols-[1.06fr_0.94fr] lg:items-start lg:gap-14 lg:pt-16 lg:pb-16">
          <div className="min-w-0 text-center lg:pt-2 lg:text-left">
            {/* Server-rendered hero — this is the LCP element.
                No logo mark here: the header already carries it, and a second
                leaf on the same screen pushed the form below the fold on a
                phone. */}
            <div className="mb-3 hidden justify-center sm:mb-4 sm:flex lg:justify-start">
              <p className="eyebrow glass-pill inline-flex max-w-full items-center gap-2 rounded-2xl px-3.5 py-1.5 text-left leading-snug text-foreground/85 sm:rounded-full">
                <span
                  aria-hidden="true"
                  className="inline-block size-2 shrink-0 rounded-full bg-primary shadow-[0_0_8px_var(--glass-glow)]"
                />
                {t("home.eyebrow")}
              </p>
            </div>
            <h1 className="break-words text-balance text-3xl font-medium tracking-tight text-foreground sm:text-5xl lg:text-[3.35rem] lg:leading-[1.06]">
              {t("home.heroTitle")}
            </h1>
            <p className="mx-auto mt-2.5 max-w-lg text-pretty text-sm leading-relaxed text-muted-foreground sm:mt-4 sm:text-[1.0625rem] lg:mx-0">
              {t("home.heroSubtitle")}
            </p>
            <p className="mt-2.5 inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-medium text-muted-foreground sm:mt-4 lg:justify-start">
              {fr
                ? "Référence éducative · Pas une validation clinique · Aucun compte requis · EN & FR"
                : "Educational screening reference · Not clinical clearance · No account required · EN & FR"}
            </p>
            {/* Desktop shortcut pills beside hero copy; relocated under the primary checker on < lg so the main CTA sits cleanly above the fold on phones. */}
            <div className="hidden lg:mt-6 lg:flex lg:flex-wrap lg:items-center lg:gap-2.5 lg:text-sm">
              <Link
                href="/medications"
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full border-primary/35 bg-primary/12 px-3.5 py-2 text-[13px] font-medium text-primary hover:bg-primary/18"
              >
                {fr
                  ? "Commencer par mon médicament"
                  : "Start with my medication"}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/herb-drug-interactions#stack-checker"
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium text-foreground hover:text-primary"
              >
                {fr
                  ? "Vérifier plusieurs plantes"
                  : "Check full supplement stack"}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/herbs"
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium text-muted-foreground hover:text-primary"
              >
                {t("home.heroButton")}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            <HeroClinicalVignette locale={locale} />
          </div>

          {/* The checker reads as one tool, not a stack of loose fields:
              a hairline panel groups the labels, inputs and the button, and its
              top edge aligns cleanly with the headline. */}
          <div className="space-y-4">
            <InteractionChecker className="w-full" showBrowseLink={false} />
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm lg:hidden">
              <Link
                href="/medications"
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full border-primary/35 bg-primary/12 px-3.5 py-2 text-[13px] font-medium text-primary hover:bg-primary/18"
              >
                {fr
                  ? "Commencer par mon médicament"
                  : "Start with my medication"}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/herb-drug-interactions#stack-checker"
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium text-foreground hover:text-primary"
              >
                {fr
                  ? "Vérifier plusieurs plantes"
                  : "Check full supplement stack"}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/herbs"
                prefetch={false}
                className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium text-muted-foreground hover:text-primary"
              >
                {t("home.heroButton")}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Clear Safety & Evidence Orientation upfront — archival numbered ledger */}
      <ScrollReveal className="w-full">
        <section
          aria-labelledby="how-to-read-heading"
          className="mx-auto w-full max-w-5xl px-4 pt-8 pb-2 sm:px-6 sm:pt-10"
        >
          <div className="mb-3 flex items-center gap-3">
            <h2
              id="how-to-read-heading"
              className="eyebrow text-muted-foreground"
            >
              {fr
                ? "Comment interpréter HerbAlly en toute sécurité"
                : "How to Read HerbAlly Safely"}
            </h2>
            <div className="rule flex-1" aria-hidden="true" />
          </div>
          <ol className="herbarium-card grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-border/70">
            {safetyPrinciples.map((item, idx) => (
              <li
                key={item.num}
                className={
                  idx === 0
                    ? "lg:pr-5"
                    : idx === safetyPrinciples.length - 1
                      ? "lg:pl-5"
                      : "lg:px-5"
                }
              >
                <span
                  aria-hidden="true"
                  className="font-serif text-lg leading-none text-primary"
                >
                  {item.num}
                </span>
                <p className="mt-2 text-sm font-semibold text-foreground">
                  {item.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </ScrollReveal>

      <ScrollReveal delayMs={60}>
        <HeroVisual locale={fr ? "fr" : "en"} />
      </ScrollReveal>

      {/* Phase 2 explainer — library overview, 4 flagship tools, and Botanical Specimen Gallery */}
      <ScrollReveal delayMs={80}>
        <section className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
              {t("home.explainerTitle")}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t("home.explainerBody")}
            </p>
          </div>

          <div className="mt-12">
            <div className="mb-5 flex items-center gap-3">
              <h3 className="font-serif text-xl font-medium text-foreground">
                {t("home.featuresTitle")}
              </h3>
              <div className="rule flex-1" aria-hidden="true" />
            </div>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {FEATURES.map((f) => (
                <li key={f.href}>
                  <Link
                    href={f.href}
                    prefetch={false}
                    className="herbarium-card glass-card-interactive group flex h-full flex-col justify-between p-5 text-left sm:p-6"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary ring-1 ring-primary/25 shadow-[0_6px_16px_-6px_var(--glass-glow)] transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                          <f.icon className="size-5" aria-hidden="true" />
                        </span>
                        <ArrowRight
                          className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-4 font-serif text-lg font-medium text-foreground transition-colors group-hover:text-primary">
                        {t(f.titleKey)}
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {t(f.descKey)}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>

            <div className="glass-card mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-2xl px-5 py-3.5 text-xs sm:text-sm">
              <Link
                href="/herb-drug-interactions#stack-checker"
                prefetch={false}
                className="inline-flex min-h-10 items-center gap-1.5 font-medium text-primary hover:underline"
              >
                <Layers className="size-4" aria-hidden="true" />
                {t("home.stackLinkLabel")} →
              </Link>
              <span className="hidden text-border sm:inline" aria-hidden="true">
                •
              </span>
              <Link
                href="/npn-checker"
                prefetch={false}
                className="inline-flex min-h-10 items-center gap-1.5 font-medium text-primary hover:underline"
              >
                <ShieldCheck className="size-4" aria-hidden="true" />
                {t("home.npnLinkLabel")} →
              </Link>
            </div>
          </div>

          {/* Popular herbs — Botanical Specimen Gallery */}
          <div className="mt-14">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="font-serif text-xl font-medium text-foreground">
                {t("home.popularTitle")}
              </h3>
              <div className="rule hidden flex-1 sm:block" aria-hidden="true" />
              <Link
                href="/herbs"
                prefetch={false}
                className="inline-flex min-h-10 items-center gap-1 text-xs font-medium text-primary hover:underline sm:text-sm"
              >
                {fr ? "Explorer toutes les plantes" : "Explore all herbs"}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            <ul className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 sm:gap-4">
              {POPULAR_HERBS.map((h) => {
                const photo = HERB_PHOTOS[h.slug];
                const herbLabel =
                  "nameKey" in h ? t(h.nameKey) : fr ? h.labelFr : h.labelEn;
                return (
                  <li key={h.slug}>
                    <Link
                      href={`/herbs/${h.slug}`}
                      prefetch={false}
                      className="herbarium-card glass-card-interactive group flex h-full flex-col overflow-hidden"
                    >
                      <div className="specimen-sheen relative aspect-[4/3] w-full overflow-hidden border-b border-border/60 bg-accent">
                        {photo ? (
                          <Image
                            src={photo.src}
                            alt={
                              fr
                                ? `Photographie botanique : ${herbLabel} (${h.binomial})`
                                : `Botanical photograph of ${herbLabel} (${h.binomial})`
                            }
                            fill
                            sizes="(max-width: 640px) 46vw, 240px"
                            className="object-cover transition-transform duration-500 group-hover:scale-105 dark:brightness-[0.88] dark:contrast-[1.06]"
                          />
                        ) : (
                          <HerbImage
                            name={herbLabel}
                            className="size-full border-0 transition-transform duration-500 group-hover:scale-105"
                          />
                        )}
                      </div>
                      <div className="flex flex-1 items-start justify-between gap-2 p-3 sm:p-3.5">
                        <div className="min-w-0">
                          <p className="font-serif text-[15px] font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
                            {herbLabel}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] italic text-muted-foreground">
                            {h.binomial}
                          </p>
                        </div>
                        <ArrowRight
                          className="mt-1 size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {/* Required CC BY / CC BY-SA photo attribution for local botanical plates */}
            <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
              {fr
                ? "Crédits photographiques (Wikimedia Commons) : "
                : "Botanical photograph credits (Wikimedia Commons): "}
              {creditedPopularPhotos.map(({ herb, credit }, idx) => (
                <span key={herb.slug}>
                  {idx > 0 ? " · " : ""}
                  {"nameKey" in herb
                    ? t(herb.nameKey)
                    : fr
                      ? herb.labelFr
                      : herb.labelEn}{" "}
                  —{" "}
                  {credit.commonsPage ? (
                    <a
                      href={credit.commonsPage}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="underline underline-offset-2 hover:text-foreground"
                    >
                      {credit.artist}
                    </a>
                  ) : (
                    credit.artist
                  )}{" "}
                  (
                  {credit.licenceUrl ? (
                    <a
                      href={credit.licenceUrl}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="underline underline-offset-2 hover:text-foreground"
                    >
                      {credit.licence}
                    </a>
                  ) : (
                    credit.licence
                  )}
                  )
                </span>
              ))}
              .
            </p>
          </div>

          <p className="mx-auto mt-10 max-w-2xl text-center text-xs leading-relaxed text-muted-foreground">
            {t("home.explainerNote")}
          </p>

          {/* Pillar SEO internal linking hub: 1-click authority flow into Guides, Comparisons, and Symptom hubs */}
          <div className="mt-14">
            <div className="mb-5 flex items-center gap-3">
              <h3 className="font-serif text-xl font-medium text-foreground">
                {fr
                  ? "Guides cliniques, comparaisons et symptômes"
                  : "Safety Guides, Herb Comparisons & Symptoms"}
              </h3>
              <div className="rule hidden flex-1 sm:block" aria-hidden="true" />
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="herbarium-card flex h-full flex-col justify-between p-5">
                <div>
                  <h4 className="font-serif text-base font-medium text-foreground">
                    {fr ? "Guides de sécurité" : "Safety Guides"}
                  </h4>
                  <ul className="mt-3 space-y-1.5 text-sm">
                    <li>
                      <Link
                        href="/guides/herbs-and-blood-thinners"
                        prefetch={false}
                        className="inline-flex min-h-10 items-center text-muted-foreground hover:text-primary hover:underline"
                      >
                        {fr
                          ? "Plantes et anticoagulants"
                          : "Herbs & blood thinners"}
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/guides/st-johns-wort-and-medications"
                        prefetch={false}
                        className="inline-flex min-h-10 items-center text-muted-foreground hover:text-primary hover:underline"
                      >
                        {fr
                          ? "Millepertuis et médicaments"
                          : "St. John's wort & medications"}
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/guides/turmeric-curcumin-drug-interactions-safety"
                        prefetch={false}
                        className="inline-flex min-h-10 items-center text-muted-foreground hover:text-primary hover:underline"
                      >
                        {fr
                          ? "Sécurité du curcuma & curcumine"
                          : "Turmeric & curcumin safety"}
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/guides/ashwagandha-safety-thyroid-liver-interactions"
                        prefetch={false}
                        className="inline-flex min-h-10 items-center text-muted-foreground hover:text-primary hover:underline"
                      >
                        {fr
                          ? "Ashwagandha : thyroïde & foie"
                          : "Ashwagandha: thyroid & liver"}
                      </Link>
                    </li>
                  </ul>
                </div>
                <div className="mt-4 border-t border-border/60 pt-3">
                  <Link
                    href="/guides"
                    prefetch={false}
                    className="inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                  >
                    {fr
                      ? `Tous les ${publishedGuides().length} guides`
                      : `Browse all ${publishedGuides().length} guides`}
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="herbarium-card flex h-full flex-col justify-between p-5">
                <div>
                  <h4 className="font-serif text-base font-medium text-foreground">
                    {fr ? "Comparaisons populaires" : "Herb Comparisons"}
                  </h4>
                  <ul className="mt-3 space-y-1.5 text-sm">
                    <li>
                      <Link
                        href="/compare/turmeric/vs/ginger"
                        prefetch={false}
                        className="inline-flex min-h-10 items-center text-muted-foreground hover:text-primary hover:underline"
                      >
                        {fr ? "Curcuma vs Gingembre" : "Turmeric vs Ginger"}
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/compare/ashwagandha/vs/rhodiola"
                        prefetch={false}
                        className="inline-flex min-h-10 items-center text-muted-foreground hover:text-primary hover:underline"
                      >
                        {fr
                          ? "Ashwagandha vs Rhodiole"
                          : "Ashwagandha vs Rhodiola"}
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/compare/berberine/vs/cinnamon"
                        prefetch={false}
                        className="inline-flex min-h-10 items-center text-muted-foreground hover:text-primary hover:underline"
                      >
                        {fr ? "Berbérine vs Cannelle" : "Berberine vs Cinnamon"}
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/compare/lions-mane/vs/reishi"
                        prefetch={false}
                        className="inline-flex min-h-10 items-center text-muted-foreground hover:text-primary hover:underline"
                      >
                        {fr
                          ? "Crinière de lion vs Reishi"
                          : "Lion's Mane vs Reishi"}
                      </Link>
                    </li>
                  </ul>
                </div>
                <div className="mt-4 border-t border-border/60 pt-3">
                  <Link
                    href="/compare"
                    prefetch={false}
                    className="inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                  >
                    {fr ? "Comparer deux plantes" : "Compare any 2 herbs"}
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="herbarium-card flex h-full flex-col justify-between p-5">
                <div>
                  <h4 className="font-serif text-base font-medium text-foreground">
                    {fr ? "Symptômes & préparation" : "Symptoms & Planners"}
                  </h4>
                  <ul className="mt-3 space-y-1.5 text-sm">
                    <li>
                      <Link
                        href="/symptoms/sleep"
                        prefetch={false}
                        className="inline-flex min-h-10 items-center text-muted-foreground hover:text-primary hover:underline"
                      >
                        {fr ? "Plantes et sommeil" : "Herbs for sleep"}
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/symptoms/anxiety"
                        prefetch={false}
                        className="inline-flex min-h-10 items-center text-muted-foreground hover:text-primary hover:underline"
                      >
                        {fr
                          ? "Plantes, stress et anxiété"
                          : "Herbs for anxiety & stress"}
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/symptoms/inflammation"
                        prefetch={false}
                        className="inline-flex min-h-10 items-center text-muted-foreground hover:text-primary hover:underline"
                      >
                        {fr
                          ? "Plantes et inflammation"
                          : "Herbs for inflammation"}
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/surgery-planner"
                        prefetch={false}
                        className="inline-flex min-h-10 items-center text-muted-foreground hover:text-primary hover:underline"
                      >
                        {fr
                          ? "Liste préopératoire (chirurgie)"
                          : "Pre-surgery checklist"}
                      </Link>
                    </li>
                  </ul>
                </div>
                <div className="mt-4 border-t border-border/60 pt-3">
                  <Link
                    href="/symptoms"
                    prefetch={false}
                    className="inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                  >
                    {fr ? "Tous les symptômes" : "Browse all symptom hubs"}
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* Editorial: what the checker does and does not do. Server-rendered prose
          is what a crawler (and a first-time visitor) can actually judge the
          site on — the tool alone gives neither one anything to read. */}
      <ScrollReveal delayMs={60}>
        <HowItWorks locale={locale} />
      </ScrollReveal>
    </>
  );
}
