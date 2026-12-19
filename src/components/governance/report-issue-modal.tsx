"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Flag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  INCIDENT_CATEGORIES,
  type IncidentCategory,
  type IncidentSeverity,
} from "@/lib/governance/incident-constants";

interface ReportIssueModalProps {
  locale: "en" | "fr";
  surfaceUrl: string;
  contextLabel?: string;
  defaultMode?: "issue" | "correction";
}

const CATEGORY_LABELS: Record<
  IncidentCategory,
  { en: string; fr: string; severity: IncidentSeverity }
> = {
  interaction_conflict_or_error: {
    en: "Interaction severity / conflict or error",
    fr: "Erreur ou conflit de gravité d'interaction",
    severity: "high",
  },
  broken_or_retracted_citation: {
    en: "Broken, wrong, or retracted source citation",
    fr: "Source cassée, erronée ou article rétracté",
    severity: "medium",
  },
  translation_clinical_mismatch: {
    en: "EN / FR translation clinical mismatch",
    fr: "Divergence clinique entre les versions FR et EN",
    severity: "medium",
  },
  pediatric_safety: {
    en: "Pediatric / unsafe dosing concern",
    fr: "Préoccupation de sécurité pédiatrique / posologie",
    severity: "critical",
  },
  toxic_herb_exposure_risk: {
    en: "Toxic herb quarantine / warning concern",
    fr: "Risque de plante toxique / avertissement manquant",
    severity: "critical",
  },
  privacy_or_data_concern: {
    en: "Privacy, zero-PII, or data protection concern",
    fr: "Confidentialité, Loi 25 ou protection des données",
    severity: "high",
  },
  other: {
    en: "Other factual correction or site issue",
    fr: "Autre correction factuelle ou problème technique",
    severity: "low",
  },
};

export function ReportIssueModal({
  locale,
  surfaceUrl,
  contextLabel,
  defaultMode = "issue",
}: ReportIssueModalProps) {
  const fr = locale === "fr";
  const uid = useId();
  const titleId = `${uid}-title`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selectRef = useRef<HTMLSelectElement>(null);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"issue" | "correction">(defaultMode);
  const [category, setCategory] = useState<IncidentCategory>(
    defaultMode === "correction"
      ? "broken_or_retracted_citation"
      : "interaction_conflict_or_error"
  );
  const [summary, setSummary] = useState("");
  const [details, setDetails] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<{
    id: string;
    triageStatus: string;
    slaDueAt?: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => selectRef.current?.focus());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  function handleOpen() {
    setError(null);
    setTicket(null);
    setOpen(true);
  }

  function handleClose() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const trimmedSummary = summary.trim();
    const trimmedDetails = details.trim();
    const trimmedSource = sourceUrl.trim();

    if (trimmedSummary.length < 5 || trimmedDetails.length < 5) {
      setError(
        fr
          ? "Veuillez saisir un résumé et une description (au moins 5 caractères chacun)."
          : "Please enter both a short summary and description (at least 5 characters each)."
      );
      return;
    }

    if (trimmedSource) {
      try {
        const u = new URL(trimmedSource);
        if (u.protocol !== "https:" && u.protocol !== "http:") {
          throw new Error("bad protocol");
        }
      } catch {
        setError(
          fr
            ? "Le lien de source justificatif doit être une URL http(s) valide."
            : "Supporting evidence link must be a valid https:// or http:// URL."
        );
        return;
      }
    }

    const composedDetails = [
      mode === "correction" ? "[Suggested correction]" : "[Safety/data report]",
      contextLabel ? `Context: ${contextLabel}` : null,
      trimmedDetails,
      trimmedSource ? `Supporting source: ${trimmedSource}` : null,
    ]
      .filter(Boolean)
      .join("\n")
      .slice(0, 2950);

    setSubmitting(true);
    try {
      const res = await fetch("/api/safety-incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          severity: CATEGORY_LABELS[category].severity,
          surfaceUrl,
          summary: trimmedSummary.slice(0, 200),
          details: composedDetails,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        accepted?: boolean;
        id?: string;
        triageStatus?: string;
        slaDueAt?: string;
        error?: string;
      };
      if (!res.ok || !json.accepted) {
        setError(
          json.error ||
            (fr
              ? "Envoi impossible pour le moment. Vous pouvez écrire à info@herbally.app."
              : "Submission failed right now. You may email info@herbally.app without PHI.")
        );
        return;
      }

      setTicket({
        id: json.id ?? "queued",
        triageStatus: json.triageStatus ?? "open_triage",
        slaDueAt: json.slaDueAt,
      });
      setSummary("");
      setDetails("");
      setSourceUrl("");
    } catch {
      setError(
        fr
          ? "Erreur réseau. Réessayez ou écrivez à info@herbally.app."
          : "Network error. Please retry or email info@herbally.app."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="no-print inline-flex items-center">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpen}
        className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
      >
        <Flag className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
        <span>
          {fr
            ? "Signaler un problème ou suggérer une correction"
            : "Report issue or suggest correction"}
        </span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="herbarium-card relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id={titleId}
                  className="font-serif text-lg font-medium text-foreground"
                >
                  {fr
                    ? "Signaler un problème ou proposer une correction"
                    : "Report Safety / Data Issue or Suggest Correction"}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {fr
                    ? "Sans renseignements personnels (aucun nom, courriel, ni donnée médicale patient). Entre en file de triage ouverte (SLA 24 h–30 j) sans modifier les étiquettes cliniques."
                    : "Zero PII (do not enter your name, email, or patient details). Enters the public open-triage queue (24h–30d SLA) without auto-changing clinical review status."}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label={fr ? "Fermer la fenêtre" : "Close modal"}
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div
              className="mt-4 flex gap-2"
              role="group"
              aria-label={fr ? "Type de retour" : "Feedback mode"}
            >
              <button
                type="button"
                aria-pressed={mode === "issue"}
                onClick={() => setMode("issue")}
                className={`min-h-11 flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  mode === "issue"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground"
                }`}
              >
                {fr ? "Signaler une erreur" : "Report an issue"}
              </button>
              <button
                type="button"
                aria-pressed={mode === "correction"}
                onClick={() => setMode("correction")}
                className={`min-h-11 flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  mode === "correction"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground"
                }`}
              >
                {fr
                  ? "Suggérer correction + source"
                  : "Suggest correction + source"}
              </button>
            </div>

            {ticket ? (
              <div
                role="status"
                aria-live="polite"
                className="mt-4 space-y-2 rounded-xl border border-emerald-400/70 bg-emerald-50/80 p-4 text-xs text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100"
              >
                <p className="font-semibold">
                  {fr
                    ? `Enregistré dans la file de triage (${ticket.triageStatus})`
                    : `Queued for editorial safety triage (${ticket.triageStatus})`}
                </p>
                <p className="font-mono">ID: {ticket.id}</p>
                {ticket.slaDueAt && (
                  <p>
                    {fr ? "Échéance SLA : " : "Target SLA due: "}
                    {ticket.slaDueAt.slice(0, 10)}
                  </p>
                )}
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="mt-4 space-y-3.5 text-xs"
              >
                <div className="space-y-1">
                  <label
                    htmlFor={`${uid}-cat`}
                    className="block font-medium text-foreground"
                  >
                    {fr ? "Catégorie" : "Category"}
                  </label>
                  <select
                    ref={selectRef}
                    id={`${uid}-cat`}
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as IncidentCategory)
                    }
                    className="min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                  >
                    {INCIDENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {fr ? CATEGORY_LABELS[c].fr : CATEGORY_LABELS[c].en}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor={`${uid}-summary`}
                    className="block font-medium text-foreground"
                  >
                    {fr
                      ? "Résumé court (5–200 car.)"
                      : "Short summary (5–200 chars)"}
                  </label>
                  <input
                    id={`${uid}-summary`}
                    type="text"
                    required
                    minLength={5}
                    maxLength={200}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder={
                      fr
                        ? "Ex. Gravité ou lien PubMed erroné sur cette fiche"
                        : "e.g., Incorrect severity citation or broken PubMed link"
                    }
                    className="min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor={`${uid}-details`}
                    className="block font-medium text-foreground"
                  >
                    {fr
                      ? "Détails factuels (sans information personnelle)"
                      : "Factual details (no personal/patient information)"}
                  </label>
                  <textarea
                    id={`${uid}-details`}
                    required
                    minLength={5}
                    maxLength={2400}
                    rows={3}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder={
                      fr
                        ? "Décrivez la donnée inexacte ou le libellé proposé…"
                        : "Describe the inaccuracy or proposed correction…"
                    }
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor={`${uid}-source`}
                    className="block font-medium text-foreground"
                  >
                    {fr
                      ? "Lien de source primaire (PubMed, Santé Canada, EMA, LiverTox — facultatif)"
                      : "Supporting primary source URL (PubMed, Health Canada, EMA, LiverTox — optional)"}
                  </label>
                  <input
                    id={`${uid}-source`}
                    type="url"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="https://pubmed.ncbi.nlm.nih.gov/..."
                    className="min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-destructive"
                  >
                    {error}
                  </p>
                )}

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClose}
                    className="min-h-11"
                  >
                    {fr ? "Annuler" : "Cancel"}
                  </Button>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="min-h-11"
                  >
                    {submitting
                      ? fr
                        ? "Envoi…"
                        : "Submitting…"
                      : fr
                        ? "Envoyer en triage"
                        : "Submit to triage queue"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
