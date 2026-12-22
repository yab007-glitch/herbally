import { Suspense } from "react";
import { buildPageMetadata } from "@/lib/i18n/metadata";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { FAQSchema } from "@/components/seo/faq-schema";
import { WebApplicationSchema } from "@/components/seo/web-app-schema";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { siteUrl } from "@/lib/seo/site-url";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { DoseCalculatorForm } from "@/components/calculator/dose-calculator-form";
import { CalculatorPrefillShell } from "@/components/calculator/calculator-prefill-shell";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { ToolsMessagesProvider } from "@/components/i18n/tools-messages-provider";
import { ChevronDown } from "lucide-react";
import { ContinueExploring } from "@/components/shared/continue-exploring";
import { BotanicalSpecimenStage } from "@/components/graphics/botanical-specimen-stage";

export const revalidate = 86400;

export const generateMetadata = () =>
  buildPageMetadata({
    titleKey: "doseCalculator",
    descKey: "doseCalculatorDesc",
    path: "/calculator",
  });

export default async function CalculatorPage() {
  const locale = await getLocale();
  const t = await getTranslations({ locale });
  const copyLocale = locale === "fr" ? "fr" : "en";

  return (
    <ToolsMessagesProvider locale={locale}>
      <div className="space-y-8">
        <BreadcrumbListSchema
          items={[
            {
              name: t("common.home"),
              url: `${siteUrl()}${addLocalePrefix("/", locale)}`,
            },
            {
              name: t("calculator.title"),
              url: `${siteUrl()}${addLocalePrefix("/calculator", locale)}`,
            },
          ]}
        />
        <WebPageSchema
          title={t("calculator.title")}
          description={t("calculator.subtitle")}
          url={`${siteUrl()}${locale === "fr" ? "/fr" : ""}/calculator`}
          inLanguage={locale === "fr" ? "fr" : "en"}
        />
        <WebApplicationSchema
          name={t("calculator.title")}
          description={t("calculator.subtitle")}
          url={`${siteUrl()}${locale === "fr" ? "/fr" : ""}/calculator`}
          locale={locale === "fr" ? "fr" : "en"}
          featureList={[
            locale === "fr"
              ? "Référence posologique adulte uniquement (18 ans et plus)"
              : "Adults-only (18+) monograph reference dose checker",
            locale === "fr"
              ? "Aucun calcul pédiatrique ni ajustement selon l'âge ou le poids"
              : "Zero pediatric calculation and zero weight/age scaling formulas (Clark/Young/Fried disabled)",
            locale === "fr"
              ? "Blocage strict des plantes toxiques ou non dosables"
              : "Hard safety block for quarantined toxic or non-dosable botanicals",
          ]}
        />
        <FAQSchema
          items={[
            {
              question: t("calculator.faq.q1"),
              answer: t("calculator.faq.a1"),
            },
            {
              question: t("calculator.faq.q2"),
              answer: t("calculator.faq.a2"),
            },
            {
              question: t("calculator.faq.q3"),
              answer: t("calculator.faq.a3"),
            },
          ]}
        />
        <header className="space-y-2">
          <p className="eyebrow">
            {locale === "fr"
              ? "Posologie adulte · 18+"
              : "Adult reference · 18+"}
          </p>
          <h1 className="text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {t("calculator.title")}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("calculator.subtitle")}
          </p>
        </header>
        <Suspense fallback={<DoseCalculatorForm />}>
          <CalculatorPrefillShell locale={copyLocale} />
        </Suspense>
        <BotanicalSpecimenStage
          src="/media/hero-calculator-apothecary-scales.webp"
          alt={
            locale === "fr"
              ? "Balance d'apothicaire ancienne en laiton posée sur lin naturel, portant des fleurs séchées d'échinacée et des racines séchées de ginseng en lumière du jour"
              : "Natural-light photograph of an antique brass apothecary balance scale on unbleached linen holding dried purple Echinacea purpurea blossoms and Panax ginseng roots beside ceramic bowls"
          }
          caption="Fig. X — Echinacea purpurea & Panax ginseng · Apothecary Gravimetric Plate"
          variant="studio"
          width={1200}
          height={520}
          sizes="(max-width: 768px) 100vw, 960px"
          aspectClassName="aspect-[21/9] sm:aspect-[24/7]"
        />
        <section
          aria-labelledby="calculator-faq-heading"
          className="pt-4 no-print"
        >
          <div className="mb-4 flex items-center gap-3">
            <h2
              id="calculator-faq-heading"
              className="font-serif text-xl font-medium text-foreground"
            >
              {t("calculator.faq.heading")}
            </h2>
            <div className="rule flex-1" aria-hidden="true" />
          </div>
          <div className="herbarium-card divide-y divide-border/70 overflow-hidden">
            {(["1", "2", "3"] as const).map((n) => (
              <details key={n} className="group px-5 py-3.5">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-medium text-foreground [&::-webkit-details-marker]:hidden">
                  <span>{t(`calculator.faq.q${n}`)}</span>
                  <ChevronDown
                    className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 group-open:text-primary"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2 pb-1 text-sm leading-relaxed text-muted-foreground">
                  {t(`calculator.faq.a${n}`)}
                </p>
              </details>
            ))}
          </div>
        </section>
        <div className="no-print">
          <ContinueExploring />
        </div>
      </div>
    </ToolsMessagesProvider>
  );
}
