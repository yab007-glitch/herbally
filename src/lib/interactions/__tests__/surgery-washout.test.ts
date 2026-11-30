import { describe, expect, it } from "vitest";
import { buildSurgeryWashoutPlan, matchSurgeryHerb } from "../surgery-washout";

describe("surgery washout planner", () => {
  it("matches bilingual herb aliases cleanly", () => {
    expect(matchSurgeryHerb("millepertuis")?.slug).toBe("st-johns-wort");
    expect(matchSurgeryHerb("garlic")?.daysBefore).toBe(7);
    expect(matchSurgeryHerb("Ginkgo Biloba")?.daysBefore).toBe(14);
    expect(matchSurgeryHerb("chamomile")).toBeNull();
  });

  it("computes calendar stop dates and flags overdue windows", () => {
    const plan = buildSurgeryWashoutPlan(
      "2026-12-01",
      ["Ginkgo", "Garlic", "Unknown Tea"],
      "2026-11-20"
    );
    expect(plan).not.toBeNull();
    expect(plan!.daysUntilSurgery).toBe(11);
    expect(plan!.matched).toHaveLength(2);
    expect(plan!.matched[0]).toMatchObject({
      stopDateIso: "2026-11-17",
      alreadyPastWindow: true, // 14 days before Dec 1 is already passed on Nov 20
    });
    expect(plan!.matched[1]).toMatchObject({
      stopDateIso: "2026-11-24",
      alreadyPastWindow: false,
    });
    expect(plan!.unmatched).toEqual(["Unknown Tea"]);
  });

  it("does not false-positive match substrings like ashwagandha->dha or horsetail->ail or short fragments", () => {
    expect(matchSurgeryHerb("ashwagandha")).toBeNull();
    expect(matchSurgeryHerb("horsetail")).toBeNull();
    expect(matchSurgeryHerb("st")).toBeNull();
    expect(matchSurgeryHerb("ea")).toBeNull();
    expect(matchSurgeryHerb("dha")?.slug).toBe("omega3-cardiovasc");
    expect(matchSurgeryHerb("ail")?.slug).toBe("garlic");
    expect(matchSurgeryHerb("aged garlic extract")?.slug).toBe("garlic");
  });

  it("uses non-directive surgical review wording for EN and FR garlic rationale", () => {
    const garlic = matchSurgeryHerb("garlic");
    expect(garlic).not.toBeNull();
    expect(garlic!.frRationale).not.toMatch(/\bd'arrêter\b/i);
    expect(garlic!.frRationale).toMatch(/d'évaluer.*équipe chirurgicale/i);
  });

  it("returns null on malformed dates", () => {
    expect(buildSurgeryWashoutPlan("not-a-date", ["garlic"])).toBeNull();
  });
});
