import type { Database } from "@/lib/types/database";

export const PROFESSIONAL_ROLES = [
  "community_user",
  "researcher_educator",
  "pharmacist",
  "physician",
  "nurse_practitioner_rn",
  "naturopathic_doctor",
  "clinical_pharmacologist",
  "medical_lab_technologist",
  "registered_dietitian",
  "clinical_herbalist",
  "other_clinician",
] as const;

export const EDIT_TARGET_TYPES = [
  "herb",
  "interaction",
  "medication",
  "general",
] as const;

export const EDIT_FIELD_SCOPES = [
  "dosage_safety",
  "drug_interaction",
  "evidence_grade",
  "contraindications_pregnancy",
  "monograph_narrative",
  "citations_sources",
  "translation_fr",
  "other",
] as const;

export const EDIT_REQUEST_STATUSES = [
  "pending",
  "under_review",
  "needs_info",
  "approved",
  "applied",
  "rejected",
] as const;

export type ProfessionalRole = (typeof PROFESSIONAL_ROLES)[number];
export type EditTargetType = (typeof EDIT_TARGET_TYPES)[number];
export type EditFieldScope = (typeof EDIT_FIELD_SCOPES)[number];
export type EditRequestStatus = (typeof EDIT_REQUEST_STATUSES)[number];

export type ClinicalEditRequestRow =
  Database["public"]["Tables"]["clinical_edit_requests"]["Row"];

export function isClinicianSubmission(row: {
  professional_role?: string | null;
  credentials?: string | null;
  licence_number?: string | null;
}): boolean {
  return (
    (Boolean(row.professional_role) &&
      row.professional_role !== "community_user") ||
    Boolean(row.credentials?.trim()) ||
    Boolean(row.licence_number?.trim())
  );
}
