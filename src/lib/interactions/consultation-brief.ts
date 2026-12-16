import type {
  StackAlert,
  StackConflictItem,
  StackHerbSummary,
  StackMatchItem,
  StackQuarantinedHerbItem,
  StackUnrecordedItem,
  StackWithheldItem,
} from "./stack";
import type { InteractionSeverity } from "./pairs";
import {
  formatCitationLabel,
  formatInteractionSeverity,
} from "./format-display";
import { summarizeInteractionPublicationStatus } from "./evidence";
import { OPEN_DATA_DATASET_VERSION } from "@/lib/open-data/version";

export interface SinglePairPharmacistQuestionPair {
  drugName?: string;
  severity?: InteractionSeverity;
  description?: string;
  mechanism?: string | null;
  source?: string | null;
  sourceUrl?: string | null;
  publicationStatus?: string | null;
}

export interface SinglePairPharmacistQuestionInput {
  herb: string;
  drug: string;
  locale: "en" | "fr";
  status: "no_record" | "withheld" | "found" | "conflict";
  pair?: SinglePairPharmacistQuestionPair;
  conflicts?: SinglePairPharmacistQuestionPair[];
}

function formatEditorialStatusLabel(
  publicationStatus: string | null | undefined,
  locale: "en" | "fr"
): string {
  const fr = locale === "fr";
  if (publicationStatus === "published") {
    return fr
      ? "Publiée · Révisée par clinicien"
      : "Published · Clinician-reviewed";
  }
  if (publicationStatus === "quarantined_collision") {
    return fr
      ? "Conflit en quarantaine (fiches contradictoires — non révisée par un clinicien)"
      : "Quarantined collision (conflicting records — no clinician sign-off)";
  }
  if (publicationStatus === "retracted_hold") {
    return fr ? "Retenue (citation retirée)" : "Withheld (retracted citation)";
  }
  return fr
    ? "Fiche héritée non révisée par un clinicien"
    : "Unreviewed legacy record (no clinician sign-off)";
}

function formatOptionalCitationLine(
  source: string | null | undefined,
  sourceUrl: string | null | undefined,
  locale: "en" | "fr"
): string | null {
  const cleanSource = source?.trim() ?? "";
  const cleanUrl = sourceUrl?.trim() ?? "";
  if (!cleanSource && !cleanUrl) return null;

  const label = formatCitationLabel(
    cleanSource || null,
    cleanUrl || null,
    locale
  );
  const urlSuffix = cleanUrl && label !== cleanUrl ? ` (${cleanUrl})` : "";
  return `${locale === "fr" ? "Source :" : "Source:"} ${label}${urlSuffix}`;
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
  conflicts,
}: SinglePairPharmacistQuestionInput): string {
  const fr = locale === "fr";
  const herbLabel = herb.trim();
  const drugLabel = drug.trim();
  const pairLabel = `${herbLabel} + ${drugLabel}`;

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

  if (status === "conflict") {
    const records = conflicts ?? [];
    const pubSummary = summarizeInteractionPublicationStatus(records, locale);
    const lines: string[] = [
      fr
        ? "HERBALLY — FICHES D'INTERACTION EN CONFLIT POUR MON PHARMACIEN OU MÉDECIN"
        : "HERBALLY — CONFLICTING INTERACTION RECORDS FOR MY PHARMACIST OR PRESCRIBER",
      fr
        ? "Plusieurs fiches contradictoires correspondent à cette recherche — ne fusionnez pas ces fiches et vérifiez chacune avec votre pharmacien."
        : "Multiple conflicting records match this lookup — do not merge or auto-pick one; review each record with your pharmacist.",
      "",
      `${fr ? "Association vérifiée" : "Combination checked"}: ${pairLabel}`,
      `${fr ? "Statut éditorial de l'ensemble" : "Combined editorial status"}: ${pubSummary.banner}`,
    ];

    records.forEach((rec, index) => {
      const recDrug = rec.drugName?.trim() || drugLabel;
      const citationLine = formatOptionalCitationLine(
        rec.source,
        rec.sourceUrl,
        locale
      );
      const recordLines: Array<string | null> = [
        `${index + 1}. ${herbLabel} + ${recDrug}`,
        rec.severity
          ? `   ${fr ? "Gravité potentielle" : "Potential severity"}: ${formatInteractionSeverity(rec.severity, locale)}`
          : null,
        `   ${fr ? "Statut éditorial" : "Editorial status"}: ${formatEditorialStatusLabel(rec.publicationStatus, locale)}`,
        rec.description
          ? `   ${fr ? "Résumé" : "Summary"}: ${rec.description}`
          : null,
        rec.mechanism
          ? `   ${fr ? "Mécanisme" : "Mechanism"}: ${rec.mechanism}`
          : null,
        citationLine ? `   ${citationLine}` : null,
      ];
      lines.push(
        "",
        ...recordLines.filter((line): line is string => line !== null)
      );
    });

    lines.push(
      "",
      fr
        ? "À confirmer avec votre pharmacien : quelle fiche s'applique à votre médicament exact, votre dose et votre forme de supplément. N'arrêtez jamais un médicament prescrit seul."
        : "Confirm with your pharmacist: which entry applies to your exact medication, dose, and supplement form. Never stop prescribed medication independently."
    );

    return lines.join("\n");
  }

  const citationLine = pair
    ? formatOptionalCitationLine(pair.source, pair.sourceUrl, locale)
    : null;
  const reviewLine = `${
    fr ? "Statut éditorial" : "Editorial status"
  }: ${formatEditorialStatusLabel(pair?.publicationStatus, locale)}`;
  const severityLine = pair?.severity
    ? `${fr ? "Gravité potentielle" : "Potential severity"}: ${formatInteractionSeverity(pair.severity, locale)}`
    : null;

  return (
    fr
      ? [
          "HERBALLY — RÉSUMÉ POUR MON PHARMACIEN OU MÉDECIN",
          "Référence éducative uniquement — ceci n'est pas une validation clinique.",
          "",
          `Association vérifiée : ${pairLabel}`,
          severityLine,
          reviewLine,
          pair?.description ? `Résumé : ${pair.description}` : null,
          pair?.mechanism ? `Mécanisme : ${pair.mechanism}` : null,
          citationLine,
          "",
          "À confirmer avec votre pharmacien : dose exacte, forme (tisane vs extrait) et espacement des prises. N'arrêtez jamais un médicament prescrit seul.",
        ]
      : [
          "HERBALLY — PHARMACIST CONSULTATION SUMMARY",
          "Educational reference only — this is not clinical clearance.",
          "",
          `Combination checked: ${pairLabel}`,
          severityLine,
          reviewLine,
          pair?.description ? `Summary: ${pair.description}` : null,
          pair?.mechanism ? `Mechanism: ${pair.mechanism}` : null,
          citationLine,
          "",
          "Confirm with your pharmacist: exact dose, product form (tea vs extract), and timing. Never stop prescribed medication independently.",
        ]
  )
    .filter((line): line is string => line !== null)
    .join("\n");
}

export interface ConsultationBriefInput {
  checkedAt: string;
  locale: "en" | "fr";
  datasetVersion?: string;
  clinicianSignedCount?: number;
  verificationUrl?: string;
  preparationContextLabel?: string;
  herbs: StackHerbSummary[];
  drugs: string[];
  summary: {
    totalCombinations: number;
    matchedCount: number;
    conflictCount?: number;
    withheldCount?: number;
    quarantinedCount?: number;
    unrecordedCount: number;
    highestSeverity: InteractionSeverity | null;
  };
  matches: StackMatchItem[];
  conflicts?: StackConflictItem[];
  withheld?: StackWithheldItem[];
  quarantinedHerbs?: StackQuarantinedHerbItem[];
  unrecorded: StackUnrecordedItem[];
  stackAlerts: StackAlert[];
}

export function buildConsultationBriefJson(
  result: ConsultationBriefInput,
  locale: "en" | "fr"
) {
  const quarantinedHerbs = result.quarantinedHerbs ?? [];
  const datasetVersion = result.datasetVersion ?? OPEN_DATA_DATASET_VERSION;
  const clinicianSignedCount = result.clinicianSignedCount ?? 0;
  const verificationUrl =
    result.verificationUrl ??
    `https://herbally.app${locale === "fr" ? "/fr" : ""}/herb-drug-interactions`;
  return {
    schema: "herbally.consultation_brief.v1",
    generatedClientSide: true,
    validationStatus: "EDUCATIONAL_SCREENING_SUMMARY_NOT_CLINICIAN_VALIDATED",
    datasetVersion,
    clinicianSignedCount,
    clinicianReviewSummary: `${clinicianSignedCount}/655 clinician-signed`,
    verificationUrl,
    locale,
    checkedAt: result.checkedAt,
    ...(result.preparationContextLabel
      ? { preparationContext: result.preparationContextLabel }
      : {}),
    herbsChecked: result.herbs.map((h) => ({
      input: h.input,
      found: h.found,
      slug: h.slug,
      name: h.name,
      scientificName: h.scientificName,
      isDangerous: Boolean(h.isDangerous),
    })),
    quarantinedBotanicalsCount: quarantinedHerbs.length,
    quarantinedHerbs: quarantinedHerbs.map((q) => ({
      herbInput: q.herbInput,
      herbSlug: q.herbSlug,
      herbName: q.herbName,
      reason: q.reason,
      parts: q.parts,
      emergencyContacts: {
        ...q.emergencyContacts,
        quebecCapqPoisonControl: "1-800-463-5060",
      },
    })),
    medicationsChecked: result.drugs,
    summary: {
      ...result.summary,
      quarantinedCount:
        result.summary.quarantinedCount ?? quarantinedHerbs.length,
    },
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
    withheldPairs: (result.withheld ?? []).map((w) => ({
      herbName: w.herbName,
      drugInput: w.drugInput,
      status: w.status,
      reason: w.reason,
    })),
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
  const quarantinedHerbs = result.quarantinedHerbs ?? [];
  const hasQuarantined = quarantinedHerbs.length > 0;
  const hasUnrecorded =
    result.summary.unrecordedCount > 0 || result.unrecorded.length > 0;
  const datasetVersion = result.datasetVersion ?? OPEN_DATA_DATASET_VERSION;
  const clinicianSignedCount = result.clinicianSignedCount ?? 0;
  const verificationUrl =
    result.verificationUrl ??
    `https://herbally.app${fr ? "/fr" : ""}/herb-drug-interactions`;
  const lines: string[] = [
    fr
      ? "HERBALLY — RÉSUMÉ ÉDUCATIF POUR CONSULTATION CLINIQUE (NON VALIDÉ PAR UN CLINICIEN)"
      : "HERBALLY — EDUCATIONAL SCREENING SUMMARY (NOT CLINICIAN-VALIDATED)",
    "=".repeat(78),
  ];

  if (hasQuarantined) {
    lines.push(
      fr
        ? "ALERTE CRITIQUE DE SÉCURITÉ — QUARANTAINE TOXICOLOGIQUE (NE PAS CONSOMMER) :"
        : "CRITICAL SAFETY ALERT — TOXICOLOGICAL QUARANTINE (DO NOT CONSUME):"
    );
    for (const q of quarantinedHerbs) {
      lines.push(
        `- ${q.herbName} [${fr ? "QUARANTAINE · NE PAS CONSOMMER" : "QUARANTINED · DO NOT CONSUME"}]: ${q.reason}`,
        `  ${fr ? "Parties concernées" : "Hazardous parts"}: ${q.parts}`,
        fr
          ? `  Urgence : ${q.emergencyContacts.emergency} | Québec (CAPQ) : 1-800-463-5060 | Canada : ${q.emergencyContacts.canadaPoisonControl} | É.-U. : ${q.emergencyContacts.usPoisonControl}`
          : `  Emergency: ${q.emergencyContacts.emergency} | Canada Poison Control: ${q.emergencyContacts.canadaPoisonControl} | Quebec CAPQ: 1-800-463-5060 | US Poison Control: ${q.emergencyContacts.usPoisonControl}`
      );
    }
    lines.push("");
  }

  if (hasUnrecorded) {
    lines.push(
      fr
        ? "AVERTISSEMENT : L'absence de fiche ne signifie pas que c'est sécuritaire. Ceci n'est pas une validation clinique."
        : "WARNING: No record does not mean safe. This is not clinical clearance.",
      ""
    );
  }

  lines.push(
    `${fr ? "Horodatage UTC" : "Generated (UTC)"}: ${result.checkedAt}`,
    `${fr ? "Version des données" : "Dataset version"}: v${datasetVersion} (${
      fr
        ? `${clinicianSignedCount}/655 paires validées par clinicien`
        : `${clinicianSignedCount}/655 clinician-signed`
    })`,
    `${fr ? "Lien de vérification" : "Verification URL"}: ${verificationUrl}`,
    `${fr ? "Génération locale" : "Privacy"}: ${
      fr
        ? "Généré localement dans votre navigateur — jamais transmis aux serveurs HerbAlly."
        : "Generated locally in your browser — never uploaded to HerbAlly servers."
    }`
  );

  if (result.preparationContextLabel) {
    lines.push(
      `${fr ? "Forme / préparation" : "Preparation / formulation context"}: ${result.preparationContextLabel}`
    );
  }

  const conflictCount =
    result.summary.conflictCount ?? result.conflicts?.length ?? 0;
  const withheldCount =
    result.summary.withheldCount ?? result.withheld?.length ?? 0;
  const quarantinedCount =
    result.summary.quarantinedCount ?? quarantinedHerbs.length;

  lines.push(
    "",
    `${fr ? "PLANTES VÉRIFIÉES" : "HERBS CHECKED"}: ${result.herbs
      .map((h) => {
        const base =
          h.found && h.name
            ? `${h.name} (${h.scientificName ?? h.slug})`
            : `${h.input} [${fr ? "absent de la base" : "not in DB"}]`;
        return h.isDangerous
          ? `${base} [${fr ? "QUARANTAINE TOXIQUE" : "QUARANTINED TOXIC"}]`
          : base;
      })
      .join(", ")}`,
    `${fr ? "MÉDICAMENTS / CLASSES" : "MEDICATIONS / CLASSES"}: ${result.drugs.join(", ")}`,
    `${fr ? "COMBINAISONS ÉVALUÉES" : "COMBINATIONS EVALUATED"}: ${result.summary.totalCombinations} | ${
      fr ? "Correspondances" : "Matches"
    }: ${result.summary.matchedCount}${
      quarantinedCount > 0
        ? ` | ${fr ? "Quarantaine toxique" : "Quarantined (toxic)"}: ${quarantinedCount}`
        : ""
    } | ${
      conflictCount > 0
        ? `${fr ? "Conflits" : "Conflicts"}: ${conflictCount} | `
        : ""
    }${fr ? "Non répertoriées" : "Unrecorded"}: ${
      result.summary.unrecordedCount
    } | ${fr ? "Retenues (rétractées)" : "Withheld (retracted)"}: ${withheldCount}`
  );

  if (result.stackAlerts.length > 0) {
    lines.push(
      "",
      fr
        ? "SIGNAUX CUMULATIFS MULTI-PLANTES :"
        : "CUMULATIVE MULTI-HERB OVERLAP ALERTS:"
    );
    for (const alert of result.stackAlerts) {
      const sevLabel = formatInteractionSeverity(
        alert.severity,
        locale
      ).toUpperCase();
      lines.push(`- [${sevLabel}] ${alert.title}: ${alert.message}`);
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
      const reviewTag = formatEditorialStatusLabel(m.publicationStatus, locale);
      const sevLabel = formatInteractionSeverity(
        m.severity,
        locale
      ).toUpperCase();
      lines.push(
        `- ${m.herbName} + ${m.drugName} [${sevLabel} | ${reviewTag}]`
      );
      lines.push(`  ${m.description}`);
      if (m.mechanism) {
        lines.push(`  ${fr ? "Mécanisme" : "Mechanism"}: ${m.mechanism}`);
      }
      const citationLine = formatOptionalCitationLine(
        m.source,
        m.sourceUrl,
        locale
      );
      if (citationLine) {
        lines.push(`  ${citationLine}`);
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
    for (const conflict of result.conflicts ?? []) {
      lines.push(`- ${conflict.herbName} + ${conflict.drugInput}:`);
      for (const rec of conflict.records) {
        const recSev = formatInteractionSeverity(
          rec.severity,
          locale
        ).toUpperCase();
        const recStatus = formatEditorialStatusLabel(
          rec.publicationStatus,
          locale
        );
        lines.push(
          `  * ${rec.herbName} + ${rec.drugName} [${recSev} | ${recStatus}]: ${rec.description}`
        );
        if (rec.mechanism) {
          lines.push(`    ${fr ? "Mécanisme" : "Mechanism"}: ${rec.mechanism}`);
        }
        const conflictCitation = formatOptionalCitationLine(
          rec.source,
          rec.sourceUrl,
          locale
        );
        if (conflictCitation) {
          lines.push(`    ${conflictCitation}`);
        }
      }
    }
  }

  if ((result.withheld?.length ?? 0) > 0) {
    lines.push(
      "",
      fr
        ? "PAIRES RETENUES (RÉVISION DE CITATION RETIRÉE — NON SÉCURITAIRES PAR DÉFAUT) :"
        : "WITHHELD PAIRS (RETRACTED CITATION REVIEW — NOT CLEARED AS SAFE):"
    );
    for (const w of result.withheld ?? []) {
      lines.push(
        `- ${w.herbName} + ${w.drugInput} [${
          fr ? "Retenue · citation retirée" : "Withheld · retracted citation"
        }]`
      );
    }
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
