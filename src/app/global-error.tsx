"use client";

import "./globals.css";
import { captureClientException } from "@/lib/sentry/client-deferred";
import { useEffect } from "react";
import Link from "next/link";

/**
 * Root catastrophic error boundary. Bypasses `src/app/[locale]/layout.tsx`,
 * so we import `globals.css` directly, synchronize `lang` on `/fr/...` paths
 * via client detection, and present a bilingual Herbarium glass recovery card.
 */
export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    void captureClientException(error);
    try {
      if (
        window.location.pathname === "/fr" ||
        window.location.pathname.startsWith("/fr/")
      ) {
        document.documentElement.lang = "fr";
      }
    } catch {
      // Ignore DOM inspection errors in restricted environments
    }
  }, [error]);

  return (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <body className="bg-background text-foreground">
        <main
          role="alert"
          className="botanical-hero-wash flex min-h-screen items-center justify-center px-4 py-12 text-center"
        >
          <div className="glass-panel-hero flex w-full max-w-lg flex-col items-center gap-5 rounded-3xl p-8 sm:p-10">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-destructive/12 text-destructive ring-1 ring-destructive/25">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-7"
                aria-hidden="true"
              >
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <path d="M12 9v4" />
                <path d="M12 17h.01" />
              </svg>
            </div>
            <div className="space-y-2">
              <h1
                style={{ fontFamily: "Georgia, serif" }}
                className="font-serif text-3xl font-medium tracking-tight text-foreground"
              >
                Something went wrong ·{" "}
                <span lang="fr">Une erreur s&apos;est produite</span>
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                We encountered an unexpected error. Please reload the page or
                return to a safety tool. ·{" "}
                <span lang="fr">
                  Rechargez la page ou revenez à l&apos;accueil.
                </span>
              </p>
            </div>
            <div className="mt-1 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-[0_8px_22px_-8px_var(--glass-glow)] transition-all hover:brightness-105"
              >
                Reload · <span lang="fr">Recharger</span>
              </button>
              <Link
                href="/"
                className="glass-pill inline-flex min-h-11 items-center rounded-xl px-4 py-2.5 text-sm font-medium text-foreground hover:text-primary"
              >
                Home · <span lang="fr">Accueil</span>
              </Link>
              <Link
                href="/herb-drug-interactions"
                className="glass-pill inline-flex min-h-11 items-center rounded-xl px-4 py-2.5 text-sm font-medium text-foreground hover:text-primary"
              >
                Interactions
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
