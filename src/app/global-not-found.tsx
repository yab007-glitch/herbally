import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";

/**
 * The 404 for a URL that matches no route at all.
 *
 * The app's only root layout lives under `app/[locale]`, so an unmatched
 * top-level path had no layout to compose a 404 from: Next returned a bare
 * error shell with an empty body and the homepage title. In the live audit
 * that read as a broken page, not a 404. `global-not-found` bypasses normal
 * rendering, so the styles are imported here directly and the copy is
 * bilingual — there is no locale segment to decide which language to use.
 */
export const metadata: Metadata = {
  title: "Page not found | Page introuvable — HerbAlly",
  description:
    "The page you requested does not exist. La page demandée n'existe pas.",
  robots: { index: false, follow: true },
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <body className="bg-background text-foreground">
        {/* The copy is bilingual because there is no locale segment to read on
            the server here, but the URL still carries one. Set the document
            language before paint so /fr/... does not claim to be English to a
            screen reader or a crawler. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(location.pathname==='/fr'||location.pathname.indexOf('/fr/')===0)document.documentElement.lang='fr'}catch(e){}",
          }}
        />
        <main className="botanical-hero-wash flex min-h-screen items-center justify-center px-4 py-12 text-center">
          <div className="glass-panel-hero flex w-full max-w-lg flex-col items-center gap-5 rounded-3xl p-8 sm:p-10">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/14 text-primary ring-1 ring-primary/25 shadow-[0_0_24px_-4px_var(--glass-glow)]">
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
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
            </div>
            <p className="glass-pill rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-primary">
              404
            </p>
            <div className="space-y-2">
              <h1
                style={{ fontFamily: "Georgia, serif" }}
                className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl"
              >
                Page not found · <span lang="fr">Page introuvable</span>
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                The page you requested does not exist. ·{" "}
                <span lang="fr">La page demandée n&apos;existe pas.</span>
              </p>
            </div>
            <div className="mt-1 flex flex-wrap justify-center gap-3">
              <Link
                href="/"
                className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-[0_8px_22px_-8px_var(--glass-glow)] transition-all hover:brightness-105"
              >
                Home
              </Link>
              <Link
                href="/herbs"
                className="glass-pill inline-flex min-h-11 items-center rounded-xl px-4 py-2.5 text-sm font-medium text-foreground hover:text-primary"
              >
                Browse herbs
              </Link>
              <Link
                href="/fr/herbs"
                lang="fr"
                className="glass-pill inline-flex min-h-11 items-center rounded-xl px-4 py-2.5 text-sm font-medium text-foreground hover:text-primary"
              >
                Plantes (FR)
              </Link>
              <Link
                href="/fr"
                lang="fr"
                className="glass-pill inline-flex min-h-11 items-center rounded-xl px-4 py-2.5 text-sm font-medium text-foreground hover:text-primary"
              >
                Accueil
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
