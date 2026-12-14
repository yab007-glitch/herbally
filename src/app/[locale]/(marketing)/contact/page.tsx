import { buildPageMetadata } from "@/lib/i18n/metadata";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Mail, Shield, Scale } from "lucide-react";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { CopyTextButton } from "@/components/shared/copy-text-button";
import { siteUrl } from "@/lib/seo/site-url";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";

export const generateMetadata = () =>
  buildPageMetadata({
    titleKey: "contact",
    descKey: "contactDesc",
    path: "/contact",
  });

// No backend form and no email sending: HerbAlly has no contact-form
// endpoint today, so this page displays the addresses already published on
// the Sponsorship, Privacy, and Terms pages, with what each one is for.
export default async function ContactPage() {
  const locale = await getLocale();
  const t = await getTranslations({ locale });

  const entries = [
    {
      icon: Mail,
      title: t("contact.generalTitle"),
      text: t("contact.generalText"),
      email: "info@herbally.app",
      emailParts: ["info", "herbally.app"] as const,
    },
    {
      icon: Shield,
      title: t("contact.privacyTitle"),
      text: t("contact.privacyText"),
      email: "privacy@herbally.app",
      emailParts: ["privacy", "herbally.app"] as const,
    },
    {
      icon: Scale,
      title: t("contact.termsTitle"),
      text: t("contact.termsText"),
      email: "privacy@herbally.app",
      emailParts: ["privacy", "herbally.app"] as const,
    },
  ];

  const url =
    locale === "fr" ? `${siteUrl()}/fr/contact` : `${siteUrl()}/contact`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <WebPageSchema
        title={t("contact.title")}
        description={t("contact.intro")}
        url={url}
      />
      <BreadcrumbListSchema
        items={[
          { name: "Home", url: "/" },
          { name: t("contact.title"), url: "/contact" },
        ]}
      />
      <Breadcrumbs
        items={[
          { name: t("common.breadcrumbHome"), href: "/" },
          { name: t("contact.title") },
        ]}
      />
      <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
        {t("contact.title")}
      </h1>
      <p className="mt-4 text-base text-muted-foreground sm:text-lg">
        {t("contact.intro")}
      </p>

      <div className="glass-callout mt-6 rounded-2xl p-4 text-sm text-muted-foreground sm:p-5">
        <p className="font-semibold text-foreground">
          Yasser Bheekun — MLT (OPTMQ · CSMLS)
        </p>
        <p className="mt-1">
          {locale === "fr"
            ? "Éditeur et réviseur de référence de HerbAlly · Montréal (Québec), Canada"
            : "Publisher & Reviewer of Record, HerbAlly · Montreal, Quebec, Canada"}
        </p>
      </div>

      <div className="mt-8 space-y-5">
        {entries.map(({ icon: Icon, title, text, email, emailParts }) => (
          <section key={title} className="herbarium-card p-6">
            <h2 className="flex items-center gap-2 font-serif text-xl font-medium text-foreground">
              <Icon className="size-5 text-primary" aria-hidden="true" />
              {title}
            </h2>
            <p className="mt-2 text-muted-foreground">{text}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a
                href={`mailto:${email}`}
                className="font-medium text-primary underline hover:no-underline"
              >
                {email}
              </a>
              <CopyTextButton
                emailParts={emailParts}
                label={locale === "fr" ? "Copier l'adresse" : "Copy email"}
                copiedLabel={
                  locale === "fr" ? "Adresse copiée" : "Email copied"
                }
              />
            </div>
          </section>
        ))}
      </div>

      <div className="herbarium-card mt-6 p-6">
        <h2 className="font-serif text-xl font-medium text-foreground">
          {locale === "fr"
            ? "Portail des réviseurs cliniques (SSO LinkedIn)"
            : "Clinical Reviewer Edit Portal (LinkedIn SSO)"}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {locale === "fr"
            ? "Les professionnels de santé qualifiés peuvent valider leur profil via LinkedIn et soumettre des demandes de modification sourcées sur toute fiche."
            : "Credentialed healthcare professionals can validate their identity with LinkedIn SSO and submit citation-backed edit requests for any monograph or interaction pair."}
        </p>
        <p className="mt-3">
          <Link
            href="/clinical-review"
            className="font-medium text-primary underline hover:no-underline"
          >
            {locale === "fr"
              ? "Accéder au portail de révision clinique →"
              : "Open Clinical Reviewer Portal →"}
          </Link>
        </p>
      </div>

      <div className="mt-12">
        <h2 className="mb-4 font-serif text-2xl font-medium text-foreground">
          {t("contact.linksTitle")}
        </h2>
        <ul className="space-y-2 text-muted-foreground">
          <li>
            <Link href="/faq" className="text-primary hover:underline">
              {t("footer.faq")}
            </Link>
          </li>
          <li>
            <Link href="/methodology" className="text-primary hover:underline">
              {t("footer.methodology")}
            </Link>
          </li>
          <li>
            <Link
              href="/editorial-policy"
              className="text-primary hover:underline"
            >
              {t("footer.editorialPolicy")}
            </Link>
          </li>
          <li>
            <Link href="/about" className="text-primary hover:underline">
              {t("nav.about")}
            </Link>
          </li>
          <li>
            <Link href="/privacy" className="text-primary hover:underline">
              {t("footer.privacy")}
            </Link>
          </li>
          <li>
            <Link href="/disclaimer" className="text-primary hover:underline">
              {t("footer.disclaimer")}
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
}
