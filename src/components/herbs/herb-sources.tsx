import { HerbSourcesView } from "@/components/herbs/herb-sources-view";
import { partitionSources } from "@/lib/herbs/partition-sources";

export { partitionSources };

export function HerbSources({
  sources,
  lastChecked,
  label = "Sources checked for this entry",
  checkedLabel = "Last checked",
  countLabel = (n: number) => `${n} independent sources`,
  taxonomyLabel = "Botanical identity confirmed via:",
  historicalLabel = "Historical archival texts (pre-modern, not clinical evidence):",
  note = "Cross-checked against these sources; where nothing was found, the page says so rather than filling the gap.",
  locale = "en",
}: {
  sources: string[];
  lastChecked?: string | null;
  label?: string;
  checkedLabel?: string;
  countLabel?: (n: number) => string;
  taxonomyLabel?: string;
  historicalLabel?: string;
  note?: string;
  locale?: "en" | "fr";
}) {
  const { referenceSources, taxonomySources, historicalSources } =
    partitionSources(sources);
  if (
    referenceSources.length === 0 &&
    taxonomySources.length === 0 &&
    historicalSources.length === 0
  ) {
    return null;
  }

  const parsedDate = lastChecked ? new Date(lastChecked) : null;
  const date =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toISOString().slice(0, 10)
      : null;

  return (
    <HerbSourcesView
      referenceSources={referenceSources}
      taxonomySources={taxonomySources}
      historicalSources={historicalSources}
      countText={countLabel(referenceSources.length)}
      date={date}
      label={label}
      checkedLabel={checkedLabel}
      taxonomyLabel={taxonomyLabel}
      historicalLabel={historicalLabel}
      note={note}
      locale={locale}
    />
  );
}
