import { buildPageMetadata } from "@/lib/i18n/metadata";
import { ChatInterface } from "@/components/pharmacist/chat-interface";
import { getHerbBySlug } from "@/lib/actions/herbs";
import { createClient } from "@/lib/supabase/server";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import { getTranslations } from "next-intl/server";
import { getLocale } from "@/lib/i18n/page-locale";
import { ToolsMessagesProvider } from "@/components/i18n/tools-messages-provider";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { WebPageSchema } from "@/components/seo/webpage-schema";
import { BreadcrumbListSchema } from "@/components/seo/breadcrumb-list-schema";
import { WebApplicationSchema } from "@/components/seo/web-app-schema";
import { BotanicalAiEmblem } from "@/components/graphics/apothecary-empty-illustration";
import { ContinueExploring } from "@/components/shared/continue-exploring";
import { NewsletterSignup } from "@/components/marketing/newsletter-signup";
import { addLocalePrefix } from "@/lib/i18n/routing";
import { siteUrl } from "@/lib/seo/site-url";
import { getCachedPublishedHerbCount } from "@/lib/data/herb-count";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<{ herb?: string; medications?: string; q?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const hasQueryParams = Boolean(params.q || params.herb || params.medications);
  return buildPageMetadata({
    titleKey: "virtualHerbalist",
    descKey: "virtualHerbalistDesc",
    path: "/herbalist",
    noindex: hasQueryParams,
  });
}

export default async function PharmacistPage({
  searchParams,
}: {
  searchParams: Promise<{ herb?: string; medications?: string; q?: string }>;
}) {
  const params = await searchParams;
  const locale = await getLocale();
  const t = await getTranslations({ locale });
  let herbContext: string | null = null;
  let autoQuery: string | null = null;
  let initialHerbLabel: string | null = null;
  let initialHerbDangerous = false;
  let initialMedications: string[] = [];

  if (params.medications) {
    const seen = new Set<string>();
    for (const raw of params.medications.split(",")) {
      const clean = raw.trim();
      const key = clean.toLowerCase();
      if (!clean || seen.has(key)) continue;
      seen.add(key);
      initialMedications.push(clean);
      if (initialMedications.length >= 20) break;
    }
  }

  // NOTE: searchParams values arrive pre-decoded from Next.js — do NOT call
  // decodeURIComponent here. A lone "%" (e.g. ?q=100%) makes
  // decodeURIComponent throw URIError and 500s the whole page.
  // Direct query from homepage interaction checker
  if (params.q) {
    autoQuery = params.q;
  } else if (initialMedications.length > 0) {
    const meds = initialMedications.join(", ");
    autoQuery = t("herbalistPage.medsAutoQuery", { meds });
  } else if (params.herb) {
    const result = await getHerbBySlug(params.herb, {
      locale,
      skipCookies: true,
    });
    if (result.success && result.data) {
      const h = result.data;
      initialHerbLabel = h.name;
      if (isDangerousHerb(params.herb)) {
        initialHerbDangerous = true;
        herbContext = `${h.name} (${h.scientific_name}): TOXIC QUARANTINE BOTANICAL — strictly unsafe for human use.`;
        autoQuery =
          locale === "fr"
            ? `Pourquoi ${h.name} (${h.scientific_name}) est-elle placée en quarantaine toxicologique permanente et impropre à l'usage humain ?`
            : `Why is ${h.name} (${h.scientific_name}) under permanent toxicology quarantine and unsafe for human use?`;
      } else {
        herbContext = `${h.name} (${h.scientific_name}): ${h.description || ""}`;
        autoQuery = t("herbalistPage.herbAutoQuery", {
          name: h.name,
          scientific: h.scientific_name,
        });
      }
    }
  }

  const supabase = await createClient().catch(() => null);
  const authResult = supabase
    ? await supabase.auth.getUser().catch(() => null)
    : null;
  const isAuthenticated = Boolean(authResult?.data?.user);

  const [tMeta, publishedHerbCount] = await Promise.all([
    getTranslations({ locale, namespace: "meta" }),
    getCachedPublishedHerbCount(),
  ]);
  const fr = locale === "fr";
  const formattedHerbCount = (publishedHerbCount ?? 3118).toLocaleString(
    fr ? "fr-CA" : "en-US"
  );
  const pageUrl = `${siteUrl()}${addLocalePrefix("/herbalist", locale)}`;

  return (
    <ToolsMessagesProvider locale={locale}>
      <WebPageSchema
        title={tMeta("virtualHerbalist")}
        description={tMeta("virtualHerbalistDesc")}
        url={pageUrl}
        inLanguage={fr ? "fr" : "en"}
      />
      <WebApplicationSchema
        name={t("herbalistPage.title")}
        description={tMeta("virtualHerbalistDesc")}
        url={pageUrl}
        locale={fr ? "fr" : "en"}
        featureList={
          fr
            ? [
                `Interrogation préalable de la base HerbAlly sur ${formattedHerbCount} plantes`,
                "Blocage strict des urgences médicales et posologies pédiatriques",
                "Réponses sourcées avec liens vers les monographies complètes",
              ]
            : [
                `Grounded first in HerbAlly's ${formattedHerbCount}-monograph reference database`,
                "Strict guardrails against emergency triage and pediatric dosing",
                "Source-linked replies pointing back to primary herb sheets",
              ]
        }
      />
      <BreadcrumbListSchema
        items={[
          {
            name: t("common.breadcrumbHome"),
            url: addLocalePrefix("/", locale),
          },
          {
            name: t("herbalistPage.title"),
            url: addLocalePrefix("/herbalist", locale),
          },
        ]}
      />
      <div>
        <Breadcrumbs
          items={[
            { name: t("common.breadcrumbHome"), href: "/" },
            { name: t("herbalistPage.title") },
          ]}
        />
        <header className="mb-6 space-y-3">
          <div className="flex items-start gap-4">
            <BotanicalAiEmblem />
            <div className="min-w-0 space-y-1.5">
              <p className="eyebrow">
                {locale === "fr"
                  ? "Assistant IA éducatif"
                  : "Educational AI assistant"}
              </p>
              <h1 className="text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
                {t("herbalistPage.title")}
              </h1>
            </div>
          </div>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("herbalistPage.subtitle")}
          </p>
          <p
            role="note"
            className="glass-callout mt-3 rounded-xl px-4 py-3 text-xs leading-relaxed text-muted-foreground"
          >
            {locale === "fr"
              ? "Assistant IA éducatif (non un clinicien) : interroge d'abord la base structurée HerbAlly, refuse les urgences médicales ou posologies pédiatriques et relaie votre question à Ollama Cloud sans identifiant nominatif (n'inscrivez aucun nom ni dossier médical)."
              : "Educational AI assistant (not a licensed clinician): retrieves HerbAlly database records first, blocks medical emergencies and pediatric dosing, and relays prompts to Ollama Cloud without personal identifiers — do not enter names or health-record IDs."}
          </p>
        </header>

        <ChatInterface
          herbContext={herbContext}
          autoQuery={autoQuery}
          initialHerbLabel={initialHerbLabel}
          initialHerbDangerous={initialHerbDangerous}
          initialMedications={initialMedications}
          isAuthenticated={isAuthenticated}
          locale={locale}
        />
        <div className="mt-8">
          <NewsletterSignup locale={locale === "fr" ? "fr" : "en"} />
        </div>
        <div className="mt-8">
          <ContinueExploring />
        </div>
      </div>
    </ToolsMessagesProvider>
  );
}
