import Image from "next/image";
import { cn } from "@/lib/utils";

export interface BotanicalSpecimenStageProps {
  src: string;
  alt: string;
  caption: string;
  badge?: string;
  variant?: "studio" | "herbarium";
  width: number;
  height: number;
  sizes: string;
  priority?: boolean;
  loading?: "eager" | "lazy";
  aspectClassName?: string;
  objectPositionClassName?: string;
  className?: string;
}

/**
 * Reusable zero-CLS botanical studio showcase frame with GPU-only daylight
 * breathing, caustic/sunbeam drift (`transform` / `opacity`), and descriptive figcaption.
 */
export function BotanicalSpecimenStage({
  src,
  alt,
  caption,
  badge = "HerbAlly · Herbarium",
  variant = "studio",
  width,
  height,
  sizes,
  priority = false,
  loading,
  aspectClassName = "aspect-[16/9]",
  objectPositionClassName = "object-center",
  className,
}: BotanicalSpecimenStageProps) {
  return (
    <figure
      className={cn(
        "glass-panel-hero specimen-sheen specimen-depth-card overflow-hidden rounded-3xl p-2 sm:p-3",
        variant === "herbarium" && "herbarium-card",
        className
      )}
    >
      <div className="relative overflow-hidden rounded-2xl bg-accent/40 ring-1 ring-inset ring-white/25 dark:ring-white/15">
        <div className="botanical-breathe">
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            sizes={sizes}
            preload={priority}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            loading={priority ? undefined : (loading ?? "lazy")}
            className={cn(
              "w-full object-cover dark:brightness-[0.86] dark:contrast-[1.06] dark:saturate-[0.96]",
              aspectClassName,
              objectPositionClassName
            )}
          />
        </div>
        <div
          aria-hidden="true"
          className="botanical-caustics pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden="true"
          className="botanical-sunbeam pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden="true"
          className="botanical-dew-glint pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/18 via-transparent to-transparent dark:from-black/38"
        />
      </div>
      <figcaption className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-muted-foreground">
        <span className="font-serif italic">{caption}</span>
        <span className="font-mono text-[10px] uppercase tracking-wider">
          {badge}
        </span>
      </figcaption>
    </figure>
  );
}
