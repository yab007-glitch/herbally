import { beforeEach, describe, expect, it } from "vitest";
import {
  buildGardenStackPayload,
  dedupeRegimenTerms,
  MAX_REGIMEN_ITEMS,
  readSessionStack,
  STACK_SESSION_KEY,
  writeSessionStack,
} from "../regimen-sync";

describe("regimen-sync", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it("writes stack state strictly to sessionStorage and removes localStorage", () => {
    window.localStorage.setItem(
      STACK_SESSION_KEY,
      JSON.stringify({ herbs: ["Turmeric"], drugs: ["Warfarin"] })
    );

    const saved = writeSessionStack(["Turmeric", "ginger"], ["Warfarin"]);
    expect(saved).toEqual({
      herbs: ["Turmeric", "ginger"],
      drugs: ["Warfarin"],
    });
    expect(window.localStorage.getItem(STACK_SESSION_KEY)).toBeNull();
    expect(
      JSON.parse(window.sessionStorage.getItem(STACK_SESSION_KEY) ?? "{}")
    ).toEqual({ herbs: ["Turmeric", "ginger"], drugs: ["Warfarin"] });
  });

  it("migrates legacy localStorage entry into sessionStorage and scrubs localStorage", () => {
    window.localStorage.setItem(
      STACK_SESSION_KEY,
      JSON.stringify({ herbs: ["Garlic"], drugs: ["Apixaban"] })
    );

    const read = readSessionStack();
    expect(read).toEqual({ herbs: ["Garlic"], drugs: ["Apixaban"] });
    expect(window.localStorage.getItem(STACK_SESSION_KEY)).toBeNull();
    expect(window.sessionStorage.getItem(STACK_SESSION_KEY)).not.toBeNull();
  });

  it("deduplicates terms case-insensitively, strips angle brackets, and caps at MAX_REGIMEN_ITEMS", () => {
    const dirty = [
      "a", // < 2 chars ignored
      "<Turmeric>",
      "turmeric",
      "Ginger",
      "Garlic",
      "Valerian",
      "Ashwagandha",
      "Chamomile",
      "Ginkgo",
      "St. John's Wort",
      "Milk Thistle",
      "Echinacea",
      "Elderberry",
    ];
    const result = dedupeRegimenTerms(dirty);
    expect(result).toHaveLength(MAX_REGIMEN_ITEMS);
    expect(result[0]).toBe("Turmeric");
    expect(result).not.toContain("Elderberry");
  });

  it("builds normalized payload from saved Garden herbs and drugs", () => {
    const payload = buildGardenStackPayload(
      [
        { slug: "turmeric", name: "Turmeric" },
        { slug: "", name: "Invalid" },
        { slug: "ginger", name: "Ginger" },
      ],
      ["Warfarin", "warfarin", "Aspirin"]
    );
    expect(payload).toEqual({
      herbs: ["Turmeric", "Ginger"],
      drugs: ["Warfarin", "Aspirin"],
    });
  });
});
