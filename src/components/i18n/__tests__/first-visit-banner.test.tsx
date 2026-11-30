import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const mockSetLocale = vi.fn();
let mockDetectedLocale: "en" | "fr" | null = "en";

vi.mock("next-intl", () => ({
  useLocale: () => "fr",
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/components/i18n/use-set-locale", () => ({
  useSetLocale: () => mockSetLocale,
}));

vi.mock("@/components/i18n/use-detected-locale", () => ({
  useDetectedLocale: () => mockDetectedLocale,
}));

import { FirstVisitBanner } from "../first-visit-banner";

describe("FirstVisitBanner", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    mockDetectedLocale = "en";
    mockSetLocale.mockReset();
  });

  it("renders as a fixed non-layout-shifting status overlay when browser locale differs", () => {
    render(<FirstVisitBanner />);

    const status = screen.getByRole("status");
    expect(status.className).toContain("fixed");
    expect(status.className).not.toContain("sticky");
    expect(
      screen.getByRole("button", { name: "common.switchToEnglish" })
    ).toBeInTheDocument();
  });

  it("persists dismissal in sessionStorage and hides banner", () => {
    render(<FirstVisitBanner />);

    fireEvent.click(screen.getByRole("button", { name: "common.dismiss" }));

    expect(
      window.sessionStorage.getItem("herbally-lang-banner-dismissed")
    ).toBe("1");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("hides safely without throwing if sessionStorage throws SecurityError", () => {
    vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
      throw new DOMException("Blocked", "SecurityError");
    });

    expect(() => render(<FirstVisitBanner />)).not.toThrow();
    expect(screen.queryByRole("status")).toBeNull();

    vi.restoreAllMocks();
  });
});
