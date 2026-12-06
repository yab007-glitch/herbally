"use client";

import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Pill, Calculator } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";
import { normalizeDosage } from "@/lib/herbs/normalize-dosage";
import { canShowDoseCalculator } from "@/lib/data/dangerous-herb-slugs";

const DOSAGE_FORM_FR: Record<string, string> = {
  capsule: "gélule",
  capsules: "gélules",
  tablet: "comprimé",
  tablets: "comprimés",
  tincture: "teinture",
  tea: "tisane",
  extract: "extrait",
  standardized_extract: "extrait standardisé",
  liquid_extract: "extrait liquide",
  powder: "poudre",
  oil: "huile",
  essential_oil: "huile essentielle",
  topical: "usage topique",
  cream: "crème",
  ointment: "pommade",
  syrup: "sirop",
  lozenge: "pastille",
  decoction: "décoction",
  infusion: "infusion",
  poultice: "cataplasme",
  dried_herb: "plante séchée",
  dried_root: "racine séchée",
  root: "racine",
  leaf: "feuille",
  seed: "graine",
  drops: "gouttes",
};

function formatDosageFormLabel(raw: string, fr: boolean): string {
  const key = raw.trim().toLowerCase().replace(/\s+/g, "_");
  if (fr && DOSAGE_FORM_FR[key]) {
    return DOSAGE_FORM_FR[key];
  }
  return raw.replace(/_/g, " ").trim();
}

interface HerbDosagePanelProps {
  /** Name of the regulator behind this entry, when one exists. */
  regulatorName?: string | null;
  herb: {
    slug: string;
    dosage_forms?: string[] | null;
    dosage_adult?: string | null;
    preparation_notes?: string | null;
  };
}

export function HerbDosagePanel({ herb, regulatorName }: HerbDosagePanelProps) {
  const t = useTranslations();
  const fr = useLocale() === "fr";

  return (
    <div className="space-y-6">
      <Card className="herbarium-card overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <div className="flex size-9 items-center justify-center rounded-xl bg-info/10 text-info">
              <Pill className="size-5" aria-hidden="true" />
            </div>
            {t("herbDetail.dosageInfo")}
          </CardTitle>
          <CardDescription>{t("herbDetail.recommendedDosing")}</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {herb.dosage_forms && herb.dosage_forms.length > 0 && (
              <div>
                <dt className="text-sm font-medium text-foreground">
                  {t("herbDetail.forms")}
                </dt>
                <dd className="mt-1 text-sm capitalize text-muted-foreground">
                  {herb.dosage_forms
                    .map((form) => formatDosageFormLabel(form, fr))
                    .join(", ")}
                </dd>
              </div>
            )}
            {!herb.dosage_adult &&
              !(herb.dosage_forms && herb.dosage_forms.length > 0) &&
              regulatorName && (
                <div className="sm:col-span-2">
                  <dt className="text-sm font-medium text-foreground">
                    {t("herbDetail.adultDosage")}
                  </dt>
                  <dd className="mt-1 text-sm text-muted-foreground">
                    {t("herbDetail.noStatedDose", { source: regulatorName })}
                  </dd>
                </div>
              )}
            {herb.dosage_adult && (
              <div>
                <dt className="text-sm font-medium text-foreground">
                  {t("herbDetail.adultDosage")}
                </dt>
                <dd className="mt-1 text-sm text-muted-foreground">
                  {normalizeDosage(herb.dosage_adult)}
                </dd>
              </div>
            )}
            {herb.preparation_notes && (
              <div className="sm:col-span-2">
                <dt className="text-sm font-medium text-foreground">
                  {t("herbDetail.preparationNotes")}
                </dt>
                <dd className="mt-1 text-sm text-muted-foreground">
                  {herb.preparation_notes}
                </dd>
              </div>
            )}
          </dl>
          <p className="mt-4 text-xs text-muted-foreground">
            {t("herbDetail.adultOnlyNote")}
          </p>
        </CardContent>
      </Card>

      {canShowDoseCalculator(herb.slug, herb.dosage_adult) && (
        <div className="no-print flex justify-center">
          <Link
            href={`/calculator?herb=${herb.slug}`}
            rel="nofollow"
            className={cn(buttonVariants({ size: "lg" }), "rounded-full")}
          >
            <Calculator className="mr-2 size-4" aria-hidden="true" />
            {t("herbDetail.calculateDose")}
          </Link>
        </div>
      )}
    </div>
  );
}
