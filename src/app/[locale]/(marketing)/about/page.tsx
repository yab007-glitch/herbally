import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { buildPageMetadata } from "@/lib/i18n/metadata";
import {
  Leaf,
  Search,
  Calculator,
  MessageCircle,
  Heart,
  Shield,
  BookOpen,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { ClinicalAdvisoryBoardCallout } from "@/components/review/clinical-advisory-board-callout";
import { siteUrl } from "@/lib/seo/site-url";
import { buildEditorPersonSchema } from "@/lib/seo/editor-person";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";

export const generateMetadata = () =>
  buildPageMetadata({
    titleKey: "about",
    descKey: "aboutDesc",
    path: "/about",
  });

export default async function AboutPage() {
  const locale = await getLocale();
  const t = await getTranslations({ locale });

  const howItWorks = [
    {
      step: 1,
      icon: Search,
      title: t("aboutContent.howItWorks.step1Title"),
      description: t("aboutContent.howItWorks.step1Desc"),
    },
    {
      step: 2,
      icon: Calculator,
      title: t("aboutContent.howItWorks.step2Title"),
      description: t("aboutContent.howItWorks.step2Desc"),
    },
    {
      step: 3,
      icon: MessageCircle,
      title: t("aboutContent.howItWorks.step3Title"),
      description: t("aboutContent.howItWorks.step3Desc"),
    },
  ];

  const url = locale === "fr" ? `${siteUrl()}/fr/about` : `${siteUrl()}/about`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <WebPageSchema
        type="AboutPage"
        title={t("aboutContent.header")}
        description={t("aboutContent.subtitle")}
        url={url}
        editor={buildEditorPersonSchema(locale === "fr" ? "fr" : "en")}
      />
      <BreadcrumbListSchema
        items={[
          { name: "Home", url: "/" },
          { name: t("aboutContent.header"), url: "/about" },
        ]}
      />
      <Breadcrumbs
        items={[
          { name: t("common.breadcrumbHome"), href: "/" },
          { name: t("aboutContent.header") },
        ]}
      />
      {/* Header */}
      <div className="mb-14 text-center">
        <div className="glass-pill mb-4 inline-flex size-16 items-center justify-center rounded-full text-primary">
          <Leaf className="size-8" aria-hidden="true" />
        </div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          {t("aboutContent.header")}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
          {t("aboutContent.subtitle")}
        </p>
      </div>

      {/* What is HerbAlly */}
      <section className="mb-14">
        <h2 className="mb-4 font-serif text-2xl font-medium text-foreground">
          {t("aboutContent.whatIsTitle")}
        </h2>
        <div className="space-y-4 text-muted-foreground">
          <p>{t("aboutContent.whatIsText1")}</p>
          <p>{t("aboutContent.whatIsText2")}</p>
        </div>
      </section>

      {/* Our Mission */}
      <section className="mb-14">
        <h2 className="mb-4 font-serif text-2xl font-medium text-foreground">
          {t("aboutContent.mission.title")}
        </h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <Card className="herbarium-card">
            <CardContent className="pt-2 text-center">
              <div className="mb-3 inline-flex size-10 items-center justify-center rounded-lg bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                <BookOpen className="size-5" aria-hidden="true" />
              </div>
              <h3 className="font-semibold text-foreground">
                {t("aboutContent.mission.educate")}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("aboutContent.mission.educateDesc")}
              </p>
            </CardContent>
          </Card>
          <Card className="herbarium-card">
            <CardContent className="pt-2 text-center">
              <div className="mb-3 inline-flex size-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                <Shield className="size-5" aria-hidden="true" />
              </div>
              <h3 className="font-semibold text-foreground">
                {t("aboutContent.mission.protect")}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("aboutContent.mission.protectDesc")}
              </p>
            </CardContent>
          </Card>
          <Card className="herbarium-card">
            <CardContent className="pt-2 text-center">
              <div className="mb-3 inline-flex size-10 items-center justify-center rounded-lg bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">
                <Heart className="size-5" aria-hidden="true" />
              </div>
              <h3 className="font-semibold text-foreground">
                {t("aboutContent.mission.empower")}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("aboutContent.mission.empowerDesc")}
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* How It Works */}
      <section className="mb-14">
        <h2 className="mb-8 text-center font-serif text-2xl font-medium text-foreground">
          {t("aboutContent.howItWorks.title")}
        </h2>
        <div className="space-y-6">
          {howItWorks.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="herbarium-card flex gap-5 p-5">
                <div className="flex shrink-0 flex-col items-center">
                  <div className="flex size-11 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-foreground">
                    {item.step}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <Icon className="size-5 text-primary" aria-hidden="true" />
                    <h3 className="text-lg font-semibold text-foreground">
                      {item.title}
                    </h3>
                  </div>
                  <p className="mt-2 text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Free & Donation-Supported */}
      <section className="mb-14">
        <h2 className="mb-4 font-serif text-2xl font-medium text-foreground">
          {t("aboutContent.freeTitle")}
        </h2>
        <div className="space-y-4 text-muted-foreground">
          <p>{t("aboutContent.freeText1")}</p>
          <p>{t("aboutContent.freeText2")}</p>
          <p>
            {t("aboutContent.freeText3").split("making a donation").length >
              1 || locale === "en" ? (
              <>
                {locale === "en" ? (
                  <>
                    If HerbAlly has been helpful to you, please consider{" "}
                    <Link
                      href="/donate"
                      className="font-medium text-primary underline hover:no-underline"
                    >
                      making a donation
                    </Link>{" "}
                    to help us keep this resource available for everyone.
                  </>
                ) : (
                  <>
                    {t("aboutContent.freeText3")}{" "}
                    <Link
                      href="/donate"
                      className="font-medium text-primary underline hover:no-underline"
                    >
                      {t("aboutContent.freeLink")}
                    </Link>
                  </>
                )}
              </>
            ) : (
              <>
                {
                  t("aboutContent.freeText3").split(
                    t("aboutContent.freeLink")
                  )[0]
                }
                <Link
                  href="/donate"
                  className="font-medium text-primary underline hover:no-underline"
                >
                  {t("aboutContent.freeLink")}
                </Link>
                {
                  t("aboutContent.freeText3").split(
                    t("aboutContent.freeLink")
                  )[1]
                }
              </>
            )}
          </p>
        </div>
      </section>

      {/* What HerbAlly Is — and Is Not */}
      <section className="glass-callout mb-10 rounded-2xl p-6">
        <h2 className="mb-3 font-serif text-xl font-medium text-foreground">
          {locale === "fr"
            ? "Ce qu'est HerbAlly — et ce qu'il n'est pas"
            : "What HerbAlly Is — and Is Not"}
        </h2>
        <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="font-semibold text-foreground">
              {locale === "fr" ? "Ce qu'est HerbAlly :" : "What HerbAlly IS:"}
            </p>
            <ul className="mt-2 list-inside list-disc space-y-1 text-muted-foreground">
              <li>
                {locale === "fr"
                  ? "Une référence éducative bilingue fondée sur des sources primaires (Santé Canada, EMA, NIH, PubMed)."
                  : "A bilingual educational herbal & interaction reference anchored to primary regulatory and literature sources."}
              </li>
              <li>
                {locale === "fr"
                  ? "Un outil de préparation aux discussions avec votre pharmacien, médecin ou équipe chirurgicale."
                  : "A structured conversation-prep aid to bring better questions to your pharmacist, physician, or surgical team."}
              </li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-foreground">
              {locale === "fr"
                ? "Ce qu'HerbAlly n'est PAS :"
                : "What HerbAlly IS NOT:"}
            </p>
            <ul className="mt-2 list-inside list-disc space-y-1 text-muted-foreground">
              <li>
                {locale === "fr"
                  ? "Pas un avis médical personnalisé, pas un diagnostic ni un service de triage d'urgence."
                  : "Not individualized medical advice, clinical diagnosis, prescribing guidance, or emergency triage."}
              </li>
              <li>
                {locale === "fr"
                  ? "Pas une validation clinique définitive tant qu'un clinicien agréé n'a pas signé la fiche ; la compilation éditoriale est assurée par un technologiste médical (T.M.), non par un médecin ou un pharmacien."
                  : "Not licensed clinical clearance where a monograph or legacy interaction awaits clinician sign-off; editorial compilation is by a Medical Laboratory Technologist (MLT), distinct from licensed physician or pharmacist care."}
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Team / Reviewer of Record Section */}
      <section className="herbarium-card p-6">
        <h2 className="mb-3 font-serif text-2xl font-medium text-foreground">
          {t("aboutContent.team.title")}
        </h2>
        <p className="leading-relaxed text-muted-foreground">
          {t("aboutContent.team.text")}
        </p>
        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          <Link
            href="/editorial-policy"
            className="font-medium text-primary hover:underline"
          >
            {locale === "fr" ? "Politique éditoriale" : "Editorial policy"} →
          </Link>
          <Link
            href="/methodology"
            className="font-medium text-primary hover:underline"
          >
            {t("footer.methodology")} →
          </Link>
          <Link
            href="/guides"
            className="font-medium text-primary hover:underline"
          >
            {t("footer.guides")} →
          </Link>
        </div>
      </section>

      <div className="mt-10">
        <ClinicalAdvisoryBoardCallout locale={locale === "fr" ? "fr" : "en"} />
      </div>

      {/* Contact Section */}
      <section className="herbarium-card mt-12 p-6">
        <h2 className="mb-4 font-serif text-2xl font-medium text-foreground">
          {t("contact.title")}
        </h2>
        <p className="text-muted-foreground">{t("contact.intro")}</p>
        <p className="mt-4 text-muted-foreground">
          <a
            href="mailto:info@herbally.app"
            className="font-medium text-primary underline hover:no-underline"
          >
            info@herbally.app
          </a>{" "}
          ·{" "}
          <a
            href="mailto:privacy@herbally.app"
            className="font-medium text-primary underline hover:no-underline"
          >
            privacy@herbally.app
          </a>
        </p>
        <p className="mt-2">
          <Link
            href="/contact"
            className="font-medium text-primary underline hover:no-underline"
          >
            {t("contact.title")}
          </Link>
        </p>
      </section>
    </div>
  );
}
