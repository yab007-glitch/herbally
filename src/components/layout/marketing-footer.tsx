"use client";

import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Leaf, Heart } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

export function MarketingFooter() {
  const t = useTranslations();
  const fr = useLocale() === "fr";

  return (
    <footer className="no-print glass-footer border-t border-[var(--glass-border)]">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <nav
          aria-label={t("common.navFooter")}
          className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4"
        >
          {/* Column 1: Check Safety */}
          <div className="space-y-3">
            <h2 className="font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground">
              {fr ? "Vérifier la sécurité" : "Check Safety"}
            </h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href="/herb-drug-interactions"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("footer.herbDrugInteractions")}
                </Link>
              </li>
              <li>
                <Link
                  href="/herb-drug-interactions#stack-checker"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {fr ? "Bilan multi-plantes" : "Full-Stack Checker"}
                </Link>
              </li>
              <li>
                <Link
                  href="/surgery-planner"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("footer.surgeryPlanner")}
                </Link>
              </li>
              <li>
                <Link
                  href="/npn-checker"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("footer.npnChecker")}
                </Link>
              </li>
              <li>
                <Link
                  href="/calculator"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("nav.calculator")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Explore */}
          <div className="space-y-3 border-t border-border/50 pt-5 sm:border-t-0 sm:pt-0">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-foreground">
              {fr ? "Explorer" : "Explore"}
            </h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href="/herbs"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("nav.herbs")}
                </Link>
              </li>
              <li>
                <Link
                  href="/medications"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("footer.medications")}
                </Link>
              </li>
              <li>
                <Link
                  href="/symptoms"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("footer.symptoms")}
                </Link>
              </li>
              <li>
                <Link
                  href="/herbalist"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("nav.herbalist")}
                </Link>
              </li>
              <li>
                <Link
                  href="/guides"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("footer.guides")}
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("footer.faq")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: For Clinicians & Developers */}
          <div className="space-y-4 border-t border-border/50 pt-5 sm:border-t-0 sm:pt-0">
            <div className="space-y-2.5">
              <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-foreground">
                {fr ? "Pour les cliniciens" : "For clinicians"}
              </h2>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link
                    href="/clinical-review?intent=signoff"
                    prefetch={false}
                    className="font-medium text-primary hover:underline"
                  >
                    {t("footer.clinicalReview")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/clinical-review?intent=advisory"
                    prefetch={false}
                    className="hover:text-foreground transition-colors"
                  >
                    {fr
                      ? "Comité consultatif fondateur (recrutement)"
                      : "Founding Advisory Board (recruiting clinicians)"}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/methodology"
                    prefetch={false}
                    className="hover:text-foreground transition-colors"
                  >
                    {t("footer.methodology")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/editorial-policy"
                    prefetch={false}
                    className="hover:text-foreground transition-colors"
                  >
                    {t("footer.editorialPolicy")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/trust"
                    prefetch={false}
                    className="hover:text-foreground transition-colors"
                  >
                    {t("footer.trust")}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5 border-t border-border/40 pt-3">
              <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-foreground">
                {fr ? "Pour les développeurs" : "For developers"}
              </h2>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link
                    href="/open-data"
                    prefetch={false}
                    className="hover:text-foreground transition-colors"
                  >
                    {fr ? "Données ouvertes (Open Data)" : "Open Data & API"}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/widgets"
                    prefetch={false}
                    className="hover:text-foreground transition-colors"
                  >
                    {t("footer.widgets")}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Column 4: About & Support */}
          <div className="space-y-3 border-t border-border/50 pt-5 sm:border-t-0 sm:pt-0">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-foreground">
              {fr ? "À propos & Soutien" : "About & Support"}
            </h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href="/about"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("nav.about")}
                </Link>
              </li>
              <li>
                <Link
                  href="/disclaimer"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("footer.disclaimer")}
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("footer.privacy")}
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("footer.contact")}
                </Link>
              </li>
              <li>
                <Link
                  href="/sponsors"
                  prefetch={false}
                  className="hover:text-foreground transition-colors"
                >
                  {t("footer.sponsorship")}
                </Link>
              </li>
              <li>
                <Link
                  href="/donate"
                  prefetch={false}
                  className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors"
                >
                  <Heart className="size-3" aria-hidden="true" />
                  {t("donate.title")}
                </Link>
              </li>
            </ul>
          </div>
        </nav>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border/70 pt-6 sm:flex-row">
          <Link
            href="/"
            className="group inline-flex min-h-11 items-center gap-2.5"
            aria-label="HerbAlly home"
          >
            <div className="flex size-7 items-center justify-center rounded-xl bg-primary bg-[linear-gradient(135deg,rgba(255,255,255,0.24),transparent)] text-primary-foreground shadow-[0_0_14px_-3px_var(--glass-glow)] ring-1 ring-white/25 transition-transform group-hover:scale-105">
              <Leaf className="size-3.5" aria-hidden="true" />
            </div>
            <span className="font-display text-base font-semibold tracking-tight text-foreground">
              Herb<span className="gradient-text">Ally</span>
            </span>
          </Link>

          <p className="text-center text-xs text-muted-foreground sm:text-right">
            &copy;{" "}
            <span suppressHydrationWarning>{new Date().getFullYear()}</span>{" "}
            HerbAlly. {t("footer.copyright")}
          </p>
        </div>
      </div>
    </footer>
  );
}
