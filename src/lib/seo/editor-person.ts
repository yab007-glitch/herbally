import { siteUrl } from "@/lib/seo/site-url";
import { EDITOR_ORCID_ID, EDITOR_ORCID_URL } from "@/lib/open-data/version";

/**
 * Canonical Schema.org Person representation for HerbAlly's accountable
 * editorial maintainer (`@id: #editor-yasser-bheekun`).
 *
 * Keeps credentials, institutional hospital lab affiliation, and non-clinical
 * editorial boundaries uniform across OrganizationSchema, HerbSchema,
 * GuideArticleSchema, About, Methodology, Editorial Policy, and Open Data.
 */
export function buildEditorPersonSchema(
  locale: "en" | "fr",
  baseUrl: string = siteUrl()
) {
  const fr = locale === "fr";
  const prefix = fr ? "/fr" : "";
  const policyUrl = `${baseUrl}${prefix}/editorial-policy`;

  return {
    "@type": "Person",
    "@id": `${baseUrl}/#editor-yasser-bheekun`,
    name: "Yasser Bheekun",
    jobTitle: fr ? "Technologiste médical" : "Medical Laboratory Technologist",
    description: fr
      ? "Rédacteur et responsable éditorial d'HerbAlly (T.M., OPTMQ · SCSLM). Vérifie la concordance avec les sources primaires, la sécurité éditoriale et la parité EN/FR ; ne remplace ni un pharmacien ni un médecin."
      : "HerbAlly editor and reviewer of record (MLT, OPTMQ · CSMLS). Verifies primary-source alignment, editorial safety framing, and EN/FR parity; explicitly distinct from licensed physician or pharmacist clinical care.",
    url: policyUrl,
    sameAs: [EDITOR_ORCID_URL],
    identifier: {
      "@type": "PropertyValue",
      propertyID: "ORCID",
      value: EDITOR_ORCID_ID,
      url: EDITOR_ORCID_URL,
    },
    worksFor: { "@id": `${baseUrl}/#organization` },
    affiliation: {
      "@type": "Organization",
      name: fr
        ? "Centre universitaire de santé McGill (laboratoire hospitalier)"
        : "McGill University Health Centre (hospital laboratory)",
    },
    hasCredential: [
      {
        "@type": "EducationalOccupationalCredential",
        credentialCategory: "certification",
        name: "OPTMQ — Ordre professionnel des technologistes médicaux du Québec",
      },
      {
        "@type": "EducationalOccupationalCredential",
        credentialCategory: "certification",
        name: fr
          ? "SCSLM — Société canadienne de science de laboratoire médical"
          : "CSMLS — Canadian Society for Medical Laboratory Science",
      },
      {
        "@type": "EducationalOccupationalCredential",
        credentialCategory: "degree",
        name: fr
          ? "DEC en technologie d'analyses biomédicales, Collège Dawson"
          : "DEC in Biomedical Laboratory Technology, Dawson College",
      },
    ],
    knowsLanguage: ["en", "fr"],
  };
}
