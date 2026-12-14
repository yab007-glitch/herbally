import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { compactRegulatoryEvidence } from "@/lib/herbs/regulatory-evidence";
import {
  RegulatoryEvidenceSection,
  dedupeNormalizedStrings,
  formatDoseText,
  isCrossContaminatedPurpose,
  isCrossContaminatedRisk,
  isGarbageOrHomeopathicDose,
  isPediatricOnlyOrTaggedDose,
  localizeDosePopulation,
  stripPediatricDosageSentences,
  type RegulatoryEvidence,
} from "../regulatory-evidence";

const makeEvidence = (
  overrides: Partial<RegulatoryEvidence> = {}
): RegulatoryEvidence => ({
  herb_slug: "chamomile",
  source: "Health Canada LNHPD",
  source_licence: "Open Government Licence – Canada",
  purposes: ["Used in Herbal Medicine to help relieve mild digestive upset."],
  doses: [{ text: "1-2 g tea three times daily", population: "Adults" }],
  risks: ["Stop use if hypersensitivity/allergy occurs."],
  products_sampled: 3,
  source_urls: ["https://health-products.canada.ca/lnhpd-bdpsnh/"],
  retrieved_at: "2026-11-22T00:00:00Z",
  ...overrides,
});

describe("regulatory-evidence hygiene helpers", () => {
  it("filters placeholder TBA doses, zero-only doses, and homeopathic units when homeopathic", () => {
    expect(
      isGarbageOrHomeopathicDose({ text: "Quantity Unit TBA" }, false)
    ).toBe(true);
    expect(
      isGarbageOrHomeopathicDose(
        { text: "2 capsules", population: "Sub Pop to be created" },
        false
      )
    ).toBe(true);
    expect(isGarbageOrHomeopathicDose({ text: "0 Oil" }, false)).toBe(true);
    expect(
      isGarbageOrHomeopathicDose({ text: "3–5 globule 3× daily" }, true)
    ).toBe(true);
    expect(
      isGarbageOrHomeopathicDose({ text: "300 mg twice daily" }, false)
    ).toBe(false);
    expect(
      isGarbageOrHomeopathicDose({ text: "10 drops 3x daily" }, true)
    ).toBe(true);
    expect(
      isGarbageOrHomeopathicDose({ text: "10 drops 3x daily" }, false)
    ).toBe(false);
    expect(
      isGarbageOrHomeopathicDose({ text: "100 tablets daily" }, false)
    ).toBe(true);
    expect(
      isGarbageOrHomeopathicDose({ text: "50 capsules daily" }, false)
    ).toBe(true);
    expect(isGarbageOrHomeopathicDose({ text: "1 block daily" }, false)).toBe(
      true
    );
    expect(
      isCrossContaminatedRisk(
        "dandelion",
        "Do not use if you are allergic to bee products."
      )
    ).toBe(true);
  });

  it("formats zero-lower-bound ranges cleanly in EN and FR without creating franglais", () => {
    expect(formatDoseText("0–2 capsules daily", "en")).toBe(
      "up to 2 capsules daily"
    );
    expect(formatDoseText("0-2 capsules", "fr")).toBe("jusqu'à 2 capsules");
    expect(formatDoseText("0-3 capsules per day", "fr")).toBe(
      "up to 3 capsules per day"
    );
    expect(localizeDosePopulation("Adults", "fr")).toBe("Adultes");
    expect(localizeDosePopulation("Adults (18+)", "fr")).toBe("Adultes (18+)");
    expect(localizeDosePopulation("Adults", "en")).toBe("Adults");
  });

  it("filters pediatric doses including age_minimum=0, EN/FR tokens, and dosage sentences while preserving organ-toxicity and child-poisoning warnings", () => {
    expect(
      isPediatricOnlyOrTaggedDose({ text: "Take 1 drop", age_minimum: 0 })
    ).toBe(true);
    expect(
      isPediatricOnlyOrTaggedDose({ text: "Newborn / toddler tea: 5 ml" })
    ).toBe(true);
    expect(
      isPediatricOnlyOrTaggedDose({ text: "Moins de 18 ans : 2 ml" })
    ).toBe(true);
    expect(
      isPediatricOnlyOrTaggedDose({ text: "1 cup daily", age_minimum: 18 })
    ).toBe(false);
    expect(
      stripPediatricDosageSentences(
        "Adults: 500 mg daily. Pediatric dosage for children 6-12 years: 200 mg twice daily."
      )
    ).toBe("Adults: 500 mg daily.");

    expect(
      isCrossContaminatedRisk(
        "ashwagandha",
        "Rare cases of liver injury associated with green tea extract."
      )
    ).toBe(true);
    expect(
      isCrossContaminatedRisk(
        "green-tea",
        "Rare cases of liver injury associated with green tea extract."
      )
    ).toBe(false);
    expect(
      isCrossContaminatedRisk(
        "dandelion",
        "Rare cases of liver injury with dark urine and jaundice; discontinue and consult a clinician."
      )
    ).toBe(false);
    expect(
      isCrossContaminatedRisk(
        "ginger",
        "May cause choking if swallowed without sufficient water (psyllium)."
      )
    ).toBe(true);
    expect(
      isCrossContaminatedRisk(
        "dandelion",
        "There is enough drug in this package to seriously harm a child."
      )
    ).toBe(false);
  });
});

describe("RegulatoryEvidenceSection", () => {
  it("withholds LNHPD homeopathic doses and claims when isDangerous is true", () => {
    const ev = makeEvidence({
      herb_slug: "atropa-belladonna-herb",
      purposes: ["Relief of occasional fever symptoms (homeopathic dilution)"],
      doses: [{ text: "5 globules 3x daily", population: "Children" }],
    });

    render(<RegulatoryEvidenceSection evidence={ev} locale="en" isDangerous />);

    expect(
      screen.getByText(/ultra-diluted homeopathic preparations/i)
    ).toBeDefined();
    expect(screen.queryByText(/5 globules/)).toBeNull();
    expect(screen.queryByText(/occasional fever/)).toBeNull();
  });

  it("filters pediatric text, TBA, zero-only, and cross-contaminated risks from rendered output", () => {
    const ev = makeEvidence({
      herb_slug: "serrapeptase",
      doses: [
        { text: "Quantity Unit TBA" },
        { text: "0 Oil", population: "Sub Pop to be created" },
        { text: "1 teaspoon for children 2–5 years" },
        { text: "0–2 capsules daily", population: "Adults" },
      ],
      risks: [
        "Rare cases of liver injury associated with green tea extract-containing products.",
        "There is enough drug in this package to seriously harm a child.",
        "Stop use if hypersensitivity occurs.",
      ],
    });

    render(<RegulatoryEvidenceSection evidence={ev} locale="en" />);

    expect(screen.queryByText(/Quantity Unit TBA/)).toBeNull();
    expect(screen.queryByText(/0 Oil/)).toBeNull();
    expect(screen.queryByText(/for children/)).toBeNull();
    expect(screen.queryByText(/green tea extract/i)).toBeNull();
    // Genuine child-poisoning warnings must be preserved, not stripped.
    expect(screen.getByText(/seriously harm a child/i)).toBeDefined();
    expect(screen.getByText(/up to 2 capsules daily/)).toBeDefined();
    expect(
      screen.getByText(/Stop use if hypersensitivity occurs/)
    ).toBeDefined();
  });

  it("preserves adult-inclusive dosing while removing pediatric-only entries and 18-month ages", () => {
    expect(
      isPediatricOnlyOrTaggedDose({
        text: "2–4 g daily",
        population: "Adults and children 12+",
      })
    ).toBe(false);
    expect(
      isPediatricOnlyOrTaggedDose({
        text: "18 months: 5 ml",
      })
    ).toBe(true);
    expect(
      stripPediatricDosageSentences(
        "Adults: 2 g daily. For children 18 months: 2 ml. Keep out of reach of children."
      )
    ).toBe("Adults: 2 g daily. Keep out of reach of children.");
  });

  it("retains sanitized adult doses for non-dangerous calculator-blocked herbs such as senna-leaf and calendula", () => {
    const ev = makeEvidence({
      herb_slug: "senna-leaf",
      purposes: ["Short-term relief of occasional constipation"],
      doses: [
        { text: "15–30 mg sennosides at bedtime", population: "Adults" },
        { text: "Children 2-11 years: 7.5 mg", population: "Children" },
      ],
    });

    render(
      <RegulatoryEvidenceSection
        evidence={ev}
        locale="en"
        isDangerous={false}
      />
    );
    expect(screen.getByText(/15–30 mg sennosides at bedtime/)).toBeDefined();
    expect(screen.queryByText(/7\.5 mg/)).toBeNull();
  });

  it("preserves adult-inclusive senna/fennel/pelargonium prose while stripping adolescent/child clauses and mixed warning+dose prescriptions", () => {
    const sennaEn =
      "Adults and adolescents over 12 years: herbal tea or preparation equivalent to 10–30 mg hydroxyanthracene derivatives (calculated as sennoside B) once daily at night; use lowest effective dose. Contraindicated under 12 years.";
    const cleanedSennaEn = stripPediatricDosageSentences(sennaEn);
    expect(cleanedSennaEn).toContain("10–30 mg");
    expect(cleanedSennaEn).toContain("Contraindicated under 12 years.");
    expect(cleanedSennaEn).not.toMatch(/adolescents over 12/i);

    const aloeEn =
      "Stimulant laxative (adults and adolescents over 12 years): standardized preparation equivalent to 10–30 mg hydroxyanthracene derivatives (calculated as aloin) once daily at night; use lowest effective dose short-term. Contraindicated under 12 years.";
    const cleanedAloeEn = stripPediatricDosageSentences(aloeEn);
    expect(cleanedAloeEn).toContain("Stimulant laxative (adults):");
    expect(cleanedAloeEn).toContain("10–30 mg");
    expect(cleanedAloeEn).not.toMatch(/adolescents over 12/i);

    const pelargoniumEn =
      "Dry extract corresponding to ~20 mg (or 1.5 ml liquid extract / tincture, e.g., EPs 7630) up to 3 times daily for adults and adolescents over 12 years.";
    const cleanedPelargonium = stripPediatricDosageSentences(pelargoniumEn);
    expect(cleanedPelargonium).toContain("~20 mg");
    expect(cleanedPelargonium).not.toMatch(/adolescents over 12/i);

    const fennelEn =
      "Adults and adolescents: 1.5 g crushed fennel fruit in 250 ml boiling water (steep 15 minutes) 3 times daily (4.5 g/day); children 4–12 years: 1.0 g in 100 ml boiling water 3 times daily (3.0 g/day).";
    const cleanedFennelEn = stripPediatricDosageSentences(fennelEn);
    expect(cleanedFennelEn).toContain("1.5 g crushed fennel fruit");
    expect(cleanedFennelEn).toContain("4.5 g/day");
    expect(cleanedFennelEn).not.toContain("1.0 g");
    expect(cleanedFennelEn).not.toMatch(/children 4–12/i);

    const fennelFr =
      "Adultes et adolescents : 1,5 g de fruits de fenouil dans 250 ml d'eau bouillante (infuser 15 min) 3 fois par jour (4,5 g/jour) ; enfants de 4 à 12 ans : 1,0 g dans 100 ml d'eau bouillante 3 fois par jour (3,0 g/jour).";
    const cleanedFennelFr = stripPediatricDosageSentences(fennelFr);
    expect(cleanedFennelFr).toContain("1,5 g de fruits de fenouil");
    expect(cleanedFennelFr).not.toContain("1,0 g");
    expect(cleanedFennelFr).not.toMatch(/enfants de 4/i);

    const sennaFr =
      "Selon les indications, elle peut être utilisée à court terme chez les adolescents de 12 à 17 ans et les adultes de 18 ans et plus.";
    const cleanedSennaFr = stripPediatricDosageSentences(sennaFr);
    expect(cleanedSennaFr).toContain("adultes de 18 ans et plus");
    expect(cleanedSennaFr).not.toMatch(/adolescents de 12/i);

    // Mixed warning + prescriptive pediatric dose MUST NOT keep the dose
    const mixedSemicolon = stripPediatricDosageSentences(
      "Give a 5-year-old 250 mg; toxic in overdose."
    );
    expect(mixedSemicolon).not.toContain("250 mg");
    expect(mixedSemicolon).toContain("toxic in overdose");

    const mixedComma = stripPediatricDosageSentences(
      "Give a 5-year-old 250 mg, toxic in overdose."
    );
    expect(mixedComma).not.toContain("250 mg");

    // Genuine warning mentioning child quantity stays intact
    expect(
      stripPediatricDosageSentences(
        "Children who ingest 5 g may develop allergic reactions."
      )
    ).toContain("Children who ingest 5 g");
    expect(
      stripPediatricDosageSentences("Never give 5 ml to a child.")
    ).toContain("Never give 5 ml to a child.");

    const followOnDose = stripPediatricDosageSentences(
      "Never give children 5 ml; give 10 ml."
    );
    expect(followOnDose).toContain("Never give children 5 ml");
    expect(followOnDose).not.toContain("10 ml");

    const switchToAdult = stripPediatricDosageSentences(
      "Never give children 5 ml; adults take 10 ml."
    );
    expect(switchToAdult).toContain("Never give children 5 ml");
    expect(switchToAdult).toContain("adults take 10 ml");
  });

  it("enforces the 18-year pediatric boundary (strips 6-18, 0-18, under-18 while preserving adults 18+/18 years and older and numeric mg ranges)", () => {
    expect(
      stripPediatricDosageSentences(
        "Adults: 500 mg daily. Children 6-18 years: 100 mg daily."
      )
    ).toBe("Adults: 500 mg daily.");

    expect(
      stripPediatricDosageSentences(
        "Adults: 500 mg daily. Under 18 years: 100 mg daily."
      )
    ).toBe("Adults: 500 mg daily.");

    expect(
      stripPediatricDosageSentences(
        "Adults: 500 mg daily. Under-18: 100 mg daily."
      )
    ).toBe("Adults: 500 mg daily.");

    expect(
      stripPediatricDosageSentences(
        "Adults: 500 mg daily. 0-18 years: 50 mg daily."
      )
    ).toBe("Adults: 500 mg daily.");

    expect(
      stripPediatricDosageSentences("Adults: 500 mg daily. 0-18: 50 mg daily.")
    ).toBe("Adults: 500 mg daily.");

    expect(
      stripPediatricDosageSentences(
        "Adultes : 500 mg par jour. De 6 à 18 ans : 100 mg par jour."
      )
    ).toBe("Adultes : 500 mg par jour.");

    expect(
      stripPediatricDosageSentences(
        "Adultes : 500 mg par jour. Moins de 18 ans : 100 mg."
      )
    ).toBe("Adultes : 500 mg par jour.");

    expect(
      stripPediatricDosageSentences("Adults 18 years and older: 500 mg daily.")
    ).toBe("Adults 18 years and older: 500 mg daily.");

    expect(stripPediatricDosageSentences("Adults (18+): 500 mg daily.")).toBe(
      "Adults (18+): 500 mg daily."
    );

    expect(stripPediatricDosageSentences("18+ years: 500 mg daily.")).toBe(
      "18+ years: 500 mg daily."
    );

    expect(
      stripPediatricDosageSentences("Adultes de 18 ans et plus : 500 mg.")
    ).toBe("Adultes de 18 ans et plus : 500 mg.");

    // Dose range "6-18 mg" must not be misclassified as an age range
    expect(stripPediatricDosageSentences("Take 6-18 mg daily.")).toBe(
      "Take 6-18 mg daily."
    );

    expect(
      isPediatricOnlyOrTaggedDose({ population: "0-18", text: "100 mg daily" })
    ).toBe(true);
    expect(
      isPediatricOnlyOrTaggedDose({
        population: "Children 6-18 years",
        text: "100 mg daily",
      })
    ).toBe(true);
    expect(
      isPediatricOnlyOrTaggedDose({
        population: "Under-18",
        text: "100 mg daily",
      })
    ).toBe(true);
    expect(
      isPediatricOnlyOrTaggedDose({
        population: "Adults 18 years and older",
        age_minimum: 18,
        text: "500 mg daily",
      })
    ).toBe(false);
    expect(
      isPediatricOnlyOrTaggedDose({
        text: "18+: 500 mg daily",
      })
    ).toBe(false);

    // Combined adult+under-18 cleanup & boundary phrases
    expect(
      stripPediatricDosageSentences(
        "Adults and adolescents 12 years and older: 15-30 mg daily."
      )
    ).toBe("Adults: 15-30 mg daily.");

    expect(
      stripPediatricDosageSentences(
        "Adults and children 6-18 years: 100 mg daily."
      )
    ).toBe("Adults: 100 mg daily.");

    expect(
      stripPediatricDosageSentences("Adults 12-18 years: 200 mg daily.")
    ).toBe("");

    expect(stripPediatricDosageSentences("Adults (12-18): 200 mg daily.")).toBe(
      ""
    );

    expect(
      stripPediatricDosageSentences("Adults up to 18: 100 mg daily.")
    ).toBe("");

    expect(
      stripPediatricDosageSentences("Adults 18 and under: 100 mg daily.")
    ).toBe("");

    expect(
      stripPediatricDosageSentences("Adults 18 or younger: 100 mg daily.")
    ).toBe("");

    expect(stripPediatricDosageSentences("Adults ≤18: 100 mg daily.")).toBe("");

    expect(stripPediatricDosageSentences("Up to 18: 100 mg daily.")).toBe("");
    expect(stripPediatricDosageSentences("18 and under: 100 mg daily.")).toBe(
      ""
    );
    expect(stripPediatricDosageSentences("18 or younger: 100 mg daily.")).toBe(
      ""
    );
    expect(stripPediatricDosageSentences("≤18: 100 mg daily.")).toBe("");

    expect(
      stripPediatricDosageSentences(
        "Adults 18+ (not studied in 6-18 years): 500 mg daily."
      )
    ).toBe("Adults 18+ (not studied in 6-18 years): 500 mg daily.");

    expect(stripPediatricDosageSentences("Adults over 18: 500 mg daily.")).toBe(
      "Adults over 18: 500 mg daily."
    );

    expect(
      stripPediatricDosageSentences("Adults: take up to 18 mg daily.")
    ).toBe("Adults: take up to 18 mg daily.");

    expect(
      isPediatricOnlyOrTaggedDose({
        population: "Adults 12-18 years",
        text: "200 mg daily",
      })
    ).toBe(true);
    expect(
      isPediatricOnlyOrTaggedDose({
        population: "Up to 18",
        text: "100 mg daily",
      })
    ).toBe(true);
    expect(
      isPediatricOnlyOrTaggedDose({
        population: "18 and under",
        text: "100 mg daily",
      })
    ).toBe(true);
    expect(
      isPediatricOnlyOrTaggedDose({
        population: "18 or younger",
        text: "100 mg daily",
      })
    ).toBe(true);
    expect(
      isPediatricOnlyOrTaggedDose({
        population: "≤18",
        text: "100 mg daily",
      })
    ).toBe(true);
  });

  it("preserves non-dose childSafety and minorSideEffects warning phrasing while still stripping prescriptive pediatric/minor doses and keeping adult dosing", () => {
    expect(
      stripPediatricDosageSentences("Children should not take this product.")
    ).toBe("Children should not take this product.");
    expect(
      stripPediatricDosageSentences("Children must not take this product.")
    ).toBe("Children must not take this product.");
    expect(
      stripPediatricDosageSentences("Not for use in children under 12 years.")
    ).toBe("Not for use in children under 12 years.");
    expect(
      stripPediatricDosageSentences("Not suitable for children or adolescents.")
    ).toBe("Not suitable for children or adolescents.");
    expect(stripPediatricDosageSentences("Do not use in children.")).toBe(
      "Do not use in children."
    );
    expect(stripPediatricDosageSentences("Do not take in children.")).toBe(
      "Do not take in children."
    );
    expect(
      stripPediatricDosageSentences(
        "Les enfants ne doivent pas prendre ce produit."
      )
    ).toBe("Les enfants ne doivent pas prendre ce produit.");
    expect(stripPediatricDosageSentences("Ne convient pas aux enfants.")).toBe(
      "Ne convient pas aux enfants."
    );

    expect(
      stripPediatricDosageSentences(
        "Minor side effects: mild nausea if you take on an empty stomach."
      )
    ).toBe("Minor side effects: mild nausea if you take on an empty stomach.");
    expect(
      stripPediatricDosageSentences(
        "Minor side effects: mild stomach upset; children should not take this product."
      )
    ).toBe(
      "Minor side effects: mild stomach upset; children should not take this product."
    );

    expect(
      stripPediatricDosageSentences(
        "Children should not take this product. Children 6-12 years: 100 mg daily."
      )
    ).toBe("Children should not take this product.");

    const negatedThenPrescriptive = stripPediatricDosageSentences(
      "Children should not take 100 mg; give 50 mg instead."
    );
    expect(negatedThenPrescriptive).toContain(
      "Children should not take 100 mg"
    );
    expect(negatedThenPrescriptive).not.toContain("50 mg");

    expect(stripPediatricDosageSentences("Give a minor 50 mg daily.")).toBe("");
    expect(stripPediatricDosageSentences("Minors: 50 mg daily.")).toBe("");

    expect(
      stripPediatricDosageSentences(
        "Adults: 500 mg twice daily. Children should not take this product."
      )
    ).toBe(
      "Adults: 500 mg twice daily. Children should not take this product."
    );
  });

  it("marks verbatim English LNHPD lists with lang=en on French pages (WCAG 3.1.2), localizes population badge and dataset URL, and avoids franglais", () => {
    const ev = makeEvidence({
      doses: [{ text: "0-3 capsules per day", population: "Adults" }],
    });
    const { container: frContainer } = render(
      <RegulatoryEvidenceSection evidence={ev} locale="fr" />
    );
    const frLists = frContainer.querySelectorAll("ul");
    expect(frLists.length).toBeGreaterThan(0);
    for (const ul of frLists) {
      expect(ul.getAttribute("lang")).toBe("en");
    }
    expect(frContainer.textContent).toContain("up to 3 capsules per day");
    expect(frContainer.textContent).not.toContain("jusqu'à 3 capsules per day");
    expect(frContainer.textContent).toContain("Adultes");
    const datasetLink = frContainer.querySelector('a[href*="open.canada.ca"]');
    expect(datasetLink?.getAttribute("href")).toContain("/data/fr/dataset/");

    const { container: enContainer } = render(
      <RegulatoryEvidenceSection evidence={ev} locale="en" />
    );
    const enLists = enContainer.querySelectorAll("ul");
    expect(enLists.length).toBeGreaterThan(0);
    for (const ul of enLists) {
      expect(ul.getAttribute("lang")).toBeNull();
    }
    expect(enContainer.textContent).toContain("Adults");
  });

  it("renders native French translations directly open without lang=en or English warning when translations.fr is present", () => {
    const ev = makeEvidence({
      herb_slug: "turmeric",
      purposes: ["Used in Herbal Medicine as an anti-inflammatory."],
      doses: [{ text: "1-2 capsules daily", population: "Adults" }],
      risks: ["Consult a health care practitioner if you have gallstones."],
      translations: {
        fr: {
          purposes: [
            "Utilisé en phytothérapie comme anti-inflammatoire pour aider à soulager la douleur articulaire.",
          ],
          doses: [
            {
              text: "0-2 capsules par jour",
              population: "Adultes",
              age_minimum: 18,
            },
            {
              text: "Enfants de 6 à 12 ans : 100 mg",
              population: "Enfants",
              age_minimum: 6,
            },
          ],
          risks: [
            "Consulter un praticien de soins de santé avant d'en faire l'usage si vous souffrez de calculs biliaires.",
            "De rares cas d'atteinte hépatique ont été associés à des produits contenant de l'extrait de thé vert.",
            "Ne pas utiliser si vous êtes allergique au venin d'abeille.",
          ],
          source_kind: "verified_translation",
        },
      },
    });

    const { container, rerender } = render(
      <RegulatoryEvidenceSection evidence={ev} locale="fr" />
    );

    // Open directly: no <details> disclosure and no English-verbatim notice.
    expect(container.querySelector("details")).toBeNull();
    expect(container.textContent).not.toContain(
      "reproduites dans leur langue d'origine"
    );
    expect(container.textContent).not.toContain("anti-inflammatory");

    // Native French lists carry no lang="en" attribute.
    const lists = container.querySelectorAll("ul");
    expect(lists.length).toBe(3);
    for (const ul of lists) {
      expect(ul.getAttribute("lang")).toBeNull();
    }

    // Verified French badge, FR dose formatting, adult population, and cross-contamination / pediatric filtering.
    expect(container.textContent).toContain(
      "Traduction française vérifiée — BDPSNH Santé Canada"
    );
    expect(container.textContent).toContain("soulager la douleur articulaire");
    expect(container.textContent).toContain("jusqu'à 2 capsules par jour");
    expect(container.textContent).toContain("Adultes");
    expect(container.textContent).toContain("18+");
    expect(container.textContent).toContain("calculs biliaires");
    expect(container.textContent).not.toContain("Enfants de 6 à 12 ans");
    expect(container.textContent).not.toContain("extrait de thé vert");
    expect(container.textContent).not.toContain("venin d'abeille");

    // Official Health Canada French badge variant omits "Traduction française vérifiée".
    const officialEv: RegulatoryEvidence = {
      ...ev,
      translations: {
        fr: {
          ...ev.translations!.fr!,
          source_kind: "official_hc_fr",
        },
      },
    };
    rerender(<RegulatoryEvidenceSection evidence={officialEv} locale="fr" />);
    expect(container.textContent).toContain(
      "BDPSNH Santé Canada · Hors synthèse éditoriale HerbAlly"
    );
    expect(container.textContent).not.toContain(
      "Traduction française vérifiée — BDPSNH Santé Canada"
    );

    // Locale="en" still renders English text even when translations.fr is present.
    rerender(<RegulatoryEvidenceSection evidence={ev} locale="en" />);
    expect(container.textContent).toContain("anti-inflammatory");
    expect(container.textContent).not.toContain(
      "soulager la douleur articulaire"
    );
  });

  it("preserves collapsed English fallback with verbatimNote and lang=en on /fr when translations.fr is absent", () => {
    const ev = makeEvidence({
      herb_slug: "untranslated-herb",
      translations: null,
    });
    const { container } = render(
      <RegulatoryEvidenceSection evidence={ev} locale="fr" />
    );
    expect(container.querySelector("details")).not.toBeNull();
    expect(container.textContent).toContain(
      "reproduites dans leur langue d'origine (anglais)"
    );
    expect(container.textContent).toContain(
      "Extrait verbatim Santé Canada BDPSNH"
    );
    const lists = container.querySelectorAll("ul");
    expect(lists.length).toBeGreaterThan(0);
    for (const ul of lists) {
      expect(ul.getAttribute("lang")).toBe("en");
    }
  });

  it("compacts RegulatoryEvidence per locale without dropping translations.fr on /fr or leaking bytes onto /en", () => {
    const ev = makeEvidence({
      herb_slug: "turmeric",
      purposes: Array.from({ length: 10 }, (_, i) => `Purpose EN ${i + 1}`),
      doses: [{ text: "500 mg daily", population: "Adults" }],
      risks: Array.from({ length: 8 }, (_, i) => `Risk EN ${i + 1}`),
      translations: {
        fr: {
          purposes: Array.from(
            { length: 9 },
            (_, i) => `Indication FR ${i + 1}`
          ),
          doses: [
            ...Array.from({ length: 8 }, (_, i) => ({
              text: `${100 * (i + 1)} mg par jour`,
              population: "Adultes",
              age_minimum: 18,
            })),
            {
              text: "50 mg pour enfants de 6 à 12 ans",
              population: "Enfants",
              age_minimum: 6,
            },
          ],
          risks: [
            "De rares cas liés à l'extrait de thé vert.",
            ...Array.from({ length: 7 }, (_, i) => `Risque FR ${i + 1}`),
          ],
          source_kind: "verified_translation",
        },
      },
    });

    const enCompact = compactRegulatoryEvidence(ev, "en");
    expect(enCompact.evidence.translations).toBeUndefined();
    expect(enCompact.evidence.purposes).toHaveLength(6);
    expect(enCompact.evidence.risks).toHaveLength(5);

    const frCompact = compactRegulatoryEvidence(ev, "fr");
    expect(frCompact.evidence.purposes).toEqual([]);
    expect(frCompact.evidence.doses).toEqual([]);
    expect(frCompact.evidence.risks).toEqual([]);
    expect(frCompact.evidence.translations?.fr?.purposes).toHaveLength(6);
    expect(frCompact.evidence.translations?.fr?.doses).toHaveLength(6);
    expect(frCompact.evidence.translations?.fr?.risks).toHaveLength(5);
    expect(JSON.stringify(frCompact.evidence.translations?.fr)).not.toContain(
      "extrait de thé vert"
    );
    expect(JSON.stringify(frCompact.evidence.translations?.fr)).not.toContain(
      "Enfants"
    );

    // Rendering the compacted FR payload works seamlessly without EN arrays.
    const { container } = render(
      <RegulatoryEvidenceSection
        evidence={frCompact.evidence}
        locale="fr"
        isHomeopathic={frCompact.isHomeopathic}
      />
    );
    expect(container.querySelector("details")).toBeNull();
    expect(container.textContent).toContain("Indication FR 1");
    expect(container.textContent).toContain("100 mg par jour");
    expect(container.textContent).toContain("Risque FR 1");
  });

  it("contains zero Safari-incompatible lookbehind regexes across client-reachable herb/chat guards (HERBALLY-1F)", () => {
    const fs = require("node:fs") as typeof import("node:fs");
    const path = require("node:path") as typeof import("node:path");
    const files = [
      path.join(process.cwd(), "src/lib/herbs/regulatory-evidence.ts"),
      path.join(process.cwd(), "src/lib/chat/safety-guard.ts"),
      path.join(process.cwd(), "src/lib/actions/herbs.ts"),
    ];
    for (const file of files) {
      const src = fs.readFileSync(file, "utf8");
      expect(src, `Lookbehind regex found in ${file}`).not.toMatch(/\(\?<[=!]/);
    }
  });

  it("blocks pooled LNHPD Apiaceae, BPH/prostate, and seaweed lupus leaks and deduplicates repeated bullets", () => {
    expect(
      isCrossContaminatedPurpose(
        "dulse",
        "Used in Herbal Medicine to help relieve urological symptoms of benign prostatic hyperplasia."
      )
    ).toBe(true);
    expect(
      isCrossContaminatedPurpose(
        "saw-palmetto",
        "Helps relieve urological symptoms of benign prostatic hyperplasia."
      )
    ).toBe(false);
    expect(
      isCrossContaminatedRisk(
        "blainvillea-acmella",
        "Do not use if you are allergic to anethole or plants of the Apiaceae/Carrot family."
      )
    ).toBe(true);
    expect(
      isCrossContaminatedRisk(
        "fennel",
        "Do not use if you are allergic to anethole or plants of the Apiaceae/Carrot family."
      )
    ).toBe(false);
    expect(
      isCrossContaminatedRisk(
        "brassica-oleracea-var-viridis",
        "Do not use if you have a history of systemic lupus erythematosus."
      )
    ).toBe(true);
    expect(
      dedupeNormalizedStrings([
        "Hypersensitivity (e.g. allergy) has been known to occur; in which case, discontinue use.",
        "Hypersensitivity (e.g. allergy) has been known to occur, in which case discontinue use.",
        "Unique warning.",
      ])
    ).toHaveLength(2);
  });
});
