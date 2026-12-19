export interface CompareHerbFaqSummary {
  name: string;
  scientificName: string;
  traditionalUses?: string[] | null;
}

export function getCompareCalculatorCtaLabel(
  herbName: string,
  locale: string
): string {
  return locale === "fr"
    ? `Vérifier la Référence posologique adulte (${herbName})`
    : `Check ${herbName} Adult Dose Reference`;
}

export function getCompareFaqItems(params: {
  locale: string;
  herbA: CompareHerbFaqSummary;
  herbB: CompareHerbFaqSummary;
  allowCompareCalculator: boolean;
  sharedDrugs?: readonly string[];
}): Array<{ question: string; answer: string }> {
  const {
    locale,
    herbA,
    herbB,
    allowCompareCalculator,
    sharedDrugs = [],
  } = params;
  const usesA = herbA.traditionalUses ?? [];
  const usesB = herbB.traditionalUses ?? [];

  if (locale === "fr") {
    const sharedFaq =
      sharedDrugs.length > 0
        ? [
            {
              question: `Quels médicaments interagissent à la fois avec ${herbA.name} et ${herbB.name} ?`,
              answer: `${sharedDrugs.length} interaction${sharedDrugs.length > 1 ? "s" : ""} commune${sharedDrugs.length > 1 ? "s" : ""} apparaissent dans notre table (dont ${sharedDrugs.slice(0, 5).join(", ")}). Associer les deux plantes peut cumuler leurs effets ou interférer avec un même médicament — vérifiez votre liste complète avec un pharmacien.`,
            },
          ]
        : [];
    return [
      {
        question: `Quelle est la différence entre ${herbA.name} et ${herbB.name} ?`,
        answer: `${herbA.name} (${herbA.scientificName}) est traditionnellement utilisé pour ${usesA.slice(0, 3).join(", ") || "divers usages documentés"}, tandis que ${herbB.name} (${herbB.scientificName}) est utilisé pour ${usesB.slice(0, 3).join(", ") || "divers usages documentés"}. Consultez le tableau comparatif pour la posologie, la sécurité et les interactions.`,
      },
      {
        question: `Que choisir entre ${herbA.name} et ${herbB.name} ?`,
        answer: `Cela dépend de votre objectif. Comparez les niveaux de preuve, la sécurité pendant la grossesse et les interactions médicamenteuses dans le tableau ci-dessus${allowCompareCalculator ? ", puis consultez notre Référence posologique adulte gratuite" : ""}. Consultez un professionnel de santé pour un avis personnalisé.`,
      },
      {
        question: `Peut-on prendre ${herbA.name} et ${herbB.name} ensemble ?`,
        answer: `Associer des plantes peut modifier leur sécurité et leurs interactions. Vérifiez le profil d'interaction de chaque plante ci-dessus et consultez un professionnel de santé avant d'associer ${herbA.name} et ${herbB.name}.`,
      },
      ...sharedFaq,
    ];
  }

  const sharedFaq =
    sharedDrugs.length > 0
      ? [
          {
            question: `Which medications interact with both ${herbA.name} and ${herbB.name}?`,
            answer: `${sharedDrugs.length} overlapping medication entry${sharedDrugs.length === 1 ? " is" : "ies are"} flagged across both monographs (including ${sharedDrugs.slice(0, 5).join(", ")}). Combining herbs with shared pathways can compound risk — confirm your full supplement and prescription list with a pharmacist.`,
          },
        ]
      : [];

  return [
    {
      question: `What is the difference between ${herbA.name} and ${herbB.name}?`,
      answer: `${herbA.name} (${herbA.scientificName}) is traditionally used for ${usesA.slice(0, 3).join(", ") || "various wellness applications"}, while ${herbB.name} (${herbB.scientificName}) is used for ${usesB.slice(0, 3).join(", ") || "various wellness applications"}. See the comparison table for dosage, safety and interactions.`,
    },
    {
      question: `Which is better, ${herbA.name} or ${herbB.name}?`,
      answer: `It depends on your goal. Compare evidence levels, pregnancy safety and drug interactions in the table above${allowCompareCalculator ? ", then check our free Adult Dose Reference" : ""}. Consult your healthcare provider for personalized advice.`,
    },
    {
      question: `Can I take ${herbA.name} and ${herbB.name} together?`,
      answer: `Combining herbs can change safety and interactions. Check each herb's interaction profile above and consult your healthcare provider before combining ${herbA.name} with ${herbB.name}.`,
    },
    ...sharedFaq,
  ];
}
