import { describe, expect, it } from "vitest";
import { cleanFaqQuestion, cleanFaqText, stripFieldLabels } from "./clean-faq";

describe("cleanFaqText", () => {
  it("removes a leading regulator field label", () => {
    expect(
      cleanFaqText("Contra-Indications: Do not use if you are pregnant.")
    ).toBe("Do not use if you are pregnant.");
  });

  it("removes labels repeated mid-answer", () => {
    expect(
      cleanFaqText(
        "Do not use if pregnant. Contra-Indications: Do not use if you have liver disease. Known Adverse Reactions: Diuretic effect may occur."
      )
    ).toBe(
      "Do not use if pregnant. Do not use if you have liver disease. Diuretic effect may occur."
    );
  });

  it("capitalises the sentence a label used to introduce", () => {
    expect(
      cleanFaqText("Contra-Indications: if you are pregnant, do not use.")
    ).toBe("If you are pregnant, do not use.");
  });

  it("keeps dose-format labels — they are structure, not noise", () => {
    const answer =
      "Tincture: 1:5 in 40% alcohol. Herbal tea: 1–2 g, 3 times daily.";
    expect(cleanFaqText(answer)).toBe(answer);
  });

  it("does not touch a field name inside a clause", () => {
    const answer = "Do not exceed the recommended dose: 5 g per day.";
    expect(cleanFaqText(answer)).toBe(answer);
  });

  it("does not capitalise after an abbreviation", () => {
    expect(
      cleanFaqText(
        "Contra-Indications: Do not use with blood thinners e.g. warfarin."
      )
    ).toBe("Do not use with blood thinners e.g. warfarin.");
  });

  it("removes French labels with French spacing", () => {
    expect(
      cleanFaqText(
        "Contre-indications : Ne pas utiliser si vous êtes enceinte. Mises en garde : Consulter un praticien."
      )
    ).toBe("Ne pas utiliser si vous êtes enceinte. Consulter un praticien.");
  });

  it("drops a sentence that repeats the previous one verbatim", () => {
    expect(
      cleanFaqText(
        "Contra-Indications: if you are pregnant or breastfeeding , do not use this product. Contra-Indications: If you are pregnant or breastfeeding, do not use this product. Do not use if you have liver disease."
      )
    ).toBe(
      "If you are pregnant or breastfeeding, do not use this product. Do not use if you have liver disease."
    );
  });

  it("does not capitalise the word after a one-letter abbreviation", () => {
    expect(
      cleanFaqText(
        "Contre-indications : Ne pas utiliser avec des anticoagulants (p. ex. warfarine). Consulter un praticien."
      )
    ).toBe(
      "Ne pas utiliser avec des anticoagulants (p. ex. warfarine). Consulter un praticien."
    );
  });

  it("still capitalises after an ordinary word ending in a period", () => {
    expect(cleanFaqText("See the label. consult a practitioner.")).toBe(
      "See the label. Consult a practitioner."
    );
  });

  it("closes the space the importer left before a comma", () => {
    expect(
      cleanFaqText("Do not use if pregnant or breastfeeding , do not use.")
    ).toBe("Do not use if pregnant or breastfeeding, do not use.");
  });

  it("leaves a clean answer untouched", () => {
    expect(cleanFaqText("6 to 12 g per day as a decoction.")).toBe(
      "6 to 12 g per day as a decoction."
    );
  });
});

describe("stripFieldLabels", () => {
  it("removes a leading label from a quoted safety entry", () => {
    expect(
      stripFieldLabels("Contra-Indications: Do not take if you are pregnant.")
    ).toBe("Do not take if you are pregnant.");
  });

  it("removes a label that follows a semicolon", () => {
    expect(
      stripFieldLabels(
        "Do not use if allergic to the daisy famil; Contra-Indications: Do not use if you have impaired kidney function."
      )
    ).toBe(
      "Do not use if allergic to the daisy famil; Do not use if you have impaired kidney function."
    );
  });

  it("removes a label that follows a dangling '.;' and tidies it", () => {
    expect(
      stripFieldLabels(
        "Discontinue use.; Contra-Indications: Do not use if you take MAOIs."
      )
    ).toBe("Discontinue use. Do not use if you take MAOIs.");
  });

  it("removes French safety labels", () => {
    expect(
      stripFieldLabels(
        "Contre-indications : Ne pas utiliser pendant la grossesse. Mises en garde et précautions : Consulter un praticien."
      )
    ).toBe("Ne pas utiliser pendant la grossesse. Consulter un praticien.");
  });

  it("removes the Health Canada French 'Précautions et mises en garde' label", () => {
    expect(
      stripFieldLabels(
        "Précautions et mises en garde : Consulter un praticien de la santé si les symptômes persistent. Précautions et mises en garde : Consulter un praticien avant l'usage si vous êtes enceinte."
      )
    ).toBe(
      "Consulter un praticien de la santé si les symptômes persistent. Consulter un praticien avant l'usage si vous êtes enceinte."
    );
  });

  it("removes the same label from FAQ answers", () => {
    expect(
      cleanFaqText(
        "Précautions et mises en garde : Consulter un praticien si les symptômes persistent."
      )
    ).toBe("Consulter un praticien si les symptômes persistent.");
  });

  it("keeps a label that sits inside a clause", () => {
    const text = "Ask your practitioner about the Risk Information: section.";
    expect(stripFieldLabels(text)).toBe(text);
  });

  it("leaves text without a label untouched", () => {
    expect(stripFieldLabels("Do not use before surgery.")).toBe(
      "Do not use before surgery."
    );
  });
});

describe("cleanFaqQuestion", () => {
  it("preserves safe child questions without numeric doses and strips numeric pediatric doses from questions", () => {
    expect(cleanFaqQuestion("Can children take chamomile?")).toBe(
      "Can children take chamomile?"
    );
    expect(cleanFaqQuestion("What is the chamomile dose for children?")).toBe(
      "What is the chamomile dose for children?"
    );
    expect(
      cleanFaqQuestion(
        "What is the adult dose? Should children 6-18 years take 100 mg?"
      )
    ).toBe("What is the adult dose?");
  });
});

describe("cleanFaqText cross-monograph leakage & deduplication", () => {
  it("strips systemic lupus warnings from brassica-oleracea-var-viridis while preserving GI and pregnancy cautions", () => {
    const raw =
      "When using this product you may experience gastrointestinal discomfort/disturbances. Do not use if you are pregnant or breastfeeding. Do not use if you have a history of systemic lupus erythematosus. Do not use this product if you are pregnant. These cautions come from the product labels and monographs attached to this entry.";
    const cleaned = cleanFaqText(raw, "en", "brassica-oleracea-var-viridis");
    expect(cleaned).not.toMatch(/lupus/i);
    expect(cleaned).toContain("gastrointestinal discomfort");
    expect(cleaned).toContain(
      "Do not use if you are pregnant or breastfeeding."
    );
  });

  it("strips Apiaceae/Carrot and anethole leakage from blainvillea-acmella while preserving (e.g. allergy) and deduplicating pregnancy sentences", () => {
    const raw =
      "Do not use if you are pregnant or breastfeeding. Do not use if you have liver or gallbladder disorders. Hypersensitivity (e.g. allergy) has been known to occur; in which case, discontinue use. Do not use if you are pregnant or breastfeeding. Do not use if you are allergic to anethole or plants of the Apiaceae/Carrot family. These cautions come from the product labels and monographs attached to this entry.";
    const cleaned = cleanFaqText(raw, "en", "blainvillea-acmella");
    expect(cleaned).not.toMatch(/apiaceae|anethole|carrot/i);
    expect(cleaned).toContain("Hypersensitivity (e.g. allergy)");
    expect(
      cleaned.match(/Do not use if you are pregnant or breastfeeding\./g)
    ).toHaveLength(1);
  });

  it("collapses boilerplate-only FAQ text to empty string after stripping contaminated sentences", () => {
    const raw =
      "Do not use if you have a history of systemic lupus erythematosus. These cautions come from the product labels and monographs attached to this entry.";
    expect(cleanFaqText(raw, "en", "brassica-oleracea-var-viridis")).toBe("");
  });
});
