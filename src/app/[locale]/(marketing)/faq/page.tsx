import { buildPageMetadata } from "@/lib/i18n/metadata";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Stethoscope, MessageCircle } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { MarketingMessagesProvider } from "@/components/i18n/marketing-messages-provider";
import { FaqSearch } from "./faq-search";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { siteUrl } from "@/lib/seo/site-url";
import { addLocalePrefix } from "@/lib/i18n/routing";

export const generateMetadata = () =>
  buildPageMetadata({
    titleKey: "faq",
    descKey: "faqDesc",
    path: "/faq",
  });

const categoryKeys = [
  "aboutHerbAlly",
  "herbSafety",
  "drugInteractions",
  "dosageUsage",
  "virtualHerbalist",
  "sourcesEvidence",
] as const;

const questionMap: Record<string, string[]> = {
  aboutHerbAlly: ["free", "herbCount", "reviewed", "trustAI"],
  herbSafety: ["meds", "pregnancy", "children", "grades"],
  drugInteractions: ["dangerous", "accuracy"],
  dosageUsage: ["calculator", "multiple"],
  virtualHerbalist: ["how", "notAsk"],
  sourcesEvidence: ["what", "update"],
};

// Map category key to the sub-key in faqContent
const categorySubKey: Record<string, string> = {
  aboutHerbAlly: "general",
  herbSafety: "safety",
  drugInteractions: "interactions",
  dosageUsage: "dosage",
  virtualHerbalist: "herbalistCat",
  sourcesEvidence: "sources",
};

export default async function FAQPage() {
  const locale = await getLocale();
  const t = await getTranslations({ locale });

  const faqCategories = categoryKeys.map((catKey) => ({
    title: t(`faqContent.${catKey}`),
    catKey,
    questions: questionMap[catKey].map((qKey) => ({
      q: t(`faqContent.${categorySubKey[catKey]}.${qKey}.q`),
      a: t(`faqContent.${categorySubKey[catKey]}.${qKey}.a`),
    })),
  }));

  const base = siteUrl();
  const faqUrl = `${base}${addLocalePrefix("/faq", locale)}`;

  // Build FAQ schema for SEO
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    name: t("faqContent.title"),
    description: t("faqContent.subtitle"),
    url: faqUrl,
    inLanguage: locale === "fr" ? "fr" : "en",
    isPartOf: { "@id": `${base}/#website` },
    mainEntity: faqCategories.flatMap((cat) =>
      cat.questions.map((q) => ({
        "@type": "Question",
        name: q.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: q.a,
        },
      }))
    ),
  };

  return (
    <MarketingMessagesProvider locale={locale}>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <WebPageSchema
          title={t("faqContent.title")}
          description={t("faqContent.subtitle")}
          url={faqUrl}
        />
        <BreadcrumbListSchema
          items={[
            { name: "Home", url: "/" },
            { name: t("faqContent.title"), url: "/faq" },
          ]}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c"),
          }}
        />

        <Breadcrumbs
          items={[
            { name: t("common.breadcrumbHome"), href: "/" },
            { name: t("faqContent.title") },
          ]}
        />

        <div className="mb-10 text-center">
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {t("faqContent.title")}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
            {t("faqContent.subtitle")}
          </p>
        </div>

        <div className="space-y-10">
          <FaqSearch categories={faqCategories} />
        </div>

        <div className="herbarium-card mt-12 p-6 text-center sm:p-8">
          <h2 className="font-serif text-xl font-medium text-foreground sm:text-2xl">
            {t("faqContent.stillHaveQuestions")}
          </h2>
          <p className="mt-2 text-muted-foreground">
            {t("faqContent.askVirtualHerbalist")}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/herbalist"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28),0_8px_22px_-8px_var(--glass-glow)] transition-all hover:brightness-105"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              {t("faqContent.askHerbalistBtn")}
            </Link>
            <Link
              href="/symptoms"
              className="glass-pill inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-foreground hover:text-primary"
            >
              <Stethoscope className="size-4" aria-hidden="true" />
              {t("faqContent.findHerbsBtn")}
            </Link>
          </div>
        </div>
      </div>
    </MarketingMessagesProvider>
  );
}
