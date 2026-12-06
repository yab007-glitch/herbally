"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Printer, ShieldAlert, ArrowRight } from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { cn } from "@/lib/utils";

export interface GuideTocSection {
  id: string;
  heading: string;
  indexLabel: string;
}

const TOOL_COPY = {
  en: {
    copyLink: "Copy link",
    copied: "Copied link",
    printGuide: "Print guide",
    jumpTo: "Jump to",
    inThisGuide: "In this guide",
    progressLabel: "Reading progress",
    ctaTitle: "Check your medications",
    ctaBody:
      "Screen any herb alongside prescription drugs across 515 documented pairs.",
    ctaButton: "Open checker",
    medsLink: "Browse medications A–Z",
  },
  fr: {
    copyLink: "Copier le lien",
    copied: "Lien copié",
    printGuide: "Imprimer le guide",
    jumpTo: "Aller à",
    inThisGuide: "Dans ce guide",
    progressLabel: "Progression de lecture",
    ctaTitle: "Vérifier vos médicaments",
    ctaBody:
      "Analysez toute plante avec vos médicaments d'ordonnance sur 515 paires sourcées.",
    ctaButton: "Ouvrir le vérificateur",
    medsLink: "Médicaments A–Z",
  },
} as const;

export function GuideActionBar({
  locale,
  url,
}: {
  locale: "en" | "fr";
  url: string;
}) {
  const c = TOOL_COPY[locale];
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = url;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(textarea);
        if (ok) {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        }
      } catch {
        // Clipboard API unavailable in restricted contexts — fail quietly.
      }
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 no-print">
      <button
        type="button"
        onClick={handleCopy}
        className="glass-pill inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium whitespace-normal leading-snug text-foreground"
      >
        {copied ? (
          <Check
            className="size-3.5 shrink-0 text-primary"
            aria-hidden="true"
          />
        ) : (
          <Copy className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
        )}
        <span>{copied ? c.copied : c.copyLink}</span>
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? c.copied : ""}
      </span>
      <button
        type="button"
        onClick={() => window.print()}
        className="glass-pill inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium whitespace-normal leading-snug text-foreground"
      >
        <Printer
          className="size-3.5 shrink-0 text-primary"
          aria-hidden="true"
        />
        <span>{c.printGuide}</span>
      </button>
    </div>
  );
}

export function GuideTocSidebar({
  locale,
  sections,
  variant,
}: {
  locale: "en" | "fr";
  sections: readonly GuideTocSection[];
  variant: "mobile" | "desktop";
}) {
  const c = TOOL_COPY[locale];
  const [activeId, setActiveId] = useState<string>(sections[0]?.id ?? "");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (sections.length === 0 || typeof IntersectionObserver === "undefined") {
      return;
    }
    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-96px 0px -60% 0px", threshold: 0 }
    );
    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [sections]);

  useEffect(() => {
    if (variant !== "desktop") return;
    const updateProgress = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setProgress(100);
        return;
      }
      const ratio = Math.min(1, Math.max(0, window.scrollY / scrollable));
      setProgress(Math.round(ratio * 100));
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [variant]);

  if (sections.length === 0) return null;

  if (variant === "mobile") {
    return (
      <nav
        aria-label={c.inThisGuide}
        className="glass-nav sticky top-16 z-20 flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-[var(--glass-border-outer)] px-3 py-2 shadow-[var(--glass-shadow)] lg:hidden no-print"
      >
        <span className="shrink-0 pr-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {c.jumpTo}:
        </span>
        {sections.map((section) => {
          const active = activeId === section.id;
          return (
            <a
              key={section.id}
              href={`#${section.id}`}
              onClick={() => setActiveId(section.id)}
              aria-current={active ? "location" : undefined}
              className={cn(
                "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-[0_4px_14px_-4px_var(--glass-glow)]"
                  : "border-[var(--glass-border-outer)] bg-[var(--glass-bg)] text-muted-foreground hover:border-primary/40 hover:bg-accent/70 hover:text-foreground"
              )}
            >
              <span className="font-mono text-[10px] opacity-80">
                {section.indexLabel}
              </span>
              <span className="max-w-[14rem] truncate">{section.heading}</span>
            </a>
          );
        })}
      </nav>
    );
  }

  return (
    <aside aria-label={c.inThisGuide} className="space-y-4">
      <div className="herbarium-card p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="eyebrow">{c.inThisGuide}</p>
          <span
            aria-label={c.progressLabel}
            className="font-mono text-[11px] text-muted-foreground"
          >
            {progress}%
          </span>
        </div>
        <div
          aria-hidden="true"
          className="mb-4 h-1 w-full overflow-hidden rounded-full bg-border/60"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-150 motion-reduce:transition-none"
            style={{ width: `${progress}%` }}
          />
        </div>
        <ol className="space-y-1.5">
          {sections.map((section) => {
            const active = activeId === section.id;
            return (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  onClick={() => setActiveId(section.id)}
                  aria-current={active ? "location" : undefined}
                  className={cn(
                    "flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-xs leading-snug transition-colors",
                    active
                      ? "bg-primary/12 font-semibold text-foreground ring-1 ring-primary/25"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 shrink-0 font-mono text-[11px]",
                      active ? "text-primary" : "text-muted-foreground"
                    )}
                  >
                    {section.indexLabel}
                  </span>
                  <span>{section.heading}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="glass-callout rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-primary">
          <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
          <p className="font-serif text-base font-medium text-foreground">
            {c.ctaTitle}
          </p>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {c.ctaBody}
        </p>
        <div className="flex flex-col gap-2 pt-1">
          <Link
            href="/herb-drug-interactions"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <span>{c.ctaButton}</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/medications"
            className="inline-flex min-h-9 items-center justify-center text-xs font-medium text-primary hover:underline"
          >
            {c.medsLink}
          </Link>
        </div>
      </div>
    </aside>
  );
}
