import { describe, expect, it } from "vitest";
import {
  STACK_SHARE_HASH_PREFIX,
  STACK_SHARE_MAX_ITEMS,
  STACK_SHARE_MAX_QR_URL_LENGTH,
  buildStackShareUrl,
  decodeStackShareFragment,
  encodeStackShareFragment,
} from "../stack-share-hash";

describe("stack-share-hash", () => {
  it("round-trips EN and French accented UTF-8 terms cleanly", () => {
    const fragment = encodeStackShareFragment({
      herbs: ["Millepertuis", "Éléuthérocoque", "St. John's Wort"],
      drugs: ["Acétaminophène", "Warfarine"],
      locale: "fr",
    });

    expect(fragment.startsWith(STACK_SHARE_HASH_PREFIX)).toBe(true);
    expect(decodeStackShareFragment(fragment)).toEqual({
      herbs: ["Millepertuis", "Éléuthérocoque", "St. John's Wort"],
      drugs: ["Acétaminophène", "Warfarine"],
      locale: "fr",
    });
    expect(decodeStackShareFragment(fragment.slice(1))).toEqual({
      herbs: ["Millepertuis", "Éléuthérocoque", "St. John's Wort"],
      drugs: ["Acétaminophène", "Warfarine"],
      locale: "fr",
    });
  });

  it("caps decoded lists at 10 items, deduplicates case-insensitively, and rejects malformed hashes", () => {
    const tooMany = Array.from({ length: 14 }, (_, i) => `Herb ${i + 1}`);
    const fragment = encodeStackShareFragment({
      herbs: ["Garlic", "garlic", ...tooMany],
      drugs: ["Warfarin"],
    });
    const decoded = decodeStackShareFragment(fragment);
    expect(decoded?.herbs).toHaveLength(STACK_SHARE_MAX_ITEMS);
    expect(decoded?.herbs[0]).toBe("Garlic");

    expect(decodeStackShareFragment("")).toBeNull();
    expect(decodeStackShareFragment("#foo=bar")).toBeNull();
    expect(decodeStackShareFragment("#s=v1:not-valid-base64!!!")).toBeNull();
    expect(decodeStackShareFragment(`#s=v1:${"a".repeat(5000)}`)).toBeNull();
  });

  it("builds EN/FR client-only fragment URLs and falls back cleanly when > 380 chars", () => {
    const compact = buildStackShareUrl({
      herbs: ["Turmeric", "Ginkgo"],
      drugs: ["Warfarin"],
      locale: "en",
    });
    expect(compact.isEmpty).toBe(false);
    expect(compact.truncatedForQr).toBe(false);
    expect(compact.url).toMatch(
      /^https:\/\/herbally\.app\/herb-drug-interactions#s=v1:/
    );
    expect(compact.qrUrl).toBe(compact.url);
    expect(compact.qrUrl.length).toBeLessThanOrEqual(
      STACK_SHARE_MAX_QR_URL_LENGTH
    );

    const longHerbs = Array.from(
      { length: 10 },
      (_, idx) => `Botanical Extract Complex Number ${idx + 1} With Long Label`
    );
    const longDrugs = Array.from(
      { length: 10 },
      (_, idx) => `Prescription Anticoagulant Medication ${idx + 1}`
    );
    const oversized = buildStackShareUrl({
      herbs: longHerbs,
      drugs: longDrugs,
      locale: "fr",
    });

    expect(oversized.truncatedForQr).toBe(true);
    expect(oversized.url).toMatch(
      /^https:\/\/herbally\.app\/fr\/herb-drug-interactions#s=v1:/
    );
    expect(oversized.qrUrl.length).toBeLessThanOrEqual(
      STACK_SHARE_MAX_QR_URL_LENGTH
    );
  });
});
