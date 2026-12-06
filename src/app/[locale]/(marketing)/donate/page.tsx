import { buildPageMetadata } from "@/lib/i18n/metadata";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  Heart,
  Server,
  Database,
  Bot,
  Globe,
  Leaf,
  CheckCircle,
  XCircle,
  Sparkles,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import dynamic from "next/dynamic";
const DonationButtons = dynamic(
  () =>
    import("@/components/donations/donation-buttons").then(
      (mod) => mod.DonationButtons
    ),
  {
    loading: () => (
      <div
        className="mx-auto h-40 w-full max-w-xl animate-pulse rounded-2xl border border-border/60 bg-muted/30"
        aria-hidden="true"
      />
    ),
  }
);
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { MarketingMessagesProvider } from "@/components/i18n/marketing-messages-provider";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { siteUrl } from "@/lib/seo/site-url";

export const generateMetadata = () =>
  buildPageMetadata({
    titleKey: "supportUs",
    descKey: "supportUsDesc",
    path: "/donate",
  });

const costIcons: Record<string, typeof Server> = {
  hosting: Server,
  database: Database,
  ai: Bot,
  domain: Globe,
};

const costKeys = ["hosting", "database", "ai", "domain"] as const;

export default async function DonatePage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; canceled?: string }>;
}) {
  const params = await searchParams;
  const locale = await getLocale();
  const t = await getTranslations({ locale });

  const costs = costKeys.map((key) => ({
    key,
    icon: costIcons[key],
    label: t(`donateContent.breakdown.${key}.label`),
    description: t(`donateContent.breakdown.${key}.desc`),
    monthly: t(`donateContent.breakdown.${key}.monthly`),
  }));

  // No testimonials section: the previous quotes were shown with only a
  // first name + initial + city and no source or date, so they were
  // unverifiable as presented. No source for them exists in the repo, so
  // they are removed rather than re-attributed. The
  // donateContent.testimonials dictionary keys are left in place, unused,
  // so real, sourced testimonials can be restored later without a
  // re-translation round.

  const donateUrl = `${siteUrl()}${locale === "fr" ? "/fr" : ""}/donate`;

  return (
    <MarketingMessagesProvider locale={locale}>
      <div className="mx-auto max-w-4xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        <WebPageSchema
          title={t("donateContent.title")}
          description={t("donateContent.subtitle")}
          url={donateUrl}
        />
        <BreadcrumbListSchema
          items={[
            { name: "Home", url: "/" },
            { name: t("donateContent.title"), url: "/donate" },
          ]}
        />
        <Breadcrumbs
          items={[
            { name: t("common.breadcrumbHome"), href: "/" },
            { name: t("donateContent.title") },
          ]}
        />
        {/* Success/Canceled Messages */}
        {params.success === "true" && (
          <Card className="border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-900/20">
            <CardContent className="flex items-center gap-4 py-6">
              <CheckCircle
                className="size-8 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-lg font-semibold text-emerald-900 dark:text-emerald-100">
                  {t("donateContent.thankYou")}
                </h2>
                <p className="text-sm text-emerald-700 dark:text-emerald-300">
                  {t("donateContent.thankYouDesc")}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {params.canceled === "true" && (
          <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/20">
            <CardContent className="flex items-center gap-4 py-6">
              <XCircle
                className="size-8 shrink-0 text-amber-600"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-lg font-semibold text-amber-900 dark:text-amber-100">
                  {t("donateContent.canceled")}
                </h2>
                <p className="text-sm text-amber-700 dark:text-amber-300">
                  {t("donateContent.canceledDesc")}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Hero */}
        <div className="text-center space-y-6">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-rose-600 shadow-xl shadow-pink-500/20">
            <Heart
              className="h-10 w-10 text-white fill-white"
              aria-hidden="true"
            />
          </div>
          <h1 className="font-serif text-3xl font-medium tracking-tight sm:text-5xl">
            {t("donateContent.title")}
          </h1>
          <p className="mx-auto max-w-2xl text-base text-muted-foreground sm:text-lg">
            {t("donateContent.subtitle")}
          </p>

          {/* Quick Stats */}
          <div className="flex flex-wrap justify-center gap-3 pt-4 sm:gap-4">
            <div className="glass-pill flex items-center gap-2 rounded-full px-4 py-2 text-sm">
              <Leaf className="size-4 text-primary" aria-hidden="true" />
              <span>
                <strong>{t("donateContent.herbsStat")}</strong>
              </span>
            </div>
            <div className="glass-pill flex items-center gap-2 rounded-full px-4 py-2 text-sm">
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              <span>{t("donateContent.freeAI")}</span>
            </div>
            <div className="glass-pill flex items-center gap-2 rounded-full px-4 py-2 text-sm">
              <Heart
                className="size-4 text-pink-500 fill-pink-500"
                aria-hidden="true"
              />
              <span>{t("donateContent.freeForever")}</span>
            </div>
          </div>
        </div>

        {/* Donation Buttons */}
        <div className="space-y-4">
          <div className="text-center">
            <h2 className="font-serif text-2xl font-medium">
              {t("donateContent.chooseImpact")}
            </h2>
            <p className="text-muted-foreground mt-1">
              {t("donateContent.everyDonation")}
            </p>
          </div>
          <DonationButtons />
          <p className="glass-callout mx-auto max-w-2xl rounded-xl px-4 py-3 text-center text-xs leading-relaxed text-muted-foreground">
            {t("donateContent.taxNote")}
          </p>
        </div>

        {/* Monthly Costs Breakdown */}
        <Card className="herbarium-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-serif text-xl font-medium">
              <Database className="size-5 text-primary" aria-hidden="true" />
              {t("donateContent.whereMoneyGoes")}
            </CardTitle>
            <CardDescription>
              {t("donateContent.fullTransparency")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {costs.map((cost) => {
                const Icon = cost.icon;
                return (
                  <div
                    key={cost.key}
                    className="flex items-start gap-3 rounded-xl border border-border/60 bg-background/50 p-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <Icon
                        className="h-5 w-5 text-primary"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-foreground">
                          {cost.label}
                        </p>
                        <span className="text-sm font-semibold text-primary">
                          {cost.monthly}/mo
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {cost.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-lg bg-muted px-4 py-3 text-sm">
              <span className="font-medium">
                {t("donateContent.estimatedCosts")}
              </span>
              <span className="font-bold text-lg text-primary">
                {t("donateContent.monthlyCost")}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* How We Operate */}
        <Card className="herbarium-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-serif text-xl font-medium">
              <Heart
                className="size-5 text-pink-500 fill-pink-500"
                aria-hidden="true"
              />
              {t("donateContent.promiseTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <div className="flex items-start gap-3">
              <CheckCircle
                className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p>
                <strong className="text-foreground">
                  {t("donateContent.noAds")}
                </strong>{" "}
                {t("donateContent.noAdsDesc")}
              </p>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle
                className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p>
                <strong className="text-foreground">
                  {t("donateContent.noPremium")}
                </strong>{" "}
                {t("donateContent.noPremiumDesc")}
              </p>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle
                className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p>
                <strong className="text-foreground">
                  {t("donateContent.noDataSelling")}
                </strong>{" "}
                {t("donateContent.noDataSellingDesc")}
              </p>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle
                className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p>
                <strong className="text-foreground">
                  {t("donateContent.openCosts")}
                </strong>{" "}
                {t("donateContent.openCostsDesc")}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Bottom CTA */}
        <div className="text-center space-y-4 pb-8">
          <p className="text-sm text-muted-foreground">
            {t("donateContent.questions")}{" "}
            <Link href="/about" className="underline hover:text-foreground">
              {t("donateContent.learnMore")}
            </Link>
          </p>
        </div>
      </div>
    </MarketingMessagesProvider>
  );
}
