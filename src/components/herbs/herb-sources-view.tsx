import { CheckCircle2, ExternalLink } from "lucide-react";
import {
  localizeSourceName,
  localizeSourceUrl,
} from "@/lib/i18n/localize-source";

const SOURCE_URLS: Record<string, string> = {
  "Health Canada LNHPD": "https://health-products.canada.ca/lnhpd-bdpsnh/",
  "Health Canada NHP":
    "https://www.canada.ca/en/health-canada/services/drugs-health-products/natural-non-prescription.html",
  "European Medicines Agency (HMPC)":
    "https://www.ema.europa.eu/en/human-regulatory-overview/herbal-medicinal-products",
  PubMed: "https://pubmed.ncbi.nlm.nih.gov/",
  "Europe PMC": "https://europepmc.org/",
  PubChem: "https://pubchem.ncbi.nlm.nih.gov/",
  "ClinicalTrials.gov": "https://clinicaltrials.gov/",
  GBIF: "https://www.gbif.org/",
  ITIS: "https://www.itis.gov/",
  "NCBI Taxonomy": "https://www.ncbi.nlm.nih.gov/taxonomy",
  NCBI: "https://www.ncbi.nlm.nih.gov/taxonomy",
  POWO: "https://powo.science.kew.org/",
  "Kew POWO": "https://powo.science.kew.org/",
  "Plants of the World Online": "https://powo.science.kew.org/",
  MPNS: "https://mpns.science.kew.org/",
  "Catalogue of Life": "https://www.catalogueoflife.org/",
  "Encyclopedia of Life": "https://eol.org/",
  "USDA PLANTS": "https://plants.usda.gov/",
  Wikidata: "https://www.wikidata.org/",
  "Taiwan FDA": "https://www.fda.gov.tw/ENG/",
  "Chinese Medicine Regulatory Office (HK)": "https://www.cmro.gov.hk/eng/",
  NCCIH: "https://www.nccih.nih.gov/",
  LiverTox: "https://www.ncbi.nlm.nih.gov/books/NBK548562/",
  MedlinePlus: "https://medlineplus.gov/",
  "WHO Monographs": "https://www.who.int/publications/i/item/9241545178",
};

function SourcePillList({
  names,
  muted = false,
  locale = "en",
}: {
  names: string[];
  muted?: boolean;
  locale?: "en" | "fr";
}) {
  return (
    <ul className="flex flex-wrap gap-2">
      {names.map((name) => {
        const rawHref = SOURCE_URLS[name];
        const href = rawHref ? localizeSourceUrl(rawHref, locale) : undefined;
        const displayName = localizeSourceName(name, locale);
        const cls = muted
          ? "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border/80 bg-secondary/40 px-3 py-2 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
          : "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary";
        return (
          <li key={name}>
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className={cls}
              >
                {displayName}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            ) : (
              <span className={cls}>{displayName}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function HerbSourcesView({
  referenceSources,
  taxonomySources,
  historicalSources,
  countText,
  date,
  label,
  checkedLabel,
  taxonomyLabel,
  historicalLabel,
  note,
  locale = "en",
}: {
  referenceSources: string[];
  taxonomySources: string[];
  historicalSources: string[];
  countText: string;
  date: string | null;
  label: string;
  checkedLabel: string;
  taxonomyLabel: string;
  historicalLabel: string;
  note: string;
  locale?: "en" | "fr";
}) {
  return (
    <section
      className="container mx-auto px-4 py-8"
      aria-labelledby="sources-heading"
    >
      <div className="herbarium-card mx-auto max-w-4xl p-6">
        <div className="mb-3 flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2
            id="sources-heading"
            className="font-serif text-lg font-medium text-foreground"
          >
            {label}
          </h2>
        </div>

        {referenceSources.length > 0 && (
          <div className="mb-4">
            <SourcePillList names={referenceSources} locale={locale} />
          </div>
        )}

        <p className="text-sm text-muted-foreground">
          {countText}
          {date ? ` · ${checkedLabel} ${date}` : null}
        </p>

        {taxonomySources.length > 0 && (
          <div className="mt-4 border-t border-border/70 pt-3.5">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              {taxonomyLabel}
            </p>
            <SourcePillList names={taxonomySources} muted locale={locale} />
          </div>
        )}

        {historicalSources.length > 0 && (
          <div className="mt-4 border-t border-border/70 pt-3.5">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              {historicalLabel}
            </p>
            <SourcePillList names={historicalSources} muted locale={locale} />
          </div>
        )}

        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {note}
        </p>
      </div>
    </section>
  );
}
