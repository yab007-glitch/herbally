import type {
  StackAlert,
  StackConflictItem,
  StackHerbSummary,
  StackMatchItem,
  StackUnrecordedItem,
  StackWithheldItem,
} from "./stack";
import type { InteractionSeverity } from "./pairs";
import { formatCitationLabel } from "./format-display";

export interface SinglePairPharmacistQuestionInput {
  herb: string;
  drug: string;
  locale: "en" | "fr";
  status: "no_record" | "withheld" | "found";
  pair?: {
    severity?: InteractionSeverity;
    description?: string;
    mechanism?: string | null;
    source?: string | null;
    sourceUrl?: string | null;
    publicationStatus?: string | null;
  };
}

/**
 * Build a plain-language pharmacist handoff for single-pair checks, including
 * no-record and withheld outcomes where absence of a database row must never
 * be interpreted as clinical clearance.
 */
export function formatSinglePairPharmacistQuestions({
  herb,
  drug,
  locale,
  status,
  pair,
}: SinglePairPharmacistQuestionInput): string {
  const fr = locale === "fr";
  const pairLabel = `${herb.trim()} + ${drug.trim()}`;

  if (status === "no_record") {
    return (
      fr
        ? [
            "HERBALLY — QUESTIONS POUR MON PHARMACIEN OU MÉDECIN",
            "L'absence de fiche ne signifie pas que c'est sécuritaire. Ceci n'est pas une validation clinique.",
            "",
            `Association vérifiée : ${pairLabel}`,
            "Statut dans la base HerbAlly : Aucune fiche structurée d'interaction trouvée dans notre table.",
            "(Les explications de l'IA ne remplacent ni une fiche sourcée ni l'avis d'un professionnel de santé.)",
            "",
            "Questions à poser au pharmacien :",
            `1. Je souhaite vérifier si ${herb.trim()} peut être pris avec ${drug.trim()} selon ma dose et mes autres médicaments.`,
            `2. La forme que je prends (tisane, gélule, extrait standardisé ou teinture) change-t-elle le risque avec ${drug.trim()} ?`,
            "3. Dois-je espacer les prises, éviter ce supplément ou surveiller certains symptômes ?",
            "",
            "Rappel : n'interrompez jamais un médicament prescrit sans l'avis de votre pharmacien ou médecin.",
          ]
        : [
            "HERBALLY — QUESTIONS FOR MY PHARMACIST OR PRESCRIBER",
            "No record does not mean safe. This is not clinical clearance.",
            "",
            `Combination checked: ${pairLabel}`,
            "HerbAlly database status: No structured interaction record was found in our table.",
            "(AI-generated explanations are separate from structured database evidence and are not clinical clearance.)",
            "",
            "Questions to ask your pharmacist:",
            `1. Could ${herb.trim()} interact with ${drug.trim()} given my exact dose, health history, and other prescriptions?`,
            `2. Does the preparation I take (tea, capsule, standardized extract, or tincture) change any risk with ${drug.trim()}?`,
            "3. Should I avoid this supplement, separate the timing, or watch for specific side effects?",
            "",
            "Reminder: do not stop or adjust any prescribed medication independently.",
          ]
    ).join("\n");
  }

  if (status === "withheld") {
    return (
      fr
        ? [
            "HERBALLY — QUESTIONS POUR MON PHARMACIEN OU MÉDECIN",
            "Fiche retenue (citation retirée) — ne présumez jamais que cette association est sécuritaire.",
            "",
            `Association vérifiée : ${pairLabel}`,
            "Statut : Une fiche correspondante est temporairement retenue pour révision clinique.",
            "",
            "Questions à poser au pharmacien :",
            `1. Puis-je associer ${herb.trim()} et ${drug.trim()} en tenant compte des données cliniques actuelles ?`,
            "2. Quelle alternative ou précaution recommandez-vous avant toute modification ?",
          ]
        : [
            "HERBALLY — QUESTIONS FOR MY PHARMACIST OR PRESCRIBER",
            "Record withheld (retracted citation) — do not assume this combination is safe.",
            "",
            `Combination checked: ${pairLabel}`,
            "Status: A matching record is temporarily withheld while its citation is under clinical review.",
            "",
            "Questions to ask your pharmacist:",
            `1. Is ${herb.trim()} safe to combine with ${drug.trim()} based on current clinical references?`,
            "2. Should I pause the supplement or watch for specific effects before changing anything?",
          ]
    ).join("\n");
  }

  const citation = pair
    ? formatCitationLabel(pair.source, pair.sourceUrl, locale)
    : "";
  const reviewLine =
    pair?.publicationStatus === "published"
      ? fr
        ? "Statut éditorial : Publiée · Révisée par clinicien"
        : "Editorial status: Published · Clinician-reviewed"
      : fr
        ? "Statut éditorial : Fiche héritée non révisée par un clinicien"
        : "Editorial status: Unreviewed legacy record (no clinician sign-off)";

  return (
    fr
      ? [
          "HERBALLY — RÉSUMÉ POUR MON PHARMACIEN OU MÉDECIN",
          "Référence éducative uniquement — ceci n'est pas une validation clinique.",
          "",
          `Association vérifiée : ${pairLabel}`,
          pair?.severity ? `Gravité potentielle : ${pair.severity}` : null,
          reviewLine,
          pair?.description ? `Résumé : ${pair.description}` : null,
          pair?.mechanism ? `Mécanisme : ${pair.mechanism}` : null,
          citation
            ? `Source : ${citation}${pair?.sourceUrl ? ` (${pair.sourceUrl})` : ""}`
            : null,
          "",
          "À confirmer avec votre pharmacien : dose exacte, forme (tisane vs extrait) et espacement des prises. N'arrêtez jamais un médicament prescrit seul.",
        ]
      : [
          "HERBALLY — PHARMACIST CONSULTATION SUMMARY",
          "Educational reference only — this is not clinical clearance.",
          "",
          `Combination checked: ${pairLabel}`,
          pair?.severity ? `Potential severity: ${pair.severity}` : null,
          reviewLine,
          pair?.description ? `Summary: ${pair.description}` : null,
          pair?.mechanism ? `Mechanism: ${pair.mechanism}` : null,
          citation
            ? `Source: ${citation}${pair?.sourceUrl ? ` (${pair.sourceUrl})` : ""}`
            : null,
          "",
          "Confirm with your pharmacist: exact dose, product form (tea vs extract), and timing. Never stop prescribed medication independently.",
        ]
  )
    .filter((line): line is string => Boolean(line !== null))
    .join("\n");
}

export interface ConsultationBriefInput {
  checkedAt: string;
  locale: "en" | "fr";
  herbs: StackHerbSummary[];
  drugs: string[];
  summary: {
    totalCombinations: number;
    matchedCount: number;
    conflictCount?: number;
    withheldCount?: number;
    unrecordedCount: number;
    highestSeverity: InteractionSeverity | null;
  };
  matches: StackMatchItem[];
  conflicts?: StackConflictItem[];
  withheld?: StackWithheldItem[];
  unrecorded: StackUnrecordedItem[];
  stackAlerts: StackAlert[];
}

export function buildConsultationBriefJson(
  result: ConsultationBriefInput,
  locale: "en" | "fr"
) {
  return {
    schema: "herbally.consultation_brief.v1",
    generatedClientSide: true,
    validationStatus: "EDUCATIONAL_SCREENING_SUMMARY_NOT_CLINICIAN_VALIDATED",
    locale,
    checkedAt: result.checkedAt,
    herbsChecked: result.herbs.map((h) => ({
      input: h.input,
      found: h.found,
      name: h.name,
      scientificName: h.scientificName,
    })),
    medicationsChecked: result.drugs,
    summary: result.summary,
    cumulativeOverlapAlerts: result.stackAlerts,
    recordedInteractions: result.matches.map((m) => ({
      herbName: m.herbName,
      drugName: m.drugName,
      severity: m.severity,
      publicationStatus: m.publicationStatus ?? "legacy_unreviewed",
      clinicianSigned: m.publicationStatus === "published",
      mechanism: m.mechanism,
      description: m.description,
      source: m.source,
      sourceUrl: m.sourceUrl,
      pairUrl: m.pairUrl,
    })),
    conflictingRecords: result.conflicts ?? [],
    withheldRetractedCount: result.withheld?.length ?? 0,
    unrecordedPairCount: result.unrecorded.length,
    importantSafetyNotice:
      locale === "fr"
        ? "Document éducatif uniquement — non validé par un clinicien licencié. L'absence d'une interaction répertoriée ne signifie JAMAIS que l'association est sécuritaire."
        : "Educational reference summary only — not validated by a licensed clinician. Absence of a recorded interaction NEVER means the combination is safe.",
  };
}

export function formatConsultationBriefText(
  result: ConsultationBriefInput,
  locale: "en" | "fr"
): string {
  const fr = locale === "fr";
  const lines: string[] = [
    fr
      ? "HERBALLY — RÉSUMÉ ÉDUCATIF POUR CONSULTATION CLINIQUE (NON VALIDÉ PAR UN CLINICIEN)"
      : "HERBALLY — EDUCATIONAL SCREENING SUMMARY (NOT CLINICIAN-VALIDATED)",
    "=".repeat(78),
    `${fr ? "Horodatage UTC" : "Generated (UTC)"}: ${result.checkedAt}`,
    `${fr ? "Génération locale" : "Privacy"}: ${
      fr
        ? "Généré localement dans votre navigateur — jamais transmis aux serveurs HerbAlly."
        : "Generated locally in your browser — never uploaded to HerbAlly servers."
    }`,
    "",
    `${fr ? "PLANTES VÉRIFIÉES" : "HERBS CHECKED"}: ${result.herbs
      .map((h) =>
        h.found && h.name
          ? `${h.name} (${h.scientificName ?? h.slug})`
          : `${h.input} [not in DB]`
      )
      .join(", ")}`,
    `${fr ? "MÉDICAMENTS / CLASSES" : "MEDICATIONS / CLASSES"}: ${result.drugs.join(", ")}`,
    `${fr ? "COMBINAISONS ÉVALUÉES" : "COMBINATIONS EVALUATED"}: ${result.summary.totalCombinations} | ${
      fr ? "Correspondances" : "Matches"
    }: ${result.summary.matchedCount} | ${fr ? "Non répertoriées" : "Unrecorded"}: ${
      result.summary.unrecordedCount
    } | ${fr ? "Retenues (rétractées)" : "Withheld (retracted)"}: ${
      result.withheld?.length ?? 0
    }`,
  ];

  if (result.stackAlerts.length > 0) {
    lines.push(
      "",
      fr
        ? "SIGNAUX CUMULATIFS MULTI-PLANTES :"
        : "CUMULATIVE MULTI-HERB OVERLAP ALERTS:"
    );
    for (const alert of result.stackAlerts) {
      lines.push(
        `- [${alert.severity.toUpperCase()}] ${alert.title}: ${alert.message}`
      );
    }
  }

  if (result.matches.length > 0) {
    lines.push(
      "",
      fr
        ? "INTERACTIONS POTENTIELLES RÉPERTORIÉES :"
        : "DOCUMENTED INTERACTION SIGNALS:"
    );
    for (const m of result.matches) {
      const reviewTag =
        m.publicationStatus === "published"
          ? fr
            ? "Cliniquement révisé"
            : "Clinician-reviewed"
          : fr
            ? "Signal hérité non révisé"
            : "Unreviewed legacy signal";
      lines.push(
        `- ${m.herbName} + ${m.drugName} [${m.severity.toUpperCase()} | ${reviewTag}]`
      );
      lines.push(`  ${m.description}`);
      if (m.mechanism) {
        lines.push(`  ${fr ? "Mécanisme" : "Mechanism"}: ${m.mechanism}`);
      }
      if (m.sourceUrl || m.source) {
        const label = formatCitationLabel(m.source, m.sourceUrl, locale);
        lines.push(
          `  Source: ${[label, m.sourceUrl].filter(Boolean).join(" — ")}`
        );
      }
    }
  }

  if ((result.conflicts?.length ?? 0) > 0) {
    lines.push(
      "",
      fr
        ? `CONFLITS ÉDITORIAUX À DISSOCIER : ${result.conflicts?.length ?? 0}`
        : `CONFLICTING RECORDS REQUIRING REVIEW: ${result.conflicts?.length ?? 0}`
    );
  }

  if (result.unrecorded.length > 0) {
    lines.push(
      "",
      fr
        ? "PAIRES NON RÉPERTORIÉES — L'ABSENCE DE FICHE NE SIGNIFIE PAS SÉCURITÉ :"
        : "UNRECORDED PAIRS — NO RECORD DOES NOT MEAN SAFE:"
    );
    for (const u of result.unrecorded) {
      lines.push(`- ${u.herbName} + ${u.drugInput}`);
    }
  }

  lines.push(
    "",
    "IMPORTANT:",
    fr
      ? "L'absence de fiche ne signifie pas que c'est sécuritaire. Ceci n'est pas une validation clinique. L'absence d'une interaction répertoriée NE signifie PAS innocuité. Faites réviser l'ensemble de vos suppléments et médicaments par un pharmacien ou médecin."
      : "No record does not mean safe. This is not clinical clearance. Absence of a recorded interaction does NOT mean safe. Review all herbs, supplements, and prescription medicines with a licensed pharmacist or prescriber."
  );

  return lines.join("\n");
}
