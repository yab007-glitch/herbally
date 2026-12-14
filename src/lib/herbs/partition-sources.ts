const TAXONOMIC_SOURCES = new Set([
  "GBIF",
  "ITIS",
  "NCBI Taxonomy",
  "NCBI",
  "POWO",
  "Kew POWO",
  "Plants of the World Online",
  "MPNS",
  "Catalogue of Life",
  "Encyclopedia of Life",
  "USDA PLANTS",
  "Wikidata",
]);

const HISTORICAL_SOURCES = new Set([
  "US Dispensatory 1918",
  "US Dispensatory 1894",
  "King's American Dispensatory 1898",
  "Ellingwood's American Materia Medica 1919",
  "Fernie's Herbal Simples 1897",
]);

const REFERENCE_ALIASES: Record<string, string> = {
  EMA: "European Medicines Agency (HMPC)",
  "EMA HMPC": "European Medicines Agency (HMPC)",
  WHO: "WHO Monographs",
  "Health Canada": "Health Canada NHP",
};

function isHistoricalBook(name: string): boolean {
  if (HISTORICAL_SOURCES.has(name)) return true;
  return (
    /\b(1894|1897|1898|1918|1919)\b/.test(name) &&
    /(Dispensatory|Materia Medica|Herbal Simples)/i.test(name)
  );
}

/**
 * Split modern regulatory/clinical references from pure botanical taxonomy
 * registries and pre-modern historical archival texts, deduplicating aliases.
 */
export function partitionSources(sources: string[]): {
  referenceSources: string[];
  taxonomySources: string[];
  historicalSources: string[];
} {
  const seenRef = new Set<string>();
  const seenTax = new Set<string>();
  const seenHist = new Set<string>();
  const referenceSources: string[] = [];
  const taxonomySources: string[] = [];
  const historicalSources: string[] = [];

  for (const raw of sources) {
    if (typeof raw !== "string") continue;
    const name = raw.trim();
    if (!name) continue;
    if (TAXONOMIC_SOURCES.has(name)) {
      if (!seenTax.has(name)) {
        seenTax.add(name);
        taxonomySources.push(name);
      }
    } else if (isHistoricalBook(name)) {
      if (!seenHist.has(name)) {
        seenHist.add(name);
        historicalSources.push(name);
      }
    } else {
      const canonical = REFERENCE_ALIASES[name] ?? name;
      if (!seenRef.has(canonical)) {
        seenRef.add(canonical);
        referenceSources.push(canonical);
      }
    }
  }
  return { referenceSources, taxonomySources, historicalSources };
}
