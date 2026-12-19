"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useLocale } from "next-intl";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  Copy,
  Layers,
  Plus,
  Printer,
  ShieldCheck,
  Sprout,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApothecaryEmptyIllustration } from "@/components/graphics/apothecary-empty-illustration";
import { PrintSafetyFooter } from "@/components/shared/print-safety-footer";
import { QrCodeSvg } from "@/components/shared/qr-code-svg";
import { OPEN_DATA_DATASET_VERSION } from "@/lib/open-data/version";
import {
  isDangerousHerb,
  matchDangerousHerbInput,
  type DangerousHerb,
} from "@/lib/data/dangerous-herbs";
import { getGarden } from "@/lib/garden/local-garden";
import { readSessionStack } from "@/lib/garden/regimen-sync";
import {
  SURGERY_HERB_RULES,
  buildSurgeryWashoutPlan,
  getSurgeryRuleSource,
  matchSurgeryHerb,
  type WashoutCategory,
} from "@/lib/interactions/surgery-washout";

function defaultSurgeryDateIso(): string {
  const dt = new Date(Date.now() + 21 * 86_400_000);
  return dt.toISOString().slice(0, 10);
}

function categoryLabel(cat: WashoutCategory, fr: boolean): string {
  if (fr) {
    switch (cat) {
      case "bleeding":
        return "Risque hémorragique";
      case "sedation":
        return "Sédation / anesthésie";
      case "metabolism":
        return "Enzymes CYP450 / P-gp";
      case "cardiovascular":
        return "Pression artérielle / cœur";
      case "glycemic":
        return "Glycémie / jeûne opératoire";
    }
  }
  switch (cat) {
    case "bleeding":
      return "Bleeding risk";
    case "sedation":
      return "Anesthesia / sedation overlap";
    case "metabolism":
      return "CYP450 drug clearance";
    case "cardiovascular":
      return "Blood pressure / heart rhythm";
    case "glycemic":
      return "Blood sugar during fasting";
  }
}

interface SurgerySupplementItem {
  name: string;
  preparation: string;
  dose: string;
  lastUsed: string;
}

export function SurgeryPlannerClient() {
  const fr = useLocale() === "fr";
  const [surgeryDate, setSurgeryDate] = useState("");
  const [unknownOrUrgent, setUnknownOrUrgent] = useState(false);
  const [items, setItems] = useState<SurgerySupplementItem[]>([]);
  const [isSampleMode, setIsSampleMode] = useState(false);
  const [draft, setDraft] = useState("");
  const [herbSuggestions, setHerbSuggestions] = useState<
    Array<{
      slug: string;
      name: string;
      scientific_name: string;
      isDangerous?: boolean;
    }>
  >([]);
  const [herbFocused, setHerbFocused] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const suggestionAbortRef = useRef<AbortController | null>(null);
  const [gardenHerbsAvailable, setGardenHerbsAvailable] = useState<string[]>(
    []
  );
  const [stackHerbsAvailable, setStackHerbsAvailable] = useState<string[]>([]);
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const gardenNames = getGarden()
        .filter((g) => g && g.slug && g.name && !isDangerousHerb(g.slug))
        .map((g) => g.name)
        .slice(0, 12);
      const stackNames = readSessionStack().herbs.slice(0, 12);
      setGardenHerbsAvailable(gardenNames);
      setStackHerbsAvailable(stackNames);

      const qs = new URLSearchParams(window.location.search);
      const from = qs.get("from");
      const queryHerbs = (qs.get("herb") ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s.length >= 2);
      const sourceNames = [
        ...(from === "garden"
          ? gardenNames
          : from === "stack"
            ? stackNames
            : []),
        ...queryHerbs,
      ];
      if (sourceNames.length > 0) {
        setItems((prev) => {
          const seen = new Set(prev.map((x) => x.name.toLowerCase()));
          const next = [...prev];
          for (const n of sourceNames) {
            if (next.length >= 12) break;
            if (!seen.has(n.toLowerCase())) {
              seen.add(n.toLowerCase());
              next.push({ name: n, preparation: "", dose: "", lastUsed: "" });
            }
          }
          return next;
        });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const importNames = (names: ReadonlyArray<string>) => {
    setIsSampleMode(false);
    setItems((prev) => {
      const seen = new Set(prev.map((x) => x.name.toLowerCase()));
      const next = [...prev];
      for (const n of names) {
        if (next.length >= 12) break;
        const clean = n.trim();
        if (clean && !seen.has(clean.toLowerCase())) {
          seen.add(clean.toLowerCase());
          next.push({ name: clean, preparation: "", dose: "", lastUsed: "" });
        }
      }
      return next;
    });
  };

  const addHerb = (name: string) => {
    const clean = name.trim();
    if (!clean || items.length >= 12) return;
    if (items.some((h) => h.name.toLowerCase() === clean.toLowerCase())) return;
    setIsSampleMode(false);
    setItems([
      ...items,
      { name: clean, preparation: "", dose: "", lastUsed: "" },
    ]);
  };

  useEffect(() => {
    const query = draft.trim();
    suggestionAbortRef.current?.abort();
    if (query.length < 2 || items.length >= 12) {
      return;
    }
    const controller = new AbortController();
    suggestionAbortRef.current = controller;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/herbs/search?q=${encodeURIComponent(query)}&locale=${fr ? "fr" : "en"}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          setHerbSuggestions([]);
          return;
        }
        const rows = (await res.json()) as Array<{
          slug?: string;
          name?: string;
          scientific_name?: string;
          isDangerous?: boolean;
        }>;
        if (!Array.isArray(rows)) {
          setHerbSuggestions([]);
          return;
        }
        const existingLower = new Set(items.map((x) => x.name.toLowerCase()));
        setHerbSuggestions(
          rows
            .filter(
              (
                r
              ): r is {
                slug: string;
                name: string;
                scientific_name: string;
                isDangerous?: boolean;
              } =>
                typeof r.slug === "string" &&
                typeof r.name === "string" &&
                !existingLower.has(r.name.toLowerCase())
            )
            .slice(0, 6)
        );
        setActiveSuggestionIdx(-1);
      } catch {
        setHerbSuggestions([]);
      }
    }, 220);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [draft, fr, items]);

  const updateItemField = (
    name: string,
    field: "preparation" | "dose" | "lastUsed",
    value: string
  ) => {
    setIsSampleMode(false);
    setItems((prev) =>
      prev.map((item) =>
        item.name === name ? { ...item, [field]: value } : item
      )
    );
  };

  const loadSampleChecklist = () => {
    setUnknownOrUrgent(false);
    setSurgeryDate(defaultSurgeryDateIso());
    setItems([
      {
        name: fr ? "Ginkgo biloba" : "Ginkgo Biloba",
        preparation: fr
          ? "Extrait standardisé 50:1"
          : "Standardized extract 50:1",
        dose: fr ? "120 mg / jour" : "120 mg / day",
        lastUsed: "",
      },
      {
        name: fr ? "Ail" : "Garlic",
        preparation: fr ? "Gélule ail vieilli" : "Aged garlic capsule",
        dose: fr ? "600 mg / jour" : "600 mg / day",
        lastUsed: "",
      },
      {
        name: fr ? "Valériane" : "Valerian",
        preparation: fr ? "Infusion" : "Tea infusion",
        dose: fr ? "1 tasse le soir" : "1 cup evening",
        lastUsed: "",
      },
    ]);
    setIsSampleMode(true);
  };

  const partitionedItems = useMemo(() => {
    const safeItems: SurgerySupplementItem[] = [];
    const quarantinedEntries: Array<{
      item: SurgerySupplementItem;
      slug: string;
      entry: DangerousHerb;
    }> = [];
    for (const item of items) {
      const hit = matchDangerousHerbInput(item.name);
      if (hit) {
        quarantinedEntries.push({
          item,
          slug: hit.slug,
          entry: hit.entry,
        });
      } else {
        safeItems.push(item);
      }
    }
    return { safeItems, quarantinedEntries };
  }, [items]);

  const visibleHerbSuggestions =
    draft.trim().length >= 2 && items.length < 12 ? herbSuggestions : [];

  const herbNames = useMemo(
    () => partitionedItems.safeItems.map((i) => i.name),
    [partitionedItems.safeItems]
  );
  const itemMeta = useMemo(() => {
    const bySlug = new Map<string, SurgerySupplementItem>();
    const byRaw = new Map<string, SurgerySupplementItem>();
    for (const item of partitionedItems.safeItems) {
      const clean = item.name.trim().toLowerCase();
      if (clean && !byRaw.has(clean)) {
        byRaw.set(clean, item);
      }
      const rule = matchSurgeryHerb(item.name);
      if (rule && !bySlug.has(rule.slug)) {
        bySlug.set(rule.slug, item);
      }
    }
    return { bySlug, byRaw };
  }, [partitionedItems.safeItems]);
  const plan = useMemo(
    () =>
      buildSurgeryWashoutPlan(
        unknownOrUrgent ? "UNKNOWN" : surgeryDate,
        herbNames
      ),
    [unknownOrUrgent, surgeryDate, herbNames]
  );
  const isPastSurgeryDate =
    plan !== null &&
    !plan.isUnknownOrUrgent &&
    plan.daysUntilSurgery !== null &&
    plan.daysUntilSurgery < 0;
  const generatedIso = new Date().toISOString().slice(0, 10);

  const formatItemDetails = (entry?: SurgerySupplementItem): string => {
    if (!entry) return "";
    return [
      entry.preparation &&
        `${fr ? "Forme" : "Form"}: ${entry.preparation.trim()}`,
      entry.dose && `${fr ? "Dose" : "Dose"}: ${entry.dose.trim()}`,
      entry.lastUsed &&
        `${fr ? "Dernière prise" : "Last used"}: ${entry.lastUsed.trim()}`,
    ]
      .filter(Boolean)
      .join(" · ");
  };

  const handleCopySummary = async () => {
    if (!plan) return;
    const header = plan.isUnknownOrUrgent
      ? fr
        ? `Liste préopératoire HerbAlly (chirurgie urgente / date non fixée) — ${generatedIso}`
        : `HerbAlly Pre-Surgery Supplement Checklist (urgent / unscheduled) — ${generatedIso}`
      : fr
        ? `Liste préopératoire HerbAlly — Intervention : ${surgeryDate} (généré le ${generatedIso})`
        : `HerbAlly Pre-Surgery Supplement Checklist — Surgery: ${surgeryDate} (generated ${generatedIso})`;

    const lines: string[] = [header, ""];
    if (partitionedItems.quarantinedEntries.length > 0) {
      lines.push(
        fr
          ? "ALERTE CRITIQUE — PLANTE EN QUARANTAINE TOXICOLOGIQUE (NE PAS CONSOMMER) :"
          : "CRITICAL SAFETY ALERT — TOXICOLOGICAL QUARANTINE (DO NOT CONSUME):"
      );
      for (const q of partitionedItems.quarantinedEntries) {
        lines.push(
          `- ${q.item.name} (${q.slug}): ${fr ? q.entry.reasonFr : q.entry.reason}`,
          fr
            ? "  Urgence : 911 · CAPQ (Québec) : 1-800-463-5060 · Canada : 1-844-764-7669 · É.-U. : 1-800-222-1222"
            : "  Emergency: 911 · Canada Poison Control: 1-844-764-7669 · Quebec CAPQ: 1-800-463-5060 · US: 1-800-222-1222"
        );
      }
      lines.push("");
    }
    for (const { rule, stopDateIso } of plan.matched) {
      const entry = itemMeta.bySlug.get(rule.slug);
      const details = formatItemDetails(entry);
      const windowLabel = stopDateIso
        ? fr
          ? `À discuter avant le ${stopDateIso} (J-${rule.daysBefore})`
          : `Discuss by ${stopDateIso} (${rule.daysBefore}d reference window)`
        : fr
          ? `Repère : ${rule.daysBefore} jours`
          : `Reference window: ${rule.daysBefore}d`;
      lines.push(
        `- ${fr ? rule.frName : rule.enName} [${categoryLabel(rule.category, fr)}] — ${windowLabel}${details ? ` | ${details}` : ""}`
      );
    }
    for (const unmatchedName of plan.unmatched) {
      const entry = itemMeta.byRaw.get(unmatchedName.trim().toLowerCase());
      const details = formatItemDetails(entry);
      lines.push(`- ${unmatchedName}${details ? ` (${details})` : ""}`);
    }
    lines.push(
      "",
      fr
        ? "Éducatif uniquement (18+) : remettre cette liste complète à l'équipe chirurgicale et d'anesthésie."
        : "Educational aid only (18+): share all items with your surgical and anesthesia team."
    );
    try {
      await navigator.clipboard?.writeText(lines.join("\n"));
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2400);
    } catch {
      setCopiedSummary(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print glass-panel-hero rounded-2xl p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label
              htmlFor="surgery-date-input"
              className="block text-sm font-semibold text-foreground"
            >
              {fr ? "Date prévue de l'intervention" : "Scheduled surgery date"}
            </label>
            <Input
              id="surgery-date-input"
              type="date"
              disabled={unknownOrUrgent}
              value={unknownOrUrgent ? "" : surgeryDate}
              onChange={(e) => {
                setIsSampleMode(false);
                setSurgeryDate(e.target.value);
              }}
              className="mt-1.5 h-11"
            />
            <label className="no-print mt-2 flex min-h-11 cursor-pointer items-center gap-2.5 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={unknownOrUrgent}
                onChange={(e) => {
                  setIsSampleMode(false);
                  setUnknownOrUrgent(e.target.checked);
                }}
                className="size-4 rounded border-border accent-primary"
              />
              <span>
                {fr
                  ? "Date inconnue ou chirurgie urgente (générer la liste pour l'anesthésiste)"
                  : "Unknown date / urgent surgery (generate disclosure checklist without target dates)"}
              </span>
            </label>
          </div>

          <div>
            <label
              htmlFor="surgery-herb-input"
              className="block text-sm font-semibold text-foreground"
            >
              {fr
                ? "Vos plantes, thés ou suppléments actuels"
                : "Your current herbs & supplements"}
            </label>
            <div className="no-print relative mt-1.5 flex gap-2">
              <div className="relative flex-1">
                <Input
                  id="surgery-herb-input"
                  role="combobox"
                  aria-expanded={
                    herbFocused && visibleHerbSuggestions.length > 0
                  }
                  aria-autocomplete="list"
                  aria-controls="surgery-herb-suggestions"
                  value={draft}
                  onFocus={() => setHerbFocused(true)}
                  onBlur={() => {
                    window.setTimeout(() => setHerbFocused(false), 150);
                  }}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setDraft(nextVal);
                    if (nextVal.trim().length < 2) {
                      setHerbSuggestions([]);
                      setActiveSuggestionIdx(-1);
                    }
                  }}
                  placeholder={
                    fr
                      ? "ex. curcuma, ginkgo, ail, millepertuis..."
                      : "e.g. turmeric, ginkgo, garlic, kava..."
                  }
                  onKeyDown={(e) => {
                    if (
                      herbFocused &&
                      visibleHerbSuggestions.length > 0 &&
                      e.key === "ArrowDown"
                    ) {
                      e.preventDefault();
                      setActiveSuggestionIdx((prev) =>
                        prev < visibleHerbSuggestions.length - 1 ? prev + 1 : 0
                      );
                      return;
                    }
                    if (
                      herbFocused &&
                      visibleHerbSuggestions.length > 0 &&
                      e.key === "ArrowUp"
                    ) {
                      e.preventDefault();
                      setActiveSuggestionIdx((prev) =>
                        prev > 0 ? prev - 1 : visibleHerbSuggestions.length - 1
                      );
                      return;
                    }
                    if (e.key === "Escape") {
                      setHerbSuggestions([]);
                      setHerbFocused(false);
                      return;
                    }
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (
                        herbFocused &&
                        activeSuggestionIdx >= 0 &&
                        visibleHerbSuggestions[activeSuggestionIdx]
                      ) {
                        addHerb(
                          visibleHerbSuggestions[activeSuggestionIdx].name
                        );
                        setDraft("");
                        setHerbSuggestions([]);
                        return;
                      }
                      addHerb(draft);
                      setDraft("");
                      setHerbSuggestions([]);
                    }
                  }}
                  className="h-11"
                />
                {herbFocused && visibleHerbSuggestions.length > 0 && (
                  <ul
                    id="surgery-herb-suggestions"
                    role="listbox"
                    className="absolute left-0 right-0 top-12 z-20 max-h-60 overflow-auto rounded-xl border border-border bg-popover p-1 shadow-md"
                  >
                    {visibleHerbSuggestions.map((s, idx) => (
                      <li
                        key={s.slug}
                        role="option"
                        aria-selected={idx === activeSuggestionIdx}
                        onMouseDown={(ev) => {
                          ev.preventDefault();
                          addHerb(s.name);
                          setDraft("");
                          setHerbSuggestions([]);
                          setHerbFocused(false);
                        }}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs ${
                          idx === activeSuggestionIdx
                            ? "bg-accent text-accent-foreground"
                            : "hover:bg-accent/60"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {s.name}
                          </p>
                          <p className="truncate text-[11px] italic text-muted-foreground">
                            {s.scientific_name}
                          </p>
                        </div>
                        {s.isDangerous && (
                          <span className="shrink-0 rounded bg-destructive/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-destructive">
                            {fr ? "Quarantaine" : "Toxic"}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <Button
                type="button"
                variant="secondary"
                className="min-h-11 min-w-11"
                onClick={() => {
                  addHerb(draft);
                  setDraft("");
                  setHerbSuggestions([]);
                }}
                aria-label={fr ? "Ajouter" : "Add herb"}
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Quick add & one-click imports */}
        <div className="no-print mt-4 space-y-2">
          {(gardenHerbsAvailable.length > 0 ||
            stackHerbsAvailable.length > 0) && (
            <div className="flex flex-wrap items-center gap-2 pb-1">
              {gardenHerbsAvailable.length > 0 && (
                <button
                  type="button"
                  onClick={() => importNames(gardenHerbsAvailable)}
                  className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full border-primary/35 bg-primary/10 px-3.5 py-1.5 text-xs font-medium text-primary hover:bg-primary/15"
                >
                  <Sprout className="size-3.5" aria-hidden="true" />
                  <span>
                    {fr
                      ? `Importer Mon Jardin (${gardenHerbsAvailable.length})`
                      : `Import from My Garden (${gardenHerbsAvailable.length})`}
                  </span>
                </button>
              )}
              {stackHerbsAvailable.length > 0 && (
                <button
                  type="button"
                  onClick={() => importNames(stackHerbsAvailable)}
                  className="glass-pill inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-foreground hover:border-primary/40"
                >
                  <Layers
                    className="size-3.5 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    {fr
                      ? `Importer mon bilan (${stackHerbsAvailable.length})`
                      : `Import from My Stack (${stackHerbsAvailable.length})`}
                  </span>
                </button>
              )}
            </div>
          )}
          <p className="text-xs font-medium text-muted-foreground">
            {fr
              ? "Ajout rapide (plantes fréquentes en préopératoire) :"
              : "Quick add common pre-operative herbs:"}
          </p>
          <div className="flex flex-wrap gap-2">
            {SURGERY_HERB_RULES.slice(0, 10).map((r) => (
              <button
                key={r.slug}
                type="button"
                onClick={() => addHerb(fr ? r.frName : r.enName)}
                className="glass-pill inline-flex min-h-11 items-center rounded-full px-3.5 py-2 text-xs text-muted-foreground hover:text-foreground"
              >
                + {fr ? r.frName : r.enName}
              </button>
            ))}
          </div>
        </div>

        {/* Active items with optional preparation, dose & last-used inputs */}
        {items.length > 0 && (
          <div className="mt-4 space-y-2.5 border-t border-border/60 pt-4">
            {items.map((item) => (
              <div
                key={item.name}
                className="rounded-xl border bg-muted/30 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    {item.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSampleMode(false);
                      setItems(items.filter((x) => x.name !== item.name));
                    }}
                    className="no-print inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
                    aria-label={`${fr ? "Retirer" : "Remove"} ${item.name}`}
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <div className="no-print mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label
                      htmlFor={`surgery-prep-${item.name}`}
                      className="block text-[11px] font-medium text-muted-foreground"
                    >
                      {fr ? "Forme / préparation" : "Form / preparation"}
                    </label>
                    <Input
                      id={`surgery-prep-${item.name}`}
                      value={item.preparation}
                      onChange={(e) =>
                        updateItemField(
                          item.name,
                          "preparation",
                          e.target.value
                        )
                      }
                      placeholder={
                        fr ? "ex. gélule, tisane" : "e.g. extract, tea"
                      }
                      className="h-11 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor={`surgery-dose-${item.name}`}
                      className="block text-[11px] font-medium text-muted-foreground"
                    >
                      {fr ? "Dose / fréquence" : "Dose / frequency"}
                    </label>
                    <Input
                      id={`surgery-dose-${item.name}`}
                      value={item.dose}
                      onChange={(e) =>
                        updateItemField(item.name, "dose", e.target.value)
                      }
                      placeholder={
                        fr ? "ex. 500 mg / jour" : "e.g. 500 mg daily"
                      }
                      className="h-11 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor={`surgery-last-${item.name}`}
                      className="block text-[11px] font-medium text-muted-foreground"
                    >
                      {fr ? "Date de dernière prise" : "Last used date"}
                    </label>
                    <Input
                      id={`surgery-last-${item.name}`}
                      type="date"
                      value={item.lastUsed}
                      onChange={(e) =>
                        updateItemField(item.name, "lastUsed", e.target.value)
                      }
                      className="h-11 text-xs"
                    />
                  </div>
                </div>
                {(item.preparation || item.dose || item.lastUsed) && (
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    {[
                      item.preparation &&
                        `${fr ? "Forme" : "Form"}: ${item.preparation}`,
                      item.dose && `${fr ? "Dose" : "Dose"}: ${item.dose}`,
                      item.lastUsed &&
                        `${fr ? "Dernière prise" : "Last used"}: ${item.lastUsed}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {isSampleMode && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200"
        >
          {fr
            ? "Exemple de démonstration — saisissez votre propre date d'intervention et vos suppléments ci-dessous. Ne constitue pas un avis médical personnalisé."
            : "Example data preview — enter your own surgery date and supplements above. Not personalized medical advice."}
        </div>
      )}

      {partitionedItems.quarantinedEntries.length > 0 && (
        <div
          role="alert"
          className="print-sheet space-y-3 rounded-xl border border-destructive/60 bg-destructive/10 p-4 text-xs text-foreground"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 size-5 shrink-0 text-destructive"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-destructive">
                {fr
                  ? "Quarantaine toxicologique — ne pas consommer"
                  : "Toxicological quarantine — do not consume"}
              </p>
              <p className="text-muted-foreground">
                {fr
                  ? "Une plante saisie correspond à une plante toxique ou potentiellement mortelle placée en quarantaine permanente. Signalez toute prise immédiatement à votre équipe médicale ou au centre antipoison."
                  : "One or more entered herbs match a permanently quarantined toxic or potentially fatal botanical. Report any exposure immediately to your medical team or Poison Control."}
              </p>
            </div>
          </div>
          <ul className="space-y-2">
            {partitionedItems.quarantinedEntries.map((q) => (
              <li
                key={`surgery-q-${q.slug}-${q.item.name}`}
                className="space-y-1 rounded-lg border border-destructive/40 bg-background/95 p-3"
              >
                <p className="font-semibold text-foreground">
                  {q.item.name}{" "}
                  <span className="font-mono text-[11px] text-muted-foreground">
                    ({q.slug})
                  </span>
                </p>
                <p className="text-muted-foreground">
                  {fr ? q.entry.reasonFr : q.entry.reason}
                </p>
                <p className="tabular-nums font-medium text-destructive">
                  {fr
                    ? "Urgence : 911 · CAPQ (Québec) : 1-800-463-5060 · Canada : 1-844-764-7669 · É.-U. : 1-800-222-1222"
                    : "Emergency: 911 · Canada Poison Control: 1-844-764-7669 · Quebec CAPQ: 1-800-463-5060 · US: 1-800-222-1222"}
                </p>
                <Link
                  href={`/herbs/${q.slug}`}
                  className="inline-block font-semibold text-destructive hover:underline"
                >
                  {fr
                    ? "Lire l'avis toxicologique →"
                    : "Read toxicological safety notice →"}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!plan || items.length === 0 ? (
        <div className="herbarium-card border-dashed border-[var(--glass-border-outer)] p-6 text-center text-sm text-muted-foreground sm:p-8">
          <ApothecaryEmptyIllustration variant="surgery" className="mb-3" />
          <p className="mx-auto max-w-lg leading-relaxed">
            {fr
              ? "Choisissez la date prévue de votre intervention et ajoutez vos plantes ou suppléments pour préparer une liste de vérification à remettre à votre chirurgien ou anesthésiste."
              : "Select your scheduled surgery date and add any herbs or supplements you take to prepare a review checklist for your surgical or anesthesia team."}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="no-print mt-4 min-h-11 rounded-full px-5"
            onClick={loadSampleChecklist}
          >
            {fr ? "Charger un exemple de liste" : "Load example checklist"}
          </Button>
        </div>
      ) : isPastSurgeryDate ? (
        <div
          role="alert"
          className="herbarium-card border-destructive/40 bg-destructive/5 p-5 text-sm text-destructive sm:p-6"
        >
          {fr
            ? "La date d'intervention sélectionnée est déjà passée. Choisissez aujourd'hui ou une date future (ou cochez « Date inconnue / chirurgie urgente »)."
            : 'The selected surgery date is in the past. Please choose today or a future date (or check "Date unknown / urgent procedure").'}
        </div>
      ) : (
        <div className="print-sheet herbarium-card space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
            <div>
              <h2 className="font-serif text-xl font-medium text-foreground">
                {fr
                  ? "Liste préopératoire des suppléments pour votre équipe chirurgicale"
                  : "Pre-Surgery Supplement Review Checklist for Your Surgical Team"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {plan.isUnknownOrUrgent
                  ? fr
                    ? `Chirurgie urgente / date non fixée · Généré le ${generatedIso} — montrez cette liste immédiatement à l'équipe chirurgicale`
                    : `Unknown / urgent procedure date · Generated ${generatedIso} — disclose directly to your surgical/anesthesia team`
                  : fr
                    ? `Intervention le ${surgeryDate} (${plan.daysUntilSurgery} ${plan.daysUntilSurgery === 1 ? "jour restant" : "jours restants"}) · Généré le ${generatedIso}`
                    : `Surgery date: ${surgeryDate} (${plan.daysUntilSurgery} day${plan.daysUntilSurgery === 1 ? "" : "s"} from today) · Generated ${generatedIso}`}
              </p>
            </div>
            <div className="no-print flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 gap-1.5 rounded-full px-4"
                onClick={() => void handleCopySummary()}
              >
                {copiedSummary ? (
                  <Check className="size-4 text-primary" aria-hidden="true" />
                ) : (
                  <Copy className="size-4" aria-hidden="true" />
                )}
                <span>
                  {copiedSummary
                    ? fr
                      ? "Liste copiée"
                      : "Checklist copied"
                    : fr
                      ? "Copier la liste"
                      : "Copy checklist"}
                </span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 gap-1.5 rounded-full px-4"
                onClick={() => window.print()}
              >
                <Printer className="size-4" aria-hidden="true" />
                {fr ? "Imprimer pour le chirurgien" : "Print for surgeon"}
              </Button>
            </div>
          </div>
          <span className="sr-only" aria-live="polite">
            {copiedSummary
              ? fr
                ? "Liste préopératoire copiée dans le presse-papiers."
                : "Pre-surgery checklist copied to clipboard."
              : ""}
          </span>

          <div className="rounded-lg border border-amber-300 bg-amber-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
            <strong>
              {fr
                ? "Déclarez TOUTES vos plantes, vitamines, tisanes et compléments : "
                : "Disclose ALL herbs, vitamins, teas, and supplements: "}
            </strong>
            {fr
              ? "remettez cette liste complète à votre chirurgien et à votre anesthésiste. Cet outil ne constitue pas une consigne d'arrêt autonome et vous ne devez jamais interrompre un médicament prescrit sans avis médical."
              : "share every bottle and tea with your surgical and anesthesia team. This checklist is not an instruction to stop supplements or prescribed medications independently."}
          </div>

          {plan.matched.length > 0 ? (
            <ul className="space-y-3">
              {plan.matched.map(({ rule, stopDateIso, alreadyPastWindow }) => {
                const entry = itemMeta.bySlug.get(rule.slug);
                const detailsText = formatItemDetails(entry);
                return (
                  <li
                    key={rule.slug}
                    className="glass-card print-keep-together rounded-xl p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <CalendarClock
                          className="size-4 text-primary"
                          aria-hidden="true"
                        />
                        <Link
                          href={`/herbs/${rule.slug}`}
                          className="text-base font-semibold text-foreground hover:text-primary hover:underline"
                        >
                          {fr ? rule.frName : rule.enName}
                        </Link>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {categoryLabel(rule.category, fr)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                          {stopDateIso
                            ? fr
                              ? `À discuter avant le ${stopDateIso} (repère : J-${rule.daysBefore})`
                              : `Discuss with surgical team by ${stopDateIso} (${rule.daysBefore}d reference window)`
                            : fr
                              ? `Repère courant : ${rule.daysBefore} jours (à confirmer d'urgence)`
                              : `Reference review window: ${rule.daysBefore} days (confirm urgently)`}
                        </span>
                        {alreadyPastWindow && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-red-300 bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
                            <AlertTriangle
                              className="size-3"
                              aria-hidden="true"
                            />
                            {fr ? "Délai déjà entamé" : "Window started"}
                          </span>
                        )}
                      </div>
                    </div>
                    {detailsText && (
                      <p className="glass-pill mt-2 inline-flex flex-wrap items-center rounded-lg px-2.5 py-1 text-xs font-medium text-foreground">
                        {detailsText}
                      </p>
                    )}
                    <p className="mt-2 text-sm text-muted-foreground">
                      {fr ? rule.frRationale : rule.enRationale}
                    </p>
                    {(() => {
                      const src = getSurgeryRuleSource(rule.slug);
                      return (
                        <p className="mt-1.5 text-[11px] text-muted-foreground">
                          {fr ? "Source : " : "Source: "}
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline hover:text-foreground"
                          >
                            {fr ? src.labelFr : src.labelEn}
                          </a>
                        </p>
                      );
                    })()}
                  </li>
                );
              })}
            </ul>
          ) : plan.unmatched.length > 0 ? (
            <div
              role="status"
              className="glass-card flex items-start gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50/50 p-4 text-sm text-foreground dark:border-amber-800/80 dark:bg-amber-950/20"
            >
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <span>
                {fr
                  ? "Aucune de ces entrées ne figure dans la liste restreinte de 17 plantes périopératoires ci-dessus — l'absence de correspondance NE signifie PAS sans danger pour la chirurgie. Déclarez chaque plante et supplément à votre chirurgien et anesthésiste."
                  : "Not on HerbAlly's 17-herb perioperative rule list — absence of a match does NOT mean safe for surgery. Disclose every herb and supplement to your surgeon and anesthesiologist."}
              </span>
            </div>
          ) : null}

          {plan.unmatched.length > 0 && (
            <div className="glass-card print-keep-together rounded-xl p-4 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">
                {fr
                  ? "Suppléments sans repère spécifique — à déclarer également :"
                  : "Supplements without a specific checklist entry (still disclose at pre-op):"}
              </p>
              <ul className="mt-2 space-y-1">
                {plan.unmatched.map((unmatchedName) => {
                  const entry = itemMeta.byRaw.get(
                    unmatchedName.trim().toLowerCase()
                  );
                  const detailsText = formatItemDetails(entry);
                  return (
                    <li key={unmatchedName} className="text-foreground/90">
                      <span className="font-medium">{unmatchedName}</span>
                      {detailsText ? (
                        <span className="text-muted-foreground">
                          {" "}
                          — {detailsText}
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck
              className="mt-0.5 size-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              {fr
                ? `Document généré le ${generatedIso} à des fins de discussion préopératoire (aligné sur l'ASA et les cliniques canadiennes, repères courants de 7 à 14 jours selon la plante). Votre chirurgien ou anesthésiste détient l'autorité exclusive sur toute décision d'arrêt ou de maintien ; n'arrêtez jamais un médicament prescrit de vous-même.`
                : `Printable checklist generated ${generatedIso} as an educational aid aligned with ASA patient advisories and Canadian surgical guides (typical 7–14 day review window). Your surgical and anesthesia team retains sole authority on whether and when any supplement is paused — never stop prescribed medications independently.`}
            </span>
          </p>

          <div className="print-keep-together flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-card/60 p-3.5 text-xs text-muted-foreground">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-semibold text-foreground">
                {fr
                  ? `HerbAlly · Open Data v${OPEN_DATA_DATASET_VERSION} · 0/655 paires validées par clinicien`
                  : `HerbAlly · Open Data v${OPEN_DATA_DATASET_VERSION} · 0/655 clinician-signed pairs`}
              </p>
              <p>
                {fr
                  ? "Outil éducatif uniquement · Urgence ingestion toxique Québec CAPQ 1-800-463-5060 · Canada 1-844-764-7669 · É.-U. 1-800-222-1222."
                  : "Educational reference only · Toxic poison emergency: Canada 1-844-764-7669 · Quebec CAPQ 1-800-463-5060 · US 1-800-222-1222."}
              </p>
            </div>
            <QrCodeSvg
              value={
                fr
                  ? "https://herbally.app/fr/surgery-planner"
                  : "https://herbally.app/surgery-planner"
              }
              size={72}
              ariaLabel={
                fr
                  ? "Code QR vers le planificateur préopératoire HerbAlly"
                  : "QR code linking to HerbAlly pre-surgery planner"
              }
            />
          </div>

          <PrintSafetyFooter locale={fr ? "fr" : "en"} />
        </div>
      )}
    </div>
  );
}
