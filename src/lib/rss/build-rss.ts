import { publishedGuides } from "@/lib/guides/guides";
import { siteUrl } from "@/lib/seo/site-url";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

interface FeedHubItem {
  path: string;
  en: { title: string; description: string };
  fr: { title: string; description: string };
  updated: string;
}

const TOOL_AND_HUB_ITEMS: readonly FeedHubItem[] = [
  {
    path: "/herbs",
    en: {
      title: "Medicinal Herbs & Evidence Monograph Library (3,103 Profiles)",
      description:
        "Browse 3,103 evidence-graded herbal monographs cross-checked against Health Canada LNHPD, NIH NCCIH, LiverTox, EMA HMPC, and PubMed.",
    },
    fr: {
      title:
        "Bibliothèque de monographies de plantes médicinales (3 103 fiches)",
      description:
        "Parcourez 3 103 monographies classées par niveau de preuve et vérifiées selon Santé Canada BDPSNH, NIH NCCIH, LiverTox, EMA HMPC et PubMed.",
    },
    updated: "2026-12-05",
  },
  {
    path: "/herb-drug-interactions",
    en: {
      title: "Herb–Drug Interaction & Multi-Medication Stack Checker",
      description:
        "Check single herbs or full multi-herb and prescription combinations with printable pharmacist consultation summaries.",
    },
    fr: {
      title:
        "Vérificateur d'interactions plantes–médicaments et combinaisons multiples",
      description:
        "Vérifiez une plante ou une liste complète de suppléments et médicaments avec synthèse imprimable pour votre pharmacien.",
    },
    updated: "2026-12-05",
  },
  {
    path: "/medications",
    en: {
      title: "Medications & Herb Interactions Directory A–Z",
      description:
        "Reverse-lookup directory of 183 prescription medications and drug classes showing every interacting medicinal herb ranked by severity.",
    },
    fr: {
      title: "Répertoire A–Z des médicaments et interactions avec les plantes",
      description:
        "Recherche inversée sur 183 médicaments et classes thérapeutiques avec plantes interactives classées par gravité.",
    },
    updated: "2026-12-05",
  },
  {
    path: "/compare",
    en: {
      title: "Side-by-Side Herb Comparison Hub",
      description:
        "Compare uses, adult monograph references, pregnancy safety, evidence grades, and known drug interactions between medicinal herbs.",
    },
    fr: {
      title: "Comparateur côte à côte de plantes médicinales",
      description:
        "Comparez usages, posologies adultes de référence, sécurité en grossesse, niveaux de preuve et interactions médicamenteuses entre deux plantes.",
    },
    updated: "2026-12-05",
  },
  {
    path: "/symptoms",
    en: {
      title: "Symptoms & Evidence-Graded Herbs Directory",
      description:
        "Explore medicinal herbs organized by studied health topic and clinical evidence tier (A, B, C, Trad, D).",
    },
    fr: {
      title: "Répertoire des plantes classées par symptôme et niveau de preuve",
      description:
        "Explorez les plantes médicinales par domaine étudié et niveau de preuve clinique (A, B, C, Trad, D).",
    },
    updated: "2026-12-05",
  },
  {
    path: "/surgery-planner",
    en: {
      title: "Pre-Surgery Supplement Review Checklist",
      description:
        "Build a printable perioperative supplement review checklist for your surgical and anesthesia care team grounded in ASA and Health Canada guidance.",
    },
    fr: {
      title: "Liste de révision préopératoire des suppléments",
      description:
        "Préparez une synthèse imprimable de vos suppléments pour votre équipe chirurgicale et d'anesthésie selon les repères ASA et Santé Canada.",
    },
    updated: "2026-11-26",
  },
  {
    path: "/npn-checker",
    en: {
      title: "Health Canada NPN & DIN-HM Supplement Decoder",
      description:
        "Look up any 8-digit Health Canada Natural Product Number to inspect licensed medicinal ingredients, risks, and drug interactions.",
    },
    fr: {
      title: "Décodeur de NPN et DIN-HM de Santé Canada",
      description:
        "Consultez n'importe quel numéro de produit naturel (NPN) à 8 chiffres pour voir ingrédients actifs, précautions et interactions.",
    },
    updated: "2026-11-18",
  },
  {
    path: "/calculator",
    en: {
      title: "Adult Herbal Monograph & Preparation Reference",
      description:
        "Compare labeled adult monograph preparation ranges and extract equivalencies for transparent pharmacist discussions.",
    },
    fr: {
      title: "Référence posologique adulte et équivalences d'extraits",
      description:
        "Comparez les plages posologiques adultes issues des monographies officielles et préparations standardisées.",
    },
    updated: "2026-11-26",
  },
  {
    path: "/guides",
    en: {
      title: "Herbal Safety, Interactions & Evidence Guides Library",
      description:
        "In-depth educational guides on herb–drug interactions, drug classes, liver safety, pregnancy, lactation, and supplement extraction.",
    },
    fr: {
      title:
        "Bibliothèque de guides sur la sécurité et les preuves des plantes",
      description:
        "Guides éducatifs approfondis sur les interactions, classes médicamenteuses, sécurité hépatique, grossesse, allaitement et extraits.",
    },
    updated: "2026-12-05",
  },
  {
    path: "/widgets",
    en: {
      title:
        "Embeddable Herb–Drug Interaction Checker & Librarian Citation Kit",
      description:
        "Free iframe embed code and LibGuide citation kit (EN/FR) with primary attribution to Health Canada LNHPD, EMA HMPC, NIH NCCIH, and LiverTox.",
    },
    fr: {
      title:
        "Widget vérificateur d'interactions et trousse de citation pour bibliothécaires",
      description:
        "Code iframe gratuit et trousse de citation EN/FR avec attribution primaire Santé Canada BDPSNH, EMA HMPC, NIH NCCIH et LiverTox.",
    },
    updated: "2026-11-26",
  },
  {
    path: "/clinical-review",
    en: {
      title: "Open Clinical Review & Edit Suggestion Portal (LinkedIn SSO)",
      description:
        "Submit source-backed herb monograph updates and interaction edits verified via LinkedIn OpenID Connect, or apply as a licensed clinician reviewer.",
    },
    fr: {
      title: "Portail de révision clinique ouverte et suggestions sourcées",
      description:
        "Proposez des mises à jour sourcées via LinkedIn OpenID Connect ou rejoignez le programme de révision clinique bénévole.",
    },
    updated: "2026-11-26",
  },
  {
    path: "/open-data",
    en: {
      title: "Open Clinical Safety Data & OpenAPI 3.1.0 Spec",
      description:
        "CORS-enabled machine-readable JSON datasets, SHA-256 integrity manifest, quarantine list, and review queue.",
    },
    fr: {
      title:
        "Données ouvertes sur la sécurité des plantes et spécification OpenAPI",
      description:
        "Jeux de données JSON publics avec CORS, manifeste d'intégrité SHA-256, liste de quarantaine et file de révision clinique.",
    },
    updated: "2026-11-30",
  },
  {
    path: "/trust",
    en: {
      title: "Security, Engineering & Automated Verification Center",
      description:
        "Live proof of clinical-safety SQL suites, Open Data integrity digests, and bilingual automated testing.",
    },
    fr: {
      title: "Centre de confiance, sécurité et vérification automatisée",
      description:
        "Preuves vérifiables de tests SQL de sécurité clinique, empreintes SHA-256 des données ouvertes et audits automatisés.",
    },
    updated: "2026-11-30",
  },
];

export function buildRssFeed(locale: "en" | "fr"): string {
  const base = siteUrl();
  const prefix = locale === "fr" ? "/fr" : "";
  const selfHref = `${base}${locale === "fr" ? "/rss-fr.xml" : "/rss.xml"}`;
  const channelLink = locale === "fr" ? `${base}/fr` : base;
  const guides = publishedGuides();

  const latestTimestamp = Math.max(
    ...guides.map((g) => Date.parse(`${g.updated}T12:00:00Z`)),
    ...TOOL_AND_HUB_ITEMS.map((item) =>
      Date.parse(`${item.updated}T12:00:00Z`)
    ),
    Date.parse("2026-12-05T12:00:00Z")
  );
  const nowRfc = new Date(latestTimestamp).toUTCString();

  const feedEntries = [
    ...guides.map((g) => {
      const copy = locale === "fr" ? g.fr : g.en;
      const link = `${base}${prefix}/guides/${g.slug}`;
      const ts = Date.parse(`${g.updated}T12:00:00Z`);
      return {
        ts,
        xml: `    <item>
      <title>${escapeXml(copy.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${new Date(ts).toUTCString()}</pubDate>
      <author>info@herbally.app (${locale === "fr" ? "Yasser Bheekun, T.M." : "Yasser Bheekun, MLT"})</author>
      <description>${escapeXml(copy.metaDescription)}</description>
    </item>`,
      };
    }),
    ...TOOL_AND_HUB_ITEMS.map((item) => {
      const copy = locale === "fr" ? item.fr : item.en;
      const link = `${base}${prefix}${item.path}`;
      const ts = Date.parse(`${item.updated}T12:00:00Z`);
      return {
        ts,
        xml: `    <item>
      <title>${escapeXml(copy.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${new Date(ts).toUTCString()}</pubDate>
      <author>info@herbally.app (${locale === "fr" ? "Yasser Bheekun, T.M." : "Yasser Bheekun, MLT"})</author>
      <description>${escapeXml(copy.description)}</description>
    </item>`,
      };
    }),
  ].sort((a, b) => b.ts - a.ts);

  const itemsXml = feedEntries.map((entry) => entry.xml).join("\n");

  const channelTitle =
    locale === "fr"
      ? "HerbAlly — Guides sourcés sur les plantes médicinales et interactions"
      : "HerbAlly — Evidence-Graded Herbal &amp; Drug Interaction Guides";
  const channelDesc =
    locale === "fr"
      ? "Guides cliniques éducatifs, vérificateur d'interactions et monographies compilées et vérifiées par Yasser Bheekun, T.M. (OPTMQ · SCSLM)."
      : "Clinical reference guides, medication interaction lookups, and safety tools editorially compiled and source-checked by Yasser Bheekun, MLT (OPTMQ · CSMLS).";
  const channelLanguage = locale === "fr" ? "fr-ca" : "en-ca";

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${channelTitle}</title>
    <link>${escapeXml(channelLink)}</link>
    <atom:link href="${escapeXml(selfHref)}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(channelDesc)}</description>
    <language>${channelLanguage}</language>
    <lastBuildDate>${nowRfc}</lastBuildDate>
${itemsXml}
  </channel>
</rss>
`;
}
