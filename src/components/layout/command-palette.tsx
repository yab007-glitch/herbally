"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calculator,
  CalendarClock,
  Code2,
  Compass,
  Database,
  FileEdit,
  Globe,
  Layers,
  Leaf,
  MessageCircle,
  Moon,
  Pill,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  Stethoscope,
  Sun,
  X,
} from "lucide-react";
import { useLocalizedRouter } from "@/components/i18n/use-localized-router";
import { useSetLocale } from "@/components/i18n/use-set-locale";
import { useTheme } from "@/components/theme/use-theme";
import { GUIDE_SEARCH_INDEX } from "@/lib/guides/guide-search-index";
import { cn } from "@/lib/utils";

type PaletteEvidenceLevel = "A" | "B" | "C" | "D" | "Traditional" | string;

interface HerbHit {
  id: string;
  name: string;
  slug: string;
  scientific_name: string;
  evidence_level: PaletteEvidenceLevel | null;
  isDangerous?: boolean;
}

interface PaletteItem {
  id: string;
  group: "herb" | "guide" | "tool" | "medication" | "action";
  title: string;
  subtitle?: string;
  href?: string;
  keywords?: string;
  badge?: PaletteEvidenceLevel | null;
  isDangerous?: boolean;
  icon: typeof Search;
  actionId?: "theme" | "locale";
}

const TOOL_ITEMS: ReadonlyArray<{
  id: string;
  href: string;
  titleEn: string;
  titleFr: string;
  subEn: string;
  subFr: string;
  keywords: string;
  icon: typeof Search;
}> = [
  {
    id: "tool-interactions",
    href: "/herb-drug-interactions",
    titleEn: "Herb–Drug Interaction Checker",
    titleFr: "Vérificateur d'interactions plante-médicament",
    subEn: "Check any herb against a prescription drug",
    subFr: "Vérifier une plante avec un médicament",
    keywords: "checker interactions safety warfarin aspirin",
    icon: ShieldAlert,
  },
  {
    id: "tool-stack",
    href: "/herb-drug-interactions#stack-checker",
    titleEn: "Full-Stack Safety Screening",
    titleFr: "Bilan multi-plantes et ordonnances",
    subEn: "Screen up to 10 herbs × 10 medications at once",
    subFr: "Analyser jusqu'à 10 plantes × 10 médicaments",
    keywords: "stack matrix multi multiple drugs pharmacist brief",
    icon: Layers,
  },
  {
    id: "tool-garden",
    href: "/garden",
    titleEn: "My Garden Regimen & Safety Hub",
    titleFr: "Mon Jardin & Bilan personnel",
    subEn: "Saved herbs, session medications & live alerts",
    subFr: "Plantes enregistrées, médicaments et signaux",
    keywords: "garden saved personal stack notes alerts",
    icon: Sprout,
  },
  {
    id: "tool-compare",
    href: "/compare",
    titleEn: "Compare Any Two Herbs",
    titleFr: "Comparer deux plantes",
    subEn: "Side-by-side uses, dosing, safety & evidence",
    subFr: "Comparaison côte à côte, posologie et sécurité",
    keywords: "compare vs difference turmeric ginger ashwagandha",
    icon: Scale,
  },
  {
    id: "tool-surgery",
    href: "/surgery-planner",
    titleEn: "Pre-Surgery Supplement Planner",
    titleFr: "Planificateur pré-chirurgical",
    subEn: "Washout timelines & anesthesia disclosure sheet",
    subFr: "Délais d'arrêt et fiche pour l'anesthésiste",
    keywords: "surgery operation washout anesthesia bleeding",
    icon: CalendarClock,
  },
  {
    id: "tool-npn",
    href: "/npn-checker",
    titleEn: "Health Canada NPN Decoder",
    titleFr: "Décodeur NPN Santé Canada",
    subEn: "Look up official LNHPD licence & cautions",
    subFr: "Consulter la licence officielle BDPSNH",
    keywords: "npn health canada din-hm bottle licence",
    icon: ShieldCheck,
  },
  {
    id: "tool-calc",
    href: "/calculator",
    titleEn: "Adult Dose Reference (18+)",
    titleFr: "Référence posologique adulte (18+)",
    subEn: "Unscaled adult monograph reference amounts",
    subFr: "Doses de référence monographiques adultes",
    keywords: "dose dosage calculator adult monograph",
    icon: Calculator,
  },
  {
    id: "tool-meds",
    href: "/medications",
    titleEn: "Medications A–Z Directory",
    titleFr: "Répertoire Médicaments A–Z",
    subEn: "Reverse lookup by prescription drug or class",
    subFr: "Recherche par médicament ou classe thérapeutique",
    keywords: "medications drugs prescriptions rx",
    icon: Pill,
  },
  {
    id: "tool-symptoms",
    href: "/symptoms",
    titleEn: "Browse Herbs by Symptom",
    titleFr: "Plantes par symptôme",
    subEn: "Explore studied botanicals across 50+ topics",
    subFr: "Explorer les plantes étudiées par symptôme",
    keywords: "symptom sleep anxiety digestion stress energy",
    icon: Stethoscope,
  },
  {
    id: "tool-herbalist",
    href: "/herbalist",
    titleEn: "Virtual Herbalist (AI)",
    titleFr: "Herboriste Virtuel (IA)",
    subEn: "Educational Q&A grounded in HerbAlly citations",
    subFr: "Questions éducatives appuyées sur nos sources",
    keywords: "ai chat assistant herbalist question",
    icon: MessageCircle,
  },
  {
    id: "tool-herbs",
    href: "/herbs",
    titleEn: "Medicinal Herbs Database",
    titleFr: "Base de données des plantes",
    subEn: "3,100+ referenced profiles & monographs",
    subFr: "Plus de 3 100 fiches sourcées",
    keywords: "directory herbs monographs botanicals explore",
    icon: Compass,
  },
  {
    id: "tool-guides",
    href: "/guides",
    titleEn: "Safety & Evidence Guides",
    titleFr: "Guides sécurité & preuves",
    subEn: "Plain-language guides on grading & labels",
    subFr: "Comprendre les niveaux de preuve",
    keywords: "guides learn read evidence editorial",
    icon: BookOpen,
  },
  {
    id: "tool-review",
    href: "/clinical-review",
    titleEn: "Clinical Review & Governance",
    titleFr: "Révision clinique",
    subEn: "Review status & clinician sign-off queue",
    subFr: "Statut de révision et file clinique",
    keywords: "clinical review status advisory governance",
    icon: FileEdit,
  },
  {
    id: "tool-opendata",
    href: "/open-data",
    titleEn: "Open Data & SHA-256 Portal",
    titleFr: "Données ouvertes & SHA-256",
    subEn: "Public CC BY 4.0 JSON snapshots & OpenAPI",
    subFr: "Flux JSON publics CC BY 4.0 & OpenAPI",
    keywords: "api json schema open data manifest",
    icon: Database,
  },
  {
    id: "tool-trust",
    href: "/trust",
    titleEn: "Security & Trust Center",
    titleFr: "Centre de confiance & sécurité",
    subEn: "Automated audits, quarantine & privacy proof",
    subFr: "Vérifications automatisées et quarantaine",
    keywords: "trust security privacy audit verification",
    icon: ShieldCheck,
  },
  {
    id: "tool-widgets",
    href: "/widgets",
    titleEn: "Embeddable Checker Widget",
    titleFr: "Widget intégrable",
    subEn: "Add HerbAlly checker to clinic or study sites",
    subFr: "Intégrer le vérificateur sur votre site",
    keywords: "widget embed iframe clinic",
    icon: Code2,
  },
];

const HIGH_RISK_MEDS: ReadonlyArray<{
  slug: string;
  en: string;
  fr: string;
  tag: string;
  tagFr: string;
}> = [
  {
    slug: "warfarin",
    en: "Warfarin (Coumadin)",
    fr: "Warfarine (Coumadin)",
    tag: "Anticoagulant",
    tagFr: "Anticoagulant",
  },
  {
    slug: "apixaban",
    en: "Apixaban (Eliquis)",
    fr: "Apixaban (Eliquis)",
    tag: "DOAC",
    tagFr: "AOD",
  },
  {
    slug: "rivaroxaban",
    en: "Rivaroxaban (Xarelto)",
    fr: "Rivaroxaban (Xarelto)",
    tag: "DOAC",
    tagFr: "AOD",
  },
  {
    slug: "dabigatran",
    en: "Dabigatran (Pradaxa)",
    fr: "Dabigatran (Pradaxa)",
    tag: "DOAC",
    tagFr: "AOD",
  },
  {
    slug: "clopidogrel",
    en: "Clopidogrel (Plavix)",
    fr: "Clopidogrel (Plavix)",
    tag: "Antiplatelet",
    tagFr: "Antiplaquettaire",
  },
  {
    slug: "aspirin",
    en: "Aspirin (ASA)",
    fr: "Aspirine (AAS)",
    tag: "Antiplatelet",
    tagFr: "Antiplaquettaire",
  },
  {
    slug: "sertraline",
    en: "Sertraline (Zoloft)",
    fr: "Sertraline (Zoloft)",
    tag: "SSRI",
    tagFr: "ISRS",
  },
  {
    slug: "escitalopram",
    en: "Escitalopram (Cipralex)",
    fr: "Escitalopram (Cipralex)",
    tag: "SSRI",
    tagFr: "ISRS",
  },
  {
    slug: "fluoxetine",
    en: "Fluoxetine (Prozac)",
    fr: "Fluoxétine (Prozac)",
    tag: "SSRI",
    tagFr: "ISRS",
  },
  {
    slug: "venlafaxine",
    en: "Venlafaxine (Effexor)",
    fr: "Venlafaxine (Effexor)",
    tag: "SNRI",
    tagFr: "IRSN",
  },
  {
    slug: "levothyroxine",
    en: "Levothyroxine (Synthroid)",
    fr: "Lévothyroxine (Synthroid)",
    tag: "Thyroid",
    tagFr: "Thyroïde",
  },
  {
    slug: "metformin",
    en: "Metformin (Glucophage)",
    fr: "Metformine (Glucophage)",
    tag: "Diabetes",
    tagFr: "Diabète",
  },
  {
    slug: "atorvastatin",
    en: "Atorvastatin (Lipitor)",
    fr: "Atorvastatine (Lipitor)",
    tag: "Statin",
    tagFr: "Statine",
  },
  {
    slug: "rosuvastatin",
    en: "Rosuvastatin (Crestor)",
    fr: "Rosuvastatine (Crestor)",
    tag: "Statin",
    tagFr: "Statine",
  },
  {
    slug: "digoxin",
    en: "Digoxin (Lanoxin)",
    fr: "Digoxine (Lanoxin)",
    tag: "Cardiac",
    tagFr: "Cardiaque",
  },
  {
    slug: "cyclosporine",
    en: "Cyclosporine",
    fr: "Ciclosporine",
    tag: "Immunosuppressant",
    tagFr: "Immunosuppresseur",
  },
  {
    slug: "tacrolimus",
    en: "Tacrolimus (Prograf)",
    fr: "Tacrolimus (Prograf)",
    tag: "Immunosuppressant",
    tagFr: "Immunosuppresseur",
  },
  {
    slug: "lithium",
    en: "Lithium",
    fr: "Lithium",
    tag: "Mood stabilizer",
    tagFr: "Thymorégulateur",
  },
  {
    slug: "methotrexate",
    en: "Methotrexate",
    fr: "Méthotrexate",
    tag: "Immunomodulator",
    tagFr: "Immunomodulateur",
  },
  {
    slug: "tamoxifen",
    en: "Tamoxifen",
    fr: "Tamoxifène",
    tag: "Oncology",
    tagFr: "Oncologie",
  },
  {
    slug: "omeprazole",
    en: "Omeprazole (Prilosec)",
    fr: "Oméprazole (Losec)",
    tag: "PPI",
    tagFr: "IPP",
  },
  {
    slug: "lisinopril",
    en: "Lisinopril",
    fr: "Lisinopril",
    tag: "ACE inhibitor",
    tagFr: "IEC",
  },
  {
    slug: "phenytoin",
    en: "Phenytoin (Dilantin)",
    fr: "Phénytoïne (Dilantin)",
    tag: "Anticonvulsant",
    tagFr: "Anticonvulsivant",
  },
  {
    slug: "carbamazepine",
    en: "Carbamazepine (Tegretol)",
    fr: "Carbamazépine (Tegretol)",
    tag: "Anticonvulsant",
    tagFr: "Anticonvulsivant",
  },
];

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
}) {
  const locale = useLocale() === "fr" ? "fr" : "en";
  const fr = locale === "fr";
  const router = useLocalizedRouter();
  const setLocale = useSetLocale();
  const { theme, setTheme } = useTheme();

  const [query, setQuery] = useState("");
  const [herbHits, setHerbHits] = useState<HerbHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const closePalette = useCallback(() => {
    onOpenChange(false);
    setQuery("");
    setHerbHits([]);
    setActiveIndex(0);
  }, [onOpenChange]);

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 10);

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closePalette();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]):not([aria-disabled="true"]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"]):not([disabled]):not([aria-disabled="true"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const current = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (
            !current ||
            current === first ||
            !dialogRef.current.contains(current)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          !current ||
          current === last ||
          !dialogRef.current.contains(current)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleGlobalKeyDown);
      prevFocus?.focus?.();
    };
  }, [open, closePalette]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      abortRef.current?.abort();
      return;
    }

    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setSearching(true);
      try {
        const res = await fetch(
          `/api/herbs/search?q=${encodeURIComponent(trimmed)}&limit=6&locale=${locale}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          if (abortRef.current === controller) setHerbHits([]);
          return;
        }
        const data = await res.json();
        const rows = Array.isArray(data) ? data : (data?.herbs ?? []);
        if (abortRef.current === controller) {
          setHerbHits(rows.slice(0, 6));
          setActiveIndex(0);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (abortRef.current === controller) setHerbHits([]);
      } finally {
        if (abortRef.current === controller) setSearching(false);
      }
    }, 150);

    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [open, query, locale]);

  const isSearching = query.trim().length >= 2 ? searching : false;

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const visibleHerbHits = q.length >= 2 ? herbHits : [];
    const out: PaletteItem[] = [];

    for (const h of visibleHerbHits) {
      out.push({
        id: `herb-${h.slug}`,
        group: "herb",
        title: h.name,
        subtitle: h.scientific_name,
        href: `/herbs/${h.slug}`,
        badge: h.evidence_level,
        isDangerous: h.isDangerous,
        icon: h.isDangerous ? AlertTriangle : Leaf,
      });
    }

    const matchedTools = TOOL_ITEMS.filter((tool) => {
      if (!q) return true;
      return (
        tool.titleEn.toLowerCase().includes(q) ||
        tool.titleFr.toLowerCase().includes(q) ||
        tool.subEn.toLowerCase().includes(q) ||
        tool.subFr.toLowerCase().includes(q) ||
        tool.keywords.includes(q)
      );
    }).slice(0, q ? 6 : 6);

    for (const tool of matchedTools) {
      out.push({
        id: tool.id,
        group: "tool",
        title: fr ? tool.titleFr : tool.titleEn,
        subtitle: fr ? tool.subFr : tool.subEn,
        href: tool.href,
        icon: tool.icon,
      });
    }

    if (q) {
      const matchedGuides = GUIDE_SEARCH_INDEX.filter(
        (g) =>
          g.titleEn.toLowerCase().includes(q) ||
          g.titleFr.toLowerCase().includes(q) ||
          g.subEn.toLowerCase().includes(q) ||
          g.subFr.toLowerCase().includes(q) ||
          g.slug.includes(q) ||
          g.keywords.includes(q)
      ).slice(0, 5);

      for (const guide of matchedGuides) {
        out.push({
          id: `guide-${guide.slug}`,
          group: "guide",
          title: fr ? guide.titleFr : guide.titleEn,
          subtitle: fr ? guide.subFr : guide.subEn,
          href: `/guides/${guide.slug}`,
          icon: BookOpen,
        });
      }
    }

    const matchedMeds = HIGH_RISK_MEDS.filter((m) => {
      if (!q) return false;
      return (
        m.en.toLowerCase().includes(q) ||
        m.fr.toLowerCase().includes(q) ||
        m.slug.includes(q) ||
        m.tag.toLowerCase().includes(q) ||
        m.tagFr.toLowerCase().includes(q)
      );
    }).slice(0, 5);

    for (const med of matchedMeds) {
      out.push({
        id: `med-${med.slug}`,
        group: "medication",
        title: fr ? med.fr : med.en,
        subtitle: `${fr ? med.tagFr : med.tag} · ${fr ? "Voir les interactions" : "View herb interactions"}`,
        href: `/medications/${med.slug}`,
        icon: Pill,
      });
    }

    const nextTheme = theme === "dark" ? "light" : "dark";
    const actions: PaletteItem[] = [
      {
        id: "action-theme",
        group: "action",
        title:
          nextTheme === "dark"
            ? fr
              ? "Passer au thème sombre"
              : "Switch to dark theme"
            : fr
              ? "Passer au thème clair"
              : "Switch to light theme",
        subtitle: fr ? "Apparence visuelle" : "Display appearance",
        keywords: "theme dark light mode appearance mode sombre clair",
        icon: nextTheme === "dark" ? Moon : Sun,
        actionId: "theme",
      },
      {
        id: "action-locale",
        group: "action",
        title: fr
          ? "Switch interface to English"
          : "Passer l'interface en français",
        subtitle: fr ? "Langue : FR → EN" : "Language: EN → FR",
        keywords: "language locale french english francais anglais",
        icon: Globe,
        actionId: "locale",
      },
    ];

    for (const act of actions) {
      if (
        !q ||
        act.title.toLowerCase().includes(q) ||
        act.keywords?.includes(q)
      ) {
        out.push(act);
      }
    }

    return out;
  }, [fr, herbHits, query, theme]);

  const safeActiveIndex =
    items.length > 0 ? Math.min(activeIndex, items.length - 1) : -1;

  const activateItem = useCallback(
    (item: PaletteItem) => {
      if (item.actionId === "theme") {
        setTheme(theme === "dark" ? "light" : "dark");
        closePalette();
        return;
      }
      if (item.actionId === "locale") {
        closePalette();
        setLocale(fr ? "en" : "fr");
        return;
      }
      if (item.href) {
        closePalette();
        router.push(item.href);
      }
    },
    [closePalette, fr, router, setLocale, setTheme, theme]
  );

  const groupedItems = useMemo(() => {
    const groups: Array<{
      group: PaletteItem["group"];
      entries: Array<{ item: PaletteItem; idx: number }>;
    }> = [];
    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      const last = groups[groups.length - 1];
      if (last && last.group === item.group) {
        last.entries.push({ item, idx });
      } else {
        groups.push({ group: item.group, entries: [{ item, idx }] });
      }
    }
    return groups;
  }, [items]);

  if (!open) return null;

  const groupLabels: Record<PaletteItem["group"], string> = {
    herb: fr ? "Plantes médicinales" : "Medicinal herbs",
    guide: fr ? "Guides de sécurité" : "Safety guides",
    tool: fr ? "Outils cliniques & hubs" : "Clinical tools & hubs",
    medication: fr ? "Médicaments ciblés" : "Medications",
    action: fr ? "Actions rapides" : "Quick actions",
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/45 px-4 pt-16 md:backdrop-blur-xs sm:pt-24"
      onClick={closePalette}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={
          fr
            ? "Palette de recherche rapide HerbAlly"
            : "HerbAlly quick command palette"
        }
        onClick={(e) => e.stopPropagation()}
        className="glass-popover w-full max-w-2xl overflow-hidden rounded-3xl text-popover-foreground shadow-2xl"
      >
        {/* Search header */}
        <div className="flex items-center gap-3 border-b border-border/70 px-4 py-3 focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring">
          <Search className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label={
              fr
                ? "Rechercher une plante, un médicament ou un outil"
                : "Search herbs, medications, or clinical tools"
            }
            aria-expanded="true"
            aria-controls="cmdk-listbox"
            aria-activedescendant={
              safeActiveIndex >= 0 && items[safeActiveIndex]
                ? `cmdk-opt-${items[safeActiveIndex].id}`
                : undefined
            }
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                closePalette();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((prev) =>
                  items.length === 0 ? 0 : (prev + 1) % items.length
                );
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((prev) =>
                  items.length === 0
                    ? 0
                    : (prev - 1 + items.length) % items.length
                );
              } else if (e.key === "Enter" && safeActiveIndex >= 0) {
                const chosen = items[safeActiveIndex];
                if (chosen) {
                  e.preventDefault();
                  activateItem(chosen);
                }
              }
            }}
            placeholder={
              fr
                ? "Rechercher une plante, un médicament (ex. warfarine) ou un outil..."
                : "Search herbs, medications (e.g. warfarin), or clinical tools..."
            }
            className="h-9 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {isSearching && (
            <span className="text-[11px] font-medium text-muted-foreground">
              {fr ? "Recherche..." : "Searching..."}
            </span>
          )}
          <button
            type="button"
            onClick={closePalette}
            aria-label={fr ? "Fermer la palette" : "Close command palette"}
            className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Results listbox */}
        <div
          id="cmdk-listbox"
          role="listbox"
          aria-label={fr ? "Résultats de recherche" : "Search results"}
          className="max-h-[62vh] overflow-y-auto p-2"
        >
          {items.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-muted-foreground">
              {fr
                ? "Aucun résultat direct. Essayez un autre nom ou ouvrez l'Herboriste Virtuel."
                : "No direct matches. Try another term or ask the Virtual Herbalist."}
            </div>
          ) : (
            groupedItems.map(({ group, entries }) => {
              const headingId = `cmdk-group-${group}`;
              return (
                <div key={group} role="group" aria-labelledby={headingId}>
                  <div
                    id={headingId}
                    role="presentation"
                    className="px-3 pb-1 pt-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    {groupLabels[group]}
                  </div>
                  {entries.map(({ item, idx }) => {
                    const Icon = item.icon;
                    const isActive = idx === safeActiveIndex;

                    return (
                      <button
                        key={item.id}
                        id={`cmdk-opt-${item.id}`}
                        type="button"
                        role="option"
                        tabIndex={-1}
                        aria-selected={isActive}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => activateItem(item)}
                        className={cn(
                          "flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors",
                          isActive
                            ? "bg-primary/12 text-foreground ring-1 ring-primary/25"
                            : "text-foreground/90 hover:bg-accent/60"
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={cn(
                              "flex size-8 shrink-0 items-center justify-center rounded-lg ring-1",
                              item.isDangerous
                                ? "bg-destructive/12 text-destructive ring-destructive/25"
                                : "bg-primary/10 text-primary ring-primary/20"
                            )}
                          >
                            <Icon className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {item.title}
                            </p>
                            {item.subtitle && (
                              <p className="truncate text-xs text-muted-foreground">
                                {item.subtitle}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {item.isDangerous ? (
                            <span className="rounded-full border border-destructive/35 bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold text-destructive">
                              {fr ? "Quarantaine" : "Toxic quarantine"}
                            </span>
                          ) : item.badge ? (
                            <span className="rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                              {item.badge.toLowerCase().startsWith("trad")
                                ? "Trad."
                                : fr
                                  ? `Niv. ${item.badge.toUpperCase()}`
                                  : `Grade ${item.badge.toUpperCase()}`}
                            </span>
                          ) : null}
                          <ArrowRight
                            className={cn(
                              "size-3.5 text-muted-foreground transition-transform",
                              isActive && "translate-x-0.5 text-primary"
                            )}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        {/* Keyboard legend footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
          <span>
            {fr
              ? "↑↓ Naviguer · Entrée Ouvrir · Échap Fermer"
              : "↑↓ Navigate · Enter Open · Esc Close"}
          </span>
          <span className="hidden items-center gap-1 sm:inline-flex">
            <kbd className="rounded border border-border bg-background/80 px-1.5 py-0.5 font-mono text-[10px]">
              ⌘K
            </kbd>
            <span>/</span>
            <kbd className="rounded border border-border bg-background/80 px-1.5 py-0.5 font-mono text-[10px]">
              Ctrl K
            </kbd>
          </span>
        </div>
      </div>
    </div>
  );
}
