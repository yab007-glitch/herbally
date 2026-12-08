/**
 * Lightweight client-safe slug index split from \`dangerous-herbs.ts\`.
 *
 * Client herb components only check boolean quarantine / calculator eligibility;
 * keeping full EN/FR toxicologic prose and alias maps out of client bundles saves
 * ~55 KB raw (~19 KB gzipped) on herb pages while keeping the server registry canonical.
 */

export const DANGEROUS_HERB_SLUGS: ReadonlySet<string> = new Set([
  "abrus-precatorius",
  "aconite-processed",
  "acokanthera",
  "aristolochia-clematitis",
  "aristolochia-debilis",
  "aristolochia-indica",
  "aristolochia-mollissima",
  "cipo-mil-homens",
  "ma-dou-ling",
  "cao-wu-analgesic",
  "chuan-wu-analgesic",
  "monkshood",
  "yellow-monkshood",
  "lamiaceae-pennyroyal",
  "pennyroyal-american",
  "atropa-belladonna-herb",
  "digitalis-purpurea-herb",
  "digitalis-lanata-herb",
  "conium-maculatum-herb",
  "cicuta-virosa",
  "nerium-oleander",
  "mandragora-officinarum-herb",
  "ricinus-communis",
  "strychnos-nux-vomica",
  "strychnos-ignatii",
  "taxus-baccata",
  "taxus-brevifolia",
  "taxus-chinensis",
  "colchicum-autumnale-herb",
  "colchicum-speciosum",
  "datura-stramonium",
  "datura-metel-herb",
  "henbane",
  "convallaria-majalis-herb",
  "strophanthus-gratus-herb",
  "strophanthus-hispidus",
  "veratrum-album-herb",
  "veratrum-viride",
  "veratrum-californicum",
  "gelsemium-elegans",
  "gelsemium-sempervirens",
  "podophyllum-peltatum-herb",
  "podophyllum-hexandrum-herb",
  "melanthium-virginicum",
  "amaryllis-belladonna",
  "pokeroot",
  "sassafras",
  "schoenocaulon-officinale",
  "secale-cornutum",
  "scilla-maritima",
  "senecio-aureus",
  "citrullus-colocynthis",
  "papaver-somniferum",
  "ignatia-amara",
  "duboisia-myoporoides",
  "daphne-mezereum",
  "apocynum-cannabinum",
  "pheasants-eye",
  "bittersweet-nightshade",
  "bryonia-alba",
  "calabar-bean",
  "thapsia-garganica",
  "wahoo-bark",
  "sanguinaria-canadensis-herb",
  "chenopodium-ambrosioides",
  "khat",
  "cotton-root-bark",
  "broom-herb",
  "betel-nut",
  "betel-leaf",
  "pareira-brava",
  "wild-ginger",
  "hagenia-abyssinica",
  "asclepias-syriaca",
  "piscidia-piscipula",
  "artemisia-maritima",
  "cheiranthus-cheiri",
  "cephalanthus-occidentalis",
  "christmas-rose",
  "jaborandi",
  "spigelia",
  "tripterygium-wilfordii",
  "bitter-almond",
  "cinnamomum-camphora",
  "chelidonium-majus",
  "kratom",
  "blue-cohosh-root",
  "lobelia-inflata",
  "tansy",
  "rue-herb",
  "gaulteria-wintergreen",
  "gobernadora",
  "ephedra-sinica",
  "germander",
  "corynanthe-yohimbe",
  "cinchona",
  "cinchona-calisaya",
  "prunus-serotina",
  "soapwort",
  "annona-muricata",
  "ranunculus-bulbosus",
  "anagallis-arvensis",
  "acalypha-indica",
  "stillingia-root",
  "vinca-major",
  "wild-indigo-root",
  "lycopodium-clavatum",
  "red-poppy-petals",
  "veronica-virginica",
  "leptandra-virginica",
  "european-mistletoe",
  "trailing-arbutus",
  "polygonum-punctatum",
  "aletris-farinosa",
  "false-unicorn",
  "partridge-berry",
]);

/**
 * Herbs whose documented use is strictly external/topical, or whose oral safety/adulteration
 * profile lacks a weight-scalable single adult reference dose (never offer Clark/weight math).
 */
export const TOPICAL_ONLY_OR_NO_ORAL_CALC_SLUGS: ReadonlySet<string> = new Set([
  "comfrey",
  "tea-tree",
  "vetiver",
  "calendula",
  "arnica",
  "gotu-kola",
  "cayenne",
  "myrrh",
  "commiphora-molmol",
  "kava",
  "fo-ti-prepared",
  "guduchi",
  "nutmeg",
  "saffron",
  "boneset",
  "asafoetida",
  "ferula-foetida-herb",
  "ferula-narthex",
  "black-haw",
  "turnera-aphrodisiaca",
  "hyssop-herb",
  "blue-flag",
  "stevia",
  "oregano",
  "illicium-verum",
  "pine-needle",
  "tsuga-canadensis",
  "citrus-limonum",
  "euphrasia-officinalis",
  "iris-pallida",
  "fabiana-imbricata",
  "rhus-aromatica",
  "sumac-bark",
  "prunus-persica-herb",
  "prunus-spinosa-herb",
  "plum-bark",
  "fagus-sylvatica",
  "cuscuta-seed",
  "goat-rue",
  "red-yeast-rice",
  "butterbur",
  "tongkat-ali",
  "wild-lettuce",
  "pomegranate-peel",
  "thuja",
  "melaleuca-cajuputi",
  "quassia-wood",
  "benzoin-resin",
  "buckthorn",
  "aloe-vera-leaf",
  "rhamnus-purshiana",
  "frangula-purshiana",
  "senna-leaf",
  "rheum-officinale",
  "pasque-flower",
  "anemone-pulsatilla",
  "mugwort-european",
  "neem",
  "boldo-leaf",
  "irvingia-gabonensis",
  "hydrangea-root",
  "aloe-vera",
  "cassia-acutifolia",
  "rhamnus-frangula",
  "dulse",
  "kelp",
  "ascophyllum-nodosum",
  "curcumin",
  "clove",
  "anise-green",
  "fennel",
  "wormwood",
  "sage",
  "white-willow",
  "motherwort-european",
  "pau-d-arco",
  "horse-chestnut",
  "red-clover",
  "vitex",
  "commiphora-mukul",
  "bitter-melon-metabolic",
  "uva-ursi",
  "chaga",
  "reishi",
  "skullcap",
  "garcinia-gummi-gutta",
  "sweet-annie",
  "griffonia-simplicifolia",
  "andrographis",
  "yerba-mate",
  "papaya-leaf",
  "yerba-mansa",
  "spotted-bee-balm",
]);

export const NON_DOSABLE_PATTERN =
  /\bdrops?\(s\)|\b(no safe|no standardized safe|no established safe|unstandardized across monographs|do not use|absolutely no use|lethal|medical use only|medical supervision only|not recommended|contraindicated|homeopathic|poisonous|toxic|no modern standardized|no labelled dose|pellet|globule|granule|\bunit\b|spray|tube|under (?:strict |direct |medical |professional )?supervision|professional use only|controlled substance|pharmaceutical .* only|narrow therapeutic|carcinogen|cyanide|topical(?:ly)? only|external use only|for external use|for cutaneous use|not for (?:home|oral|internal) use|extremely limited|very (?:low|small) doses? only|low dose only|rinsing or gargling|no established|not established|reference only|short-term use only)\b/i;

export function isDangerousHerb(slug: string): boolean {
  return DANGEROUS_HERB_SLUGS.has(slug);
}

/**
 * True when an herb slug must NEVER expose an interactive weight-scaled dosage
 * calculator link (covers both lethally toxic/banned plants and topical-only or
 * unquantified herbs).
 */
export function isCalculatorBlockedSlug(slug: string): boolean {
  return isDangerousHerb(slug) || TOPICAL_ONLY_OR_NO_ORAL_CALC_SLUGS.has(slug);
}

/**
 * True only for plants whose public adult dosing statements must be suppressed
 * (toxic/lethal/banned plants). Non-dangerous calculator-blocked herbs (e.g.
 * senna-leaf, calendula) still display sanitized adult reference doses.
 */
export function shouldSuppressPublicAdultDose(slug: string): boolean {
  return isDangerousHerb(slug);
}

/**
 * Gate for offering the interactive dosage calculator on a herb page.
 * Never offer a dosage calculator CTA for toxic/lethal plants, medical-only
 * poisons, topical-only herbs, homeopathic forms, or herbs without a
 * quantitative therapeutic adult dose.
 */
export function canShowDoseCalculator(
  slug: string,
  dosageAdult: string | null | undefined
): boolean {
  if (isCalculatorBlockedSlug(slug)) return false;
  if (!dosageAdult || !dosageAdult.trim()) return false;
  if (NON_DOSABLE_PATTERN.test(dosageAdult)) return false;
  return true;
}
