"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { FlaskConical, Beaker, Leaf, HelpCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

export type EvidenceLevel = "A" | "B" | "C" | "D" | "trad";

interface EvidenceGradeProps {
  level: EvidenceLevel;
  className?: string;
  showLabel?: boolean;
}

const evidenceConfig: Record<
  EvidenceLevel,
  {
    labelKey: string;
    shortDescKey: string;
    fullDescKey: string;
    color: string;
    bgColor: string;
    icon: React.ReactNode;
  }
> = {
  A: {
    labelKey: "evidence.A.label",
    shortDescKey: "evidence.A.shortDesc",
    fullDescKey: "evidence.A.fullDesc",
    color: "text-green-800 dark:text-green-300",
    bgColor: "bg-green-100 dark:bg-green-900/30",
    icon: <FlaskConical className="size-3" aria-hidden="true" />,
  },
  B: {
    labelKey: "evidence.B.label",
    shortDescKey: "evidence.B.shortDesc",
    fullDescKey: "evidence.B.fullDesc",
    color: "text-blue-800 dark:text-blue-300",
    bgColor: "bg-blue-100 dark:bg-blue-900/30",
    icon: <Beaker className="size-3" aria-hidden="true" />,
  },
  C: {
    labelKey: "evidence.C.label",
    shortDescKey: "evidence.C.shortDesc",
    fullDescKey: "evidence.C.fullDesc",
    color: "text-amber-900 dark:text-amber-300",
    bgColor: "bg-amber-100 dark:bg-amber-900/30",
    icon: <Leaf className="size-3" aria-hidden="true" />,
  },
  D: {
    labelKey: "evidence.D.label",
    shortDescKey: "evidence.D.shortDesc",
    fullDescKey: "evidence.D.fullDesc",
    color: "text-gray-800 dark:text-gray-300",
    bgColor: "bg-gray-100 dark:bg-gray-900/30",
    icon: <HelpCircle className="size-3" aria-hidden="true" />,
  },
  trad: {
    labelKey: "evidence.trad.label",
    shortDescKey: "evidence.trad.shortDesc",
    fullDescKey: "evidence.trad.fullDesc",
    color: "text-purple-800 dark:text-purple-300",
    bgColor: "bg-purple-100 dark:bg-purple-900/30",
    icon: <Leaf className="size-3" aria-hidden="true" />,
  },
};

function formatDisplayLevel(level: EvidenceLevel, locale: string): string {
  if (level === "trad") {
    return locale === "fr" ? "Traditionnel" : "Traditional";
  }
  return level;
}

export function EvidenceGrade({
  level,
  className,
  showLabel = true,
}: EvidenceGradeProps) {
  const t = useTranslations();
  const locale = useLocale();
  const config = evidenceConfig[level] || evidenceConfig.C;
  const displayLevel = formatDisplayLevel(level, locale);
  const tipId = useId();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <span
      ref={containerRef}
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onFocus={() => setOpen(true)}
        onBlur={(e) => {
          if (!containerRef.current?.contains(e.relatedTarget as Node | null)) {
            setOpen(false);
          }
        }}
        aria-expanded={open}
        aria-describedby={open ? tipId : undefined}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium cursor-help outline-none focus-visible:ring-2 focus-visible:ring-ring",
          config.bgColor,
          config.color,
          className
        )}
      >
        {config.icon}
        <span>
          {t("evidence.prefix")} {displayLevel}
        </span>
        {showLabel && (
          <span className="hidden sm:inline">- {t(config.shortDescKey)}</span>
        )}
      </button>
      {open && (
        <span
          id={tipId}
          role="tooltip"
          className="absolute left-0 top-full z-50 mt-1.5 w-64 max-w-xs rounded-lg border border-border bg-popover p-2.5 text-left text-popover-foreground shadow-md"
        >
          <span className="block text-xs font-semibold">
            {t(config.labelKey)}
          </span>
          <span className="mt-1 block text-xs text-muted-foreground">
            {t(config.fullDescKey)}
          </span>
        </span>
      )}
    </span>
  );
}

export function EvidenceGradeBadge({ level }: { level: EvidenceLevel }) {
  const t = useTranslations();
  const locale = useLocale();
  const config = evidenceConfig[level] || evidenceConfig.C;
  const displayLevel = formatDisplayLevel(level, locale);

  return (
    <Badge
      variant="outline"
      title={`${t("evidence.prefix")} ${t(config.labelKey)}`}
      className={cn("gap-1 font-medium", config.bgColor, config.color)}
    >
      {config.icon}
      {displayLevel}
      {/* The bare letter is all a screen reader used to get ("C", "trad").
          Spell out the grade so the chip means something out of context. */}
      <span className="sr-only"> — {t(config.labelKey)}</span>
    </Badge>
  );
}
