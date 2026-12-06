import type { ComponentProps, ReactNode } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import {
  NextIntlClientProvider,
  useTranslations,
  type AbstractIntlMessages,
} from "next-intl";
import { enDict as en, frDict as fr } from "@/lib/i18n/dictionaries";

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/i18n/localized-link", () => ({
  LocalizedLink: ({
    href,
    children,
    prefetch: _prefetch,
    ...props
  }: ComponentProps<"a"> & { href: string; prefetch?: boolean }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  isActivePath: () => false,
}));

vi.mock("@/components/auth/account-menu", () => ({
  AccountMenu: () => null,
}));
vi.mock("@/components/i18n/language-selector", () => ({
  LanguageSelector: () => null,
}));
vi.mock("@/components/i18n/first-visit-banner", () => ({
  FirstVisitBanner: () => null,
}));
vi.mock("@/components/i18n/language-announcement", () => ({
  LanguageAnnouncement: () => null,
}));
vi.mock("@/components/i18n/language-drawer", () => ({
  LanguageDrawer: () => null,
}));
vi.mock("@/components/theme/theme-toggle", () => ({
  ThemeToggle: () => null,
}));
vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({ open, children }: { open: boolean; children: ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  SheetContent: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
  SheetHeader: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SheetTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
}));

import { UnifiedNavbar, toolGroups } from "../unified-navbar";
import { MobileNavSheet } from "../mobile-nav-sheet";
import { UnifiedMobileBar } from "../unified-mobile-bar";
import { SAFETY_GUIDES } from "@/lib/guides/safety-guides";
import { ShieldAlert, Compass, MessageCircle, Sprout } from "lucide-react";

const SAMPLE_PRIMARY = [
  {
    href: "/herb-drug-interactions",
    labelKey: "nav.interactions",
    icon: ShieldAlert,
  },
  { href: "/herbs", labelKey: "nav.explore", icon: Compass },
  { href: "/herbalist", labelKey: "nav.herbalist", icon: MessageCircle },
  { href: "/garden", labelKey: "nav.garden", icon: Sprout },
] as const;

function StackPluralProbe() {
  const t = useTranslations("stackChecker");
  return (
    <div>
      <p data-testid="found-one">
        {t("summaryFound", { matched: 1, total: 1 })}
      </p>
      <p data-testid="found-many">
        {t("summaryFound", { matched: 2, total: 6 })}
      </p>
      <p data-testid="none-one">{t("summaryNone", { total: 1 })}</p>
      <p data-testid="none-many">{t("summaryNone", { total: 4 })}</p>
    </div>
  );
}

describe("Navigation IA, deduplication, canonical naming, and pluralization", () => {
  it("deduplicates /herbs and /herb-drug-interactions from Tools and groups clinician/developer areas separately (EN & FR)", () => {
    const allToolHrefs = toolGroups.flatMap((g) => g.items.map((i) => i.href));
    expect(allToolHrefs).not.toContain("/herbs");
    expect(allToolHrefs).not.toContain("/herb-drug-interactions");

    // Desktop UnifiedNavbar (EN)
    const { unmount } = render(
      <NextIntlClientProvider
        locale="en"
        messages={en as unknown as AbstractIntlMessages}
        timeZone="America/Toronto"
      >
        <UnifiedNavbar />
      </NextIntlClientProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: en.nav.tools }));
    const menu = screen.getByRole("menu");
    expect(
      within(menu).queryByRole("menuitem", { name: en.nav.explore })
    ).toBeNull();
    expect(
      within(menu).queryByRole("menuitem", { name: en.nav.interactions })
    ).toBeNull();
    expect(within(menu).getByText(/For clinicians/i)).toBeInTheDocument();
    expect(within(menu).getByText(/For developers/i)).toBeInTheDocument();
    expect(
      within(menu).getByRole("menuitem", { name: "Adult Dose Reference" })
    ).toHaveAttribute("href", "/calculator");
    unmount();

    // MobileNavSheet (EN)
    const { unmount: unmountMobileEn } = render(
      <NextIntlClientProvider
        locale="en"
        messages={en as unknown as AbstractIntlMessages}
        timeZone="America/Toronto"
      >
        <MobileNavSheet
          open
          onOpenChange={vi.fn()}
          showLangDrawer={false}
          setShowLangDrawer={vi.fn()}
          pathname="/"
          locale="en"
          mobileTheme="light"
          handleMobileThemeChange={vi.fn()}
          primaryNavLinks={SAMPLE_PRIMARY}
          toolGroups={toolGroups}
        />
      </NextIntlClientProvider>
    );

    const mobileNavEn = screen.getByRole("navigation", {
      name: en.common.navMobile,
    });
    expect(
      within(mobileNavEn).getAllByRole("link", { name: en.nav.explore })
    ).toHaveLength(1);
    expect(
      within(mobileNavEn).getAllByRole("link", { name: en.nav.interactions })
    ).toHaveLength(1);
    expect(
      within(mobileNavEn).getByRole("link", { name: "Adult Dose Reference" })
    ).toBeInTheDocument();
    expect(
      within(mobileNavEn).getByText(/For clinicians/i)
    ).toBeInTheDocument();
    expect(
      within(mobileNavEn).getByText(/For developers/i)
    ).toBeInTheDocument();
    unmountMobileEn();

    // MobileNavSheet (FR)
    render(
      <NextIntlClientProvider
        locale="fr"
        messages={fr as unknown as AbstractIntlMessages}
        timeZone="America/Toronto"
      >
        <MobileNavSheet
          open
          onOpenChange={vi.fn()}
          showLangDrawer={false}
          setShowLangDrawer={vi.fn()}
          pathname="/fr"
          locale="fr"
          mobileTheme="light"
          handleMobileThemeChange={vi.fn()}
          primaryNavLinks={SAMPLE_PRIMARY}
          toolGroups={toolGroups}
        />
      </NextIntlClientProvider>
    );

    const mobileNavFr = screen.getByRole("navigation", {
      name: fr.common.navMobile,
    });
    expect(
      within(mobileNavFr).getAllByRole("link", { name: fr.nav.explore })
    ).toHaveLength(1);
    expect(
      within(mobileNavFr).getAllByRole("link", { name: fr.nav.interactions })
    ).toHaveLength(1);
    expect(
      within(mobileNavFr).getByRole("link", {
        name: "Référence posologique adulte",
      })
    ).toBeInTheDocument();
    expect(
      within(mobileNavFr).getByText(/Pour les cliniciens/i)
    ).toBeInTheDocument();
    expect(
      within(mobileNavFr).getByText(/Pour les développeurs/i)
    ).toBeInTheDocument();
  });

  it("formats stackChecker summary pluralization cleanly without interaction(s) or combination(s) in EN and FR", () => {
    const { unmount } = render(
      <NextIntlClientProvider
        locale="en"
        messages={en as unknown as AbstractIntlMessages}
        timeZone="America/Toronto"
      >
        <StackPluralProbe />
      </NextIntlClientProvider>
    );
    expect(screen.getByTestId("found-one")).toHaveTextContent(
      "1 curated interaction recorded across 1 combination checked."
    );
    expect(screen.getByTestId("found-many")).toHaveTextContent(
      "2 curated interactions recorded across 6 combinations checked."
    );
    expect(screen.getByTestId("none-one")).toHaveTextContent(
      "No curated interactions recorded across 1 combination checked."
    );
    expect(screen.getByTestId("none-many")).toHaveTextContent(
      "No curated interactions recorded across 4 combinations checked."
    );
    unmount();

    render(
      <NextIntlClientProvider
        locale="fr"
        messages={fr as unknown as AbstractIntlMessages}
        timeZone="America/Toronto"
      >
        <StackPluralProbe />
      </NextIntlClientProvider>
    );
    expect(screen.getByTestId("found-one")).toHaveTextContent(
      "1 interaction répertoriée sur 1 combinaison vérifiée."
    );
    expect(screen.getByTestId("found-many")).toHaveTextContent(
      "2 interactions répertoriées sur 6 combinaisons vérifiées."
    );
    expect(screen.getByTestId("none-one")).toHaveTextContent(
      "Aucune interaction répertoriée sur 1 combinaison vérifiée."
    );
    expect(screen.getByTestId("none-many")).toHaveTextContent(
      "Aucune interaction répertoriée sur 4 combinaisons vérifiées."
    );
  });

  it("uses canonical Adult Dose Reference / Référence posologique adulte across mobile bar accessible names, safety guides, and EN/FR dictionaries", () => {
    // 1. UnifiedMobileBar exposes full canonical accessible name on /calculator link in EN and FR
    const { unmount: unmountBarEn } = render(
      <NextIntlClientProvider
        locale="en"
        messages={en as unknown as AbstractIntlMessages}
        timeZone="America/Toronto"
      >
        <UnifiedMobileBar />
      </NextIntlClientProvider>
    );
    const calcTabEn = screen.getByRole("link", {
      name: "Adult Dose Reference",
    });
    expect(calcTabEn).toHaveAttribute("href", "/calculator");
    unmountBarEn();

    const { unmount: unmountBarFr } = render(
      <NextIntlClientProvider
        locale="fr"
        messages={fr as unknown as AbstractIntlMessages}
        timeZone="America/Toronto"
      >
        <UnifiedMobileBar />
      </NextIntlClientProvider>
    );
    const calcTabFr = screen.getByRole("link", {
      name: "Référence posologique adulte",
    });
    expect(calcTabFr).toHaveAttribute("href", "/calculator");
    unmountBarFr();

    // 2. Safety guide links to /calculator use canonical naming
    const calcRelatedLinks = SAFETY_GUIDES.flatMap((g) => g.related).filter(
      (r) => r.href === "/calculator"
    );
    expect(calcRelatedLinks.length).toBeGreaterThan(0);
    for (const rel of calcRelatedLinks) {
      expect(rel.en).toBe("Adult Dose Reference");
      expect(rel.fr).toBe("Référence posologique adulte");
    }

    // 3. Dictionary public labels avoid legacy dosage/dose calculator wording
    const legacyRe =
      /\b(?:dosage calculator|dose calculator|calculateur de posologie|calculateur de dose)\b/i;
    expect(en.errors.calculatorErrorMsg).not.toMatch(legacyRe);
    expect(fr.errors.calculatorErrorMsg).not.toMatch(legacyRe);
    expect(en.profile.noProfiles).not.toMatch(legacyRe);
    expect(fr.profile.noProfiles).not.toMatch(legacyRe);
    expect(en.aboutContent.freeText1).not.toMatch(legacyRe);
    expect(fr.aboutContent.freeText1).not.toMatch(legacyRe);
  });

  it("keeps desktop nav links single-line and supports Arrow/Home/End/Escape keyboard nav on Tools menu", () => {
    render(
      <NextIntlClientProvider
        locale="fr"
        messages={fr as unknown as AbstractIntlMessages}
        timeZone="America/Toronto"
      >
        <UnifiedNavbar />
      </NextIntlClientProvider>
    );

    const gardenLink = screen.getByRole("link", { name: fr.nav.garden });
    expect(gardenLink).toHaveClass("whitespace-nowrap");

    const toolsBtn = screen.getByRole("button", { name: fr.nav.tools });
    expect(toolsBtn).toHaveClass("whitespace-nowrap");

    fireEvent.click(toolsBtn);
    const menu = screen.getByRole("menu");
    const items = within(menu).getAllByRole("menuitem");
    expect(items.length).toBeGreaterThan(2);

    items[0].focus();
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[1]);

    fireEvent.keyDown(menu, { key: "End" });
    expect(document.activeElement).toBe(items[items.length - 1]);

    fireEvent.keyDown(menu, { key: "Home" });
    expect(document.activeElement).toBe(items[0]);

    fireEvent.keyDown(menu, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(toolsBtn);
  });
});
