import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const mockSetTheme = vi.fn();
let mockTheme: "light" | "dark" | "system" = "system";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/components/theme/use-theme", () => ({
  useTheme: () => ({
    theme: mockTheme,
    setTheme: mockSetTheme,
  }),
}));

import { ThemeToggle } from "../theme-toggle";

describe("ThemeToggle", () => {
  beforeEach(() => {
    mockTheme = "system";
    mockSetTheme.mockReset();
  });

  it("opens menu on trigger click, shows aria-checked state, and applies selected theme", () => {
    render(<ThemeToggle />);

    const trigger = screen.getByRole("button", { name: "common.toggleTheme" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).toBeNull();

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menu")).toBeInTheDocument();

    const systemItem = screen.getByRole("menuitemradio", {
      name: "common.system",
    });
    const darkItem = screen.getByRole("menuitemradio", { name: "common.dark" });
    const lightItem = screen.getByRole("menuitemradio", {
      name: "common.light",
    });

    expect(systemItem).toHaveAttribute("aria-checked", "true");
    expect(darkItem).toHaveAttribute("aria-checked", "false");
    expect(lightItem).toHaveAttribute("aria-checked", "false");

    fireEvent.click(darkItem);

    expect(mockSetTheme).toHaveBeenCalledWith("dark");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("closes on Escape and restores focus to the trigger button", () => {
    render(<ThemeToggle />);
    const trigger = screen.getByRole("button", { name: "common.toggleTheme" });

    fireEvent.click(trigger);
    expect(screen.getByRole("menu")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});
