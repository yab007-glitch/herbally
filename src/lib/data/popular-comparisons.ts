export interface PopularComparisonPair {
  readonly slug1: string;
  readonly slug2: string;
}

/**
 * Canonical list of popular comparisons. Exported so the sitemap, compare hub,
 * contextual herb links, and generateStaticParams share one source of truth.
 */
export const POPULAR_COMPARISONS: readonly PopularComparisonPair[] = [
  { slug1: "turmeric", slug2: "ginger" },
  { slug1: "ashwagandha", slug2: "rhodiola" },
  { slug1: "chamomile", slug2: "valerian" },
  { slug1: "garlic", slug2: "ginger" },
  { slug1: "echinacea", slug2: "elderberry" },
  { slug1: "ginkgo-biloba", slug2: "ginseng" },
  { slug1: "lavender", slug2: "chamomile" },
  { slug1: "turmeric", slug2: "ashwagandha" },
  { slug1: "st-johns-wort", slug2: "kava" },
  { slug1: "milk-thistle", slug2: "dandelion" },
  { slug1: "st-johns-wort", slug2: "nettle" },
  { slug1: "dulse", slug2: "irish-moss" },
  { slug1: "milk-thistle", slug2: "psyllium" },
  { slug1: "garlic", slug2: "hawthorn" },
  { slug1: "peppermint", slug2: "fennel" },
  { slug1: "hops", slug2: "valerian" },
  { slug1: "skullcap", slug2: "hops" },
  { slug1: "kemangi-indo", slug2: "thai-basil" },
  { slug1: "vervain", slug2: "valerian" },
  { slug1: "olive-leaf", slug2: "omega3-cardiovasc" },
  { slug1: "turmeric", slug2: "omega3-cardiovasc" },
  { slug1: "selfheal-herb", slug2: "salvia-pratensis" },
  { slug1: "kelp", slug2: "ascophyllum-nodosum" },
  { slug1: "lions-mane", slug2: "reishi" },
  { slug1: "lions-mane", slug2: "bacopa" },
  { slug1: "reishi", slug2: "cordyceps" },
  { slug1: "ashwagandha", slug2: "holy-basil" },
  { slug1: "ashwagandha", slug2: "maca" },
  { slug1: "ashwagandha", slug2: "lions-mane" },
  { slug1: "rhodiola", slug2: "ginseng" },
  { slug1: "ginseng", slug2: "american-ginseng" },
  { slug1: "ginkgo-biloba", slug2: "bacopa" },
  { slug1: "gotu-kola", slug2: "bacopa" },
  { slug1: "boswellia", slug2: "turmeric" },
  { slug1: "boswellia", slug2: "devils-claw" },
  { slug1: "curcumin", slug2: "turmeric" },
  { slug1: "passionflower", slug2: "valerian" },
  { slug1: "lemon-balm", slug2: "chamomile" },
  { slug1: "lemon-balm", slug2: "valerian" },
  { slug1: "kava", slug2: "valerian" },
  { slug1: "saffron", slug2: "st-johns-wort" },
  { slug1: "berberine", slug2: "cinnamon" },
  { slug1: "berberine", slug2: "fenugreek" },
  { slug1: "gymnema", slug2: "cinnamon" },
  { slug1: "milk-thistle", slug2: "artichoke" },
  { slug1: "schisandra", slug2: "milk-thistle" },
  { slug1: "astragalus", slug2: "echinacea" },
  { slug1: "andrographis", slug2: "echinacea" },
  { slug1: "elderberry", slug2: "astragalus" },
  { slug1: "black-cohosh", slug2: "red-clover" },
  { slug1: "slippery-elm", slug2: "marshmallow-root" },
  { slug1: "ashwagandha", slug2: "valerian" },
  { slug1: "ashwagandha", slug2: "st-johns-wort" },
  { slug1: "ashwagandha", slug2: "kava" },
  { slug1: "chamomile", slug2: "peppermint" },
  { slug1: "ginger", slug2: "peppermint" },
  { slug1: "garlic", slug2: "turmeric" },
  { slug1: "green-tea", slug2: "turmeric" },
  { slug1: "milk-thistle", slug2: "turmeric" },
  { slug1: "ginkgo-biloba", slug2: "lions-mane" },
  { slug1: "ginkgo-biloba", slug2: "ashwagandha" },
  { slug1: "rhodiola", slug2: "lions-mane" },
  { slug1: "holy-basil", slug2: "chamomile" },
  { slug1: "echinacea", slug2: "garlic" },
  { slug1: "cranberry", slug2: "dandelion" },
  { slug1: "saw-palmetto", slug2: "nettle" },
  { slug1: "licorice-root", slug2: "ginger" },
  { slug1: "feverfew", slug2: "ginger" },
  { slug1: "passionflower", slug2: "chamomile" },
  { slug1: "lemon-balm", slug2: "passionflower" },
  { slug1: "black-cohosh", slug2: "ashwagandha" },
  // 48 additional verified live, non-dangerous high-intent pairs (total: 119)
  { slug1: "ashwagandha", slug2: "bacopa" },
  { slug1: "ashwagandha", slug2: "saffron" },
  { slug1: "ashwagandha", slug2: "lemon-balm" },
  { slug1: "ashwagandha", slug2: "passionflower" },
  { slug1: "ashwagandha", slug2: "ginseng" },
  { slug1: "berberine", slug2: "milk-thistle" },
  { slug1: "berberine", slug2: "turmeric" },
  { slug1: "berberine", slug2: "gymnema" },
  { slug1: "berberine", slug2: "bitter-melon-metabolic" },
  { slug1: "berberine", slug2: "green-tea" },
  { slug1: "lions-mane", slug2: "cordyceps" },
  { slug1: "lions-mane", slug2: "chaga" },
  { slug1: "reishi", slug2: "chaga" },
  { slug1: "reishi", slug2: "turkey-tail" },
  { slug1: "cordyceps", slug2: "ginseng" },
  { slug1: "st-johns-wort", slug2: "valerian" },
  { slug1: "st-johns-wort", slug2: "rhodiola" },
  { slug1: "st-johns-wort", slug2: "lemon-balm" },
  { slug1: "saffron", slug2: "rhodiola" },
  { slug1: "ginger", slug2: "chamomile" },
  { slug1: "ginger", slug2: "fennel" },
  { slug1: "elderberry", slug2: "garlic" },
  { slug1: "elderberry", slug2: "ginger" },
  { slug1: "echinacea", slug2: "ginger" },
  { slug1: "echinacea", slug2: "goldenseal" },
  { slug1: "saw-palmetto", slug2: "pygeum" },
  { slug1: "saw-palmetto", slug2: "pumpkin-seed" },
  { slug1: "black-cohosh", slug2: "vitex" },
  { slug1: "black-cohosh", slug2: "dong-quai" },
  { slug1: "vitex", slug2: "dong-quai" },
  { slug1: "maca", slug2: "ginseng" },
  { slug1: "maca", slug2: "rhodiola" },
  { slug1: "maca", slug2: "fenugreek" },
  { slug1: "valerian", slug2: "lavender" },
  { slug1: "hibiscus-sabdariffa", slug2: "green-tea" },
  { slug1: "hibiscus-sabdariffa", slug2: "hawthorn" },
  { slug1: "hibiscus-sabdariffa", slug2: "garlic" },
  { slug1: "cinnamon", slug2: "fenugreek" },
  { slug1: "milk-thistle", slug2: "burdock-seed" },
  { slug1: "dandelion", slug2: "burdock-seed" },
  { slug1: "dandelion", slug2: "nettle" },
  { slug1: "calendula", slug2: "aloe-vera" },
  { slug1: "moringa", slug2: "spirulina" },
  { slug1: "spirulina", slug2: "chlorella" },
  { slug1: "bilberry", slug2: "ginkgo-biloba" },
  { slug1: "white-willow", slug2: "devils-claw" },
  { slug1: "rosemary", slug2: "moroccan-rosemary" },
  { slug1: "blue-vervain", slug2: "valerian" },
  { slug1: "marshmallow-leaf", slug2: "mallow" },
];

export interface HerbComparisonLink {
  slug1: string;
  slug2: string;
  partnerSlug: string;
  partnerLabel: string;
}

const FR_PARTNER_LABELS: Readonly<Record<string, string>> = {
  turmeric: "Curcuma",
  ginger: "Gingembre",
  ashwagandha: "Ashwagandha",
  rhodiola: "Rhodiole",
  chamomile: "Camomille",
  valerian: "Valériane",
  garlic: "Ail",
  echinacea: "Échinacée",
  elderberry: "Sureau",
  "ginkgo-biloba": "Ginkgo biloba",
  ginseng: "Ginseng",
  "american-ginseng": "Ginseng américain",
  lavender: "Lavande",
  "st-johns-wort": "Millepertuis",
  kava: "Kava",
  "milk-thistle": "Chardon-Marie",
  dandelion: "Pissenlit",
  nettle: "Ortie",
  dulse: "Dulse",
  "irish-moss": "Mousse d'Irlande",
  psyllium: "Psyllium",
  hawthorn: "Aubépine",
  peppermint: "Menthe poivrée",
  fennel: "Fenouil",
  hops: "Houblon",
  skullcap: "Scutellaire",
  "kemangi-indo": "Basilic citron (Kemangi)",
  "thai-basil": "Basilic thaï",
  "selfheal-herb": "Brunelle commune",
  "salvia-pratensis": "Sauge des prés",
  "ascophyllum-nodosum": "Goémon noir (Ascophyllum nodosum)",
  vervain: "Verveine",
  "olive-leaf": "Feuille d'olivier",
  "omega3-cardiovasc": "Oméga-3",
  kelp: "Varech",
  "lions-mane": "Hydne hérisson",
  reishi: "Reishi",
  bacopa: "Bacopa",
  cordyceps: "Cordyceps",
  "holy-basil": "Basilic sacré",
  maca: "Maca",
  "gotu-kola": "Gotu kola",
  boswellia: "Boswellia",
  "devils-claw": "Griffe du diable",
  curcumin: "Curcumine",
  passionflower: "Passiflore",
  "lemon-balm": "Mélisse",
  saffron: "Safran",
  berberine: "Berbérine",
  cinnamon: "Cannelle",
  fenugreek: "Fenugrec",
  gymnema: "Gymnéma",
  artichoke: "Artichaut",
  schisandra: "Schisandra",
  astragalus: "Astragale",
  andrographis: "Andrographis",
  "black-cohosh": "Actée à grappes noires",
  "red-clover": "Trèfle rouge",
  "slippery-elm": "Orme rouge",
  "marshmallow-root": "Guimauve",
  "green-tea": "Thé vert",
  cranberry: "Canneberge",
  "saw-palmetto": "Palmier nain",
  "licorice-root": "Réglisse",
  feverfew: "Grande camomille",
  "bitter-melon-metabolic": "Melon amer",
  chaga: "Chaga",
  "turkey-tail": "Tramète versicolore",
  goldenseal: "Hydraste du Canada",
  pygeum: "Pygeum",
  "pumpkin-seed": "Graine de courge",
  vitex: "Gattilier (Vitex)",
  "dong-quai": "Angélique chinoise",
  "hibiscus-sabdariffa": "Hibiscus",
  "burdock-seed": "Bardane",
  calendula: "Souci (Calendula)",
  "aloe-vera": "Aloe vera",
  moringa: "Moringa",
  spirulina: "Spiruline",
  chlorella: "Chlorella",
  bilberry: "Myrtille",
  "white-willow": "Saule blanc",
  rosemary: "Romarin",
  "moroccan-rosemary": "Romarin du Maroc",
  "blue-vervain": "Verveine bleue",
  "marshmallow-leaf": "Feuille de guimauve",
  mallow: "Mauve",
};

function formatPartnerSlug(slug: string, locale: "en" | "fr" = "en"): string {
  if (locale === "fr" && FR_PARTNER_LABELS[slug]) {
    return FR_PARTNER_LABELS[slug];
  }
  return slug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .replace(/\bSt Johns\b/i, "St. John's")
    .replace(/\bLions\b/i, "Lion's")
    .replace(/\bDevils\b/i, "Devil's");
}

/**
 * Look up whether `(slug1, slug2)` is a curated comparison in canonical order
 * or reversed order so `/compare/b/vs/a` can 308-redirect to `/compare/a/vs/b`.
 */
export function findPopularComparison(
  slug1: string,
  slug2: string
):
  | { status: "canonical"; pair: PopularComparisonPair }
  | { status: "reversed"; pair: PopularComparisonPair }
  | { status: "uncategorized" } {
  for (const pair of POPULAR_COMPARISONS) {
    if (pair.slug1 === slug1 && pair.slug2 === slug2) {
      return { status: "canonical", pair };
    }
    if (pair.slug1 === slug2 && pair.slug2 === slug1) {
      return { status: "reversed", pair };
    }
  }
  return { status: "uncategorized" };
}

/**
 * Return up to `limit` curated canonical comparison pages involving `slug`
 * so herb monographs pass contextual internal link authority to `/compare/a/vs/b`.
 */
export function getPopularComparisonsForHerb(
  slug: string,
  limit = 4,
  locale: "en" | "fr" = "en"
): HerbComparisonLink[] {
  const results: HerbComparisonLink[] = [];
  for (const pair of POPULAR_COMPARISONS) {
    if (pair.slug1 !== slug && pair.slug2 !== slug) continue;
    const partnerSlug = pair.slug1 === slug ? pair.slug2 : pair.slug1;
    results.push({
      slug1: pair.slug1,
      slug2: pair.slug2,
      partnerSlug,
      partnerLabel: formatPartnerSlug(partnerSlug, locale),
    });
    if (results.length >= limit) break;
  }
  return results;
}
