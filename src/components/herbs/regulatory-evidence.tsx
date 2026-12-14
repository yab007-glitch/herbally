import { cn } from "@/lib/utils";
import { cleanQuotedText } from "@/lib/herbs/clean-quote";
import {
  dedupeNormalizedStrings,
  filterAdultDoses,
  formatDoseText,
  isCrossContaminatedPurpose,
  isCrossContaminatedRisk,
  isGarbageOrHomeopathicDose,
  isHomeopathicEvidence,
  isPediatricOnlyOrTaggedDose,
  localizeDosePopulation,
  sanitizeAdultInclusiveDose,
  stripPediatricDosageSentences,
  type RegulatoryEvidence,
} from "@/lib/herbs/regulatory-evidence";
import { localizeSourceUrl } from "@/lib/i18n/localize-source";

export {
  dedupeNormalizedStrings,
  filterAdultDoses,
  formatDoseText,
  isCrossContaminatedPurpose,
  isCrossContaminatedRisk,
  isGarbageOrHomeopathicDose,
  isPediatricOnlyOrTaggedDose,
  localizeDosePopulation,
  sanitizeAdultInclusiveDose,
  stripPediatricDosageSentences,
  type RegulatoryEvidence,
};

const COPY = {
  en: {
    heading: "What licensed products claim",
    intro:
      "Quoted from product licences issued by Health Canada. Sampled records may include multi-ingredient licensed products in addition to single-herb products; these indications and adult doses apply only to the specific licensed formulation on file — not universal recommendations for raw herbs or other brands.",
    dangerousNote:
      "Health Canada's LNHPD lists ultra-diluted homeopathic preparations under this botanical name. Extreme homeopathic dilutions are fundamentally distinct from the raw toxic plant, so licensed homeopathic doses and indications are intentionally withheld here.",
    homeopathicNote:
      "Homeopathic dilution notice: One or more licensed products on record are homeopathic dilutions (e.g., globules, granules, C/X/LM potencies). Homeopathic dilutions are not clinically equivalent to herbal extracts, tinctures, or raw plant material.",
    purposes: "Indications on record",
    doses: "Adult doses on record",
    risks: "Risk statements",
    products: (n: number) =>
      `Drawn from ${n} licensed product${n === 1 ? "" : "s"}.`,
    attribution: "Health Canada, Licensed Natural Health Products Database",
    retrieved: "retrieved",
    verbatimNote: null as string | null,
    expandLabel: "Show source text",
    verbatimBadge:
      "Verbatim Health Canada LNHPD Excerpt · Not HerbAlly Editorial Synthesis",
    translatedBadge:
      "Verbatim Health Canada LNHPD Excerpt · Not HerbAlly Editorial Synthesis",
    officialBadge:
      "Verbatim Health Canada LNHPD Excerpt · Not HerbAlly Editorial Synthesis",
  },
  fr: {
    heading: "Ce que déclarent les produits homologués",
    intro:
      "Citations tirées de licences de produits délivrées par Santé Canada. Les fiches échantillonnées peuvent inclure des produits homologués à ingrédients multiples en plus des monopréparations ; ces indications et doses adultes s'appliquent uniquement à la formulation homologuée au dossier — jamais à la plante brute en général ni à toute autre marque.",
    dangerousNote:
      "La base de Santé Canada répertorie des préparations homéopathiques hautement diluées sous ce nom botanique. Ces dilutions ne correspondent pas à la plante brute toxique ; leurs posologies et allégations sont donc masquées par sécurité.",
    homeopathicNote:
      "Mention homéopathique : au moins un produit homologué au dossier est une préparation homéopathique diluée (granules, globules). Ces dilutions ne sont pas équivalentes à des extraits, teintures ou parties brutes de la plante.",
    purposes: "Indications au dossier",
    doses: "Doses adultes au dossier",
    risks: "Mentions de risque",
    products: (n: number) =>
      `Tiré de ${n} produit${n === 1 ? "" : "s"} homologué${n === 1 ? "" : "s"}.`,
    attribution:
      "Santé Canada, Base de données des produits de santé naturels homologués",
    retrieved: "consultée le",
    // The licensed-product wording is English data; saying so beats a silent
    // language switch, and collapsing it keeps the French page readable.
    verbatimNote:
      "Ces mentions sont reproduites dans leur langue d'origine (anglais), sans traduction : il s'agit de citations de produits homologués.",
    expandLabel: "Afficher les mentions originales en anglais",
    verbatimBadge:
      "Extrait verbatim Santé Canada BDPSNH · Hors synthèse éditoriale HerbAlly",
    translatedBadge:
      "Traduction française vérifiée — BDPSNH Santé Canada · Hors synthèse éditoriale HerbAlly",
    officialBadge: "BDPSNH Santé Canada · Hors synthèse éditoriale HerbAlly",
  },
} as const;

export function RegulatoryEvidenceSection({
  evidence,
  locale,
  className,
  isDangerous = false,
  isHomeopathic: isHomeopathicProp,
}: {
  evidence: RegulatoryEvidence | null;
  locale: "en" | "fr";
  className?: string;
  isDangerous?: boolean;
  isHomeopathic?: boolean;
}) {
  if (!evidence) return null;
  const frTranslation =
    locale === "fr" ? (evidence.translations?.fr ?? null) : null;
  const hasAny =
    evidence.purposes?.length ||
    evidence.doses?.length ||
    evidence.risks?.length ||
    frTranslation?.purposes?.length ||
    frTranslation?.doses?.length ||
    frTranslation?.risks?.length;
  if (!hasAny) return null;

  const c = COPY[locale];
  const datasetUrl = localizeSourceUrl(
    "https://open.canada.ca/data/en/dataset/ef546c83-43a8-4404-943e-ab324164eeb3",
    locale
  );
  const retrieved = new Date(evidence.retrieved_at).toLocaleDateString(
    locale === "fr" ? "fr-CA" : "en-CA",
    { year: "numeric", month: "long" }
  );

  if (isDangerous) {
    return (
      <section
        aria-labelledby="regulatory-evidence-heading"
        className={cn(
          "rounded-2xl border border-border/70 bg-muted/30 p-5",
          className
        )}
      >
        <h2
          id="regulatory-evidence-heading"
          className="text-xl font-semibold text-foreground"
        >
          {c.heading}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {c.dangerousNote}
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          <a
            href={datasetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-foreground"
          >
            {c.attribution}
          </a>
          {` — ${c.retrieved} ${retrieved}.`}
        </p>
      </section>
    );
  }

  const isHomeopathic = isHomeopathicProp ?? isHomeopathicEvidence(evidence);
  const frPurposes = dedupeNormalizedStrings(
    (frTranslation?.purposes ?? []).filter(
      (p) => !isCrossContaminatedPurpose(evidence.herb_slug, p)
    )
  );
  const frAdultDoses = filterAdultDoses(frTranslation?.doses, isHomeopathic);
  const frFilteredRisks = dedupeNormalizedStrings(
    (frTranslation?.risks ?? []).filter(
      (r) => !isCrossContaminatedRisk(evidence.herb_slug, r)
    )
  );
  const hasNativeFr =
    locale === "fr" &&
    Boolean(frTranslation) &&
    (frPurposes.length > 0 ||
      frAdultDoses.length > 0 ||
      frFilteredRisks.length > 0);

  const activePurposes = hasNativeFr
    ? frPurposes
    : dedupeNormalizedStrings(
        (evidence.purposes ?? []).filter(
          (p) => !isCrossContaminatedPurpose(evidence.herb_slug, p)
        )
      );
  const adultDoses = hasNativeFr
    ? frAdultDoses
    : filterAdultDoses(evidence.doses, isHomeopathic);
  const filteredRisks = hasNativeFr
    ? frFilteredRisks
    : dedupeNormalizedStrings(
        (evidence.risks ?? []).filter(
          (r) => !isCrossContaminatedRisk(evidence.herb_slug, r)
        )
      );

  const isEnglishFallbackOnFr = locale === "fr" && !hasNativeFr;
  const badgeText = hasNativeFr
    ? frTranslation?.source_kind === "official_hc_fr"
      ? c.officialBadge
      : c.translatedBadge
    : c.verbatimBadge;

  return (
    <section
      aria-labelledby="regulatory-evidence-heading"
      className={cn(
        "rounded-2xl border border-border/70 border-l-4 border-l-primary/50 bg-muted/30 p-5",
        className
      )}
    >
      <p className="mb-2 inline-flex max-w-full rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
        {badgeText}
      </p>
      <h2
        id="regulatory-evidence-heading"
        className="text-xl font-semibold text-foreground"
      >
        {c.heading}
      </h2>
      <p className="measure mt-2 text-sm leading-relaxed text-muted-foreground">
        {c.intro}
      </p>

      {isHomeopathic && (
        <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200">
          {c.homeopathicNote}
        </p>
      )}

      {(() => {
        const lists = (
          <>
            {activePurposes.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-semibold text-foreground">
                  {c.purposes}
                </h3>
                <ul
                  lang={isEnglishFallbackOnFr ? "en" : undefined}
                  className="mt-2 space-y-1.5"
                >
                  {activePurposes.slice(0, 6).map((p) => (
                    <li
                      key={p}
                      className="border-l-2 border-primary/30 pl-3 text-sm leading-relaxed text-muted-foreground"
                    >
                      {cleanQuotedText(p)}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {adultDoses.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-semibold text-foreground">
                  {c.doses}
                </h3>
                <ul
                  lang={isEnglishFallbackOnFr ? "en" : undefined}
                  className="mt-2 flex flex-wrap gap-2"
                >
                  {adultDoses.slice(0, 6).map((d) => {
                    const localizedPop = localizeDosePopulation(
                      d.population,
                      locale
                    );
                    return (
                      <li
                        key={`${d.text}-${d.population ?? ""}`}
                        className="rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground"
                      >
                        {formatDoseText(d.text, hasNativeFr ? "fr" : "en")}
                        {localizedPop ? (
                          <span lang={isEnglishFallbackOnFr ? "fr" : undefined}>
                            {` · ${localizedPop}`}
                          </span>
                        ) : null}
                        {typeof d.age_minimum === "number" &&
                        d.age_minimum >= 18
                          ? ` · ${d.age_minimum}+`
                          : ""}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {filteredRisks.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-semibold text-foreground">
                  {c.risks}
                </h3>
                <ul
                  lang={isEnglishFallbackOnFr ? "en" : undefined}
                  className="mt-2 space-y-1.5"
                >
                  {filteredRisks.slice(0, 5).map((r) => (
                    <li
                      key={r}
                      className="border-l-2 border-amber-500/40 pl-3 text-sm leading-relaxed text-muted-foreground"
                    >
                      {cleanQuotedText(r)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        );
        // On /fr with native French translations, render directly open.
        // Without native French, keep the quoted English source collapsed under
        // an explicit language notice so the French page stays readable.
        if (!isEnglishFallbackOnFr || !c.verbatimNote) return lists;
        return (
          <>
            <p className="mt-3 rounded-lg bg-muted/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
              {c.verbatimNote}
            </p>
            <details className="mt-3 rounded-lg border border-border/60">
              <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-foreground">
                {c.expandLabel}
              </summary>
              <div className="px-3 pb-1">{lists}</div>
            </details>
          </>
        );
      })()}

      <p className="mt-4 text-xs text-muted-foreground">
        {c.products(evidence.products_sampled)}{" "}
        <a
          href={datasetUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-foreground"
        >
          {c.attribution}
        </a>
        {` — ${c.retrieved} ${retrieved}.`}
      </p>
    </section>
  );
}
