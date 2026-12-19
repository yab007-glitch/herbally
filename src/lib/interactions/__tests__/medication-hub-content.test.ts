import { describe, expect, it } from "vitest";
import { getMedicationHubGuidance } from "../medication-hub-content";

describe("getMedicationHubGuidance", () => {
  it("resolves primary-sourced bilingual guidance for high-priority medication hubs", () => {
    const slugs = [
      "warfarin",
      "clopidogrel",
      "apixaban",
      "rivaroxaban",
      "dabigatran",
      "edoxaban",
      "atorvastatin",
      "simvastatin",
      "rosuvastatin",
      "prescription-statins",
      "antidepressants",
      "ssris-snris-and-maois",
      "sertraline",
      "fluoxetine",
      "trazodone",
      "levothyroxine",
      "levothyroxine-and-thyroid-medications",
      "metformin",
      "antidiabetic-medications",
      "lithium",
    ];
    for (const slug of slugs) {
      const hub = getMedicationHubGuidance(slug);
      expect(hub).not.toBeNull();
      expect(hub?.en.mechanismOverview.length).toBeGreaterThan(40);
      expect(hub?.fr.mechanismOverview.length).toBeGreaterThan(40);
      expect(hub?.en.pharmacistQuestions.length).toBeGreaterThanOrEqual(2);
      expect(hub?.fr.pharmacistQuestions.length).toBeGreaterThanOrEqual(2);
      expect(hub?.sources.length).toBeGreaterThanOrEqual(2);
      for (const s of hub?.sources ?? []) {
        expect(s.url.startsWith("https://")).toBe(true);
      }
    }
    expect(getMedicationHubGuidance("nonexistent-drug")).toBeNull();
  });
});
