import { buildPageMetadata } from "@/lib/i18n/metadata";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { siteUrl } from "@/lib/seo/site-url";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";

export const generateMetadata = () =>
  buildPageMetadata({
    titleKey: "termsOfService",
    descKey: "termsDesc",
    path: "/terms",
  });

export default async function TermsPage() {
  const locale = await getLocale();
  const t = await getTranslations({ locale });
  const prefix = locale === "fr" ? "/fr" : "";
  const url = `${siteUrl()}${prefix}/terms`;

  const tocItems = [
    { id: "acceptance", label: t("terms.acceptance.title") },
    { id: "use-of-service", label: t("terms.useOfService.title") },
    { id: "medical-disclaimer", label: t("terms.medicalDisclaimer.title") },
    { id: "ai-limitations", label: t("terms.aiLimitations.title") },
    { id: "terms-contact", label: t("terms.contact.title") },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <WebPageSchema
        title={t("terms.title")}
        description={t("meta.termsDesc")}
        url={url}
      />
      <BreadcrumbListSchema
        items={[
          { name: "Home", url: "/" },
          { name: t("terms.title"), url: "/terms" },
        ]}
      />
      <Breadcrumbs
        items={[
          { name: t("common.breadcrumbHome"), href: "/" },
          { name: t("terms.title") },
        ]}
      />
      <h1 className="mb-2 font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
        {t("terms.title")}
      </h1>
      <p className="mb-6 text-sm text-muted-foreground">
        {t("terms.lastUpdated")}
      </p>

      <nav
        aria-label={locale === "fr" ? "Navigation rapide" : "On this page"}
        className="herbarium-card no-print mb-8 p-4"
      >
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {locale === "fr" ? "Sections" : "Jump to"}
        </p>
        <div className="flex flex-wrap gap-2">
          {tocItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="glass-pill inline-flex min-h-9 items-center rounded-full px-3 py-1 text-xs font-medium text-foreground hover:text-primary"
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>

      <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">
        <section id="acceptance" className="scroll-mt-24">
          <h2 className="mb-3 font-serif text-lg font-medium text-foreground">
            {t("terms.acceptance.title")}
          </h2>
          <p>{t("terms.acceptance.text")}</p>
        </section>

        <section id="use-of-service" className="scroll-mt-24">
          <h2 className="mb-3 font-serif text-lg font-medium text-foreground">
            {t("terms.useOfService.title")}
          </h2>
          <p>{t("terms.useOfService.text")}</p>
          <ul className="mt-2 list-inside list-disc space-y-1">
            <li>{t("terms.useOfService.items.0")}</li>
            <li>{t("terms.useOfService.items.1")}</li>
            <li>{t("terms.useOfService.items.2")}</li>
            <li>{t("terms.useOfService.items.3")}</li>
          </ul>
        </section>

        <section id="medical-disclaimer" className="scroll-mt-24">
          <h2 className="mb-3 font-serif text-lg font-medium text-foreground">
            {t("terms.medicalDisclaimer.title")}
          </h2>
          <p>{t("terms.medicalDisclaimer.text")}</p>
        </section>

        <section id="ai-limitations" className="scroll-mt-24">
          <h2 className="mb-3 font-serif text-lg font-medium text-foreground">
            {t("terms.aiLimitations.title")}
          </h2>
          <p>{t("terms.aiLimitations.text")}</p>
          <ul className="mt-2 list-inside list-disc space-y-1">
            <li>{t("terms.aiLimitations.items.0")}</li>
            <li>{t("terms.aiLimitations.items.1")}</li>
            <li>{t("terms.aiLimitations.items.2")}</li>
            <li>{t("terms.aiLimitations.items.3")}</li>
            <li>{t("terms.aiLimitations.items.4")}</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">
            {t("terms.intellectualProperty.title")}
          </h2>
          <p>{t("terms.intellectualProperty.text")}</p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">
            {t("terms.limitation.title")}
          </h2>
          <p>{t("terms.limitation.text")}</p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">
            {t("terms.userContent.title")}
          </h2>
          <p>{t("terms.userContent.text")}</p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">
            {t("terms.serviceAvailability.title")}
          </h2>
          <p>{t("terms.serviceAvailability.text")}</p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">
            {t("terms.changes.title")}
          </h2>
          <p>{t("terms.changes.text")}</p>
        </section>

        <section id="terms-contact" className="scroll-mt-24">
          <h2 className="mb-3 font-serif text-lg font-medium text-foreground">
            {t("terms.contact.title")}
          </h2>
          <p>{t("terms.contact.text")}</p>
          <p className="mt-4 flex flex-wrap gap-4 text-xs">
            <Link
              href="/editorial-policy"
              className="text-primary hover:underline"
            >
              {t("footer.editorialPolicy")}
            </Link>
            <Link href="/disclaimer" className="text-primary hover:underline">
              {t("footer.disclaimer")}
            </Link>
            <Link href="/privacy" className="text-primary hover:underline">
              {t("footer.privacy")}
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
