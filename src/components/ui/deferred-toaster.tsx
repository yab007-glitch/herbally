"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const LazyToaster = dynamic(
  () => import("./sonner").then((mod) => mod.Toaster),
  { ssr: false }
);

/**
 * Defers Sonner hydration off the initial critical path. Mounts as soon as the
 * visitor interacts or once the main thread goes idle (1.5s fallback).
 */
export function DeferredToaster() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let done = false;
    const activate = () => {
      if (done) return;
      done = true;
      setReady(true);
    };

    const opts: AddEventListenerOptions = { once: true, passive: true };
    window.addEventListener("pointerdown", activate, opts);
    window.addEventListener("keydown", activate, opts);

    const idleWindow = window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        options?: { timeout?: number }
      ) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    if (typeof idleWindow.requestIdleCallback === "function") {
      idleId = idleWindow.requestIdleCallback(activate, { timeout: 1500 });
    } else {
      timeoutId = setTimeout(activate, 1500);
    }

    return () => {
      done = true;
      window.removeEventListener("pointerdown", activate);
      window.removeEventListener("keydown", activate);
      if (idleId !== undefined) idleWindow.cancelIdleCallback?.(idleId);
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    };
  }, []);

  if (!ready) return null;
  return <LazyToaster />;
}
