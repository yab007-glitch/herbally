"use client";

import { useState, useEffect, useCallback } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import {
  User,
  Plus,
  Trash2,
  Heart,
  Pill,
  Calculator,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { writeSessionStack } from "@/lib/garden/regimen-sync";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { useTranslations, useLocale } from "next-intl";
import { toast } from "sonner";
import {
  getPatientProfiles,
  savePatientProfile,
  updatePatientProfile,
  deletePatientProfile,
  getHealthProfile,
  saveHealthProfile,
  getUserMedications,
  addMedication,
  removeMedication,
  getDosageHistory,
  getPrivacyConsents,
  setPrivacyConsent,
} from "@/lib/actions/profile";

type PatientProfile = {
  id: string;
  name: string;
  relationship: string;
  weight_kg: number | null;
  age_years: number | null;
  age_months: number | null;
  height_cm: number | null;
  is_default: boolean | null;
  notes: string | null;
};

type Medication = {
  id: string;
  drug_name: string;
  dosage: string | null;
  frequency: string | null;
  is_active: boolean | null;
};

type DosageCalc = {
  id: string;
  adult_dose: string;
  calculated_dose: string;
  formula_used: string;
  patient_weight_kg: number | null;
  patient_age: number | null;
  herb_id: string | null;
  notes?: string | null;
  created_at: string;
  quarantined?: boolean;
};

export interface ProfileInitialData {
  patients: PatientProfile[];
  conditions: string[];
  allergies: string[];
  medications: Medication[];
  calculations: DosageCalc[];
  healthDataConsent: boolean;
}

export function ProfileClient({
  initialData,
}: {
  initialData?: ProfileInitialData;
} = {}) {
  const t = useTranslations();
  const locale = useLocale();
  const [patients, setPatients] = useState<PatientProfile[]>(
    initialData?.patients ?? []
  );
  const [medications, setMedications] = useState<Medication[]>(
    initialData?.medications ?? []
  );
  const [calculations, setCalculations] = useState<DosageCalc[]>(
    initialData?.calculations ?? []
  );
  const [conditions, setConditions] = useState<string[]>(
    initialData?.conditions ?? []
  );
  const [allergies, setAllergies] = useState<string[]>(
    initialData?.allergies ?? []
  );
  const [loading, setLoading] = useState(!initialData);
  const [saving, setSaving] = useState(false);
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [showAddMed, setShowAddMed] = useState(false);
  const [newCondition, setNewCondition] = useState("");
  const [newAllergy, setNewAllergy] = useState("");
  const [healthDataConsent, setHealthDataConsent] = useState(
    initialData?.healthDataConsent ?? false
  );

  // New patient form state
  const [pName, setPName] = useState("");
  const [pRel, setPRel] = useState("self");
  const [pWeight, setPWeight] = useState("");
  const [pAge, setPAge] = useState("");
  const [pHeight, setPHeight] = useState("");
  const [pNotes, setPNotes] = useState("");

  // New medication form state
  const [medName, setMedName] = useState("");
  const [medDosage, setMedDosage] = useState("");
  const [medFreq, setMedFreq] = useState("");
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [p, h, m, d, c] = await Promise.all([
      getPatientProfiles(),
      getHealthProfile(),
      getUserMedications(),
      getDosageHistory(locale === "fr" ? "fr" : "en"),
      typeof getPrivacyConsents === "function"
        ? getPrivacyConsents()
        : Promise.resolve({ success: false, data: undefined }),
    ]);
    if (p.success && p.data) setPatients(p.data);
    if (h.success && h.data) {
      setConditions(h.data.conditions ?? []);
      setAllergies(h.data.allergies ?? []);
    }
    if (m.success && m.data) setMedications(m.data);
    if (d.success && d.data) setCalculations(d.data);
    if (c.success && c.data) {
      setHealthDataConsent(
        Boolean(
          c.data.health_profile &&
          c.data.patient_profile &&
          c.data.medications_list
        )
      );
    }
    setLoading(false);
  }, [locale]);

  useEffect(() => {
    if (initialData) return;
    let active = true;
    async function init() {
      const [p, h, m, d, c] = await Promise.all([
        getPatientProfiles(),
        getHealthProfile(),
        getUserMedications(),
        getDosageHistory(locale === "fr" ? "fr" : "en"),
        typeof getPrivacyConsents === "function"
          ? getPrivacyConsents()
          : Promise.resolve({ success: false, data: undefined }),
      ]);
      if (!active) return;
      if (p.success && p.data) setPatients(p.data);
      if (h.success && h.data) {
        setConditions(h.data.conditions ?? []);
        setAllergies(h.data.allergies ?? []);
      }
      if (m.success && m.data) setMedications(m.data);
      if (d.success && d.data) setCalculations(d.data);
      if (c.success && c.data) {
        setHealthDataConsent(
          Boolean(
            c.data.health_profile &&
            c.data.patient_profile &&
            c.data.medications_list
          )
        );
      }
      setLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, [initialData, locale]);

  function parseOptionalNumber(raw: string): number | null {
    if (!raw.trim()) return null;
    const val = Number(raw);
    return Number.isFinite(val) ? val : null;
  }

  async function handleConsentToggle(checked: boolean) {
    setHealthDataConsent(checked);
    if (typeof setPrivacyConsent === "function") {
      const results = await Promise.all([
        setPrivacyConsent("patient_profile", checked),
        setPrivacyConsent("health_profile", checked),
        setPrivacyConsent("medications_list", checked),
        setPrivacyConsent("dosage_history", checked),
      ]);
      if (results.some((r) => !r.success)) {
        setHealthDataConsent(!checked);
        toast.error(t("common.saveFailed"));
      }
    }
  }

  async function handleAddPatient() {
    if (!pName.trim() || saving) return;
    setSaving(true);
    try {
      const result = await savePatientProfile({
        name: pName.trim(),
        relationship: pRel,
        weight_kg: parseOptionalNumber(pWeight),
        age_years: parseOptionalNumber(pAge),
        age_months: null,
        height_cm: parseOptionalNumber(pHeight),
        is_default: patients.length === 0, // First patient is default
        notes: pNotes || null,
        health_data_consent: healthDataConsent,
      });
      if (result.success) {
        toast.success(t("profile.profileSaved"));
        setShowAddPatient(false);
        setPName("");
        setPRel("self");
        setPWeight("");
        setPAge("");
        setPHeight("");
        setPNotes("");
        await loadAll();
      } else {
        toast.error(result.error || t("common.saveFailed"));
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSetDefault(id: string) {
    const result = await updatePatientProfile(id, {
      is_default: true,
      health_data_consent: healthDataConsent,
    } as Parameters<typeof updatePatientProfile>[1]);
    if (result.success) {
      await loadAll();
    } else {
      toast.error(result.error || t("common.saveFailed"));
    }
  }

  async function handleDeletePatient(id: string) {
    const result = await deletePatientProfile(id);
    if (result.success) {
      await loadAll();
    } else {
      toast.error(result.error || t("common.deleteFailed"));
    }
  }

  async function handleAddCondition() {
    const trimmed = newCondition.trim();
    if (!trimmed) return;
    // Dedupe case-insensitively so the badge list stays unique and the value
    // can be used as a stable React key (audit frontend Low: array-index keys).
    if (conditions.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setNewCondition("");
      return;
    }
    const previous = conditions;
    const updated = [...conditions, trimmed];
    setConditions(updated);
    setNewCondition("");
    const result = await saveHealthProfile({
      conditions: updated,
      allergies,
      health_data_consent: healthDataConsent,
    });
    if (!result.success) {
      setConditions(previous);
      toast.error(result.error || t("common.saveFailed"));
    }
  }

  async function handleAddAllergy() {
    const trimmed = newAllergy.trim();
    if (!trimmed) return;
    if (allergies.some((a) => a.toLowerCase() === trimmed.toLowerCase())) {
      setNewAllergy("");
      return;
    }
    const previous = allergies;
    const updated = [...allergies, trimmed];
    setAllergies(updated);
    setNewAllergy("");
    const result = await saveHealthProfile({
      conditions,
      allergies: updated,
      health_data_consent: healthDataConsent,
    });
    if (!result.success) {
      setAllergies(previous);
      toast.error(result.error || t("common.saveFailed"));
    }
  }

  async function handleRemoveCondition(idx: number) {
    const previous = conditions;
    const updated = conditions.filter((_, i) => i !== idx);
    setConditions(updated);
    const result = await saveHealthProfile({
      conditions: updated,
      allergies,
      health_data_consent: healthDataConsent,
    });
    if (!result.success) {
      setConditions(previous);
      toast.error(result.error || t("common.saveFailed"));
    }
  }

  async function handleRemoveAllergy(idx: number) {
    const previous = allergies;
    const updated = allergies.filter((_, i) => i !== idx);
    setAllergies(updated);
    const result = await saveHealthProfile({
      conditions,
      allergies: updated,
      health_data_consent: healthDataConsent,
    });
    if (!result.success) {
      setAllergies(previous);
      toast.error(result.error || t("common.saveFailed"));
    }
  }

  async function handleAddMedication() {
    if (!medName.trim() || saving) return;
    setSaving(true);
    try {
      const result = await addMedication({
        drug_name: medName.trim(),
        dosage: medDosage || null,
        frequency: medFreq || null,
        rxcui: null,
        notes: null,
        health_data_consent: healthDataConsent,
      } as Parameters<typeof addMedication>[0]);
      if (result.success) {
        toast.success(t("profile.medicationAdded"));
        setShowAddMed(false);
        setMedName("");
        setMedDosage("");
        setMedFreq("");
        await loadAll();
      } else {
        toast.error(result.error || t("common.saveFailed"));
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveMedication(id: string) {
    const result = await removeMedication(id);
    if (result.success) {
      toast.success(t("profile.medicationRemoved"));
      await loadAll();
    } else {
      toast.error(result.error || t("common.deleteFailed"));
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-2xl bg-muted" />
        <div className="h-48 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Explicit Opt-In Health Data Storage Consent (Adults 18+) */}
      <Card>
        <CardContent className="pt-4">
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              data-testid="health-data-consent"
              checked={healthDataConsent}
              onChange={(e) => {
                void handleConsentToggle(e.target.checked);
              }}
              className="mt-1 size-4 rounded border-border"
            />
            <span className="leading-relaxed text-muted-foreground">
              {locale === "fr"
                ? "J'accepte explicitement (adulte 18+) que HerbAlly enregistre mes profils adultes, conditions, allergies, médicaments et l'historique de référence sur mon compte."
                : "I explicitly consent (adults 18+ only) for HerbAlly to store my adult profiles, health conditions, allergies, medications, and adult dosage history on my account."}
            </span>
          </label>
          {!healthDataConsent && (
            <p className="mt-2.5 rounded-lg border border-amber-300/70 bg-amber-50/60 px-3 py-2 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200">
              {locale === "fr"
                ? "Cochez la case ci-dessus pour activer l'enregistrement de vos médicaments, affections ou profils adultes. Vous pouvez révoquer ce consentement à tout moment."
                : "Check the box above before saving medications, conditions, or adult profiles. You can revoke this consent at any time."}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Patient Profiles */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="size-5 text-primary" />
            {t("profile.patientProfiles")}
          </CardTitle>
          <CardDescription>{t("profile.patientProfilesDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {patients.length === 0 && !showAddPatient && (
            <p className="text-sm text-muted-foreground">
              {t("profile.noProfiles")}
            </p>
          )}
          {patients.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-lg border p-3"
            >
              <div className="flex items-center gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{p.name}</span>
                    {p.is_default && (
                      <Badge variant="secondary">
                        {t("profile.defaultPatient")}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("profile.relationship")}:{" "}
                    {t(`profile.${p.relationship}`)}
                    {p.weight_kg && ` · ${p.weight_kg} kg`}
                    {p.age_years &&
                      ` · ${p.age_years} ${locale === "fr" ? "ans" : "yrs"}`}
                    {p.height_cm && ` · ${p.height_cm} cm`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!p.is_default && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="min-h-11"
                    onClick={() => handleSetDefault(p.id)}
                  >
                    {t("profile.setDefault")}
                  </Button>
                )}
                {confirmDeleteKey === `patient:${p.id}` ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="destructive"
                      className="min-h-11"
                      onClick={() => {
                        setConfirmDeleteKey(null);
                        void handleDeletePatient(p.id);
                      }}
                    >
                      {locale === "fr" ? "Confirmer" : "Confirm"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="min-h-11"
                      onClick={() => setConfirmDeleteKey(null)}
                    >
                      {t("profile.cancel")}
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="min-h-11 min-w-11"
                    aria-label={`${t("profile.deletePatient")}: ${p.name}`}
                    onClick={() => setConfirmDeleteKey(`patient:${p.id}`)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
          {showAddPatient && (
            <div className="herbarium-card space-y-3 p-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="pf-name">{t("profile.name")}</Label>
                  <Input
                    id="pf-name"
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    placeholder={
                      locale === "fr" ? "Marie Tremblay" : "Jane Doe"
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="pf-rel">{t("profile.relationship")}</Label>
                  <select
                    id="pf-rel"
                    value={pRel}
                    onChange={(e) => setPRel(e.target.value)}
                    className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <option value="self">{t("profile.self")}</option>
                    <option value="partner">{t("profile.partner")}</option>
                    <option value="parent">{t("profile.parent")}</option>
                    <option value="other">{t("profile.other")}</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="pf-weight">{t("profile.weightKg")}</Label>
                  <Input
                    id="pf-weight"
                    type="number"
                    value={pWeight}
                    onChange={(e) => setPWeight(e.target.value)}
                    placeholder="70"
                  />
                </div>
                <div>
                  <Label htmlFor="pf-age">{t("profile.ageYears")}</Label>
                  <Input
                    id="pf-age"
                    type="number"
                    min={18}
                    max={120}
                    value={pAge}
                    onChange={(e) => setPAge(e.target.value)}
                    placeholder="35"
                  />
                </div>
                <div>
                  <Label htmlFor="pf-height">{t("profile.heightCm")}</Label>
                  <Input
                    id="pf-height"
                    type="number"
                    value={pHeight}
                    onChange={(e) => setPHeight(e.target.value)}
                    placeholder="170"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" disabled={saving} onClick={handleAddPatient}>
                  {t("profile.save")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowAddPatient(false)}
                >
                  {t("profile.cancel")}
                </Button>
              </div>
            </div>
          )}
          {!showAddPatient && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAddPatient(true)}
            >
              <Plus className="size-4 mr-1" />
              {t("profile.addPatient")}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Health Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="size-5 text-destructive" />
            {t("profile.healthProfile")}
          </CardTitle>
          <CardDescription>{t("profile.healthProfileDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="pf-condition" className="mb-2 block">
              {t("profile.conditions")}
            </Label>
            <div className="flex flex-wrap gap-2 mb-2">
              {conditions.map((c, i) => (
                <Badge
                  key={c}
                  variant="secondary"
                  className="cursor-pointer"
                  aria-label={`${t("common.delete")} ${c}`}
                  render={<button type="button" />}
                  onClick={() => handleRemoveCondition(i)}
                >
                  {c} ×
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                id="pf-condition"
                value={newCondition}
                onChange={(e) => setNewCondition(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddCondition()}
                placeholder={t("profile.addCondition")}
                className="h-11"
              />
              <Button
                size="sm"
                variant="outline"
                className="h-11 min-w-11"
                aria-label={t("profile.addCondition")}
                onClick={handleAddCondition}
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </div>
          <div>
            <Label htmlFor="pf-allergy" className="mb-2 block">
              {t("profile.allergies")}
            </Label>
            <div className="flex flex-wrap gap-2 mb-2">
              {allergies.map((a, i) => (
                <Badge
                  key={a}
                  variant="secondary"
                  className="cursor-pointer"
                  aria-label={`${t("common.delete")} ${a}`}
                  render={<button type="button" />}
                  onClick={() => handleRemoveAllergy(i)}
                >
                  {a} ×
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                id="pf-allergy"
                value={newAllergy}
                onChange={(e) => setNewAllergy(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddAllergy()}
                placeholder={t("profile.addAllergy")}
                className="h-11"
              />
              <Button
                size="sm"
                variant="outline"
                className="h-11 min-w-11"
                aria-label={t("profile.addAllergy")}
                onClick={handleAddAllergy}
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Medications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Pill className="size-5 text-primary" />
            {t("profile.medications")}
          </CardTitle>
          <CardDescription>{t("profile.medicationsDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {medications.length === 0 && !showAddMed && (
            <p className="text-sm text-muted-foreground">
              {t("profile.noMedications")}
            </p>
          )}
          {medications.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between rounded-lg border p-3"
            >
              <div>
                <p className="font-medium">{m.drug_name}</p>
                <p className="text-xs text-muted-foreground">
                  {m.dosage && `${m.dosage}`}
                  {m.dosage && m.frequency && " · "}
                  {m.frequency && `${m.frequency}`}
                </p>
              </div>
              {confirmDeleteKey === `med:${m.id}` ? (
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="destructive"
                    className="min-h-11"
                    onClick={() => {
                      setConfirmDeleteKey(null);
                      void handleRemoveMedication(m.id);
                    }}
                  >
                    {locale === "fr" ? "Confirmer" : "Confirm"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-11"
                    onClick={() => setConfirmDeleteKey(null)}
                  >
                    {t("profile.cancel")}
                  </Button>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  className="min-h-11 min-w-11"
                  aria-label={`${t("profile.removeMedication")}: ${m.drug_name}`}
                  onClick={() => setConfirmDeleteKey(`med:${m.id}`)}
                >
                  <Trash2 className="size-4" />
                </Button>
              )}
            </div>
          ))}
          {showAddMed && (
            <div className="space-y-3 rounded-lg border p-4">
              <div>
                <Label htmlFor="pf-drug-name">{t("profile.drugName")}</Label>
                <Input
                  id="pf-drug-name"
                  value={medName}
                  onChange={(e) => setMedName(e.target.value)}
                  placeholder={locale === "fr" ? "Warfarine" : "Warfarin"}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="pf-dosage">{t("profile.dosage")}</Label>
                  <Input
                    id="pf-dosage"
                    value={medDosage}
                    onChange={(e) => setMedDosage(e.target.value)}
                    placeholder="5mg"
                  />
                </div>
                <div>
                  <Label htmlFor="pf-frequency">{t("profile.frequency")}</Label>
                  <Input
                    id="pf-frequency"
                    value={medFreq}
                    onChange={(e) => setMedFreq(e.target.value)}
                    placeholder={
                      locale === "fr" ? "Une fois par jour" : "Once daily"
                    }
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={handleAddMedication}
                >
                  {t("profile.save")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowAddMed(false)}
                >
                  {t("profile.cancel")}
                </Button>
              </div>
            </div>
          )}
          {!showAddMed && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => setShowAddMed(true)}
              >
                <Plus className="size-4 mr-1" />
                {t("profile.addMedication")}
              </Button>
              {medications.length > 0 && (
                <Link
                  href="/herb-drug-interactions#stack-checker"
                  onClick={() =>
                    writeSessionStack(
                      [],
                      medications.map((m) => m.drug_name)
                    )
                  }
                  className={buttonVariants({
                    size: "sm",
                    className: "min-h-11 gap-1.5",
                  })}
                >
                  <Layers className="size-4" aria-hidden="true" />
                  <span>
                    {locale === "fr"
                      ? "Vérifier mes médicaments enregistrés"
                      : "Screen my saved medications"}
                  </span>
                </Link>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dosage History */}
      {calculations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="size-5 text-primary" />
              {t("profile.dosageHistory")}
            </CardTitle>
            <CardDescription>{t("profile.dosageHistoryDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {calculations.map((c) => {
                const isQuarantined =
                  Boolean((c as { quarantined?: boolean }).quarantined) ||
                  c.formula_used === "fried_rule" ||
                  c.patient_age === null ||
                  c.patient_age < 18 ||
                  c.patient_age > 120;
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-lg border p-3 text-sm"
                  >
                    <div>
                      {isQuarantined ? (
                        <div className="space-y-1">
                          <Badge variant="outline" className="text-xs">
                            {t("profile.quarantinedHistoryBadge")}
                          </Badge>
                          <p className="text-xs text-muted-foreground">
                            {t("profile.quarantinedHistoryNotice")}
                          </p>
                        </div>
                      ) : (
                        <>
                          <p className="font-medium text-foreground">
                            {c.notes ? `${c.notes} — ` : ""}
                            {c.calculated_dose}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {c.formula_used === "adult_reference"
                              ? locale === "fr"
                                ? "Référence adulte (18+)"
                                : "Adult reference (18+)"
                              : c.formula_used}
                            {c.patient_weight_kg &&
                              ` · ${c.patient_weight_kg} kg`}
                            {c.patient_age != null &&
                              ` · ${c.patient_age} ${locale === "fr" ? "ans" : "yrs"}`}
                          </p>
                        </>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(c.created_at).toLocaleDateString(
                        locale === "fr" ? "fr-FR" : "en-US"
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
