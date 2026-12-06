import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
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
}));

vi.mock("@/components/i18n/use-localized-router", () => ({
  useLocalizedRouter: () => ({ push: mockPush }),
}));

vi.mock("next-intl", () => ({
  useLocale: () => "en",
}));

import { CompareBuilderClient } from "../compare-builder-client";

const SAMPLE_PAIRS = [
  { slug1: "turmeric", slug2: "ginger", name1: "Turmeric", name2: "Ginger" },
  {
    slug1: "ashwagandha",
    slug2: "rhodiola",
    name1: "Ashwagandha",
    name2: "Rhodiola",
  },
  {
    slug1: "chamomile",
    slug2: "valerian",
    name1: "Chamomile",
    name2: "Valerian",
  },
];

describe("CompareBuilderClient", () => {
  beforeEach(() => {
    mockPush.mockReset();
  });

  it("filters curated comparison pairs live", () => {
    render(<CompareBuilderClient pairs={SAMPLE_PAIRS} />);

    expect(
      screen.getByText("Showing 3 of 3 comparison pairs")
    ).toBeInTheDocument();
    const filterInput = screen.getByLabelText("Filter comparisons");
    fireEvent.change(filterInput, { target: { value: "valerian" } });

    expect(
      screen.getByText("Showing 1 of 3 comparison pairs")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Chamomile vs Valerian: what's the difference?")
    ).toBeInTheDocument();
  });

  it("loads a quick preset, swaps herbs, and navigates on compare", () => {
    render(<CompareBuilderClient pairs={SAMPLE_PAIRS} />);

    const compareBtn = screen.getByRole("button", {
      name: /Compare side-by-side/i,
    });
    expect(compareBtn).toBeDisabled();

    fireEvent.click(
      screen.getByRole("button", { name: /Turmeric vs Ginger/i })
    );
    expect(compareBtn).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Swap herbs" }));
    fireEvent.click(compareBtn);

    expect(mockPush).toHaveBeenCalledWith("/compare/ginger/vs/turmeric");
  });

  it("filters comparison pairs by topic chip selection", () => {
    render(<CompareBuilderClient pairs={SAMPLE_PAIRS} />);

    fireEvent.click(screen.getByRole("button", { name: "Stress & sleep" }));
    expect(
      screen.getByText("Showing 2 of 3 comparison pairs")
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Turmeric vs Ginger: what's the difference?")
    ).toBeNull();
  });
});
