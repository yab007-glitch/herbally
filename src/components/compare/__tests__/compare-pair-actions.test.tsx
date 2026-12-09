import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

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

import { ComparePairActions } from "../compare-pair-actions";
import { isInGarden } from "@/lib/garden/local-garden";
import { STACK_SESSION_KEY, readSessionStack } from "@/lib/garden/regimen-sync";

const TURMERIC = {
  id: "turmeric-id",
  slug: "turmeric",
  name: "Turmeric",
  scientificName: "Curcuma longa",
  imageUrl: null,
  isDangerous: false,
};

const GINGER = {
  id: "ginger-id",
  slug: "ginger",
  name: "Ginger",
  scientificName: "Zingiber officinale",
  imageUrl: null,
  isDangerous: false,
};

const ACONITE = {
  id: "aconite-id",
  slug: "aconite",
  name: "Aconite",
  scientificName: "Aconitum napellus",
  imageUrl: null,
  isDangerous: true,
};

describe("ComparePairActions", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("hides swap link on canonical curated pairs and syncs non-dangerous herbs into sessionStorage for Stack Checker", () => {
    window.sessionStorage.setItem(
      STACK_SESSION_KEY,
      JSON.stringify({ herbs: [], drugs: ["Warfarin"] })
    );

    render(<ComparePairActions locale="en" herbA={TURMERIC} herbB={GINGER} />);

    // turmeric vs ginger is a canonical curated comparison: swapping would
    // 308-redirect straight back to the same page, so the link is omitted.
    expect(
      screen.queryByRole("link", { name: /Swap order/i })
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Change herbs/i })).toHaveAttribute(
      "href",
      "/compare?herb=turmeric&name=Turmeric"
    );

    fireEvent.click(
      screen.getByRole("link", { name: /Screen both in Stack Checker/i })
    );

    const stack = readSessionStack();
    expect(stack.herbs).toEqual(["Turmeric", "Ginger"]);
    expect(stack.drugs).toEqual(["Warfarin"]);
    expect(window.localStorage.getItem(STACK_SESSION_KEY)).toBeNull();
  });

  it("renders a nofollow swap link for non-curated pairs", () => {
    const FENNEL = {
      id: "fennel-id",
      slug: "fennel",
      name: "Fennel",
      scientificName: "Foeniculum vulgare",
      imageUrl: null,
      isDangerous: false,
    };
    render(<ComparePairActions locale="en" herbA={TURMERIC} herbB={FENNEL} />);

    const swap = screen.getByRole("link", { name: /Swap order/i });
    expect(swap).toHaveAttribute("href", "/compare/fennel/vs/turmeric");
    expect(swap).toHaveAttribute("rel", "nofollow");
  });

  it("toggles My Garden saving and blocks toxic plants from Garden & Stack Checker", () => {
    render(<ComparePairActions locale="en" herbA={TURMERIC} herbB={ACONITE} />);

    expect(
      screen.queryByRole("button", { name: /Save Aconite/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Screen Turmeric/i })
    ).toBeInTheDocument();

    const saveTurmeric = screen.getByRole("button", { name: /Save Turmeric/i });
    fireEvent.click(saveTurmeric);
    expect(isInGarden("turmeric")).toBe(true);
    expect(
      screen.getByRole("button", { name: /Turmeric \(Saved\)/i })
    ).toHaveAttribute("aria-pressed", "true");
  });
});
