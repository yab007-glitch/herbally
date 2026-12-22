"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { X, ZoomIn } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SpecimenLightboxProps {
  imageUrl?: string | null;
  herbName: string;
  scientificName?: string | null;
  locale?: "en" | "fr";
  buttonClassName?: string;
  children: ReactNode;
}

/**
 * Accessible enlarged specimen viewer. Wraps verified photographic species
 * plates only — falls through untouched when `imageUrl` is missing so
 * decorative copperplate fallbacks never mimic zoomable specimen photos.
 */
export function SpecimenLightbox({
  imageUrl,
  herbName,
  scientificName,
  locale = "en",
  buttonClassName,
  children,
}: SpecimenLightboxProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const fr = locale === "fr";

  useEffect(() => {
    if (!open) return;
    const triggerEl = triggerRef.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      triggerEl?.focus();
    };
  }, [open]);

  if (!imageUrl) {
    return <>{children}</>;
  }

  const specimenAlt = scientificName
    ? fr
      ? `Photographie botanique vérifiée de ${herbName} (${scientificName})`
      : `Verified botanical photograph of ${herbName} (${scientificName})`
    : fr
      ? `Photographie botanique vérifiée de ${herbName}`
      : `Verified botanical photograph of ${herbName}`;

  const openLabel = fr
    ? `Agrandir la photographie de ${herbName}`
    : `Enlarge verified photograph of ${herbName}`;

  const closeLabel = fr ? "Fermer l’aperçu" : "Close enlarged view";

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={openLabel}
        className={cn(
          "group relative block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
          buttonClassName
        )}
      >
        {children}
        <span
          aria-hidden="true"
          className="specimen-sheen pointer-events-none absolute bottom-1.5 right-1.5 flex size-7 items-center justify-center rounded-full border border-white/30 bg-background/85 text-foreground shadow-sm transition-transform group-hover:scale-105"
        >
          <ZoomIn className="size-3.5" />
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 md:backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="glass-panel-hero relative w-full max-w-2xl overflow-hidden rounded-3xl p-4 sm:p-6">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h2
                  id={titleId}
                  className="font-serif text-lg font-medium text-foreground sm:text-xl"
                >
                  {herbName}
                </h2>
                {scientificName && (
                  <p className="text-xs italic text-muted-foreground">
                    {scientificName}
                  </p>
                )}
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label={closeLabel}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border/70 bg-background/90 text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <div className="relative flex items-center justify-center overflow-hidden rounded-2xl bg-accent/40 p-2 ring-1 ring-inset ring-white/20">
              <Image
                src={imageUrl}
                alt={specimenAlt}
                width={960}
                height={720}
                sizes="(max-width: 768px) 90vw, 640px"
                className="max-h-[70vh] w-auto rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
