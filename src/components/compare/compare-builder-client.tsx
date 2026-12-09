"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Leaf,
  Scale,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useLocalizedRouter } from "@/components/i18n/use-localized-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  EvidenceGradeBadge,
  type EvidenceLevel,
} from "@/components/herbs/evidence-grade";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import { cn } from "@/lib/utils";

export interface ComparePairSummary {
  slug1: string;
  slug2: string;
  name1: string;
  name2: string;
}

interface HerbOption {
  slug: string;
  name: string;
  nameFr?: string;
  scientific_name?: string;
  evidence_level?: EvidenceLevel | null;
  isDangerous?: boolean;
}

const COMPARE_PRESETS: ReadonlyArray<{
  a: HerbOption;
  b: HerbOption;
}> = [
  {
    a: {
      slug: "turmeric",
      name: "Turmeric",
      nameFr: "Curcuma",
      evidence_level: "A",
    },
    b: {
      slug: "ginger",
      name: "Ginger",
      nameFr: "Gingembre",
      evidence_level: "A",
    },
  },
  {
    a: {
      slug: "ashwagandha",
      name: "Ashwagandha",
      nameFr: "Ashwagandha",
      evidence_level: "A",
    },
    b: {
      slug: "rhodiola",
      name: "Rhodiola",
      nameFr: "Rhodiole",
      evidence_level: "B",
    },
  },
  {
    a: {
      slug: "chamomile",
      name: "Chamomile",
      nameFr: "Camomille",
      evidence_level: "B",
    },
    b: {
      slug: "valerian",
      name: "Valerian",
      nameFr: "Valériane",
      evidence_level: "B",
    },
  },
  {
    a: {
      slug: "lions-mane",
      name: "Lion's Mane",
      nameFr: "Crinière de lion",
      evidence_level: "B",
    },
    b: {
      slug: "reishi",
      name: "Reishi",
      nameFr: "Reishi",
      evidence_level: "B",
    },
  },
];

function HerbSlotPicker({
  id,
  label,
  placeholder,
  value,
  onSelect,
  inputRef,
  fr,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: HerbOption | null;
  onSelect: (next: HerbOption | null) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  fr: boolean;
}) {
  const [query, setQuery] = useState(value?.name ?? "");
  const [options, setOptions] = useState<HerbOption[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [prevValueSlug, setPrevValueSlug] = useState(value?.slug ?? "");
  const containerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  if ((value?.slug ?? "") !== prevValueSlug) {
    setPrevValueSlug(value?.slug ?? "");
    setQuery(value?.name ?? "");
  }

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!open || trimmed.length < 2) {
      abortRef.current?.abort();
      return;
    }
    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      try {
        const res = await fetch(
          `/api/herbs/search?q=${encodeURIComponent(trimmed)}&limit=7&locale=${fr ? "fr" : "en"}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          if (abortRef.current === controller) setOptions([]);
          return;
        }
        const data = await res.json();
        const rows = (
          Array.isArray(data) ? data : (data?.herbs ?? [])
        ) as HerbOption[];
        if (abortRef.current === controller) {
          setOptions(rows.slice(0, 7));
          setActiveIdx(0);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (abortRef.current === controller) setOptions([]);
      } finally {
        if (abortRef.current === controller) setLoading(false);
      }
    }, 150);

    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [open, query, fr]);

  const pickOption = (opt: HerbOption) => {
    onSelect(opt);
    setQuery(opt.name);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative flex-1 space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
      >
        {label}
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-expanded={open && query.trim().length >= 2}
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
          aria-activedescendant={
            open && options.length > 0 && activeIdx >= 0
              ? `${id}-option-${activeIdx}`
              : undefined
          }
          value={query}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            setOpen(true);
            if (!next.trim() || (value && next !== value.name)) {
              onSelect(null);
            }
          }}
          onKeyDown={(e) => {
            if (!open || options.length === 0) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIdx((prev) => (prev + 1) % options.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIdx(
                (prev) => (prev - 1 + options.length) % options.length
              );
            } else if (e.key === "Enter") {
              const chosen = options[activeIdx];
              if (chosen) {
                e.preventDefault();
                pickOption(chosen);
              }
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          className="h-11 pl-9 pr-9"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              onSelect(null);
              setOptions([]);
            }}
            aria-label={fr ? `Effacer ${label}` : `Clear ${label}`}
            className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && query.trim().length >= 2 && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          className="glass-popover absolute left-0 right-0 top-full z-40 mt-1.5 max-h-64 overflow-y-auto rounded-2xl p-1.5 shadow-xl"
        >
          {loading ? (
            <p className="px-3 py-2 text-xs text-muted-foreground">
              {fr ? "Recherche..." : "Searching..."}
            </p>
          ) : options.length === 0 ? (
            <p className="px-3 py-2 text-xs text-muted-foreground">
              {fr ? "Aucune plante trouvée." : "No matching herb found."}
            </p>
          ) : (
            options.map((opt, idx) => {
              const blocked = Boolean(
                opt.isDangerous || isDangerousHerb(opt.slug)
              );
              return (
                <button
                  key={opt.slug}
                  id={`${id}-option-${idx}`}
                  type="button"
                  role="option"
                  disabled={blocked}
                  aria-selected={idx === activeIdx}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    if (blocked) return;
                    pickOption(opt);
                  }}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-65",
                    idx === activeIdx
                      ? "bg-primary/12 text-foreground"
                      : "hover:bg-accent/60"
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{opt.name}</p>
                    {opt.scientific_name && (
                      <p className="truncate text-xs italic text-muted-foreground">
                        {opt.scientific_name}
                      </p>
                    )}
                  </div>
                  {blocked ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-destructive/35 bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold text-destructive">
                      <AlertTriangle className="size-3" aria-hidden="true" />
                      <span>{fr ? "Quarantaine" : "Quarantined"}</span>
                    </span>
                  ) : opt.evidence_level ? (
                    <EvidenceGradeBadge level={opt.evidence_level} />
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

const COMPARE_TOPICS: ReadonlyArray<{
  id:
    | "all"
    | "stress"
    | "inflammation"
    | "metabolic"
    | "brain"
    | "immune"
    | "liver";
  labelEn: string;
  labelFr: string;
  slugs: ReadonlySet<string>;
}> = [
  { id: "all", labelEn: "All topics", labelFr: "Tous", slugs: new Set() },
  {
    id: "stress",
    labelEn: "Stress & sleep",
    labelFr: "Stress & sommeil",
    slugs: new Set([
      "ashwagandha",
      "rhodiola",
      "chamomile",
      "valerian",
      "lavender",
      "passionflower",
      "lemon-balm",
      "hops",
      "skullcap",
      "kava",
      "st-johns-wort",
      "saffron",
      "holy-basil",
      "vervain",
      "maca",
    ]),
  },
  {
    id: "inflammation",
    labelEn: "Pain & inflammation",
    labelFr: "Douleur & inflammation",
    slugs: new Set([
      "turmeric",
      "curcumin",
      "ginger",
      "boswellia",
      "devils-claw",
      "feverfew",
      "calendula",
      "aloe-vera",
      "omega3-cardiovasc",
    ]),
  },
  {
    id: "metabolic",
    labelEn: "Heart & metabolic",
    labelFr: "Coeur & métabolisme",
    slugs: new Set([
      "berberine",
      "cinnamon",
      "fenugreek",
      "gymnema",
      "bitter-melon-metabolic",
      "garlic",
      "hawthorn",
      "hibiscus-sabdariffa",
      "green-tea",
      "olive-leaf",
      "psyllium",
    ]),
  },
  {
    id: "brain",
    labelEn: "Brain & mushrooms",
    labelFr: "Cerveau & champignons",
    slugs: new Set([
      "lions-mane",
      "reishi",
      "cordyceps",
      "chaga",
      "turkey-tail",
      "bacopa",
      "ginkgo-biloba",
      "gotu-kola",
      "ginseng",
      "american-ginseng",
      "bilberry",
    ]),
  },
  {
    id: "immune",
    labelEn: "Immune & gut",
    labelFr: "Immunité & digestion",
    slugs: new Set([
      "echinacea",
      "elderberry",
      "astragalus",
      "andrographis",
      "goldenseal",
      "peppermint",
      "fennel",
      "licorice-root",
      "slippery-elm",
      "marshmallow-root",
      "moringa",
      "spirulina",
      "chlorella",
    ]),
  },
  {
    id: "liver",
    labelEn: "Liver & hormonal",
    labelFr: "Foie & équilibre hormonal",
    slugs: new Set([
      "milk-thistle",
      "dandelion",
      "artichoke",
      "schisandra",
      "burdock-seed",
      "black-cohosh",
      "red-clover",
      "vitex",
      "dong-quai",
      "saw-palmetto",
      "pygeum",
      "pumpkin-seed",
      "nettle",
      "cranberry",
    ]),
  },
];

function CompareUrlPrefill({
  onPrefill,
}: {
  onPrefill: (slug: string, name: string) => void;
}) {
  const searchParams = useSearchParams();
  const slug = searchParams.get("herb")?.trim() || "";
  const name = searchParams.get("name")?.trim() || slug;

  useEffect(() => {
    if (!slug) return;
    const timer = window.setTimeout(() => onPrefill(slug, name), 0);
    return () => window.clearTimeout(timer);
  }, [slug, name, onPrefill]);

  return null;
}

export function CompareBuilderClient({
  pairs,
}: {
  pairs: ReadonlyArray<ComparePairSummary>;
}) {
  const fr = useLocale() === "fr";
  const router = useLocalizedRouter();

  const [herbA, setHerbA] = useState<HerbOption | null>(null);
  const [herbB, setHerbB] = useState<HerbOption | null>(null);
  const [pairFilter, setPairFilter] = useState("");
  const [activeTopic, setActiveTopic] =
    useState<(typeof COMPARE_TOPICS)[number]["id"]>("all");
  const herbBInputRef = useRef<HTMLInputElement | null>(null);
  const hasPrefilledRef = useRef(false);

  const handleUrlPrefill = useCallback((slug: string, name: string) => {
    if (hasPrefilledRef.current || isDangerousHerb(slug)) return;
    hasPrefilledRef.current = true;
    setHerbA((prev) => prev ?? { slug, name });
    window.setTimeout(() => herbBInputRef.current?.focus(), 60);
  }, []);

  const sameHerbSelected = Boolean(herbA && herbB && herbA.slug === herbB.slug);
  const hasDangerousSelected = Boolean(
    (herbA && (herbA.isDangerous || isDangerousHerb(herbA.slug))) ||
    (herbB && (herbB.isDangerous || isDangerousHerb(herbB.slug)))
  );
  const canCompare = Boolean(
    herbA && herbB && !sameHerbSelected && !hasDangerousSelected
  );

  const filteredPairs = useMemo(() => {
    const q = pairFilter.trim().toLowerCase();
    const topicConfig = COMPARE_TOPICS.find((t) => t.id === activeTopic);
    return pairs.filter((p) => {
      if (
        topicConfig &&
        topicConfig.id !== "all" &&
        !topicConfig.slugs.has(p.slug1) &&
        !topicConfig.slugs.has(p.slug2)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.name1.toLowerCase().includes(q) ||
        p.name2.toLowerCase().includes(q) ||
        p.slug1.includes(q) ||
        p.slug2.includes(q)
      );
    });
  }, [activeTopic, pairFilter, pairs]);

  const handleCompare = () => {
    if (!canCompare || !herbA || !herbB) return;
    router.push(`/compare/${herbA.slug}/vs/${herbB.slug}`);
  };

  return (
    <div className="space-y-8">
      <Suspense fallback={null}>
        <CompareUrlPrefill onPrefill={handleUrlPrefill} />
      </Suspense>
      {/* Interactive Custom Comparator Studio */}
      <section
        aria-labelledby="custom-compare-heading"
        className="glass-panel-hero rounded-3xl p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="eyebrow inline-flex items-center gap-1.5 text-primary">
              <Sparkles className="size-3.5" aria-hidden="true" />
              {fr ? "Comparateur libre" : "Custom comparator studio"}
            </p>
            <h2
              id="custom-compare-heading"
              className="mt-1 font-display text-lg font-semibold text-foreground sm:text-xl"
            >
              {fr
                ? "Comparez n'importe quelles deux plantes côte à côte"
                : "Compare any two herbs in the HerbAlly library"}
            </h2>
          </div>
          <span className="glass-pill rounded-full px-3 py-1 text-xs font-medium text-muted-foreground">
            <Scale
              className="mr-1.5 inline size-3.5 text-primary"
              aria-hidden="true"
            />
            {fr ? "3 100+ plantes" : "3,100+ monographs"}
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <HerbSlotPicker
            id="compare-herb-a"
            label={fr ? "Première plante" : "First herb"}
            placeholder={
              fr
                ? "ex. Curcuma, Ashwagandha..."
                : "e.g. Turmeric, Ashwagandha..."
            }
            value={herbA}
            onSelect={setHerbA}
            fr={fr}
          />

          <div className="flex justify-center sm:pb-0.5">
            <button
              type="button"
              onClick={() => {
                const nextA = herbB;
                const nextB = herbA;
                setHerbA(nextA);
                setHerbB(nextB);
              }}
              aria-label={fr ? "Inverser les deux plantes" : "Swap herbs"}
              className="glass-pill inline-flex size-11 items-center justify-center rounded-full text-foreground transition-transform hover:scale-105"
            >
              <ArrowLeftRight
                className="size-4 text-primary"
                aria-hidden="true"
              />
            </button>
          </div>

          <HerbSlotPicker
            id="compare-herb-b"
            label={fr ? "Seconde plante" : "Second herb"}
            placeholder={
              fr ? "ex. Gingembre, Rhodiola..." : "e.g. Ginger, Rhodiola..."
            }
            value={herbB}
            onSelect={setHerbB}
            inputRef={herbBInputRef}
            fr={fr}
          />

          <Button
            type="button"
            onClick={handleCompare}
            disabled={!canCompare}
            className="min-h-11 shrink-0 gap-2 rounded-full px-5 sm:mb-0"
          >
            <span>{fr ? "Comparer" : "Compare side-by-side"}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </div>

        {sameHerbSelected && (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200"
          >
            {fr
              ? "Sélectionnez deux plantes différentes pour lancer une comparaison."
              : "Choose two different herbs to run a side-by-side comparison."}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {fr ? "Essais rapides :" : "Quick presets:"}
          </span>
          {COMPARE_PRESETS.map((preset) => {
            const labelA =
              fr && preset.a.nameFr ? preset.a.nameFr : preset.a.name;
            const labelB =
              fr && preset.b.nameFr ? preset.b.nameFr : preset.b.name;
            return (
              <button
                key={`${preset.a.slug}-${preset.b.slug}`}
                type="button"
                onClick={() => {
                  setHerbA({ ...preset.a, name: labelA });
                  setHerbB({ ...preset.b, name: labelB });
                }}
                className="glass-pill inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-foreground"
              >
                <Leaf className="size-3 text-primary" aria-hidden="true" />
                <span>
                  {labelA} {fr ? "vs" : "vs"} {labelB}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filterable Curated Comparisons */}
      <section
        aria-labelledby="curated-comparisons-heading"
        className="space-y-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="curated-comparisons-heading"
              className="font-display text-lg font-semibold text-foreground"
            >
              {fr ? "Comparaisons les plus consultées" : "Popular comparisons"}
            </h2>
            <p className="text-xs text-muted-foreground">
              {fr
                ? `${filteredPairs.length} sur ${pairs.length} paires affichées`
                : `Showing ${filteredPairs.length} of ${pairs.length} comparison pairs`}
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={pairFilter}
              onChange={(e) => setPairFilter(e.target.value)}
              aria-label={
                fr ? "Filtrer les comparaisons" : "Filter comparisons"
              }
              placeholder={
                fr
                  ? "Filtrer (ex. curcuma, valériane)..."
                  : "Filter (e.g. turmeric, valerian)..."
              }
              className="h-10 pl-9"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {COMPARE_TOPICS.map((topic) => {
            const active = activeTopic === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveTopic(topic.id)}
                className={cn(
                  "inline-flex min-h-10 max-w-full items-center rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-normal leading-snug transition-all",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-[0_4px_14px_-4px_var(--glass-glow)]"
                    : "glass-pill text-muted-foreground hover:text-foreground"
                )}
              >
                {fr ? topic.labelFr : topic.labelEn}
              </button>
            );
          })}
        </div>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filteredPairs.map(({ slug1, slug2, name1, name2 }) => (
            <li key={`${slug1}-${slug2}`} className="min-w-0">
              <Link
                href={`/compare/${slug1}/vs/${slug2}`}
                className="herbarium-card glass-card-interactive group block h-full space-y-2 p-4 text-card-foreground"
              >
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
                  <span className="glass-pill inline-flex items-center rounded-full px-2.5 py-0.5 text-foreground">
                    {name1}
                  </span>
                  <span className="text-muted-foreground">
                    {fr ? "contre" : "vs"}
                  </span>
                  <span className="glass-pill inline-flex items-center rounded-full px-2.5 py-0.5 text-foreground">
                    {name2}
                  </span>
                </div>
                <p className="text-sm font-medium text-foreground group-hover:text-primary">
                  {fr
                    ? `${name1} ou ${name2} : quelles différences ?`
                    : `${name1} vs ${name2}: what's the difference?`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
