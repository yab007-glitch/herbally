import { describe, expect, it } from "vitest";
import { classifyBotanicalPregnancyStatus } from "../pregnancy-filter";
import { buildHerbListUrl } from "@/lib/search/herb-list-url";

describe("pregnancy checker & directory filter", () => {
  it("never marks unverified herbs as safe and enforces toxic quarantine", () => {
    const toxic = classifyBotanicalPregnancyStatus({
      slug: "abrus-precatorius",
      name: "Abrus precatorius",
      pregnancy_safe: true,
      nursing_safe: true,
    });
    expect(toxic.pregnancyBucket).toBe("toxic_quarantine");
    expect(toxic.nursingBucket).toBe("toxic_quarantine");

    const unverifiedAi = classifyBotanicalPregnancyStatus({
      slug: "ginger",
      name: "Ginger",
      pregnancy_safe: true,
      nursing_safe: null,
      provenance: { verification_method: "ai_summarized" },
    });
    expect(unverifiedAi.pregnancyBucket).toBe("insufficient_data");
    expect(unverifiedAi.nursingBucket).toBe("insufficient_data");

    const missingProvenance = classifyBotanicalPregnancyStatus({
      slug: "chamomile",
      name: "Chamomile",
      pregnancy_safe: true,
      nursing_safe: true,
      provenance: null,
    });
    expect(missingProvenance.pregnancyBucket).toBe("insufficient_data");
    expect(missingProvenance.nursingBucket).toBe("insufficient_data");

    const avoid = classifyBotanicalPregnancyStatus({
      slug: "black-cohosh",
      name: "Black Cohosh",
      pregnancy_safe: false,
      nursing_safe: false,
      provenance: {
        verification_method: "primary_source",
        verified_source_count: 1,
      },
    });
    expect(avoid.pregnancyBucket).toBe("avoid");
    expect(avoid.nursingBucket).toBe("avoid");

    const verifiedSafe = classifyBotanicalPregnancyStatus({
      slug: "ginger",
      name: "Ginger",
      pregnancy_safe: true,
      nursing_safe: true,
      provenance: {
        verification_method: "primary_source",
        verification_status: "verified",
        verified_by: "Editorial Team",
      },
    });
    expect(verifiedSafe.pregnancyBucket).toBe("verified_caution_noted");
    expect(verifiedSafe.nursingBucket).toBe("verified_caution_noted");
  });

  it("serializes pregnancy filter parameter canonically in buildHerbListUrl", () => {
    expect(buildHerbListUrl({ pregnancy: "avoid", anchor: null })).toBe(
      "/herbs?pregnancy=avoid"
    );
    expect(
      buildHerbListUrl({ pregnancy: "caution", sort: "evidence", anchor: null })
    ).toBe("/herbs?sort=evidence&pregnancy=caution");
  });
});
