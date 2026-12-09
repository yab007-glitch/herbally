"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  as?: "div" | "section";
}

/**
 * Progressive below-the-fold scroll choreography.
 *
 * Renders at full opacity on SSR and initial mount so LCP content, crawlers,
 * and `prefers-reduced-motion` visitors never wait on JS. When JS hydrates
 * and an element lies cleanly below the fold, it steps smoothly into view on
 * first intersection using GPU-composited `transform` and `opacity`.
 */
export function ScrollReveal({
  children,
  className,
  delayMs = 0,
  as = "div",
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [revealState, setRevealState] = useState<
    "hidden" | "visible" | undefined
  >(undefined);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;

    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      return;
    }

    let initialized = false;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;

        if (!initialized) {
          initialized = true;
          const viewportHeight = entry.rootBounds?.height ?? window.innerHeight;
          if (
            entry.isIntersecting ||
            entry.boundingClientRect.top <= viewportHeight * 0.96
          ) {
            observer.disconnect();
            return;
          }
          setRevealState("hidden");
          return;
        }

        if (entry.isIntersecting) {
          setRevealState("visible");
          observer.disconnect();
        }
      },
      { threshold: 0.06, rootMargin: "0px 0px -24px 0px" }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);

  const Tag = as;

  return (
    <Tag
      ref={ref}
      data-reveal={revealState}
      style={
        delayMs > 0
          ? ({ "--reveal-delay": `${delayMs}ms` } as React.CSSProperties)
          : undefined
      }
      className={cn("reveal-item", className)}
    >
      {children}
    </Tag>
  );
}
