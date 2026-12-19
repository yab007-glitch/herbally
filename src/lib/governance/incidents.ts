import { z } from "zod";
import {
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  type IncidentCategory,
  type IncidentSeverity,
} from "./incident-constants";

export {
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  type IncidentCategory,
  type IncidentSeverity,
};

export function normalizeOptionalIncidentSurfaceUrl(
  raw: string | null | undefined
): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  try {
    const url = new URL(trimmed);
    if (
      url.protocol === "https:" &&
      (url.hostname === "herbally.app" || url.hostname === "www.herbally.app")
    ) {
      return url.toString();
    }
  } catch {
    // Reject malformed URLs
  }
  return null;
}

export const incidentSubmissionSchema = z.object({
  category: z.enum(INCIDENT_CATEGORIES),
  severity: z.enum(INCIDENT_SEVERITIES),
  surfaceUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .refine(
      (v) =>
        !v ||
        v.trim() === "" ||
        normalizeOptionalIncidentSurfaceUrl(v) !== null,
      "Surface URL must be an in-app path or https://herbally.app URL."
    ),
  summary: z.string().trim().min(5).max(200),
  details: z.string().trim().min(5).max(3000),
});

export type IncidentSubmissionInput = z.infer<typeof incidentSubmissionSchema>;

const SLA_HOURS_BY_SEVERITY: Readonly<Record<IncidentSeverity, number>> = {
  critical: 24,
  high: 72,
  medium: 7 * 24,
  low: 30 * 24,
};

export interface BuiltIncidentRecord {
  category: IncidentCategory;
  severity: IncidentSeverity;
  surfaceUrl: string | null;
  summary: string;
  details: string;
  triageStatus: "open_triage";
  slaDueAt: string;
}

export function buildIncidentSubmission(
  input: IncidentSubmissionInput,
  now: Date = new Date()
): BuiltIncidentRecord {
  const slaHours = SLA_HOURS_BY_SEVERITY[input.severity];
  const slaDueAt = new Date(
    now.getTime() + slaHours * 60 * 60 * 1000
  ).toISOString();

  return {
    category: input.category,
    severity: input.severity,
    surfaceUrl: normalizeOptionalIncidentSurfaceUrl(input.surfaceUrl),
    summary: input.summary.trim(),
    details: input.details.trim(),
    triageStatus: "open_triage",
    slaDueAt,
  };
}
