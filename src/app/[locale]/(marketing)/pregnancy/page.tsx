import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { getLocale } from "@/lib/i18n/page-locale";
import { getAnonClient } from "@/lib/supabase/anonymous";
import { siteUrl } from "@/lib/seo/site-url";
import { fitTitle } from "@/lib/seo/fit-title";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { FaqSectionWithSchema } from "@/components/seo/faq-accordion";
import { PregnancyCheckerClient } from "@/components/herbs/pregnancy-checker-client";
import { BotanicalSpecimenStage } from "@/components/graphics/botanical-specimen-stage";
import {
  classifyBotanicalPregnancyStatus,
  type PregnancyCheckerItem,
} from "@/lib/herbs/pregnancy-filter";
import { withTimeout } from "@/lib/utils/with-timeout";
import { Baby } from "lucide-react";

export const revalidate = 86400;

interface PregnancyHerbRow {
  slug: string;
  name: string;
  name_fr: string | null;
  scientific_name: string | null;
  pregnancy_safe: boolean | null;
  nursing_safe: boolean | null;
  pregnancy_safe_oral: boolean | null;
  pregnancy_safe_topical: boolean | null;
  nursing_safe_oral: boolean | null;
  nursing_safe_topical: boolean | null;
  provenance: unknown;
}

async function fetchPregnancyHerbsUncached(
  fr: boolean
): Promise<PregnancyCheckerItem[]> {
  const supabase = getAnonClient();
  if (!supabase) return [];

  const rows: PregnancyHerbRow[] = [];
  const batchSize = 500;
  for (let page = 0; page < 10; page++) {
    const from = page * batchSize;
    try {
      const { data, error } = await withTimeout(
        supabase
          .from("herbs_public" as never)
          .select(
            "slug,name,name_fr,scientific_name,pregnancy_safe,nursing_safe,pregnancy_safe_oral,pregnancy_safe_topical,nursing_safe_oral,nursing_safe_topical,provenance"
          )
          .eq("is_published", true)
          .order("name", { ascending: true })
          .range(from, from + batchSize - 1),
        "pregnancy_checker_herbs",
        10_000
      );
      if (error || !data || data.length === 0) break;
      rows.push(...(data as unknown as PregnancyHerbRow[]));
      if (data.length < batchSize) break;
    } catch {
      break;
    }
  }

  return rows.map((row) =>
    classifyBotanicalPregnancyStatus({
      ...row,
      name:
        fr && typeof row.name_fr === "string" && row.name_fr.trim()
          ? row.name_fr.trim()
          : row.name,
    })
  );
}

const getCachedPregnancyHerbs = unstable_cache(
  async (fr: boolean) => fetchPregnancyHerbsUncached(fr),
  ["pregnancy-checker-herbs-v1"],
  { revalidate: 86400, tags: ["herbs-directory"] }
);

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  const fr = locale === "fr";
  const baseUrl = siteUrl();
  const canonical = `${baseUrl}${fr ? "/fr" : ""}/pregnancy`;
  const title = fr
    ? "Vérificateur plantes, grossesse et allaitement"
    : "Pregnancy & Breastfeeding Herb Safety Checker";
  const description = fr
    ? "Filtrez plus de 3 100 plantes selon les mentions de grossesse, d'allaitement et de quarantaine toxicologique (Santé Canada, EMA, LactMed)."
    : "Screen 3,100+ botanicals across documented pregnancy cautions, lactation notes, and toxic quarantines (Health Canada, EMA HMPC, NIH LactMed).";

  return {
    title: fitTitle([title]),
    description,
    alternates: {
      canonical,
      languages: {
        en: `${baseUrl}/pregnancy`,
        fr: `${baseUrl}/fr/pregnancy`,
        "x-default": `${baseUrl}/pregnancy`,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      siteName: "HerbAlly",
      locale: fr ? "fr_CA" : "en_US",
      alternateLocale: fr ? ["en_US"] : ["fr_CA"],
      images: [
        {
          url: `${baseUrl}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${baseUrl}/twitter-image`],
    },
  };
}

export default async function PregnancyCheckerPage() {
  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  const fr = locale === "fr";
  const prefix = fr ? "/fr" : "";
  const url = `${siteUrl()}${prefix}/pregnancy`;

  const items = await getCachedPregnancyHerbs(fr).catch(() => []);

  const title = fr
    ? "Vérificateur plantes, grossesse et allaitement"
    : "Pregnancy & Breastfeeding Herb Safety Checker";
  const description = fr
    ? "Repérez les plantes à éviter, les fiches en quarantaine toxique et les manques de données cliniques pendant la grossesse et l'allaitement."
    : "Screen documented avoidance cautions, toxic botanical quarantines, and insufficient human data across pregnancy and lactation.";

  const pregnancyFaqs = fr
    ? [
        {
          question:
            "Pourquoi « Données insuffisantes » ne signifie-t-il pas « sans danger » pendant la grossesse ?",
          answer:
            "La majorité des plantes n'ont jamais fait l'objet d'essais cliniques contrôlés chez la femme enceinte ou allaitante. Par prudence clinique, HerbAlly distingue strictement les plantes sans données suffisantes des fiches sourcées et vérifiées.",
        },
        {
          question:
            "Les tisanes alimentaires et les extraits NPN ont-ils le même risque ?",
          answer:
            "Non. Les gélules, teintures ou huiles essentielles concentrées fournissent des doses nettement supérieures aux usages culinaires occasionnels. Signalez tout produit avec numéro NPN à votre pharmacien, sage-femme ou obstétricien.",
        },
        {
          question:
            "Que faire en cas d'ingestion accidentelle d'une plante toxique pendant la grossesse ou l'allaitement ?",
          answer:
            "Ne tentez pas d'automédication. Au Québec, appelez immédiatement le Centre antipoison du Québec (CAPQ) au 1-800-463-5060 ou Info-Santé 811 (Canada : 1-844-764-7669 · États-Unis : 1-800-222-1222 · Urgence 911).",
        },
      ]
    : [
        {
          question:
            'Why does "Insufficient data" NOT mean a herb is safe during pregnancy?',
          answer:
            "Most botanicals have never been studied in controlled trials during human pregnancy or lactation. HerbAlly strictly separates unverified or unstudied botanicals from documented avoidance cautions so missing data is never mistaken for safety.",
        },
        {
          question:
            "Is there a difference between culinary tea use and concentrated NPN extracts?",
          answer:
            "Yes. Concentrated capsules, tinctures, and essential oils deliver substantially higher bioactive doses than occasional food seasoning, and oral vs. topical safety can differ. Review every licensed product label with your OB/GYN, midwife, or pharmacist.",
        },
        {
          question:
            "Where should I call for a suspected botanical poisoning or acute exposure?",
          answer:
            "Contact Poison Control immediately: Canada 1-844-764-7669 · Quebec CAPQ 1-800-463-5060 · US 1-800-222-1222 · Emergency 911.",
        },
      ];

  return (
    <div className="space-y-8">
      <WebPageSchema
        type="WebPage"
        title={title}
        description={description}
        url={url}
        inLanguage={fr ? "fr" : "en"}
      />
      <BreadcrumbListSchema
        items={[
          {
            name: fr ? "Accueil" : "Home",
            url: `${siteUrl()}${prefix || "/"}`,
          },
          { name: title, url },
        ]}
      />

      <Breadcrumbs
        items={[
          { name: fr ? "Accueil" : "Home", href: "/" },
          {
            name: fr ? "Grossesse et allaitement" : "Pregnancy & Breastfeeding",
          },
        ]}
      />

      <header className="space-y-2">
        <p className="eyebrow inline-flex items-center gap-1.5">
          <Baby className="size-3.5 text-primary" aria-hidden="true" />
          <span>
            {fr
              ? "Santé Canada · EMA HMPC · NIH LactMed"
              : "Health Canada · EMA HMPC · NIH LactMed"}
          </span>
        </p>
        <h1 className="text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {description}
        </p>
        <p className="text-xs text-muted-foreground">
          {fr ? "Voir aussi : " : "See also: "}
          <Link
            href="/herbs?pregnancy=avoid"
            className="underline hover:text-foreground"
          >
            {fr
              ? "Plantes avec mise en garde"
              : "Directory filtered to pregnancy cautions"}
          </Link>
        </p>
      </header>

      <BotanicalSpecimenStage
        src="/media/hero-pregnancy-botanicals.webp"
        alt={
          fr
            ? "Nature morte botanique en lumière naturelle montrant des fleurs de Matricaria chamomilla, du rhizome frais de Zingiber officinale et des feuilles de framboisier Rubus idaeus sur lin"
            : "Warm sunlit botanical still life of whole Matricaria chamomilla blossoms, fresh Zingiber officinale rhizome, and serrated Rubus idaeus raspberry leaves on natural linen"
        }
        caption="Fig. V — Matricaria chamomilla, Zingiber officinale & Rubus idaeus · Herbarium"
        variant="herbarium"
        width={1080}
        height={468}
        sizes="(max-width: 768px) 100vw, 1024px"
        aspectClassName="aspect-[21/9] sm:aspect-[24/7]"
        className="mb-8"
      />

      <PregnancyCheckerClient locale={locale} items={items} />

      <FaqSectionWithSchema
        headingId="pregnancy-checker-faq"
        locale={locale}
        items={pregnancyFaqs}
      />
    </div>
  );
}
