import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";

/**
 * Indexability policy for `/herbs/[slug]` (shared by page `robots` metadata
 * and `/sitemap.xml`).
 *
 * Non-GSC quarantined toxic stubs and zero-citation botanical stubs are
 * excluded from `/sitemap.xml` and marked `noindex, follow` so search crawl
 * budget concentrates on cited, safe monographs. Any slug with confirmed Google
 * Search Console impressions stays indexed to protect existing search traffic.
 */

export const GSC_PROTECTED_TOXIC_SLUGS: ReadonlySet<string> = new Set([
  "ephedra-sinica",
  "stillingia-root",
  "gaulteria-wintergreen",
  "vinca-major",
  "sanguinaria-canadensis-herb",
  "betel-leaf",
  "taxus-brevifolia",
  "kratom",
  "aristolochia-indica",
  "khat",
  "chuan-wu-analgesic",
  "cao-wu-analgesic",
  "mandragora-officinarum-herb",
]);

export const GSC_PROTECTED_ZERO_CITATION_SLUGS: ReadonlySet<string> = new Set([
  "prodigiosa-mex",
]);

export const ZERO_CITATION_PRUNE_SLUGS: ReadonlySet<string> = new Set([
  "escallonia-resinosa",
  "haworthia-attenuata",
  "berkheya-purpurea",
  "blephilia-ciliata",
  "gui-pi-tang-patent",
  "astelia-nervosa",
  "black-cumin-anatolian",
  "nectandra-rodioei",
  "allium-moly",
  "leucadendron-argenteum",
  "cunila-origanoides",
  "calumba-jateorhiza",
  "meconopsis-regia",
  "plagianthus-regius",
  "hebe-stricta",
  "life-root",
  "zigadenus-elegans",
  "kumkumadi-indian",
  "stachydeoma-graveolens",
  "trichostema-lanceolatum",
  "nothoscordum-bivalve",
  "pimpinella-major",
  "puschkinia-scilloides",
  "salazaria-mexicana",
  "veltheimia-bracteata",
  "yokukansan-kampo",
  "trichostema-dichotomum",
  "mahonia-nervosa",
  "olearia-traversii",
]);

export function isHerbIndexable(slug: string): boolean {
  if (isDangerousHerb(slug) && !GSC_PROTECTED_TOXIC_SLUGS.has(slug)) {
    return false;
  }
  if (
    ZERO_CITATION_PRUNE_SLUGS.has(slug) &&
    !GSC_PROTECTED_ZERO_CITATION_SLUGS.has(slug)
  ) {
    return false;
  }
  return true;
}
