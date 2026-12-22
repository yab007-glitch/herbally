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
  /\b(warfarin|aspirin|clopidogrel|apixaban|rivaroxaban|dabigatran|edoxaban|heparin|anticoagulant|antiplatelet)\b/i;
const DOAC_RE =
  /\b(apixaban|eliquis|rivaroxaban|xarelto|dabigatran|pradaxa|edoxaban|savaysa|doac)\b/i;
const WARFARIN_DOAC_RE =
  /\b(warfarin|coumadin|apixaban|eliquis|rivaroxaban|xarelto|dabigatran|pradaxa|edoxaban|savaysa|doac)\b/i;
const ANTIDEPRESSANT_RE =
  /\b(ssri|snri|antidepressant|fluoxetine|sertraline|trazodone|maoi)\b/i;
const LITHIUM_AED_RE =
  /\b(lithium|carbamazepine|tegretol|lamotrigine|lamictal|phenytoin|dilantin|valproate|valproic|depakote|divalproex|levetiracetam|oxcarbazepine|topiramate|anticonvulsant|antiepileptic|mood stabilizer)\b/i;
const SEDATIVE_CNS_RE =
  /\b(benzodiazepine|alprazolam|xanax|lorazepam|ativan|diazepam|valium|clonazepam|klonopin|triazolam|midazolam|clobazam|zolpidem|ambien|zopiclone|eszopiclone|opioid|morphine|oxycodone|hydromorphone|hydrocodone|fentanyl|codeine|tramadol|methadone|sedative|barbiturate|cns|anesthetic)\b/i;
const HEART_RHYTHM_RE =
  /\b(digoxin|lanoxin|amiodarone|sotalol|antiarrhythmic|nadolol|metoprolol|propranolol|carvedilol|atenolol|bisoprolol|beta-blocker)\b/i;
const STEROID_AUTOIMMUNE_RE =
  /\b(prednisone|prednisolone|methylprednisolone|dexamethasone|hydrocortisone|budesonide|corticosteroid|methotrexate|adalimumab|infliximab|etanercept|biologic|dmard|autoimmune)\b/i;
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
const KIDNEY_RE = /\b(nephrotoxic|spironolactone|furosemide)\b/i;
const GLP1_RE =
  /\b(semaglutide|ozempic|wegovy|rybelsus|tirzepatide|mounjaro|zepbound|liraglutide|dulaglutide|glp-1|glp1)\b/i;
const ADHD_STIMULANT_RE =
  /\b(methylphenidate|ritalin|concerta|amphetamine|adderall|lisdexamfetamine|vyvanse|dextroamphetamine|stimulant)\b/i;
const NSAID_APAP_RE =
  /\b(nsaid|nsaids|ibuprofen|naproxen|celecoxib|diclofenac|meloxicam|acetaminophen|paracetamol|tylenol)\b/i;
const PPI_RE =
  /\b(omeprazole|pantoprazole|esomeprazole|rabeprazole|lansoprazole|dexlansoprazole|proton pump|ppi)\b/i;
const ANTIBIOTIC_RE =
  /\b(antibiotic|antibiotics|ciprofloxacin|levofloxacin|fluoroquinolone|doxycycline|tetracycline|minocycline|clarithromycin|erythromycin|azithromycin|macrolide|metronidazole|linezolid|rifampin|rifampicin|amoxicillin)\b/i;
const CBD_DRUG_RE = /\b(clobazam|valproate|valproic|cannabidiol)\b/i;
const GRAPEFRUIT_DRUG_RE =
  /\b(simvastatin|lovastatin|felodipine|nifedipine|amiodarone|buspirone|triazolam|fexofenadine)\b/i;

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
  if (
    input.slug === "saw-palmetto" ||
    input.slug === "pygeum" ||
    input.slug === "nettle"
  ) {
    push("prostate-bph-herbs-saw-palmetto-nettle-pygeum-safety");
  }
  if (input.slug === "boswellia" || input.slug === "devils-claw") {
    push("joint-arthritis-herbs-boswellia-devils-claw-turmeric-safety");
  }
  if (input.slug === "berberine") {
    push("berberine-drug-interactions-safety");
  }
  if (input.slug === "red-yeast-rice") {
    push("herbs-and-statins-cholesterol-medications");
  }
  if (input.slug === "green-tea") {
    push("concentrated-green-tea-egcg-and-iron-liver-safety");
    push("herbal-teas-vs-standardized-extracts");
    push("iron-calcium-magnesium-herbs-absorption-spacing");
  }
  if (input.slug === "black-cohosh" || input.slug === "red-clover") {
    push("menopause-herbs-black-cohosh-and-red-clover");
  }
  if (input.slug === "butterbur") {
    push("migraine-herbs-feverfew-and-butterbur");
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
  if (input.slug === "cranberry" || input.slug === "uva-ursi") {
    push("urinary-tract-herbs-cranberry-d-mannose-uva-ursi-safety");
  }
  if (
    input.slug === "reishi" ||
    input.slug === "chaga" ||
    input.slug === "lions-mane" ||
    input.slug === "rhodiola" ||
    input.slug === "cordyceps" ||
    input.slug === "schisandra"
  ) {
    push("adaptogens-and-medicinal-mushrooms-reishi-chaga-lions-mane-safety");
  }
  if (input.slug === "licorice-root") {
    push("herbs-and-corticosteroids-autoimmune-medications");
    push("herbs-and-heart-rhythm-digoxin-beta-blockers");
  }
  if (
    input.slug === "echinacea" ||
    input.slug === "astragalus" ||
    input.slug === "cats-claw"
  ) {
    push("herbs-and-immunosuppressants-transplant");
    push("herbs-and-corticosteroids-autoimmune-medications");
    if (input.slug === "echinacea") {
      push("seasonal-cold-flu-herbs-echinacea-elderberry-quebec");
    }
  }
  if (input.slug === "elderberry" || input.slug === "andrographis") {
    push("seasonal-cold-flu-herbs-echinacea-elderberry-quebec");
  }
  if (input.slug === "citrus-paradisi") {
    push("grapefruit-cyp3a4-drug-interactions");
  }
  if (input.slug === "cbd-analgesic") {
    push("cbd-cannabidiol-drug-interactions-safety");
  }
  if (
    input.slug === "milk-thistle" ||
    input.slug === "artichoke" ||
    input.slug === "boldo-leaf" ||
    input.slug === "dandelion" ||
    input.slug === "chelidonium-majus"
  ) {
    push("liver-detox-herbs-myths-and-safety");
  }
  if (
    input.slug === "bitter-orange" ||
    input.slug === "corynanthe-yohimbe" ||
    input.slug === "ephedra-sinica" ||
    input.slug === "guarana-seed" ||
    input.slug === "velvet-bean"
  ) {
    push("herbs-and-adhd-stimulants");
  }
  if (
    input.slug === "peppermint" ||
    input.slug === "slippery-elm" ||
    input.slug === "marshmallow-root"
  ) {
    push("herbs-and-ppi-acid-reducers");
    if (input.slug === "peppermint") {
      push("digestive-herbs-peppermint-ginger-senna-laxative-safety");
    }
  }
  if (
    input.slug === "willow-bark" ||
    input.slug === "white-willow" ||
    input.slug === "meadowsweet"
  ) {
    push("herbs-and-nsaids-acetaminophen");
    push("joint-arthritis-herbs-boswellia-devils-claw-turmeric-safety");
  }
  if (input.slug === "feverfew") {
    push("migraine-herbs-feverfew-and-butterbur");
    push("herbs-and-nsaids-acetaminophen");
  }
  if (input.slug === "bitter-melon-metabolic" || input.slug === "gymnema") {
    push("herbs-and-glp1-ozempic-medications");
  }
  if (input.slug === "dong-quai") {
    push("warfarin-and-doacs-herbal-deep-dive");
  }
  if (
    input.slug === "horsetail" ||
    input.slug === "horsetail-equisetum" ||
    input.slug === "evening-primrose" ||
    input.slug === "sage"
  ) {
    push("herbs-and-lithium-mood-stabilizers-anticonvulsants");
    if (input.slug === "horsetail" || input.slug === "horsetail-equisetum") {
      push("biotin-horsetail-lab-test-interference-safety");
    }
  }
  if (
    input.slug === "valerian" ||
    input.slug === "kava" ||
    input.slug === "passionflower" ||
    input.slug === "skullcap" ||
    input.slug === "lemon-balm" ||
    input.slug === "kratom"
  ) {
    push("herbs-and-sedatives-benzodiazepines-opioids");
  }
  if (
    input.slug === "hawthorn" ||
    input.slug === "senna" ||
    input.slug === "senna-leaf" ||
    input.slug === "senna-pods"
  ) {
    push("herbs-and-heart-rhythm-digoxin-beta-blockers");
    if (input.slug !== "hawthorn") {
      push("digestive-herbs-peppermint-ginger-senna-laxative-safety");
    }
  }
  if (input.slug === "ginger") {
    push("digestive-herbs-peppermint-ginger-senna-laxative-safety");
  }
  if (input.slug === "goldenseal" || input.slug === "black-pepper") {
    push("cyp450-and-p-glycoprotein-herb-interactions");
  }
  if (
    input.slug === "comfrey" ||
    input.slug === "ephedra-sinica" ||
    input.slug === "chelidonium-majus" ||
    input.slug === "chaparral" ||
    input.slug === "gobernadora" ||
    input.slug === "pennyroyal" ||
    input.slug === "lamiaceae-pennyroyal" ||
    input.slug === "pennyroyal-american" ||
    input.slug === "germander" ||
    input.slug === "aconite" ||
    input.slug === "aconite-processed" ||
    input.slug === "monkshood" ||
    input.slug === "kava"
  ) {
    push("high-risk-and-quarantined-botanicals");
  }

  // Interaction class matches
  if (BLOOD_THINNER_RE.test(drugText)) {
    push("herbs-and-blood-thinners");
    push("herbs-to-stop-before-surgery");
  }
  if (DOAC_RE.test(drugText)) {
    push("warfarin-and-doacs-herbal-deep-dive");
  }
  if (IMMUNOSUPPRESSANT_RE.test(drugText)) {
    push("herbs-and-immunosuppressants-transplant");
  }
  if (STEROID_AUTOIMMUNE_RE.test(drugText)) {
    push("herbs-and-corticosteroids-autoimmune-medications");
  }
  if (HEART_RHYTHM_RE.test(drugText)) {
    push("herbs-and-heart-rhythm-digoxin-beta-blockers");
  }
  if (LITHIUM_AED_RE.test(drugText)) {
    push("herbs-and-lithium-mood-stabilizers-anticonvulsants");
  }
  if (SEDATIVE_CNS_RE.test(drugText)) {
    push("herbs-and-sedatives-benzodiazepines-opioids");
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
  if (GLP1_RE.test(drugText)) push("herbs-and-glp1-ozempic-medications");
  if (ADHD_STIMULANT_RE.test(drugText)) push("herbs-and-adhd-stimulants");
  if (NSAID_APAP_RE.test(drugText)) push("herbs-and-nsaids-acetaminophen");
  if (PPI_RE.test(drugText)) push("herbs-and-ppi-acid-reducers");
  if (ANTIBIOTIC_RE.test(drugText)) push("herbs-and-antibiotics");
  if (CBD_DRUG_RE.test(drugText)) {
    push("cbd-cannabidiol-drug-interactions-safety");
  }
  if (GRAPEFRUIT_DRUG_RE.test(drugText)) {
    push("grapefruit-cyp3a4-drug-interactions");
  }
  if (ANTIDEPRESSANT_RE.test(drugText)) push("herbs-and-antidepressants");
  if (DIABETES_RE.test(drugText)) {
    push("herbs-and-diabetes-medications");
    push("herbs-and-glp1-ozempic-medications");
  }
  if (BP_RE.test(drugText)) push("herbs-and-blood-pressure-medications");
  if (THYROID_RE.test(drugText)) {
    push("herbs-and-thyroid-medications");
    push("iron-calcium-magnesium-herbs-absorption-spacing");
  }
  if (KIDNEY_RE.test(drugText)) push("herbs-and-kidney-safety");

  if (hasLiverTox) push("liver-safety-and-herbal-supplements");
  if (input.slug === "turmeric" || input.slug === "curcumin") {
    push("turmeric-curcumin-drug-interactions-safety");
    push("herbal-supplement-quality-heavy-metals-adulteration");
    push("joint-arthritis-herbs-boswellia-devils-claw-turmeric-safety");
  }
  if (input.slug === "ashwagandha") {
    push("herbal-supplement-quality-heavy-metals-adulteration");
  }
  if (
    input.slug === "st-johns-wort" ||
    input.slug === "berberine" ||
    input.slug === "citrus-paradisi"
  ) {
    push("cyp450-and-p-glycoprotein-herb-interactions");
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
  if (hasHC) {
    push("how-to-read-health-canada-npn");
    push("quebec-npn-and-pharmacist-consultations");
  }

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
  if (WARFARIN_DOAC_RE.test(drugName)) {
    push("warfarin-and-doacs-herbal-deep-dive");
  }
  if (IMMUNOSUPPRESSANT_RE.test(drugName)) {
    push("herbs-and-immunosuppressants-transplant");
    push("cyp450-and-p-glycoprotein-herb-interactions");
  }
  if (STEROID_AUTOIMMUNE_RE.test(drugName)) {
    push("herbs-and-corticosteroids-autoimmune-medications");
  }
  if (CBD_DRUG_RE.test(drugName)) {
    push("cbd-cannabidiol-drug-interactions-safety");
  }
  if (LITHIUM_AED_RE.test(drugName)) {
    push("herbs-and-lithium-mood-stabilizers-anticonvulsants");
  }
  if (HEART_RHYTHM_RE.test(drugName)) {
    push("herbs-and-heart-rhythm-digoxin-beta-blockers");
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
  if (GLP1_RE.test(drugName)) push("herbs-and-glp1-ozempic-medications");
  if (ADHD_STIMULANT_RE.test(drugName)) push("herbs-and-adhd-stimulants");
  if (NSAID_APAP_RE.test(drugName)) push("herbs-and-nsaids-acetaminophen");
  if (PPI_RE.test(drugName)) push("herbs-and-ppi-acid-reducers");
  if (ANTIBIOTIC_RE.test(drugName)) {
    push("herbs-and-antibiotics");
    push("iron-calcium-magnesium-herbs-absorption-spacing");
  }
  if (GRAPEFRUIT_DRUG_RE.test(drugName)) {
    push("grapefruit-cyp3a4-drug-interactions");
  }
  if (ANTIDEPRESSANT_RE.test(drugName)) push("herbs-and-antidepressants");
  if (DIABETES_RE.test(drugName)) {
    push("herbs-and-diabetes-medications");
    push("herbs-and-glp1-ozempic-medications");
  }
  if (BP_RE.test(drugName)) push("herbs-and-blood-pressure-medications");
  if (THYROID_RE.test(drugName)) {
    push("herbs-and-thyroid-medications");
    push("iron-calcium-magnesium-herbs-absorption-spacing");
    push("biotin-horsetail-lab-test-interference-safety");
  }
  if (KIDNEY_RE.test(drugName) || /\blithium\b/i.test(drugName)) {
    push("herbs-and-kidney-safety");
  }
  if (/\b(hepatotoxic|liver|acetaminophen|paracetamol)\b/i.test(drugName)) {
    push("liver-safety-and-herbal-supplements");
    push("liver-detox-herbs-myths-and-safety");
  }
  if (SEDATIVE_CNS_RE.test(drugName)) {
    push("herbs-and-sedatives-benzodiazepines-opioids");
    push("herbs-to-stop-before-surgery");
    push("herbs-for-sleep-and-anxiety");
  }
  push("how-to-check-an-interaction");
  push("how-to-read-health-canada-npn");

  return picked.slice(0, 3);
}
