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
          className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4"
        >
          {/* Column 1: Check Safety */}
          <div className="space-y-3">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-foreground">
              {fr ? "Vérifier la sécurité" : "Check Safety"}
            </h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href="/herb-drug-interactions"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("footer.herbDrugInteractions")}
                </Link>
              </li>
              <li>
                <Link
                  href="/herb-drug-interactions#stack-checker"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {fr ? "Bilan multi-plantes" : "Full-Stack Checker"}
                </Link>
              </li>
              <li>
                <Link
                  href="/surgery-planner"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("footer.surgeryPlanner")}
                </Link>
              </li>
              <li>
                <Link
                  href="/npn-checker"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("footer.npnChecker")}
                </Link>
              </li>
              <li>
                <Link
                  href="/pregnancy"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {fr ? "Vérificateur grossesse" : "Pregnancy Checker"}
                </Link>
              </li>
              <li>
                <Link
                  href="/calculator"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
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
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("nav.herbs")}
                </Link>
              </li>
              <li>
                <Link
                  href="/medications"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("footer.medications")}
                </Link>
              </li>
              <li>
                <Link
                  href="/symptoms"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("footer.symptoms")}
                </Link>
              </li>
              <li>
                <Link
                  href="/compare"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {fr ? "Comparer des plantes" : "Compare Herbs"}
                </Link>
              </li>
              <li>
                <Link
                  href="/garden"
                  prefetch={false}
                  rel="nofollow"
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("nav.garden")}
                </Link>
              </li>
              <li>
                <Link
                  href="/herbalist"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("nav.herbalist")}
                </Link>
              </li>
              <li>
                <Link
                  href="/guides"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("footer.guides")}
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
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
                    href="/clinical-review"
                    prefetch={false}
                    className="inline-flex min-h-10 items-center font-medium text-primary hover:underline sm:min-h-0"
                  >
                    {t("footer.clinicalReview")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/clinical-review?intent=advisory"
                    rel="nofollow"
                    prefetch={false}
                    className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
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
                    className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                  >
                    {t("footer.methodology")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/editorial-policy"
                    prefetch={false}
                    className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                  >
                    {t("footer.editorialPolicy")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/trust"
                    prefetch={false}
                    className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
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
                    className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                  >
                    {fr ? "Données ouvertes (Open Data)" : "Open Data & API"}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/widgets"
                    prefetch={false}
                    className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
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
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("nav.about")}
                </Link>
              </li>
              <li>
                <Link
                  href="/press"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {fr ? "Espace presse & médias" : "Press Kit & Facts"}
                </Link>
              </li>
              <li>
                <Link
                  href="/disclaimer"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("footer.disclaimer")}
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("footer.privacy")}
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("footer.terms")}
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("footer.contact")}
                </Link>
              </li>
              <li>
                <Link
                  href="/sponsors"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center transition-colors hover:text-foreground sm:min-h-0"
                >
                  {t("footer.sponsorship")}
                </Link>
              </li>
              <li>
                <Link
                  href="/donate"
                  prefetch={false}
                  className="inline-flex min-h-10 items-center gap-1 text-muted-foreground transition-colors hover:text-primary sm:min-h-0"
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
            prefetch={false}
            className="group inline-flex min-h-11 items-center gap-2.5"
            aria-label={fr ? "HerbAlly accueil" : "HerbAlly home"}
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
            <span className="mt-1 block">
              <Link
                href="/editorial-policy"
                prefetch={false}
                className="underline underline-offset-2 transition-colors hover:text-foreground"
              >
                {fr
                  ? "Curation éditoriale : Yasser Bheekun, T.M. (OPTMQ · SCSLM) · Sans validation clinique"
                  : "Editorial curation: Yasser Bheekun, MLT (OPTMQ · CSMLS) · Not clinical sign-off"}
              </Link>
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
