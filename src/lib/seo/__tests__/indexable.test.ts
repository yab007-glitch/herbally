import { describe, expect, it } from "vitest";
import {
  GSC_PROTECTED_TOXIC_SLUGS,
  GSC_PROTECTED_ZERO_CITATION_SLUGS,
  ZERO_CITATION_PRUNE_SLUGS,
  isHerbIndexable,
} from "../indexable";

describe("herb indexability", () => {
  it("excludes non-GSC quarantined toxic botanicals while protecting GSC-active toxic slugs", () => {
    expect(isHerbIndexable("abrus-precatorius")).toBe(false);
    expect(isHerbIndexable("monkshood")).toBe(false);

    expect(GSC_PROTECTED_TOXIC_SLUGS.size).toBe(13);
    expect(isHerbIndexable("mandragora-officinarum-herb")).toBe(true);
    for (const slug of GSC_PROTECTED_TOXIC_SLUGS) {
      expect(isHerbIndexable(slug), `${slug} should stay indexable`).toBe(true);
    }
  });

  it("excludes the 29 non-GSC zero-citation stubs while protecting prodigiosa-mex", () => {
    expect(ZERO_CITATION_PRUNE_SLUGS.size).toBe(29);
    for (const slug of ZERO_CITATION_PRUNE_SLUGS) {
      expect(isHerbIndexable(slug), `${slug} should be noindex`).toBe(false);
    }

    for (const slug of GSC_PROTECTED_ZERO_CITATION_SLUGS) {
      expect(isHerbIndexable(slug), `${slug} should stay indexable`).toBe(true);
    }
  });

  it("keeps cited non-dangerous botanicals indexable", () => {
    expect(isHerbIndexable("turmeric")).toBe(true);
    expect(isHerbIndexable("chamomile")).toBe(true);
    expect(isHerbIndexable("valerian")).toBe(true);
  });
});
