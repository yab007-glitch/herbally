import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) =>
    key === "orgDesc"
      ? "Free evidence-graded herbal monograph & drug interaction database."
      : key,
}));

import { OrganizationSchema } from "../organization-schema";
import { WebPageSchema } from "../webpage-schema";
import { WebApplicationSchema } from "../web-app-schema";
import { GuideArticleSchema } from "../guide-article-schema";

function parseJsonLd(html: string): Record<string, unknown> {
  const match = html.match(/>([\s\S]*)</);
  return JSON.parse(match![1].replace(/\\u003c/g, "<"));
}

describe("Structured data knowledge graph", () => {
  it("emits connected @graph with Organization, Person, WebSite and PNG logo (never SVG)", async () => {
    const element = await OrganizationSchema({ locale: "en" });
    const html = renderToStaticMarkup(element);
    expect(html).not.toContain("icon.svg");

    const json = parseJsonLd(html);
    const graph = json["@graph"] as Array<Record<string, unknown>>;
    expect(Array.isArray(graph)).toBe(true);

    const org = graph.find((n) => n["@type"] === "Organization");
    const person = graph.find((n) => n["@type"] === "Person");
    const website = graph.find((n) => n["@type"] === "WebSite");

    expect(org).toBeDefined();
    expect(person).toBeDefined();
    expect(website).toBeDefined();

    expect((org?.logo as { url?: string })?.url).toBe(
      "https://herbally.app/icon-512.png"
    );
    expect(org?.publishingPrinciples).toBe(
      "https://herbally.app/editorial-policy"
    );
    expect(org?.correctionsPolicy).toBe("https://herbally.app/clinical-review");
    expect(org?.ethicsPolicy).toBe("https://herbally.app/sponsors");
    expect((website?.publisher as { "@id"?: string })?.["@id"]).toBe(
      "https://herbally.app/#organization"
    );
    expect(website?.inLanguage).toBe("en-CA");
  });

  it("localizes OrganizationSchema URLs, jobTitle, and language for French pages", async () => {
    const element = await OrganizationSchema({ locale: "fr" });
    const html = renderToStaticMarkup(element);
    const json = parseJsonLd(html);
    const graph = json["@graph"] as Array<Record<string, unknown>>;
    const org = graph.find((n) => n["@type"] === "Organization");
    const person = graph.find((n) => n["@type"] === "Person");
    const website = graph.find((n) => n["@type"] === "WebSite");

    expect(org?.publishingPrinciples).toBe(
      "https://herbally.app/fr/editorial-policy"
    );
    expect(person?.jobTitle).toBe("Technologiste médical");
    expect(website?.inLanguage).toBe("fr-CA");
  });

  it("classifies English slugs starting with 'fr' as 'en' and '/fr/...' paths as 'fr' in WebPageSchema", () => {
    const enFrankincense = parseJsonLd(
      renderToStaticMarkup(
        <WebPageSchema
          title="Frankincense + Warfarin"
          description="Interaction details."
          url="https://herbally.app/interactions/frankincense/warfarin"
        />
      )
    );
    expect(enFrankincense.inLanguage).toBe("en");

    const enFrangula = parseJsonLd(
      renderToStaticMarkup(
        <WebPageSchema
          title="Frangula purshiana"
          description="Monograph."
          url="https://herbally.app/interactions/frangula-purshiana"
        />
      )
    );
    expect(enFrangula.inLanguage).toBe("en");

    const frFrankincense = parseJsonLd(
      renderToStaticMarkup(
        <WebPageSchema
          title="Encens + Warfarine"
          description="Détails."
          url="https://herbally.app/fr/interactions/frankincense/warfarin"
        />
      )
    );
    expect(frFrankincense.inLanguage).toBe("fr");

    const frRoot = parseJsonLd(
      renderToStaticMarkup(
        <WebPageSchema
          title="HerbAlly"
          description="Accueil."
          url="https://herbally.app/fr"
        />
      )
    );
    expect(frRoot.inLanguage).toBe("fr");
  });

  it("links WebPageSchema and WebApplicationSchema to #organization and icon-512.png", () => {
    const webPageHtml = renderToStaticMarkup(
      <WebPageSchema
        title="Compare Herbs"
        description="Side-by-side monographs."
        url="https://herbally.app/fr/compare"
      />
    );
    expect(webPageHtml).not.toContain("icon.svg");
    const webPage = parseJsonLd(webPageHtml);
    expect(webPage.inLanguage).toBe("fr");
    expect((webPage.isPartOf as { "@id"?: string })?.["@id"]).toBe(
      "https://herbally.app/#website"
    );
    expect(
      ((webPage.publisher as { logo?: { url?: string } })?.logo ?? {}).url
    ).toBe("https://herbally.app/icon-512.png");

    const webAppHtml = renderToStaticMarkup(
      <WebApplicationSchema
        name="Interaction Checker"
        description="Check herbs and drugs."
        url="https://herbally.app"
        featureList={["3,122 profiles"]}
      />
    );
    const webApp = parseJsonLd(webAppHtml);
    expect((webApp.publisher as { "@id"?: string })?.["@id"]).toBe(
      "https://herbally.app/#organization"
    );
    expect(webApp.inLanguage).toEqual(["en", "fr"]);

    const frWebApp = parseJsonLd(
      renderToStaticMarkup(
        <WebApplicationSchema
          name="Vérificateur d'interactions"
          description="Vérifier plantes et médicaments."
          url="https://herbally.app/fr"
          locale="fr"
          featureList={["3 122 fiches"]}
        />
      )
    );
    expect(frWebApp.inLanguage).toBe("fr");
  });

  it("emits Article schema on GuideArticleSchema with citations, localized author jobTitle, and no reviewedBy", () => {
    const html = renderToStaticMarkup(
      <GuideArticleSchema
        headline="Herbs and Statins"
        description="Drug interaction overview."
        url="https://herbally.app/guides/herbs-and-statins-cholesterol-medications"
        locale="en"
        datePublished="2026-12-05"
        dateModified="2026-12-05"
        citationUrls={["https://www.nccih.nih.gov/health/red-yeast-rice"]}
      />
    );
    const json = parseJsonLd(html);
    expect(json["@type"]).toBe("Article");
    expect(json.reviewedBy).toBeUndefined();
    expect((json.author as { name?: string })?.name).toBe("Yasser Bheekun");
    expect((json.author as { jobTitle?: string })?.jobTitle).toBe(
      "Medical Laboratory Technologist"
    );
    expect(json.citation).toEqual([
      "https://www.nccih.nih.gov/health/red-yeast-rice",
    ]);
    expect(
      ((json.publisher as { logo?: { url?: string } })?.logo ?? {}).url
    ).toBe("https://herbally.app/icon-512.png");

    const frGuide = parseJsonLd(
      renderToStaticMarkup(
        <GuideArticleSchema
          headline="Plantes et statines"
          description="Aperçu des interactions."
          url="https://herbally.app/fr/guides/herbs-and-statins-cholesterol-medications"
          locale="fr"
          datePublished="2026-12-05"
          dateModified="2026-12-05"
          citationUrls={[]}
        />
      )
    );
    expect((frGuide.author as { jobTitle?: string })?.jobTitle).toBe(
      "Technologiste médical"
    );
  });
});
