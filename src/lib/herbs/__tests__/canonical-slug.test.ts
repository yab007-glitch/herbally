import { describe, expect, it } from "vitest";
import { canonicalizeHerbSlug } from "../canonical-slug";

describe("canonicalizeHerbSlug", () => {
  it("resolves common-name aliases to canonical slugs", () => {
    expect(canonicalizeHerbSlug("ginkgo")).toBe("ginkgo-biloba");
    expect(canonicalizeHerbSlug("devil-s-claw")).toBe("devils-claw");
    expect(canonicalizeHerbSlug("lion-s-mane")).toBe("lions-mane");
    expect(canonicalizeHerbSlug("shilajit")).toBe("shilajit-mineral");
    expect(canonicalizeHerbSlug("california-poppy")).toBe(
      "eschscholzia-californica-herb"
    );
    expect(canonicalizeHerbSlug("eschscholzia-californica")).toBe(
      "eschscholzia-californica-herb"
    );
    expect(canonicalizeHerbSlug("euterpe-oleracea")).toBe(
      "acai-berry-antioxidant"
    );
  });

  it("resolves merged duplicate herb slugs from herb-merge-redirects.json", () => {
    expect(canonicalizeHerbSlug("berberine-metabolic")).toBe("berberine");
    expect(canonicalizeHerbSlug("shilajit-tibetan")).toBe("shilajit-mineral");
    expect(canonicalizeHerbSlug("california-poppy-tea")).toBe(
      "eschscholzia-californica-herb"
    );
    expect(canonicalizeHerbSlug("euterpe-oleracea-mart-arecaceae")).toBe(
      "acai-berry-antioxidant"
    );
    expect(canonicalizeHerbSlug("ladies-bedstraw")).toBe("ladys-bedstraw");
  });

  it("resolves active renamed slugs from herb-slug-renames.json", () => {
    expect(canonicalizeHerbSlug("anthonota-macrophylla")).toBe(
      "anthonotha-macrophylla"
    );
  });

  it("resolves French vernacular herb aliases to canonical botanical slugs", () => {
    expect(canonicalizeHerbSlug("millepertuis")).toBe("st-johns-wort");
    expect(canonicalizeHerbSlug("curcuma")).toBe("turmeric");
    expect(canonicalizeHerbSlug("chardon-marie")).toBe("milk-thistle");
    expect(canonicalizeHerbSlug("canneberge")).toBe("cranberry");
    expect(canonicalizeHerbSlug("aubepine")).toBe("hawthorn");
  });

  it("normalizes casing, whitespace, and percent-encoding before lookup", () => {
    expect(canonicalizeHerbSlug("  Ginkgo  ")).toBe("ginkgo-biloba");
    expect(canonicalizeHerbSlug("California-Poppy-Tea")).toBe(
      "eschscholzia-californica-herb"
    );
    expect(canonicalizeHerbSlug("%20berberine-metabolic%20")).toBe("berberine");
  });

  it("returns already-canonical and unknown slugs unchanged (lowercased)", () => {
    expect(canonicalizeHerbSlug("skullcap")).toBe("skullcap");
    expect(canonicalizeHerbSlug("hops")).toBe("hops");
    expect(canonicalizeHerbSlug("not-a-known-alias")).toBe("not-a-known-alias");
    expect(canonicalizeHerbSlug("%E0%A4%A")).toBe("%e0%a4%a");
  });
});
