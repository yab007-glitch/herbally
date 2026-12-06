import { publishedGuides, type Guide } from "./guides";

export interface GuideMatchInput {
  slug: string;
  interactions: ReadonlyArray<{ drug_name: string }>;
  sources: ReadonlyArray<{ source: string }>;
  pregnancySafe?: boolean | null;
  pregnancySafeOral?: boolean | null;
  nursingSafe?: boolean | null;
  symptomKeywords?: ReadonlyArray<string> | null;
  hasRegulatory?: boolean;
}

const BLOOD_THINNER_RE =
  /\b(warfarin|aspirin|clopidogrel|apixaban|rivaroxaban|heparin|anticoagulant|antiplatelet)\b/i;
const ANTIDEPRESSANT_RE =
  /\b(ssri|snri|antidepressant|fluoxetine|sertraline|trazodone|maoi)\b/i;
const DIABETES_RE =
  /\b(metformin|insulin|glipizide|glyburide|sulfonylurea|antidiabetic)\b/i;
const BP_RE =
  /\b(antihypertensive|lisinopril|enalapril|losartan|metoprolol|amlodipine|verapamil|furosemide|hydrochlorothiazide|hctz|diuretic|beta-blocker|calcium channel)\b/i;
const THYROID_RE = /\b(levothyroxine|synthroid|thyroid)\b/i;
const STATIN_RE =
  /\b(statin|atorvastatin|rosuvastatin|simvastatin|lovastatin|pravastatin)\b/i;
const CONTRACEPTIVE_RE =
  /\b(contraceptive|birth control|estrogen|ethinyl estradiol|progestin|levonorgestrel)\b/i;
const IMMUNOSUPPRESSANT_RE =
  /\b(cyclosporine|tacrolimus|sirolimus|everolimus|azathioprine|mycophenolate|immunosuppressant)\b/i;
const CHEMO_RE =
  /\b(chemotherapy|irinotecan|imatinib|tamoxifen|bortezomib|doxorubicin|paclitaxel|cisplatin|fluorouracil)\b/i;
const KIDNEY_RE = /\b(nephrotoxic|lithium|spironolactone|furosemide)\b/i;

/**
 * Select up to 3 published editorial guides relevant to a herb's safety profile,
 * interaction classes, sources, or symptom keywords so guides are linked contextually
 * from herb pages instead of remaining isolated in the sitemap.
 */
export function matchGuidesForHerb(input: GuideMatchInput): Guide[] {
  const all = publishedGuides();
  const bySlug = new Map(all.map((g) => [g.slug, g]));
  const picked: Guide[] = [];
  const push = (slug: string) => {
    if (picked.length >= 3) return;
    const g = bySlug.get(slug);
    if (g && !picked.some((p) => p.slug === slug)) picked.push(g);
  };

  const drugText = input.interactions.map((i) => i.drug_name).join(" | ");
  const hasLiverTox = input.sources.some((s) => s.source === "LiverTox");
  const hasHC =
    Boolean(input.hasRegulatory) ||
    input.sources.some((s) => s.source === "Health Canada");
  const keywords = (input.symptomKeywords ?? []).join(" ").toLowerCase();

  // Direct herb-specific safety guides (ordered to preserve warfarin + LiverTox parity)
  if (input.slug === "st-johns-wort") push("st-johns-wort-and-medications");
  if (input.slug === "ashwagandha") {
    push("ashwagandha-safety-thyroid-liver-interactions");
  }
  if (input.slug === "berberine") {
    push("berberine-drug-interactions-safety");
  }
  if (input.slug === "red-yeast-rice") {
    push("herbs-and-statins-cholesterol-medications");
  }
  if (input.slug === "green-tea") {
    push("herbal-teas-vs-standardized-extracts");
  }
  if (
    input.slug === "fenugreek" ||
    input.slug === "asteraceae-blessed-thistle"
  ) {
    push("breastfeeding-and-herbal-supplements");
  }
  if (input.slug === "licorice-root" || input.slug === "cranberry") {
    push("herbs-and-kidney-safety");
  }
  if (
    input.slug === "echinacea" ||
    input.slug === "astragalus" ||
    input.slug === "cats-claw"
  ) {
    push("herbs-and-immunosuppressants-transplant");
  }

  // Interaction class matches
  if (BLOOD_THINNER_RE.test(drugText)) {
    push("herbs-and-blood-thinners");
    push("herbs-to-stop-before-surgery");
  }
  if (IMMUNOSUPPRESSANT_RE.test(drugText)) {
    push("herbs-and-immunosuppressants-transplant");
  }
  if (STATIN_RE.test(drugText)) {
    push("herbs-and-statins-cholesterol-medications");
  }
  if (CONTRACEPTIVE_RE.test(drugText)) {
    push("herbs-and-birth-control-contraceptives");
  }
  if (CHEMO_RE.test(drugText)) {
    push("herbs-and-chemotherapy-cancer-treatments");
  }
  if (ANTIDEPRESSANT_RE.test(drugText)) push("herbs-and-antidepressants");
  if (DIABETES_RE.test(drugText)) push("herbs-and-diabetes-medications");
  if (BP_RE.test(drugText)) push("herbs-and-blood-pressure-medications");
  if (THYROID_RE.test(drugText)) push("herbs-and-thyroid-medications");
  if (KIDNEY_RE.test(drugText)) push("herbs-and-kidney-safety");

  if (hasLiverTox) push("liver-safety-and-herbal-supplements");
  if (input.slug === "turmeric" || input.slug === "curcumin") {
    push("turmeric-curcumin-drug-interactions-safety");
  }
  if (input.pregnancySafe === false || input.pregnancySafeOral === false) {
    push("pregnancy-and-herbal-teas");
  }
  if (input.nursingSafe === false) {
    push("breastfeeding-and-herbal-supplements");
  }
  if (/\b(sleep|insomnia|anxiety|stress|calm|nervine)\b/.test(keywords)) {
    push("herbs-for-sleep-and-anxiety");
  }
  if (hasHC) push("how-to-read-health-canada-npn");

  if (input.interactions.length > 0) push("how-to-check-an-interaction");
  push("how-to-read-herb-evidence");

  return picked.slice(0, 3);
}

/**
 * Select up to 3 published editorial guides relevant to a prescription
 * medication or drug class for cross-linking on `/medications/[drug]`.
 */
export function matchGuidesForMedication(drugName: string): Guide[] {
  const all = publishedGuides();
  const bySlug = new Map(all.map((g) => [g.slug, g]));
  const picked: Guide[] = [];
  const push = (slug: string) => {
    if (picked.length >= 3) return;
    const g = bySlug.get(slug);
    if (g && !picked.some((p) => p.slug === slug)) picked.push(g);
  };

  if (BLOOD_THINNER_RE.test(drugName)) {
    push("herbs-and-blood-thinners");
    push("herbs-to-stop-before-surgery");
  }
  if (IMMUNOSUPPRESSANT_RE.test(drugName)) {
    push("herbs-and-immunosuppressants-transplant");
  }
  if (STATIN_RE.test(drugName)) {
    push("herbs-and-statins-cholesterol-medications");
  }
  if (CONTRACEPTIVE_RE.test(drugName)) {
    push("herbs-and-birth-control-contraceptives");
  }
  if (CHEMO_RE.test(drugName)) {
    push("herbs-and-chemotherapy-cancer-treatments");
  }
  if (ANTIDEPRESSANT_RE.test(drugName)) push("herbs-and-antidepressants");
  if (DIABETES_RE.test(drugName)) push("herbs-and-diabetes-medications");
  if (BP_RE.test(drugName)) push("herbs-and-blood-pressure-medications");
  if (THYROID_RE.test(drugName)) push("herbs-and-thyroid-medications");
  if (KIDNEY_RE.test(drugName)) push("herbs-and-kidney-safety");
  if (/\b(hepatotoxic|liver|acetaminophen|paracetamol)\b/i.test(drugName)) {
    push("liver-safety-and-herbal-supplements");
  }
  if (
    /\b(sedative|benzodiazepine|barbiturate|cns|anesthetic|opioid)\b/i.test(
      drugName
    )
  ) {
    push("herbs-to-stop-before-surgery");
    push("herbs-for-sleep-and-anxiety");
  }
  push("how-to-check-an-interaction");
  push("how-to-read-health-canada-npn");

  return picked.slice(0, 3);
}
