import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
} from "lucide-react";
import { getLocale } from "@/lib/i18n/page-locale";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { siteUrl } from "@/lib/seo/site-url";
import { fitTitle } from "@/lib/seo/fit-title";
import { truncateDescription } from "@/lib/seo/truncate-description";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { PrintSafetyFooter } from "@/components/shared/print-safety-footer";
import { GuideArticleSchema } from "@/components/seo/guide-article-schema";
import {
  GuideActionBar,
  GuideTocSidebar,
} from "@/components/guides/guide-reading-tools";
import {
  listGuides,
  getGuide,
  selectSiblingGuides,
  type GuideCopy,
} from "@/lib/guides/guides";
import { getReviewer } from "@/lib/data/reviewers";
import { NewsletterSignup } from "@/components/marketing/newsletter-signup";
import { FaqSectionWithSchema } from "@/components/seo/faq-accordion";
import { buildGuideFaqs } from "@/lib/guides/guide-faqs";
import { buttonVariants } from "@/components/ui/button-variants";

/**
 * A guide detail page.
 *
 * Drafts are `noindex` and carry a visible banner. Publishing is a human
 * action: flip `status` in `src/lib/guides/guides.ts` after a real review —
 * the robots tag, the banner and the sitemap entry all follow from that one
 * field, so the three cannot drift apart.
 */

function estimateReadMinutes(copy: GuideCopy): number {
  const words = [
    copy.intro,
    ...copy.sections.flatMap((s) => [s.heading, ...s.paragraphs]),
  ]
    .join(" ")
    .trim()
    .split(/\s+/).length;
  return Math.max(2, Math.round(words / 210));
}

function sourceHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

const UI = {
  en: {
    home: "Home",
    guidesCrumb: "Guides",
    eyebrow: "Evidence & safety guide",
    back: "All guides",
    sources: "Primary Sources & Monographs",
    sourcesCount: (n: number) => `${n} cited references`,
    related: "Where to go next",
    moreGuides: "More safety guides",
    readGuide: "Read guide",
    minRead: "min read",
    draft: "Draft — not yet reviewed",
    draftBody:
      "This guide has not been reviewed by a human yet, so it is excluded from search. It is written from the same sourced data as the herb pages, and it makes no recommendation about what to take.",
    compiledNotice:
      "Source-compiled educational guide — references verified against Health Canada, NIH NCCIH, LiverTox & EMA monographs.",
    reviewedByPrefix: "Editorial review:",
    reviewedOn: "Validated",
    policyLink: "Editorial policy",
    disclaimer:
      "Educational material, not medical advice. HerbAlly is not affiliated with the FDA or Health Canada. Confirm with your doctor or pharmacist before changing anything you take.",
    updated: "Last edited",
  },
  fr: {
    home: "Accueil",
    guidesCrumb: "Guides",
    eyebrow: "Guide preuves & sécurité",
    back: "Tous les guides",
    sources: "Sources primaires et monographies",
    sourcesCount: (n: number) => `${n} références citées`,
    related: "Où aller ensuite",
    moreGuides: "Autres guides de sécurité",
    readGuide: "Lire le guide",
    minRead: "min de lecture",
    draft: "Brouillon — non révisé",
    draftBody:
      "Ce guide n’a pas encore été révisé par une personne ; il est donc exclu de la recherche. Il est écrit à partir des mêmes données sourcées que les fiches de plantes et ne recommande rien à prendre.",
    compiledNotice:
      "Guide éducatif compilé à partir de sources officielles (Santé Canada, NIH NCCIH, LiverTox, EMA).",
    reviewedByPrefix: "Révision éditoriale :",
    reviewedOn: "Validé le",
    policyLink: "Politique éditoriale",
    disclaimer:
      "Contenu éducatif, pas un avis médical. HerbAlly n’est affilié ni à la FDA ni à Santé Canada. Vérifiez avec votre médecin ou votre pharmacien avant de changer quoi que ce soit.",
    updated: "Dernière modification",
  },
} as const;

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  if (!guide)
    return {
      title: locale === "fr" ? "Guide introuvable" : "Guide not found",
      robots: { index: false },
    };

  const c = guide[locale];
  const base = siteUrl();
  const path = addLocalePrefix(`/guides/${guide.slug}`, locale);
  const fittedDesc = truncateDescription(c.metaDescription, 155);

  return {
    title: fitTitle([c.metaTitle]),
    description: fittedDesc,
    alternates: {
      canonical: `${base}${path}`,
      languages: {
        en: `${base}/guides/${guide.slug}`,
        fr: `${base}/fr/guides/${guide.slug}`,
        "x-default": `${base}/guides/${guide.slug}`,
      },
      types: {
        "application/rss+xml": `${base}${locale === "fr" ? "/rss-fr.xml" : "/rss.xml"}`,
      },
    },
    // Otherwise the share card inherited the homepage og:url.
    openGraph: {
      title: c.metaTitle,
      description: fittedDesc,
      url: `${base}${path}`,
      type: "article",
      siteName: "HerbAlly",
      locale: locale === "fr" ? "fr_CA" : "en_US",
      alternateLocale: locale === "fr" ? ["en_US"] : ["fr_CA"],
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: c.metaTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: c.metaTitle,
      description: fittedDesc,
      images: ["/twitter-image"],
    },
    // A draft must never be indexed: nothing here has been reviewed.
    ...(guide.status === "draft"
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

export function generateStaticParams() {
  return listGuides().flatMap((guide) => [
    { locale: "en", slug: guide.slug },
    { locale: "fr", slug: guide.slug },
  ]);
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();

  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  const ui = UI[locale];
  const c = guide[locale];
  const reviewer = getReviewer(guide.reviewedBy);
  const base = siteUrl();
  const url = `${base}${addLocalePrefix(`/guides/${guide.slug}`, locale)}`;
  const readMins = estimateReadMinutes(c);

  const tocSections = c.sections.map((section, idx) => ({
    id: `section-${idx + 1}`,
    heading: section.heading,
    indexLabel: String(idx + 1).padStart(2, "0"),
  }));

  const relatedHrefs = new Set(guide.related.map((r) => r.href));
  const siblingGuides = selectSiblingGuides(guide.slug, relatedHrefs, 3);
  const guideFaqs =
    guide.status === "draft" ? [] : buildGuideFaqs(guide, locale);

  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <BreadcrumbListSchema
        items={[
          { name: ui.home, url: "/" },
          { name: ui.guidesCrumb, url: "/guides" },
          { name: c.title, url },
        ]}
      />
      <GuideArticleSchema
        headline={c.title}
        description={c.metaDescription}
        url={url}
        locale={locale}
        datePublished={guide.reviewedOn ?? guide.updated}
        dateModified={guide.updated}
        citationUrls={c.sources.map((s) => s.url)}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 [&>nav]:mb-0">
          <Breadcrumbs
            items={[
              { name: ui.home, href: "/" },
              { name: ui.guidesCrumb, href: "/guides" },
              { name: c.title },
            ]}
          />
        </div>
        <GuideActionBar locale={locale} url={url} />
      </div>

      {/* Editorial Hero Panel */}
      <header className="glass-panel-hero mt-4 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="eyebrow inline-flex items-center gap-1.5 text-primary">
            <BookOpen className="size-3.5" aria-hidden="true" />
            {ui.eyebrow}
          </span>
          {guide.status !== "draft" && reviewer && (
            <>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/80 bg-emerald-50/90 px-2.5 py-0.5 text-[11px] font-medium text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                <CheckCircle2 className="size-3" aria-hidden="true" />
                {reviewer.name}
              </span>
              <span className="inline-flex items-center rounded-full border border-amber-300/80 bg-amber-50/90 px-2.5 py-0.5 text-[11px] font-medium text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-200">
                {locale === "fr"
                  ? "Sans validation clinique"
                  : "Not clinician-signed"}
              </span>
            </>
          )}
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Clock className="size-3" aria-hidden="true" />
            {readMins} {ui.minRead}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {ui.updated}: {guide.updated}
          </span>
        </div>

        <h1 className="mt-3 font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          {c.title}
        </h1>

        <p className="mt-4 max-w-3xl text-base leading-relaxed text-foreground/85 sm:text-lg">
          {c.intro}
        </p>

        {guide.status === "draft" ? (
          <div className="mt-5 rounded-xl border border-amber-300/70 bg-amber-50/60 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
            <p className="font-semibold">{ui.draft}</p>
            <p className="mt-1">{ui.draftBody}</p>
          </div>
        ) : reviewer ? (
          <div className="glass-callout mt-5 rounded-xl p-3.5 text-xs leading-relaxed text-muted-foreground">
            <p>
              <span className="font-semibold text-foreground">
                {ui.reviewedByPrefix}{" "}
              </span>
              <Link
                href="/editorial-policy"
                className="font-medium text-primary hover:underline"
              >
                {reviewer.name}
              </Link>{" "}
              —{" "}
              {locale === "fr"
                ? (reviewer.credentialsFr ?? reviewer.credentials)
                : reviewer.credentials}{" "}
              (
              {locale === "fr"
                ? (reviewer.affiliationFr ?? reviewer.affiliation)
                : reviewer.affiliation}
              )
              {guide.reviewedOn
                ? ` · ${ui.reviewedOn} ${guide.reviewedOn}`
                : ""}
            </p>
            <p className="mt-1">
              {ui.compiledNotice}{" "}
              <Link
                href="/editorial-policy"
                className="font-medium underline underline-offset-2 hover:text-foreground"
              >
                {ui.policyLink}
              </Link>
            </p>
          </div>
        ) : (
          <p className="glass-callout mt-5 rounded-xl p-3.5 text-xs leading-relaxed text-muted-foreground">
            {ui.compiledNotice}
          </p>
        )}
      </header>

      {/* Two-Column Reading Room */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-start">
        <div className="min-w-0 space-y-6">
          <GuideTocSidebar
            locale={locale}
            sections={tocSections}
            variant="mobile"
          />

          <div className="herbarium-card space-y-8 p-6 sm:p-8">
            {c.sections.map((section, idx) => {
              const id = `section-${idx + 1}`;
              const indexLabel = String(idx + 1).padStart(2, "0");
              return (
                <section key={section.heading} id={id} className="scroll-mt-24">
                  <div className="flex items-baseline gap-3">
                    <span
                      aria-hidden="true"
                      className="shrink-0 font-serif text-lg leading-none text-primary"
                    >
                      {indexLabel}
                    </span>
                    <h2 className="font-serif text-xl font-medium text-foreground sm:text-2xl">
                      {section.heading}
                    </h2>
                  </div>
                  <div className="rule mt-2.5" aria-hidden="true" />
                  <div className="mt-3.5 space-y-3">
                    {section.paragraphs.map((paragraph) => (
                      <p
                        key={paragraph.slice(0, 40)}
                        className="prose-body text-foreground/85"
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Primary Sources Card */}
          <section
            aria-labelledby="guide-sources-heading"
            className="herbarium-card p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="guide-sources-heading"
                className="flex items-center gap-2 font-serif text-lg font-medium text-foreground sm:text-xl"
              >
                <BookOpen className="size-4 text-primary" aria-hidden="true" />
                <span>{ui.sources}</span>
              </h2>
              <span className="glass-pill rounded-full px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                {ui.sourcesCount(c.sources.length)}
              </span>
            </div>
            <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {c.sources.map((source) => {
                const host = sourceHostname(source.url);
                return (
                  <li key={source.url} className="min-w-0">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="glass-card-interactive flex h-full min-h-11 items-start justify-between gap-3 rounded-xl border border-border/75 bg-[var(--glass-bg)] px-3.5 py-2.5 text-sm text-foreground hover:border-primary/45 hover:text-primary"
                    >
                      <span className="min-w-0">
                        <span className="block font-medium leading-snug">
                          {source.label}
                        </span>
                        {host && (
                          <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
                            {host}
                          </span>
                        )}
                      </span>
                      <ExternalLink
                        className="mt-0.5 size-3.5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>

          <PrintSafetyFooter locale={locale} />

          {/* Where to go next */}
          <section
            aria-labelledby="guide-related-heading"
            className="herbarium-card p-6 no-print"
          >
            <h2
              id="guide-related-heading"
              className="font-serif text-lg font-medium text-foreground sm:text-xl"
            >
              {ui.related}
            </h2>
            <ul className="mt-3.5 flex flex-wrap gap-2.5">
              {guide.related.map((link) => (
                <li key={link.href} className="max-w-full">
                  <Link
                    href={link.href}
                    className="glass-pill inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium whitespace-normal leading-snug text-foreground hover:text-primary"
                  >
                    <span>{locale === "fr" ? link.fr : link.en}</span>
                    <ArrowRight
                      className="size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* Sibling Safety Guides */}
          {siblingGuides.length > 0 && (
            <section
              aria-labelledby="more-guides-heading"
              className="pt-2 no-print"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2
                  id="more-guides-heading"
                  className="font-serif text-xl font-medium text-foreground"
                >
                  {ui.moreGuides}
                </h2>
                <Link
                  href="/guides"
                  className="inline-flex min-h-10 items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  <span>{ui.back}</span>
                </Link>
              </div>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {siblingGuides.map((sib) => {
                  const sibCopy = sib[locale];
                  const sibMins = estimateReadMinutes(sibCopy);
                  return (
                    <li key={sib.slug} className="min-w-0">
                      <Link
                        href={`/guides/${sib.slug}`}
                        className="herbarium-card glass-card-interactive group flex h-full flex-col justify-between p-4"
                      >
                        <div>
                          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                            <Clock className="size-3" aria-hidden="true" />
                            {sibMins} {ui.minRead}
                          </span>
                          <h3 className="mt-2 font-serif text-base font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
                            {sibCopy.title}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {sibCopy.metaDescription}
                          </p>
                        </div>
                        <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary">
                          {ui.readGuide}
                          <ArrowRight
                            className="size-3.5 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section
            aria-labelledby="guide-hubs-heading"
            className="no-print space-y-2.5"
          >
            <h2
              id="guide-hubs-heading"
              className="text-sm font-medium text-muted-foreground"
            >
              {locale === "fr"
                ? "Répertoires de médicaments et outils associés"
                : "Medication hubs & screening tools"}
            </h2>
            <div className="flex flex-wrap gap-2">
              {[
                {
                  href: "/medications/levothyroxine-and-thyroid-medications",
                  label:
                    locale === "fr"
                      ? "Lévothyroxine et thyroïde"
                      : "Levothyroxine & Thyroid Hub",
                },
                {
                  href: "/medications/warfarin",
                  label: locale === "fr" ? "Hub Warfarine" : "Warfarin Hub",
                },
                {
                  href: "/medications/ssris-snris-and-maois",
                  label:
                    locale === "fr"
                      ? "Antidépresseurs (ISRS / IRSN)"
                      : "SSRIs, SNRIs & MAOIs Hub",
                },
                {
                  href: "/npn-checker",
                  label:
                    locale === "fr"
                      ? "Décodeur NPN Santé Canada"
                      : "Health Canada NPN Decoder",
                },
                {
                  href: "/surgery-planner",
                  label:
                    locale === "fr" ? "Plan préopératoire" : "Surgery Planner",
                },
                {
                  href: "/pregnancy",
                  label:
                    locale === "fr"
                      ? "Grossesse et plantes"
                      : "Pregnancy Checker",
                },
                {
                  href: "/herbs",
                  label:
                    locale === "fr"
                      ? "Base des plantes (3 103 fiches)"
                      : "Herb Database (3,103 herbs)",
                },
              ]
                .filter(
                  (hub) => !guide.related.some((r) => r.href === hub.href)
                )
                .map((hub) => (
                  <Link
                    key={hub.href}
                    href={hub.href}
                    className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary sm:min-h-8"
                  >
                    {hub.label}
                  </Link>
                ))}
            </div>
          </section>

          {/* Mobile & reader conversion CTA */}
          <section className="herbarium-card flex flex-col justify-between gap-3 border-l-4 border-l-primary p-5 sm:flex-row sm:items-center no-print">
            <div className="space-y-1">
              <h2 className="font-serif text-lg font-medium text-foreground">
                {locale === "fr"
                  ? "Vérifiez vos plantes avec vos médicaments"
                  : "Check your herbs against your prescriptions"}
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {locale === "fr"
                  ? "Testez jusqu'à 10 plantes et 10 médicaments d'un coup, gratuitement et sans compte."
                  : "Screen up to 10 herbs and 10 medications together — free, private, no account required."}
              </p>
            </div>
            <Link
              href="/herb-drug-interactions#stack-checker"
              className={buttonVariants({
                size: "sm",
                className: "min-h-11 shrink-0 rounded-full px-5",
              })}
            >
              {locale === "fr"
                ? "Ouvrir le vérificateur"
                : "Open Stack Checker"}
              <ArrowRight className="ml-1 size-3.5" aria-hidden="true" />
            </Link>
          </section>

          <NewsletterSignup locale={locale} />

          <FaqSectionWithSchema
            items={guideFaqs}
            locale={locale}
            headingId="guide-faq-heading"
          />

          <p className="rounded-2xl border border-border/60 bg-[var(--glass-bg)] px-5 py-4 text-xs leading-relaxed text-muted-foreground">
            {ui.disclaimer}
          </p>
        </div>

        <div className="hidden lg:sticky lg:top-20 lg:block no-print">
          <GuideTocSidebar
            locale={locale}
            sections={tocSections}
            variant="desktop"
          />
        </div>
      </div>
    </article>
  );
}
