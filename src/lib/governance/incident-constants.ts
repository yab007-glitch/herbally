export const INCIDENT_CATEGORIES = [
  "pediatric_safety",
  "interaction_conflict_or_error",
  "toxic_herb_exposure_risk",
  "broken_or_retracted_citation",
  "translation_clinical_mismatch",
  "privacy_or_data_concern",
  "other",
] as const;

export const INCIDENT_SEVERITIES = [
  "critical",
  "high",
  "medium",
  "low",
] as const;

export type IncidentCategory = (typeof INCIDENT_CATEGORIES)[number];
export type IncidentSeverity = (typeof INCIDENT_SEVERITIES)[number];
