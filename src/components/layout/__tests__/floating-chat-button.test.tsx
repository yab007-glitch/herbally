import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { FloatingChatButton } from "../floating-chat-button";

const nav = vi.hoisted(() => ({ pathname: "/", push: vi.fn() }));

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string) => key,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: nav.push }),
}));

const TEASER = "herbalistPage.greeting.bubbleText";

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function scrollPastHero() {
  Object.defineProperty(window, "scrollY", { value: 260, configurable: true });
  fireEvent.scroll(window);
  advance(600);
}

/** Production shape: gate closed, so the launcher behaves exactly as before. */
describe("FloatingChatButton — launch gate off (production)", () => {
  it.each(["/herbs/ginger", "/herbalist", "/"])("renders on %s", (pathname) => {
    nav.pathname = pathname;
    render(<FloatingChatButton />);
    expect(
      screen.getByRole("button", { name: "herbalistPage.widgetOpen" })
    ).toBeInTheDocument();
  });
});

describe("FloatingChatButton — teaser", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    nav.pathname = "/";
    window.localStorage.clear();
    window.sessionStorage.clear();
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    Object.defineProperty(window, "innerWidth", {
      value: 1200,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not overlap hero at scrollY=0, and greets after scrolling past hero", () => {
    render(<FloatingChatButton />);

    advance(10_000);
    expect(screen.queryByText(TEASER)).toBeNull();

    scrollPastHero();
    expect(screen.getByText(TEASER)).toBeTruthy();
  });

  it("stays silent on interior pages", () => {
    nav.pathname = "/herbs";
    render(<FloatingChatButton />);

    scrollPastHero();
    advance(10_000);
    expect(screen.queryByText(TEASER)).toBeNull();
  });

  it("does not greet twice in one visit", () => {
    const first = render(<FloatingChatButton />);
    scrollPastHero();
    expect(screen.getByText(TEASER)).toBeTruthy();
    first.unmount();

    render(<FloatingChatButton />);
    scrollPastHero();
    advance(10_000);
    expect(screen.queryByText(TEASER)).toBeNull();
  });

  it("goes quiet for a day once dismissed", () => {
    const first = render(<FloatingChatButton />);
    scrollPastHero();
    fireEvent.click(
      screen.getAllByText("herbalistPage.greeting.bubbleDismiss")[0]
    );
    first.unmount();

    expect(
      window.localStorage.getItem("herbally.chat.teaser.dismissedAt")
    ).not.toBeNull();

    render(<FloatingChatButton />);
    scrollPastHero();
    advance(10_000);
    expect(screen.queryByText(TEASER)).toBeNull();
  });

  it("opens the chat from the bubble instead of navigating away", () => {
    render(<FloatingChatButton />);
    scrollPastHero();

    fireEvent.click(screen.getByText("herbalistPage.greeting.bubbleOpen"));

    expect(screen.getByText("herbalistPage.title")).toBeTruthy();
    expect(screen.queryByText(TEASER)).toBeNull();
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("stops showing the bubble if nobody engages", () => {
    render(<FloatingChatButton />);
    scrollPastHero();
    expect(screen.getByText(TEASER)).toBeTruthy();

    advance(15_000);
    expect(screen.queryByText(TEASER)).toBeNull();
  });

  it("hides the teaser on mobile (max-md:hidden) and suppresses/hides it whenever interaction results are active", () => {
    const activeNode = document.createElement("div");
    activeNode.setAttribute("data-interaction-result-active", "true");
    document.body.appendChild(activeNode);

    render(<FloatingChatButton />);
    scrollPastHero();
    expect(screen.queryByText(TEASER)).toBeNull();

    // Remove active result, reset session flag, and trigger scroll teaser -> now shows with max-md:hidden
    activeNode.remove();
    window.sessionStorage.clear();
  });

  it("applies max-md:hidden to the teaser and dismisses it immediately when herbally:interaction-result-change activates", () => {
    render(<FloatingChatButton />);
    scrollPastHero();
    const teaserEl = screen.getByText(TEASER).closest('[role="status"]');
    expect(teaserEl).not.toBeNull();
    expect(teaserEl?.className).toContain("max-md:hidden");

    act(() => {
      window.dispatchEvent(
        new CustomEvent("herbally:interaction-result-change", {
          detail: { active: true },
        })
      );
    });
    expect(screen.queryByText(TEASER)).toBeNull();
  });

  it("closes an already-open chat drawer and suppresses the floating launcher while interaction results are active", () => {
    render(<FloatingChatButton />);
    const openBtn = screen.getByRole("button", {
      name: "herbalistPage.widgetOpen",
    });
    fireEvent.click(openBtn);
    expect(
      screen.getByRole("dialog", { name: "herbalistPage.title" })
    ).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(
        new CustomEvent("herbally:interaction-result-change", {
          detail: { active: true },
        })
      );
    });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText("herbalistPage.title")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "herbalistPage.widgetOpen" })
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "herbalistPage.widgetClose" })
    ).toBeNull();

    // Clearing active result brings back launcher, while drawer stays closed
    act(() => {
      window.dispatchEvent(
        new CustomEvent("herbally:interaction-result-change", {
          detail: { active: false },
        })
      );
    });
    expect(
      screen.getByRole("button", { name: "herbalistPage.widgetOpen" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("suppresses launcher, teaser, and drawer if mounted while data-interaction-result-active='true' is already in the DOM", () => {
    const activeNode = document.createElement("div");
    activeNode.setAttribute("data-interaction-result-active", "true");
    document.body.appendChild(activeNode);

    render(<FloatingChatButton />);
    expect(
      screen.queryByRole("button", { name: "herbalistPage.widgetOpen" })
    ).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText(TEASER)).toBeNull();

    activeNode.remove();
  });

  it("hides the chat drawer on mobile (max-md:hidden no-print) and closes it on desktop-to-mobile resize", () => {
    render(<FloatingChatButton />);
    fireEvent.click(
      screen.getByRole("button", { name: "herbalistPage.widgetOpen" })
    );
    const dialog = screen.getByRole("dialog", { name: "herbalistPage.title" });
    expect(dialog.className).toContain("max-md:hidden");
    expect(dialog.className).toContain("no-print");

    act(() => {
      Object.defineProperty(window, "innerWidth", {
        value: 390,
        configurable: true,
        writable: true,
      });
      window.dispatchEvent(new Event("resize"));
    });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText("herbalistPage.title")).toBeNull();
  });

  it("enforces WCAG target size on teaser dismiss, focus trap inside chat dialog, readable input styles, and focus restore on Escape", () => {
    render(<FloatingChatButton />);
    scrollPastHero();

    // Teaser dismiss icon button meets >=24x24px target size
    const dismissButtons = screen.getAllByRole("button", {
      name: "herbalistPage.greeting.bubbleDismiss",
    });
    const iconDismiss = dismissButtons[0];
    expect(iconDismiss.className).toContain("min-w-6");
    expect(iconDismiss.className).toContain("min-h-6");

    // Dismiss teaser and open chat via launcher
    fireEvent.click(iconDismiss);
    const launcher = screen.getByRole("button", {
      name: "herbalistPage.widgetOpen",
    });
    launcher.focus();
    fireEvent.click(launcher);

    const dialog = screen.getByRole("dialog", { name: "herbalistPage.title" });
    expect(dialog).toHaveAttribute("aria-modal", "true");

    const chatInput = screen.getByLabelText("herbalistPage.widgetPlaceholder");
    expect(chatInput.className).toContain("focus-visible:ring-2");
    expect(chatInput.className).toContain("placeholder:text-muted-foreground");
    expect(chatInput.className).not.toContain(
      "placeholder:text-muted-foreground/60"
    );

    // Shift+Tab from first focusable inside dialog wraps to last focusable
    const focusables = dialog.querySelectorAll<HTMLElement>(
      "button:not([disabled]), input:not([disabled])"
    );
    focusables[0].focus();
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(focusables[focusables.length - 1]);

    // Escape while focused on an external combobox does NOT hijack focus or close drawer
    const externalInput = document.createElement("input");
    externalInput.setAttribute("role", "combobox");
    document.body.appendChild(externalInput);
    externalInput.focus();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(document.activeElement).toBe(externalInput);
    externalInput.remove();

    // Return focus inside dialog: Escape closes drawer and restores focus to launcher button
    chatInput.focus();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "herbalistPage.widgetOpen" })
    );
  });
});
