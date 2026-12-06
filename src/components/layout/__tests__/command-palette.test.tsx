import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const mockPush = vi.fn();
const mockSetLocale = vi.fn();
const mockSetTheme = vi.fn();

vi.mock("next-intl", () => ({
  useLocale: () => "en",
}));

vi.mock("@/components/i18n/use-localized-router", () => ({
  useLocalizedRouter: () => ({ push: mockPush }),
}));

vi.mock("@/components/i18n/use-set-locale", () => ({
  useSetLocale: () => mockSetLocale,
}));

vi.mock("@/components/theme/use-theme", () => ({
  useTheme: () => ({ theme: "light", setTheme: mockSetTheme }),
}));

import { CommandPalette } from "../command-palette";

describe("CommandPalette", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockSetLocale.mockReset();
    mockSetTheme.mockReset();
  });

  it("renders accessible dialog, filters tools & medications, and supports Escape close", () => {
    const onOpenChange = vi.fn();
    render(<CommandPalette open onOpenChange={onOpenChange} />);

    expect(
      screen.getByRole("dialog", { name: "HerbAlly quick command palette" })
    ).toBeInTheDocument();
    const input = screen.getByRole("combobox");
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "warfarin" } });
    const warfarinOpt = screen.getByRole("option", {
      name: /Warfarin \(Coumadin\)/i,
    });
    expect(warfarinOpt).toBeInTheDocument();

    fireEvent.click(warfarinOpt);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockPush).toHaveBeenCalledWith("/medications/warfarin");
  });

  it("navigates items with ArrowDown and closes on Escape", () => {
    const onOpenChange = vi.fn();
    render(<CommandPalette open onOpenChange={onOpenChange} />);

    const input = screen.getByRole("combobox");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    const options = screen.getAllByRole("option");
    expect(options[1]).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(input, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("surfaces matching safety guides when searching by clinical topic", () => {
    const onOpenChange = vi.fn();
    render(<CommandPalette open onOpenChange={onOpenChange} />);

    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "statin" } });
    const guideOpt = screen.getByRole("option", {
      name: /Herbs and statins/i,
    });
    expect(guideOpt).toBeInTheDocument();

    fireEvent.click(guideOpt);
    expect(mockPush).toHaveBeenCalledWith(
      "/guides/herbs-and-statins-cholesterol-medications"
    );
  });
});
