import { describe, expect, it } from "vitest";
import { classifyStudyEvidenceType } from "../evidence-type";

describe("classifyStudyEvidenceType", () => {
  it("never classifies in-vitro or computational studies as anecdotal", () => {
    const lab = classifyStudyEvidenceType(
      "Antiproliferative activity",
      "Abrus seed extract showed cytotoxicity in HeLa cell line in vitro.",
      "D"
    );
    expect(lab.type).toBe("in_vitro_lab");
    expect(lab.labelEn).toBe("Laboratory (in vitro)");

    const silico = classifyStudyEvidenceType(
      "Target screening",
      "Molecular docking and in silico network pharmacology analysis.",
      "D"
    );
    expect(silico.type).toBe("in_silico_computational");
    expect(silico.labelEn).toBe("Computational (in silico)");
  });

  it("distinguishes animal preclinical and human clinical trials cleanly", () => {
    expect(
      classifyStudyEvidenceType(
        "Blood glucose",
        "Oral extract reduced glucose in diabetic rats.",
        "C"
      ).type
    ).toBe("preclinical_animal");

    expect(
      classifyStudyEvidenceType(
        "Osteoarthritis",
        "Randomized double-blind placebo-controlled trial showed symptom reduction.",
        "A"
      ).type
    ).toBe("human_clinical");
  });

  it("classifies livestock/veterinary studies as preclinical, flags zero-study protocols, labels multi-herb trials, and does not misclassify cat's claw", () => {
    expect(
      classifyStudyEvidenceType(
        "Growth performance",
        "Dietary supplementation improved weight gain in broiler chickens and piglets.",
        "B"
      ).type
    ).toBe("preclinical_animal");

    const emptyReview = classifyStudyEvidenceType(
      "Migraine",
      "Cochrane systematic review found 0 studies meeting inclusion criteria.",
      "D"
    );
    expect(emptyReview.type).toBe("anecdotal");
    expect(emptyReview.labelEn).toContain(
      "Protocol / no eligible human studies"
    );

    const multiHerb = classifyStudyEvidenceType(
      "Osteoarthritis",
      "Randomized placebo-controlled clinical trial of a multi-herb formula containing boswellia.",
      "B"
    );
    expect(multiHerb.type).toBe("human_clinical");
    expect(multiHerb.labelEn).toContain("multi-herb");

    const catsClaw = classifyStudyEvidenceType(
      "Osteoarthritis",
      "Randomized clinical trial of cat's claw extract in human participants.",
      "B"
    );
    expect(catsClaw.type).toBe("human_clinical");
  });
});
