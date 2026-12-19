import type { Guide, GuideFaq } from "./types";

/**
 * Derive visible + schema-matched FAQs for any editorial guide without adding
 * disease claims or fabricating clinical review. Uses guide-supplied FAQs when
 * present, otherwise synthesizes 3 concise Q&As from its existing intro,
 * section headings, and primary cited sources.
 */
export function buildGuideFaqs(guide: Guide, locale: "en" | "fr"): GuideFaq[] {
  const copy = guide[locale];
  if (copy.faqs && copy.faqs.length > 0) {
    return copy.faqs;
  }

  const sectionTopics = copy.sections
    .slice(0, 3)
    .map((s) => s.heading)
    .join(" · ");
  const sourceLabels = copy.sources
    .slice(0, 4)
    .map((s) => s.label)
    .join(", ");

  if (locale === "fr") {
    return [
      {
        question: `Que couvre ce guide sur « ${copy.title} » ?`,
        answer: `${copy.intro} Sections clés abordées : ${sectionTopics || copy.title}.`,
      },
      {
        question: `Quelles sources primaires appuient ce guide ?`,
        answer: sourceLabels
          ? `Ce guide synthétise des références publiques vérifiables dont ${sourceLabels}. Il sert à préparer vos questions pour un pharmacien ou médecin, et ne constitue pas un avis clinique signé.`
          : `Ce guide s'appuie sur des monographies réglementaires (Santé Canada, EMA, NIH NCCIH/LiverTox) et sert uniquement de repère éducatif.`,
      },
      {
        question: `Comment vérifier mes propres suppléments avec mes médicaments ?`,
        answer: `Notez le nom exact de chaque plante, sa forme (tisane vs extrait concentré) et son numéro NPN Santé Canada, puis testez l'ensemble dans notre vérificateur multi-plantes avant d'en discuter avec votre pharmacien.`,
      },
    ];
  }

  return [
    {
      question: `What does "${copy.title}" cover?`,
      answer: `${copy.intro} Key topics covered: ${sectionTopics || copy.title}.`,
    },
    {
      question: `Which primary sources back this guide?`,
      answer: sourceLabels
        ? `This guide compiles verifiable public references including ${sourceLabels}. It helps adults prepare questions for a pharmacist or physician and does not represent licensed clinical sign-off.`
        : `This guide compiles verifiable regulatory monographs (Health Canada, EMA, NIH NCCIH/LiverTox) for educational preparation only.`,
    },
    {
      question: `How can I check my own supplements against my prescriptions?`,
      answer: `Write down each botanical name, preparation form (tea vs. concentrated extract), and Health Canada NPN if applicable, then screen all items together in our multi-herb interaction checker before reviewing with your pharmacist.`,
    },
  ];
}
