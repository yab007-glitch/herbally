import { Badge } from "@/components/ui/badge";
import {
  StaticBeakerIcon,
  StaticFlaskConicalIcon,
  StaticHelpCircleIcon,
  StaticLeafIcon,
} from "@/components/shared/static-icons";
import { cn } from "@/lib/utils";
import type { EvidenceLevel } from "@/components/herbs/evidence-grade";

const STYLE_MAP: Record<
  EvidenceLevel,
  {
    color: string;
    bgColor: string;
    Icon: typeof StaticLeafIcon;
  }
> = {
  A: {
    color: "text-green-800 dark:text-green-300",
    bgColor: "bg-green-100 dark:bg-green-900/30",
    Icon: StaticFlaskConicalIcon,
  },
  B: {
    color: "text-blue-800 dark:text-blue-300",
    bgColor: "bg-blue-100 dark:bg-blue-900/30",
    Icon: StaticBeakerIcon,
  },
  C: {
    color: "text-amber-900 dark:text-amber-300",
    bgColor: "bg-amber-100 dark:bg-amber-900/30",
    Icon: StaticLeafIcon,
  },
  D: {
    color: "text-gray-800 dark:text-gray-300",
    bgColor: "bg-gray-100 dark:bg-gray-900/30",
    Icon: StaticHelpCircleIcon,
  },
  trad: {
    color: "text-purple-800 dark:text-purple-300",
    bgColor: "bg-purple-100 dark:bg-purple-900/30",
    Icon: StaticLeafIcon,
  },
};

/**
 * Pure Server Component badge matching `EvidenceGradeBadge` visual styling and
 * screen-reader text without emitting a client boundary per herb card.
 */
export function EvidenceGradeBadgeStatic({
  level,
  prefix,
  label,
}: {
  level: EvidenceLevel;
  prefix: string;
  label: string;
}) {
  const style = STYLE_MAP[level] || STYLE_MAP.C;
  const Icon = style.Icon;

  return (
    <Badge
      variant="outline"
      title={`${prefix} ${label}`}
      className={cn("gap-1 font-medium", style.bgColor, style.color)}
    >
      <Icon className="size-3" />
      {level}
      <span className="sr-only"> — {label}</span>
    </Badge>
  );
}
