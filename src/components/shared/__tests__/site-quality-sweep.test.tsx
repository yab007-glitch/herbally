import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

let currentLocale: "en" | "fr" = "en";
const setLocaleMock = vi.fn();

vi.mock("next-intl", () => ({
  useLocale: () => currentLocale,
  useTranslations: () => (key: string) => key,
}));

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    onError,
    preload,
    fetchPriority,
    width,
    height,
    className,
  }: {
    src: string;
    alt: string;
    onError?: () => void;
    preload?: boolean;
    fetchPriority?: string;
    width?: number;
    height?: number;
    className?: string;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      data-preload={preload ? "true" : undefined}
      data-fetch-priority={fetchPriority}
      className={className}
      onError={onError}
    />
  ),
}));

vi.mock("@/components/i18n/localized-link", () => ({
  LocalizedLink: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: ReactNode;
    className?: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/i18n/use-set-locale", () => ({
  useSetLocale: () => setLocaleMock,
}));

vi.mock("@/components/i18n/use-detected-locale", () => ({
  useDetectedLocale: () => (currentLocale === "en" ? "fr" : "en"),
}));

vi.mock("@/components/i18n/use-language-hotkey", () => ({
  useLanguageHotkey: () => {},
}));

vi.mock("@/lib/analytics", () => ({
  trackEvent: () => {},
}));

import { SafetyAlert } from "@/components/herbs/safety-alert";
import {
  EvidenceGrade,
  EvidenceGradeBadge,
} from "@/components/herbs/evidence-grade";
import { HerbPhoto } from "@/components/herbs/herb-photo";
import { HerbImage } from "@/components/herbs/HerbImage";
import { LanguageSelector } from "@/components/i18n/language-selector";
import { FirstVisitBanner } from "@/components/i18n/first-visit-banner";
import { LibrarianCitationKit } from "@/components/embed/librarian-citation-kit";
import { ScrollReveal } from "@/components/shared/scroll-reveal";

describe("Site quality sweep — a11y, CWV, and EN/FR parity", () => {
  beforeEach(() => {
    currentLocale = "en";
    setLocaleMock.mockReset();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("emits role='alert' only for critical SafetyAlert and role='note' for info/warning", () => {
    const { rerender } = render(
      <SafetyAlert severity="critical" title="Danger">
        Critical warning
      </SafetyAlert>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Critical warning");

    rerender(
      <SafetyAlert severity="warning" title="Caution">
        Static caution
      </SafetyAlert>
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("note")).toHaveTextContent("Static caution");

    rerender(
      <SafetyAlert severity="info" title="Disclaimer">
        Static disclaimer
      </SafetyAlert>
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("note")).toHaveTextContent("Static disclaimer");
  });

  it("localizes EvidenceGrade and EvidenceGradeBadge 'trad' label in EN and FR and hides decorative icons", () => {
    currentLocale = "en";
    const { container, rerender } = render(
      <>
        <EvidenceGrade level="trad" showLabel={false} />
        <EvidenceGradeBadge level="trad" />
      </>
    );
    expect(container.querySelector("button")?.textContent).toBe(
      "evidence.prefix Traditional"
    );
    expect(container.textContent).toContain("Traditional");
    expect(container.querySelector("button")?.textContent).not.toMatch(
      /\btrad\b/
    );
    container.querySelectorAll("svg").forEach((svg) => {
      expect(svg).toHaveAttribute("aria-hidden", "true");
    });

    currentLocale = "fr";
    rerender(
      <>
        <EvidenceGrade level="trad" showLabel={false} />
        <EvidenceGradeBadge level="trad" />
      </>
    );
    expect(container.querySelector("button")?.textContent).toBe(
      "evidence.prefix Traditionnel"
    );
    expect(container.textContent).toContain("Traditionnel");
    expect(container.querySelector("button")?.textContent).not.toMatch(
      /\btrad\b/
    );
  });

  it("preserves fixed 4:3 frame placeholder when HerbPhoto remote image errors and supports priority/fetchPriority", () => {
    const { container } = render(
      <HerbPhoto
        slug="unlisted-botanical"
        name="Test Herb"
        imageUrl="https://example.com/broken.jpg"
        priority
      />
    );
    const img = screen.getByRole("img", {
      name: "Test Herb — botanical photograph",
    });
    expect(img).toHaveAttribute("data-preload", "true");
    expect(img).toHaveAttribute("data-fetch-priority", "high");

    fireEvent.error(img);
    const fallback = screen.getByRole("img", {
      name: "Test Herb — botanical photograph unavailable",
    });
    expect(fallback.className).toContain("aspect-[4/3]");
    expect(container.querySelector("figure")).not.toBeNull();
  });

  it("wires priority/preload and high fetchPriority on HerbImage sizePx branch", () => {
    render(
      <HerbImage
        name="Turmeric"
        imageUrl="https://example.com/turmeric.jpg"
        sizePx={96}
        priority
      />
    );
    const img = screen.getByRole("img", { name: "Turmeric" });
    expect(img).toHaveAttribute("data-preload", "true");
    expect(img).toHaveAttribute("data-fetch-priority", "high");
  });

  it("supports ArrowDown/ArrowUp/Home/End/Escape keyboard navigation and lang attributes in LanguageSelector", () => {
    render(<LanguageSelector />);
    const trigger = screen.getByRole("button", { name: /changeLanguage/i });
    fireEvent.click(trigger);

    const items = screen.getAllByRole("menuitem");
    expect(items).toHaveLength(2);
    expect(items[0].querySelector('[lang="en"]')).not.toBeNull();
    expect(items[1].querySelector('[lang="fr"]')).not.toBeNull();

    fireEvent.keyDown(document, { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[0]);

    fireEvent.keyDown(document, { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[1]);

    fireEvent.keyDown(document, { key: "Home" });
    expect(document.activeElement).toBe(items[0]);

    fireEvent.keyDown(document, { key: "End" });
    expect(document.activeElement).toBe(items[1]);

    fireEvent.keyDown(document, { key: "ArrowUp" });
    expect(document.activeElement).toBe(items[0]);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("sets WCAG 3.1.2 lang attributes on FirstVisitBanner and LibrarianCitationKit and reflects /fr URLs", () => {
    currentLocale = "en";
    render(
      <>
        <FirstVisitBanner />
        <LibrarianCitationKit />
      </>
    );

    const bannerText = screen.getByText("Français disponible");
    expect(bannerText).toHaveAttribute("lang", "fr");

    const frToggle = screen.getByRole("button", { name: "Français" });
    expect(frToggle).toHaveAttribute("lang", "fr");
    expect(screen.getByRole("button", { name: "English" })).toHaveAttribute(
      "lang",
      "en"
    );

    fireEvent.click(frToggle);
    expect(
      screen.getByText("herbally.app/fr/herb-drug-interactions")
    ).toBeInTheDocument();
  });

  it("uses IntersectionObserver without calling synchronous getBoundingClientRect in ScrollReveal", () => {
    const getRectSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
    let observerCallback: IntersectionObserverCallback | null = null;
    class MockIO {
      constructor(cb: IntersectionObserverCallback) {
        observerCallback = cb;
      }
      observe() {}
      disconnect() {}
      unobserve() {}
    }
    vi.stubGlobal("IntersectionObserver", MockIO);

    const { container } = render(
      <ScrollReveal>
        <p>Below fold</p>
      </ScrollReveal>
    );

    expect(getRectSpy).not.toHaveBeenCalled();

    const el = container.firstElementChild as HTMLElement;
    act(() => {
      observerCallback?.(
        [
          {
            isIntersecting: false,
            boundingClientRect: { top: 1400 } as DOMRectReadOnly,
            rootBounds: { height: 800 } as DOMRectReadOnly,
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver
      );
    });
    expect(el).toHaveAttribute("data-reveal", "hidden");

    act(() => {
      observerCallback?.(
        [
          {
            isIntersecting: true,
            boundingClientRect: { top: 200 } as DOMRectReadOnly,
            rootBounds: { height: 800 } as DOMRectReadOnly,
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver
      );
    });
    expect(el).toHaveAttribute("data-reveal", "visible");

    vi.unstubAllGlobals();
  });
});
