-- 00115_crosscheck_lethal_high_risk_remediation.sql
-- Nov 22 Full Cross-Check Remediation — Batch 2: Lethal & High-Risk Pages
--
-- Bilingual (EN + FR) clinical remediation covering:
--   1. Newly quarantined IARC Group 1 / safrole botanical (betel-leaf)
--   2. Missing contraindications, name typos, and 8 Part-3 quarantined slugs skipped by 00093
--   3. Reversed aconite-processed + Antiarrhythmics interaction correction
--   4. Unquarantined high-risk botanicals (LiverTox A/B/C, TGA anaphylaxis, pediatric oil
--      toxicity, oxalate nephropathy, hydroquinone/estragole/thujone/cyanogenic/anthraquinone
--      caps, iodine/heavy-metal limits, G6PD favism, serotonin syndrome, Reye's syndrome)
--   5. Syncing both safety and dosage FAQs + scrubbing contradictory PubMed monograph notes
--
-- Guardrails:
--   - NEVER sets provenance.review_status = 'human_reviewed' (always 'needs_re_review')
--   - PG16-safe (zero lookbehinds, balanced BEGIN/COMMIT, 100% idempotent)
--   - Enqueues every touched slug in public.herb_bundle_dirty and refreshes precomputed bundles

BEGIN;

CREATE TEMP TABLE IF NOT EXISTS pg_temp.touched_herbs_00115 (
  slug text PRIMARY KEY
) ON COMMIT DROP;

CREATE OR REPLACE FUNCTION pg_temp.remediate_herb_00115(
  p_slug text,
  p_name_en text DEFAULT NULL,
  p_name_fr text DEFAULT NULL,
  p_dosage_en text DEFAULT NULL,
  p_dosage_fr text DEFAULT NULL,
  p_pregnancy_safe boolean DEFAULT NULL,
  p_nursing_safe boolean DEFAULT NULL,
  p_contraindications_en text[] DEFAULT NULL,
  p_contraindications_fr text[] DEFAULT NULL,
  p_side_effects_en text[] DEFAULT NULL,
  p_side_effects_fr text[] DEFAULT NULL,
  p_modern_uses_en text[] DEFAULT NULL,
  p_modern_uses_fr text[] DEFAULT NULL,
  p_traditional_uses_en text[] DEFAULT NULL,
  p_traditional_uses_fr text[] DEFAULT NULL,
  p_faq_safety_en text DEFAULT NULL,
  p_faq_safety_fr text DEFAULT NULL,
  p_faq_dosage_en text DEFAULT NULL,
  p_faq_dosage_fr text DEFAULT NULL,
  p_review_note text DEFAULT 'Nov 22 cross-check Batch 2 lethal/high-risk safety remediation'
) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_id uuid;
  v_fr jsonb;
  v_label text;
BEGIN
  SELECT id, name INTO v_id, v_label FROM public.herbs WHERE slug = p_slug;
  IF v_id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO pg_temp.touched_herbs_00115 (slug) VALUES (p_slug) ON CONFLICT DO NOTHING;

  SELECT COALESCE(translations->'fr', '{}'::jsonb) INTO v_fr FROM public.herbs WHERE id = v_id;

  IF p_name_fr IS NOT NULL THEN
    v_fr := v_fr || jsonb_build_object('name', p_name_fr);
  END IF;
  IF p_dosage_fr IS NOT NULL THEN
    v_fr := v_fr || jsonb_build_object('dosage_adult', p_dosage_fr);
  END IF;
  IF p_contraindications_fr IS NOT NULL THEN
    v_fr := v_fr || jsonb_build_object('contraindications', to_jsonb(p_contraindications_fr));
  END IF;
  IF p_side_effects_fr IS NOT NULL THEN
    v_fr := v_fr || jsonb_build_object('side_effects', to_jsonb(p_side_effects_fr));
  END IF;
  IF p_modern_uses_fr IS NOT NULL THEN
    v_fr := v_fr || jsonb_build_object('modern_uses', to_jsonb(p_modern_uses_fr));
  END IF;
  IF p_traditional_uses_fr IS NOT NULL THEN
    v_fr := v_fr || jsonb_build_object('traditional_uses', to_jsonb(p_traditional_uses_fr));
  END IF;

  UPDATE public.herbs
  SET
    name = COALESCE(p_name_en, name),
    dosage_adult = COALESCE(p_dosage_en, dosage_adult),
    pregnancy_safe = COALESCE(p_pregnancy_safe, pregnancy_safe),
    nursing_safe = COALESCE(p_nursing_safe, nursing_safe),
    contraindications = COALESCE(p_contraindications_en, contraindications),
    side_effects = COALESCE(p_side_effects_en, side_effects),
    modern_uses = COALESCE(p_modern_uses_en, modern_uses),
    traditional_uses = COALESCE(p_traditional_uses_en, traditional_uses),
    translations = jsonb_set(COALESCE(translations, '{}'::jsonb), '{fr}', v_fr, true),
    provenance = (COALESCE(provenance, '{}'::jsonb) - 'last_verified_at') || jsonb_build_object(
      'review_status', 'needs_re_review',
      'review_notes', p_review_note || ' (2026-12-08); awaiting personal human sign-off.'
    ),
    updated_at = now()
  WHERE id = v_id;

  IF p_faq_safety_en IS NOT NULL THEN
    UPDATE public.herb_faqs
    SET
      answer = p_faq_safety_en,
      translations = CASE
        WHEN p_faq_safety_fr IS NOT NULL THEN
          jsonb_set(
            CASE
              WHEN jsonb_typeof(COALESCE(translations, '{}'::jsonb)->'fr') = 'object'
                THEN COALESCE(translations, '{}'::jsonb)
              ELSE COALESCE(translations, '{}'::jsonb) || '{"fr":{}}'::jsonb
            END,
            '{fr,answer}',
            to_jsonb(p_faq_safety_fr),
            true
          )
        ELSE translations
      END
    WHERE herb_id = v_id AND category = 'safety';

    IF NOT FOUND THEN
      UPDATE public.herb_faqs
      SET
        answer = p_faq_safety_en,
        category = 'safety',
        translations = jsonb_build_object('fr', jsonb_build_object(
          'question', 'Qui devrait éviter ' || COALESCE(p_name_fr, v_fr->>'name', v_label) || ' ?',
          'answer', COALESCE(p_faq_safety_fr, p_faq_safety_en)
        ))
      WHERE herb_id = v_id
        AND question = 'Who should avoid ' || COALESCE(p_name_en, v_label) || '?';

      IF NOT FOUND THEN
        INSERT INTO public.herb_faqs (herb_id, question, answer, category, sort_order, translations)
        VALUES (
          v_id,
          'Who should avoid ' || COALESCE(p_name_en, v_label) || '?',
          p_faq_safety_en,
          'safety',
          2,
          jsonb_build_object('fr', jsonb_build_object(
            'question', 'Qui devrait éviter ' || COALESCE(p_name_fr, v_fr->>'name', v_label) || ' ?',
            'answer', COALESCE(p_faq_safety_fr, p_faq_safety_en)
          ))
        );
      END IF;
    END IF;
  END IF;

  IF p_faq_dosage_en IS NOT NULL THEN
    UPDATE public.herb_faqs
    SET
      answer = p_faq_dosage_en,
      translations = CASE
        WHEN p_faq_dosage_fr IS NOT NULL THEN
          jsonb_set(
            CASE
              WHEN jsonb_typeof(COALESCE(translations, '{}'::jsonb)->'fr') = 'object'
                THEN COALESCE(translations, '{}'::jsonb)
              ELSE COALESCE(translations, '{}'::jsonb) || '{"fr":{}}'::jsonb
            END,
            '{fr,answer}',
            to_jsonb(p_faq_dosage_fr),
            true
          )
        ELSE translations
      END
    WHERE herb_id = v_id AND category = 'dosage';

    IF NOT FOUND THEN
      UPDATE public.herb_faqs
      SET
        answer = p_faq_dosage_en,
        category = 'dosage',
        translations = jsonb_build_object('fr', jsonb_build_object(
          'question', 'Quelle est la posologie de ' || COALESCE(p_name_fr, v_fr->>'name', v_label) || ' ?',
          'answer', COALESCE(p_faq_dosage_fr, p_faq_dosage_en)
        ))
      WHERE herb_id = v_id
        AND question = 'What is the dosage of ' || COALESCE(p_name_en, v_label) || '?';

      IF NOT FOUND THEN
        INSERT INTO public.herb_faqs (herb_id, question, answer, category, sort_order, translations)
        VALUES (
          v_id,
          'What is the dosage of ' || COALESCE(p_name_en, v_label) || '?',
          p_faq_dosage_en,
          'dosage',
          1,
          jsonb_build_object('fr', jsonb_build_object(
            'question', 'Quelle est la posologie de ' || COALESCE(p_name_fr, v_fr->>'name', v_label) || ' ?',
            'answer', COALESCE(p_faq_dosage_fr, p_faq_dosage_en)
          ))
        );
      END IF;
    END IF;
  END IF;
END $$;

-- =====================================================================
-- SECTION 1: Quarantined Toxic Botanicals (Newly Added, Skipped by 00093,
--            and Concrete Toxicology Contraindication Backfills)
-- =====================================================================

-- 1.1 Betel Leaf (IARC Group 1 betel quid carcinogen + Group 2B safrole)
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'betel-leaf',
  p_dosage_en := 'No safe self-administered medicinal dose — betel quid chewing is an IARC Group 1 human carcinogen and Piper betle essential oil contains safrole (IARC Group 2B).',
  p_dosage_fr := 'Aucune dose médicinale sûre en automédication — la chique de bétel est cancérogène pour l''humain (groupe 1 CIRC) et l''huile essentielle de Piper betle contient du safrole (groupe 2B CIRC).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Chewing betel quid (betel leaf with areca nut and slaked lime, with or without tobacco) is classified by IARC as a Group 1 human carcinogen causing oral, pharyngeal, and esophageal cancers.',
    'Piper betle volatile oil contains safrole (IARC Group 2B hepatocarcinogen); avoid concentrated extracts and habitual quid chewing.',
    'Not for self-administration in any population; seek dental/medical screening for persistent oral lesions.'
  ],
  p_contraindications_fr := ARRAY[
    'La chique de bétel (feuille de bétel avec noix d''arec et chaux, avec ou sans tabac) est classée cancérogène humain de groupe 1 par le CIRC (cancers buccaux, pharyngés et œsophagiens).',
    'L''huile essentielle de Piper betle contient du safrole (cancérogène hépatique groupe 2B CIRC) ; éviter extraits concentrés et mastication habituelle.',
    'Impropre à l''automédication dans toute population.'
  ],
  p_modern_uses_en := ARRAY['No established safe clinical self-care indication (carcinogenic betel quid association)'],
  p_modern_uses_fr := ARRAY['Aucune indication clinique sûre en automédication (associée à la chique de bétel cancérogène)'],
  p_faq_safety_en := 'Betel leaf chewed in betel quid (with or without tobacco) is classified by IARC as a Group 1 human carcinogen causing oral, pharyngeal, and esophageal cancer, and Piper betle oil contains safrole (IARC Group 2B). Avoid habitual chewing and concentrated extracts.',
  p_faq_safety_fr := 'La chique de bétel (avec ou sans tabac) est classée cancérogène humain de groupe 1 par le CIRC et l''huile essentielle contient du safrole (groupe 2B). Éviter la mastication habituelle et les extraits concentrés.',
  p_faq_dosage_en := 'No safe therapeutic dose is established. Do not chew betel quid or self-dose concentrated Piper betle extracts.',
  p_faq_dosage_fr := 'Aucune dose thérapeutique sûre n''est établie. Ne pas chiquer le bétel ni s''automédiquer avec des extraits concentrés.',
  p_review_note := 'Quarantined betel-leaf per IARC Group 1 betel-quid & Group 2B safrole evidence'
);

-- 1.2 Yohimbe (fix "yohimba" typo + concrete cardiotoxic/EFSA/HC contraindications)
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'corynanthe-yohimbe',
  p_name_en := 'Yohimbe',
  p_name_fr := 'Yohimbé',
  p_dosage_en := 'No safe self-administered bark dose — EFSA concluded no safe daily intake can be established and prohibited yohimbe bark in EU foods/supplements; yohimbine is prescription-only in Canada.',
  p_dosage_fr := 'Aucune dose sûre en automédication — l''EFSA a interdit l''écorce de yohimbé dans les compléments en Europe et la yohimbine est sur ordonnance au Canada.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Severe cardiovascular hazard: hypertensive crisis, tachycardia, arrhythmias, myocardial ischemia, and seizures; EFSA prohibits yohimbe bark in foods/supplements.',
    'Contraindicated with MAOIs, tricyclic antidepressants, SSRIs, stimulants, or antihypertensives, and in cardiovascular, renal, hepatic, or psychiatric disorders.',
    'Prescription yohimbine HCl is distinct from unstandardized bark supplements (which frequently mislabel alkaloid content).'
  ],
  p_contraindications_fr := ARRAY[
    'Risque cardiovasculaire grave : crise hypertensive, tachycardie, arythmies, ischémie myocardique et convulsions ; interdite dans les compléments en Europe (EFSA).',
    'Contre-indiquée avec les IMAO, antidépresseurs, stimulants, antihypertenseurs et en cas de maladie cardiovasculaire, rénale, hépatique ou psychiatrique.',
    'La yohimbine sur ordonnance (Canada) est distincte des écorces non standardisées.'
  ],
  p_review_note := 'Fixed yohimba->Yohimbe typo and added EFSA/Health Canada cardiovascular & MAOI contraindications'
);

-- 1.3 Eight quarantined Part-3 botanicals skipped by 00093
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'stillingia-root',
  p_dosage_en := 'No safe self-administered dose — fresh root contains caustic phorbol diterpene esters causing mucosal blistering and violent purging.',
  p_dosage_fr := 'Aucune dose sûre en automédication — la racine fraîche renferme des esters de phorbol caustiques provoquant brûlures muqueuses et vomissements violents.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains caustic phorbol diterpene esters and acrid resins causing severe oral/GI blistering, violent emesis, diarrhea, and collapse.',
    'No established safe human oral dose; do not ingest or prepare home remedies.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient des esters diterpéniques caustiques provoquant brûlures muqueuses, vomissements violents, diarrhées et collapsus.',
    'Aucune dose orale sûre établie ; ne pas ingérer.'
  ],
  p_modern_uses_en := ARRAY['No established clinical self-care indication (caustic toxic plant)'],
  p_modern_uses_fr := ARRAY['Aucune indication clinique en automédication (plante caustique toxique)'],
  p_faq_safety_en := 'Stillingia root contains caustic phorbol diterpene esters causing mucosal blistering, violent purging, and collapse. Do not ingest in any unstandardized preparation.',
  p_faq_safety_fr := 'La racine de stillingia renferme des esters caustiques provoquant brûlures et vomissements sévères. Ne pas ingérer.',
  p_faq_dosage_en := 'No safe self-administered dose exists; do not ingest.',
  p_faq_dosage_fr := 'Aucune dose sûre en automédication ; ne pas ingérer.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'vinca-major',
  p_dosage_en := 'No safe self-administered dose — contains vasoactive/cytotoxic Vinca indole alkaloids without standardized safe OTC dosing.',
  p_dosage_fr := 'Aucune dose sûre en automédication — contient des alcaloïdes indoliques de Vinca sans posologie sûre établie.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains potent indole alkaloids (vincamine-related) risking profound hypotension, GI distress, and hematologic/neurologic toxicity.',
    'Avoid in hypotension, cardiovascular disease, or alongside antihypertensives or anticoagulants; do not self-dose.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient des alcaloïdes indoliques exposant à une hypotension marquée et une toxicité sans dose sûre établie.',
    'À éviter absolument en automédication, notamment sous antihypertenseurs ou anticoagulants.'
  ],
  p_modern_uses_en := ARRAY['No established clinical self-care indication (unstandardized Vinca alkaloids)'],
  p_modern_uses_fr := ARRAY['Aucune indication clinique en automédication (alcaloïdes de Vinca non standardisés)'],
  p_faq_safety_en := 'Greater periwinkle (Vinca major) contains vasoactive Vinca alkaloids without safe self-care standardization and risks severe hypotension and systemic toxicity.',
  p_faq_safety_fr := 'La grande pervenche (Vinca major) contient des alcaloïdes indoliques exposant à une hypotension et une toxicité en automédication.',
  p_faq_dosage_en := 'No safe self-administered dose exists; do not self-dose.',
  p_faq_dosage_fr := 'Aucune dose sûre en automédication.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'wild-indigo-root',
  p_dosage_en := 'No safe self-administered dose — contains toxic quinolizidine alkaloids (cytisine, anagyrine) risking emesis and respiratory paralysis.',
  p_dosage_fr := 'Aucune dose sûre en automédication — contient des alcaloïdes quinolizidiniques toxiques (cytisine, anagyrine).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains cytisine and anagyrine quinolizidine alkaloids causing severe nausea, vomiting, tachycardia, and respiratory paralysis in overdose.',
    'Do not ingest crude root or unstandardized extracts.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient de la cytisine et de l''anagyrine pouvant causer vomissements sévères, tachycardie et paralysie respiratoire.',
    'Ne pas ingérer la racine brute ou des extraits non standardisés.'
  ],
  p_modern_uses_en := ARRAY['No established clinical self-care indication (toxic quinolizidine alkaloids)'],
  p_modern_uses_fr := ARRAY['Aucune indication clinique en automédication (alcaloïdes toxiques)'],
  p_faq_safety_en := 'Wild indigo root (Baptisia tinctoria) contains toxic quinolizidine alkaloids (cytisine, anagyrine) that can cause severe vomiting, teratogenicity, and respiratory paralysis.',
  p_faq_safety_fr := 'Le baptisia (Baptisia tinctoria) contient de la cytisine et de l''anagyrine toxiques pouvant provoquer vomissements sévères et paralysie respiratoire.',
  p_faq_dosage_en := 'No safe self-administered dose exists; do not ingest.',
  p_faq_dosage_fr := 'Aucune dose sûre en automédication ; ne pas ingérer.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'lycopodium-clavatum',
  p_dosage_en := 'No safe internal oral dose — aerial herb contains neurotoxic Lycopodium alkaloids (distinct from inert external spores).',
  p_dosage_fr := 'Aucune dose orale sûre — la plante aérienne contient des alcaloïdes neurotoxiques (distincts des spores externes).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Whole herb contains neurotoxic Lycopodium alkaloids (lycopodine, clavatine) with cholinesterase-inhibiting and convulsant hazards.',
    'Do not ingest aerial parts internally; avoid inhaling spores (flammable and granuloma risk on open wounds).'
  ],
  p_contraindications_fr := ARRAY[
    'Les parties aériennes contiennent des alcaloïdes neurotoxiques (lycopodine) exposant à une toxicité neurologique.',
    'Ne pas ingérer par voie orale ; éviter d''appliquer les spores sur des plaies ouvertes.'
  ],
  p_modern_uses_en := ARRAY['No established safe oral self-care indication (neurotoxic alkaloids)'],
  p_modern_uses_fr := ARRAY['Aucune indication orale sûre en automédication (alcaloïdes neurotoxiques)'],
  p_faq_safety_en := 'Whole clubmoss herb (Lycopodium clavatum) contains neurotoxic alkaloids and is unsafe for internal ingestion.',
  p_faq_safety_fr := 'La plante entière de lycopode renferme des alcaloïdes neurotoxiques et est dangereuse par voie orale.',
  p_faq_dosage_en := 'No safe oral dose exists; do not ingest.',
  p_faq_dosage_fr := 'Aucune dose orale sûre ; ne pas ingérer.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'veronica-virginica',
  p_dosage_en := 'No safe self-administered dose — violent emetic-cathartic lacking modern human safety data.',
  p_dosage_fr := 'Aucune dose sûre en automédication — émétique et purgatif violent dépourvu de données de sécurité modernes.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Obsolete violent emetic and cathartic causing severe hemorrhagic gastroenteritis, cramping, and dehydration.',
    'No established safe human dose; do not ingest.'
  ],
  p_contraindications_fr := ARRAY[
    'Émétique et purgatif violent obsolète provoquant gastro-entérite hémorragique sévère et déshydratation.',
    'Aucune dose humaine sûre établie ; ne pas ingérer.'
  ],
  p_modern_uses_en := ARRAY['No established clinical self-care indication (violent cathartic toxin)'],
  p_modern_uses_fr := ARRAY['Aucune indication clinique en automédication (purgatif toxique)'],
  p_faq_safety_en := 'Culver''s root (Veronicastrum virginicum) causes severe hemorrhagic vomiting and diarrhea and has no safe self-administered dose.',
  p_faq_safety_fr := 'La véronique de Virginie provoque vomissements et diarrhées hémorragiques sévères et n''a aucune dose sûre.',
  p_faq_dosage_en := 'No safe self-administered dose exists; do not ingest.',
  p_faq_dosage_fr := 'Aucune dose sûre en automédication ; ne pas ingérer.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'leptandra-virginica',
  p_dosage_en := 'No safe self-administered dose — violent emetic-cathartic lacking modern human safety data.',
  p_dosage_fr := 'Aucune dose sûre en automédication — émétique et purgatif violent dépourvu de données de sécurité modernes.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Fresh or crude rhizome causes violent abdominal cramping, profuse vomiting, and bloody diarrhea.',
    'No established safe non-homeopathic oral dose; do not ingest.'
  ],
  p_contraindications_fr := ARRAY[
    'Le rhizome brut provoque crampes sévères, vomissements violents et diarrhées sanglantes.',
    'Aucune dose orale sûre établie ; ne pas ingérer.'
  ],
  p_modern_uses_en := ARRAY['No established clinical self-care indication (violent cathartic toxin)'],
  p_modern_uses_fr := ARRAY['Aucune indication clinique en automédication (purgatif toxique)'],
  p_faq_safety_en := 'Leptandra virginica (Culver''s root) causes violent GI cramping and bloody diarrhea and must not be ingested.',
  p_faq_safety_fr := 'Leptandra virginica provoque crampes et diarrhées sanglantes graves ; ne pas ingérer.',
  p_faq_dosage_en := 'No safe self-administered dose exists; do not ingest.',
  p_faq_dosage_fr := 'Aucune dose sûre en automédication ; ne pas ingérer.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'colchicum-autumnale-herb',
  p_dosage_en := 'No safe herbal dose — contains lethal colchicine with no specific antidote; fatal multiorgan failure and marrow aplasia occur from foraging look-alike wild garlic.',
  p_dosage_fr := 'Aucune dose sûre — contient de la colchicine mortelle sans antidote spécifique ; confusion fréquente et fatale avec l''ail des ours.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains lethal antimitotic colchicine with an extremely narrow margin and NO specific antidote; causes delayed refractory shock, multiorgan failure, and bone-marrow aplasia.',
    'Frequently mistaken for edible wild garlic (Allium ursinum) with fatal outcomes — contact Poison Control immediately after any ingestion.',
    'Prescription pharmaceutical colchicine is strictly distinct and dosed only under medical supervision.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient de la colchicine mortelle sans antidote spécifique, provoquant choc réfractaire, défaillance multiviscérale et aplasie médullaire.',
    'Confusion fréquente et mortelle avec l''ail des ours — contacter immédiatement un centre antipoison en cas d''ingestion.',
    'La colchicine pharmaceutique sur ordonnance est strictement distincte de la plante brute.'
  ],
  p_modern_uses_en := ARRAY['No established herbal self-care indication (lethal colchicine poison)'],
  p_modern_uses_fr := ARRAY['Aucune indication en automédication (poison mortel à colchicine)'],
  p_faq_safety_en := 'Autumn crocus (Colchicum autumnale) contains lethal colchicine with no specific antidote. Any ingestion is a medical emergency — call Poison Control or 911 immediately.',
  p_faq_safety_fr := 'La colchique d''automne contient de la colchicine mortelle sans antidote spécifique. Toute ingestion est une urgence médicale (911 / centre antipoison).',
  p_faq_dosage_en := 'No safe herbal dose exists; never ingest any part of the plant.',
  p_faq_dosage_fr := 'Aucune dose sûre n''existe ; ne jamais ingérer.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'datura-stramonium',
  p_dosage_en := 'No safe self-administered dose — unpredictable levels of atropine and scopolamine cause fatal anticholinergic delirium, hyperthermia, seizures, and coma.',
  p_dosage_fr := 'Aucune dose sûre en automédication — taux imprévisibles d''atropine et de scopolamine causant délire anticholinergique grave, convulsions et coma.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains highly variable, potentially fatal concentrations of tropane alkaloids (atropine, scopolamine, hyoscyamine) across seeds, leaves, and flowers.',
    'Causes acute anticholinergic toxidrome (agitated delirium, hallucinations, tachycardia, urinary retention, hyperthermia, seizures, respiratory arrest).',
    'No safe home or herbal use; contact Poison Control immediately after any exposure.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient des concentrations très variables et potentiellement mortelles d''atropine et de scopolamine dans les graines, feuilles et fleurs.',
    'Provoque un syndrome anticholinergique aigu (délire, hallucinations, tachycardie, hyperthermie, convulsions, arrêt respiratoire).',
    'Aucun usage domestique sûr ; contacter un centre antipoison en cas d''exposition.'
  ],
  p_modern_uses_en := ARRAY['No established clinical self-care indication (lethal tropane-alkaloid poison)'],
  p_modern_uses_fr := ARRAY['Aucune indication clinique en automédication (poison aux alcaloïdes tropaniques)'],
  p_faq_safety_en := 'Jimsonweed (Datura stramonium) is a lethal tropane-alkaloid poison causing severe anticholinergic delirium, seizures, and coma. Call Poison Control or 911 immediately if ingested.',
  p_faq_safety_fr := 'La datura stramoine est un poison mortel aux alcaloïdes tropaniques provoquant délire grave, convulsions et coma. Appeler le centre antipoison ou le 911 en cas d''ingestion.',
  p_faq_dosage_en := 'No safe self-administered dose exists; never ingest.',
  p_faq_dosage_fr := 'Aucune dose sûre en automédication ; ne jamais ingérer.'
);

-- 1.4 Concrete toxicology contraindications & clarifications on high-profile quarantined plants
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'aconite-processed',
  p_contraindications_en := ARRAY[
    'Contains lethal aconitine cardiotoxins and neurotoxins with NO specific antidote; even processed roots have caused fatal refractory ventricular arrhythmias and perioral paresthesia.',
    'Do not ingest or prepare home decoctions; contact Poison Control or emergency services immediately after any exposure.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient de l''aconitine, cardiotoxine et neurotoxine mortelle sans antidote spécifique ; même les racines traitées ont provoqué des arythmies ventriculaires fatales.',
    'Ne jamais ingérer ni préparer de décoction maison ; contacter immédiatement un centre antipoison ou le 911 en cas d''exposition.'
  ],
  p_review_note := 'Added no-antidote & refractory arrhythmia contraindications on aconite-processed'
);

-- Fix reversed aconite-processed + Antiarrhythmics interaction in public.drug_interactions
UPDATE public.drug_interactions di
SET
  severity = 'contraindicated'::public.interaction_severity,
  description = 'Aconite (aconitine) is a lethal sodium-channel cardiotoxin capable of triggering refractory ventricular tachycardia, torsades de pointes, and cardiac arrest. Never combine aconite with antiarrhythmic medications; antiarrhythmic drugs (such as amiodarone, lidocaine, or flecainide) are used only in emergency hospital care to manage aconite poisoning.',
  mechanism = 'Aconitine binds persistently to voltage-gated sodium channels (NaV1.5), delaying repolarization and triggering malignant arrhythmias that are often refractory to standard antiarrhythmics.',
  translations = jsonb_set(
    COALESCE(di.translations, '{}'::jsonb),
    '{fr}',
    COALESCE(di.translations->'fr', '{}'::jsonb) || jsonb_build_object(
      'description', 'L''aconit (aconitine) est une cardiotoxine mortelle pouvant déclencher des arythmies ventriculaires réfractaires et un arrêt cardiaque. Ne jamais associer l''aconit à des antiarythmiques ; ceux-ci ne relèvent que de la réanimation hospitalière d''une intoxication.',
      'mechanism', 'L''aconitine se lie de façon prolongée aux canaux sodiques voltage-dépendants (NaV1.5), prolongeant la dépolarisation et déclenchant des arythmies malignes souvent réfractaires.'
    ),
    true
  ),
  updated_at = now()
FROM public.herbs h
WHERE di.herb_id = h.id
  AND h.slug = 'aconite-processed'
  AND lower(di.drug_name) LIKE '%antiarrhythmic%';

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'digitalis-purpurea-herb',
  p_contraindications_en := ARRAY[
    'Crude Digitalis purpurea contains cardiotoxic digitoxin (5–7 day half-life, hepatic clearance); fatal ventricular arrhythmias, hyperkalemia, and heart block occur from unstandardized ingestion.',
    'Prescription digoxin (derived industrially from Digitalis lanata, not crude D. purpurea leaf) requires clinician-supervised serum monitoring; patients prescribed digoxin must NEVER stop it abruptly or combine it with crude foxglove.',
    'Hypokalemia, hypomagnesemia, and comfrey look-alike foraging mistakes markedly increase lethal cardiotoxicity.'
  ],
  p_contraindications_fr := ARRAY[
    'Digitalis purpurea brute contient de la digitoxine cardiotoxique (demi-vie de 5 à 7 jours) exposant à arythmies mortelles, hyperkaliémie et bloc cardiaque.',
    'La digoxine sur ordonnance (extraite de Digitalis lanata et non de la feuille brute) relève uniquement du suivi médical ; ne jamais arrêter un traitement prescrit sans avis ni l''associer à la plante.',
    'L''hypokaliémie, l''hypomagnésémie et la confusion avec la consoude augmentent fortement le risque mortel.'
  ],
  p_review_note := 'Distinguished D. purpurea digitoxin from prescribed D. lanata digoxin & added electrolyte/foraging warnings'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'digitalis-lanata-herb',
  p_contraindications_en := ARRAY[
    'Grecian foxglove (Digitalis lanata) is 2–4x more cardiotoxic than D. purpurea and is the industrial source of prescription digoxin; crude plant ingestion causes fatal ventricular arrhythmias and hyperkalemia.',
    'Never combine crude foxglove with prescribed digoxin, diuretics, or antiarrhythmics; hypokalemia and hypomagnesemia sharply increase toxicity.'
  ],
  p_contraindications_fr := ARRAY[
    'La digitale laineuse (Digitalis lanata) est 2 à 4 fois plus cardiotoxique que D. purpurea ; toute ingestion brute expose à des arythmies mortelles et une hyperkaliémie.',
    'Ne jamais associer la plante brute à la digoxine prescrite ni aux diurétiques ; l''hypokaliémie et l''hypomagnésémie aggravent fortement la toxicité.'
  ],
  p_review_note := 'Added explicit D. lanata cardiotoxicity & prescribed-digoxin non-combination contraindications'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'nerium-oleander',
  p_contraindications_en := ARRAY[
    'All parts contain lethal oleandrin cardiac glycosides causing delayed-onset heart block, hyperkalemia, and fatal ventricular fibrillation.',
    'Oleandrin cross-reacts unpredictably on standard serum digoxin immunoassays, so a low reading does not exclude severe poisoning — seek immediate emergency care / Poison Control.'
  ],
  p_contraindications_fr := ARRAY[
    'Toutes les parties contiennent de l''oléandrine cardiotoxique provoquant bloc cardiaque retardé, hyperkaliémie et fibrillation ventriculaire mortelle.',
    'L''oléandrine interfère de façon imprévisible avec les dosages de digoxine ; contacter immédiatement un centre antipoison ou les urgences après toute exposition.'
  ],
  p_review_note := 'Added digoxin-assay cross-reactivity and delayed-onset cardiotoxicity warnings on nerium-oleander'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'conium-maculatum-herb',
  p_contraindications_en := ARRAY[
    'Contains lethal piperidine alkaloids (coniine, gamma-coniceine) causing ascending neuromuscular paralysis and fatal respiratory failure with NO specific antidote.',
    'Frequently mistaken for edible Apiaceae (wild carrot, parsley, parsnip) and hazardous even via hollow-stem whistles — call Poison Control / 911 immediately for any exposure.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient de la coniine mortelle provoquant paralysie neuromusculaire ascendante et arrêt respiratoire sans antidote spécifique.',
    'Confusion fréquente avec les Apiacées comestibles (carotte sauvage, persil, panais) — appeler immédiatement le centre antipoison ou le 911.'
  ],
  p_review_note := 'Added no-antidote & Apiaceae look-alike warnings on conium-maculatum-herb'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'podophyllum-peltatum-herb',
  p_contraindications_en := ARRAY[
    'Rhizomes and unripe fruit contain cytotoxic podophyllotoxin with NO specific antidote; oral ingestion causes hemorrhagic gastroenteritis, bone-marrow suppression, neuropathy, coma, and death.',
    'Prescription topical 0.5% podofilox solution is purified and strictly distinct from crude podophyllin resin (10–25%); never confuse American mayapple with European mandrake (Mandragora).'
  ],
  p_contraindications_fr := ARRAY[
    'Les rhizomes et fruits non mûrs renferment de la podophyllotoxine cytotoxique sans antidote spécifique, provoquant hémorragies digestives, aplasie médullaire, coma et décès.',
    'Le podofilox topique sur ordonnance (0,5 %) est purifié et distinct de la résine brute ; ne pas confondre avec Mandragora.'
  ],
  p_review_note := 'Clarified podofilox vs crude resin & no-antidote hazard on podophyllum-peltatum-herb'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'jaborandi',
  p_contraindications_en := ARRAY[
    'Crude Pilocarpus leaves (~5–10 g lethal range) contain unstandardized pilocarpine risking fatal cholinergic crisis: severe bronchospasm (especially in asthma/COPD), bronchorrhea, pulmonary edema, profound bradycardia, and seizures.',
    'Prescription ophthalmic/oral pilocarpine is strictly distinct from crude leaf preparations.'
  ],
  p_contraindications_fr := ARRAY[
    'Les feuilles brutes contiennent de la pilocarpine non standardisée exposant à une crise cholinergique mortelle : bronchospasme grave (asthme/MPOC), œdème pulmonaire, bradycardie sévère et convulsions.',
    'La pilocarpine pharmaceutique sur ordonnance est strictement distincte de la plante brute.'
  ],
  p_modern_uses_en := ARRAY['No established herbal self-care indication (crude pilocarpine toxin)'],
  p_modern_uses_fr := ARRAY['Aucune indication en automédication (feuille brute toxique à pilocarpine)'],
  p_review_note := 'Added asthma/COPD bronchospasm & bradycardia contraindications on jaborandi'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'pokeroot',
  p_contraindications_en := ARRAY[
    'All parts contain phytolaccatoxin saponins and mitogenic lectins causing severe hemorrhagic vomiting, bloody diarrhea, hypotension, seizures, and pediatric fatality; roots are most toxic and raw or unripe berries and mature shoots are hazardous.',
    'Pokeweed antiviral protein (PAP) immunotoxin research does NOT support oral pokeweed for leukemia or cancer; never self-administer.'
  ],
  p_contraindications_fr := ARRAY[
    'Toutes les parties renferment des saponines et lectines toxiques provoquant gastro-entérite hémorragique, convulsions et décès pédiatrique ; les racines sont les plus toxiques et les baies crues ou non mûres sont dangereuses.',
    'Les travaux expérimentaux sur les immunotoxines PAP ne justifient aucun usage oral contre la leucémie ou le cancer.'
  ],
  p_modern_uses_en := ARRAY['No established clinical self-care indication (poisonous plant)'],
  p_modern_uses_fr := ARRAY['Aucune indication clinique en automédication (plante toxique)'],
  p_review_note := 'Removed leukemia claim & clarified root/raw-berry toxicity on pokeroot'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'gobernadora',
  p_contraindications_en := ARRAY[
    'FDA and Health Canada warn against chaparral (Larrea tridentata) due to fulminant hepatotoxicity requiring liver transplantation, renal cystic disease, and renal failure (LiverTox Category B).',
    'Clinical trials did NOT confirm anticancer efficacy (MSK About Herbs); do not use internally as tea or capsules.'
  ],
  p_contraindications_fr := ARRAY[
    'La FDA et Santé Canada alertent contre le chaparral (Larrea tridentata) en raison d''hépatites fulminantes (avec transplantation hépatique), de kystes rénaux et d''insuffisance rénale.',
    'Aucune efficacité anticancéreuse clinique démontrée ; ne pas consommer par voie orale.'
  ],
  p_modern_uses_en := ARRAY['No established safe clinical indication (hepatotoxic & nephrotoxic)'],
  p_modern_uses_fr := ARRAY['Aucune indication clinique sûre (hépatotoxique et néphrotoxique)'],
  p_review_note := 'Removed cancer support claim & reinforced FDA/Health Canada hepatorenal warnings on gobernadora'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'rue-herb',
  p_contraindications_en := ARRAY[
    'Contains phototoxic furocoumarins causing severe blistering phytophotodermatitis and toxic/abortifacient alkaloids risking hepatic/renal failure and uterine hemorrhage.',
    'Never ingest internally or apply topically to infants/children or sun-exposed skin.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient des furocoumarines phototoxiques (brûlures bulleuses graves) et des alcaloïdes hépatotoxiques, néphrotoxiques et abortifs.',
    'Ne jamais ingérer ni appliquer chez l''enfant ou sur une peau exposée au soleil.'
  ],
  p_traditional_uses_en := ARRAY['Historical folklore emmenagogue and antispasmodic (superseded due to severe toxicity)'],
  p_traditional_uses_fr := ARRAY['Usage folklorique historique obsolète en raison d''une toxicité grave'],
  p_review_note := 'Removed infantile eczema traditional use & added phototoxic/hepatorenal contraindications on rue-herb'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'gaulteria-wintergreen',
  p_contraindications_en := ARRAY[
    'Wintergreen essential oil (~98% methyl salicylate) is lethally toxic by ingestion: as little as 4–5 mL (1 teaspoon) can be fatal in a young child, causing acute salicylate poisoning, metabolic acidosis, and pulmonary edema.',
    'Contraindicated with anticoagulants (warfarin), salicylate/NSAID allergy, or on broken/heated skin (systemic salicylate absorption).'
  ],
  p_contraindications_fr := ARRAY[
    'L''huile essentielle de gaulthérie (~98 % salicylate de méthyle) est mortelle par ingestion dès 4 à 5 ml chez le jeune enfant (acidose métabolique, œdème pulmonaire).',
    'Contre-indiquée sous anticoagulants, en cas d''allergie aux salicylés ou sur peau lésée/chauffée.'
  ],
  p_review_note := 'Reinforced pediatric oil lethality and anticoagulant salicylate warnings on gaulteria-wintergreen'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'soapwort',
  p_contraindications_en := ARRAY[
    'Contains hemolytic triterpenoid saponins (2–5%) and ribosome-inactivating saporin causing severe mucosal irritation, gastroenteritis, and hemolysis.',
    'Refused approval as an EU basic substance (Commission Implementing Regulation EU 2020/643); do not ingest.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient des saponines hémolytiques (2–5 %) et de la saporine provoquant toxicité digestive sévère et hémolyse.',
    'Non approuvée comme substance de base dans l''UE (règlement 2020/643) ; ne pas ingérer.'
  ],
  p_review_note := 'Added saporin & EU 2020/643 non-approval details on soapwort'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'trailing-arbutus',
  p_contraindications_en := ARRAY[
    'Contains arbutin/hydroquinone-releasing glycosides risking cumulative nephrotoxicity, liver damage, tinnitus, vomiting, convulsions, and cardiovascular collapse.',
    'Contraindicated in kidney disease and must never replace prescribed antibiotics for urinary tract infections; legally protected from wild harvest in several U.S. states.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient de l''arbutine/hydroquinone exposant à néphrotoxicité, atteinte hépatique, acouphènes, convulsions et collapsus.',
    'Contre-indiquée en cas de maladie rénale ; ne remplace jamais les antibiotiques contre une infection urinaire ; espèce protégée contre la cueillette dans plusieurs États.'
  ],
  p_review_note := 'Added hydroquinone organ toxicity, antibiotic caveat & legal protection on trailing-arbutus'
);

-- =====================================================================
-- SECTION 2: Unquarantined High-Risk Botanicals (Bilingual Safety,
--            Monograph-Aligned Dosing, and Synced Safety & Dosage FAQs)
-- =====================================================================

-- 2.1 Mugwort (Artemisia vulgaris) — thujone, oral pregnancy ban, external moxibustion caveat
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'mugwort-european',
  p_dosage_en := 'No standardized safe oral dose established (contains neurotoxic/abortifacient thujone; avoid internal self-dosing and essential oil ingestion). External moxibustion (BL67) is distinct from oral consumption and should only be guided by a qualified clinician.',
  p_dosage_fr := 'Aucune dose orale standardisée sûre établie (contient de la thuyone neurotoxique et abortive ; éviter l''usage interne et l''huile essentielle). La moxibustion externe est distincte de la prise orale et relève d''un praticien qualifié.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Strictly contraindicated orally during pregnancy (uterine-stimulating emmenagogue and thujone toxicity; NCCIH) and breastfeeding.',
    'Avoid in Asteraceae/ragweed/mugwort pollen allergy (high risk of severe cross-reactive allergic reactions), seizure disorders, and children.',
    'Clinical studies of breech presentation involve external practitioner-guided moxibustion heat therapy, NOT ingesting mugwort tea or capsules.'
  ],
  p_contraindications_fr := ARRAY[
    'Formellement contre-indiquée par voie orale pendant la grossesse (effet utérotonique et thuyone ; NCCIH) et l''allaitement.',
    'À éviter en cas d''allergie aux Astéracées/armoise (risque allergique élevé), d''épilepsie et chez l''enfant.',
    'Les études sur la présentation par le siège concernent la moxibustion externe encadrée, et NON l''ingestion d''armoise.'
  ],
  p_faq_safety_en := 'Oral mugwort (Artemisia vulgaris) is strictly contraindicated during pregnancy and breastfeeding due to uterine-stimulating effects and neurotoxic thujone (NCCIH). It is also a major Asteraceae allergen and should be avoided in seizure disorders. Breech-presentation research applies exclusively to external practitioner-guided moxibustion, never oral mugwort.',
  p_faq_safety_fr := 'L''armoise commune par voie orale est formellement contre-indiquée pendant la grossesse et l''allaitement (effet utérotonique et thuyone ; NCCIH) ainsi qu''en cas d''allergie aux Astéracées ou d''épilepsie. Les essais sur le siège portent uniquement sur la moxibustion externe encadrée, jamais sur l''ingestion.',
  p_faq_dosage_en := 'No standardized safe oral dose is established for mugwort; avoid internal essential oil or high-thujone extracts. External moxibustion is distinct from oral supplementation and requires qualified clinical supervision.',
  p_faq_dosage_fr := 'Aucune dose orale standardisée sûre n''est établie pour l''armoise ; éviter l''huile essentielle et les extraits concentrés par voie interne.',
  p_review_note := 'Remediated mugwort-european thujone/pregnancy/moxibustion risks'
);

-- 2.2 Neem (Azadirachta indica) — pediatric Reye-like syndrome & adult organ toxicity; remove Asteraceae error
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'neem',
  p_dosage_en := 'Topical use only for unstandardized preparations; NO safe oral dose is established for neem oil (ingesting neem oil causes severe encephalopathy, metabolic acidosis, and liver/kidney injury).',
  p_dosage_fr := 'Usage topique uniquement pour les préparations non standardisées ; AUCUNE dose orale sûre n''est établie pour l''huile de neem (encéphalopathie toxique, acidose métabolique et atteinte hépato-rénale).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'NEVER administer neem (margosa) oil orally or nasally to infants or children — even small amounts cause fatal Reye-like syndrome (toxic encephalopathy, refractory seizures, severe metabolic acidosis, cerebral edema, microvesicular liver injury).',
    'Severe oral poisoning (encephalopathy, acidosis, progressive hepatic/renal dysfunction; LiverTox Category C) has also been reported in adults ingesting neem oil or concentrated seed extracts.',
    'Contraindicated during pregnancy (abortifacient/antifertility risk), breastfeeding, attempting conception, autoimmune disease, organ transplantation, and liver or kidney disease.'
  ],
  p_contraindications_fr := ARRAY[
    'NE JAMAIS administrer l''huile de neem par voie orale ou nasale aux nourrissons ou enfants — risque mortel de syndrome de type Reye (encéphalopathie, convulsions, acidose métabolique sévère, atteinte hépatique).',
    'Des intoxications graves (encéphalopathie, acidose, toxicité hépatique et rénale ; LiverTox C) surviennent aussi chez l''adulte après ingestion d''huile ou d''extraits concentrés.',
    'Contre-indiqué pendant la grossesse, l''allaitement, un projet de conception, les maladies auto-immunes, les greffes et l''insuffisance hépatique ou rénale.'
  ],
  p_faq_safety_en := 'Neem oil must NEVER be ingested by infants, children, or adults: pediatric exposure causes rapid, often fatal Reye-like syndrome (seizures, cerebral edema, severe metabolic acidosis, and acute liver injury), and adult ingestions cause encephalopathy and hepatorenal toxicity (LiverTox C). Neem (family Meliaceae) is also contraindicated in pregnancy, breastfeeding, trying to conceive, autoimmune conditions, and liver/kidney disease.',
  p_faq_safety_fr := 'L''huile de neem ne doit JAMAIS être ingérée (nourrissons, enfants ou adultes) : chez l''enfant, elle provoque un syndrome de type Reye souvent mortel (convulsions, œdème cérébral, acidose métabolique, hépatotoxicité), et chez l''adulte une toxicité neurologique et hépato-rénale. Contre-indiqué pendant la grossesse, l''allaitement et les maladies auto-immunes ou hépatiques.',
  p_faq_dosage_en := 'No safe oral dose is established for neem oil or crude seed extracts; restrict unstandardized neem oil strictly to diluted external/topical use.',
  p_faq_dosage_fr := 'Aucune dose orale sûre n''est établie pour l''huile ou les graines de neem ; réserver l''huile à un usage externe dilué.',
  p_review_note := 'Added pediatric Reye-like syndrome, adult LiverTox C toxicity & removed Asteraceae family error on neem'
);

-- 2.3 Boldo Leaf (Peumus boldus) — EMA 2-week cap, ascaridole hepatotoxicity, pregnancy/biliary bans
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'boldo-leaf',
  p_dosage_en := 'EMA HMPC (Boldi folium, adults >=18 yrs only, short-term use only): 1–2 g dried leaf as herbal infusion 2–3 times daily (max 3 g/day), NOT exceeding 2 weeks; avoid essential oil/high-ascaridole extracts.',
  p_dosage_fr := 'Monographie EMA (Boldi folium, adultes >=18 ans uniquement, court terme) : 1 à 2 g de feuilles séchées en infusion 2 à 3 fois/jour (max 3 g/j) pendant au maximum 2 semaines ; éviter l''huile essentielle (ascaridole).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains hepatotoxic ascaridole; linked to acute drug-induced hepatitis and jaundice — strictly contraindicated in liver disease, bile-duct obstruction, cholangitis, gallstones, or biliary disorders (EMA HMPC).',
    'Contraindicated in pregnancy (embryotoxic, abortifacient, and teratogenic findings in preclinical studies), breastfeeding, and under 18 years.',
    'Limit adult leaf tea strictly to <=2 weeks; never ingest boldo essential oil.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient de l''ascaridole hépatotoxique (cas d''hépatite aiguë et d''ictère) — strictement contre-indiqué en cas de maladie hépatique, d''obstruction biliaire, de calculs biliaires ou de cholangite (EMA HMPC).',
    'Contre-indiqué pendant la grossesse (signaux embryotoxiques et tératogènes précliniques), l''allaitement et avant 18 ans.',
    'Limiter la tisane adulte à 2 semaines maximum ; ne jamais ingérer l''huile essentielle.'
  ],
  p_faq_safety_en := 'Per EMA HMPC, boldo leaf contains hepatotoxic ascaridole and is strictly contraindicated in liver disease, gallstones, bile-duct obstruction, pregnancy (preclinical embryotoxicity/teratogenicity), breastfeeding, and anyone under 18. Never ingest boldo essential oil, and do not use boldo tea longer than 2 weeks.',
  p_faq_safety_fr := 'Selon l''EMA, le boldo renferme de l''ascaridole hépatotoxique et est strictement contre-indiqué en cas d''atteinte hépatique, de calculs ou d''obstruction biliaire, pendant la grossesse, l''allaitement et avant 18 ans. Ne jamais ingérer l''huile essentielle ni dépasser 2 semaines.',
  p_faq_dosage_en := 'EMA HMPC limits traditional boldo leaf tea strictly to adults (>=18): 1–2 g dried leaf infused 2–3 times daily (max 3 g/day) for no more than 2 weeks. Avoid boldo essential oil and unstandardized extracts.',
  p_faq_dosage_fr := 'L''EMA limite la tisane de boldo aux adultes (>=18 ans) : 1 à 2 g de feuilles séchées 2 à 3 fois/jour (max 3 g/j) pendant 2 semaines au plus.',
  p_review_note := 'Aligned boldo-leaf with EMA HMPC ascaridole hepatotoxicity, 2-week cap & pregnancy/biliary bans'
);

-- 2.4 Irvingia gabonensis (African mango) — MSK renal failure & ALT 902 U/L liver injury cases; 150 mg BID cap
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'irvingia-gabonensis',
  p_dosage_en := 'Clinical trial reference only (not weight-scalable): standardized IGOB131 seed extract 150 mg twice daily before meals (max 300 mg/day in short-term <=10-week trials); long-term safety is unestablished.',
  p_dosage_fr := 'Référence issue d''essais cliniques courts uniquement (<=10 semaines) : extrait standardisé IGOB131 à 150 mg deux fois par jour avant les repas (max 300 mg/j) ; innocuité à long terme non établie.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Published case reports (noted by MSK About Herbs) link Irvingia gabonensis supplements to dialysis-dependent acute kidney failure and severe acute liver injury (ALT >900 U/L) — stop immediately for dark urine, jaundice, nausea, or reduced urination.',
    'Avoid in chronic kidney disease, liver disease, pregnancy, breastfeeding, and children.',
    'May lower blood glucose — monitor closely if taking antidiabetic medications.'
  ],
  p_contraindications_fr := ARRAY[
    'Des cas cliniques publiés (relevés par MSK) associent des suppléments d''Irvingia gabonensis à une insuffisance rénale aiguë nécessitant dialyse et une hépatite aiguë sévère (ALAT >900 U/L) — arrêter immédiatement en cas d''ictère, d''urines foncées ou de baisse de diurèse.',
    'À éviter en cas de maladie rénale ou hépatique, pendant la grossesse, l''allaitement et chez l''enfant.',
    'Peut abaisser la glycémie — surveillance requise sous antidiabétiques.'
  ],
  p_faq_safety_en := 'Avoid Irvingia gabonensis supplements in kidney disease, liver disease, pregnancy, and breastfeeding. Case reports cited by MSK About Herbs document dialysis-dependent acute renal failure and severe acute hepatotoxicity (ALT 902 U/L); discontinue immediately if signs of liver or kidney injury appear.',
  p_faq_safety_fr := 'Éviter Irvingia gabonensis en cas de maladie rénale ou hépatique, de grossesse ou d''allaitement : des cas cliniques publiés décrivent une insuffisance rénale aiguë dialysée et une atteinte hépatique aiguë sévère.',
  p_faq_dosage_en := 'Short-term clinical trials used 150 mg of standardized IGOB131 extract twice daily (300 mg/day total) for up to 10 weeks — do not exceed trial doses or use long term without medical supervision.',
  p_faq_dosage_fr := 'Les essais cliniques courts ont utilisé 150 mg d''extrait standardisé IGOB131 deux fois par jour (300 mg/j) pendant au plus 10 semaines ; ne pas dépasser cette dose.',
  p_review_note := 'Added MSK renal-failure & acute liver-injury case warnings and capped trial dose at 150 mg BID on irvingia-gabonensis'
);

-- 2.5 Hydrangea Root (Hydrangea arborescens) — cyanogenic glycoside hydrangin
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'hydrangea-root',
  p_dosage_en := 'No standardized safe human dose established — plant contains cyanogenic glycosides (hydrangin) capable of releasing hydrogen cyanide and causing GI/neurologic toxicity; avoid self-dosing.',
  p_dosage_fr := 'Aucune dose humaine sûre standardisée établie — la plante renferme des hétérosides cyanogènes (hydrangine) pouvant libérer du cyanure d''hydrogène ; éviter l''automédication.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains cyanogenic glycosides (hydrangin) that can hydrolyze to hydrogen cyanide, causing nausea, vomiting, diarrhea, dizziness, chest tightness, and systemic toxicity.',
    'Contraindicated during pregnancy, breastfeeding, and in children, kidney disease, or liver disease; never self-treat kidney stones or urinary infections without medical care.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient des hétérosides cyanogènes (hydrangine) pouvant libérer du cyanure d''hydrogène et provoquer vomissements, diarrhée, vertiges et toxicité générale.',
    'Contre-indiquée pendant la grossesse, l''allaitement, chez l''enfant et en cas de maladie rénale ou hépatique.'
  ],
  p_faq_safety_en := 'Hydrangea root (Hydrangea arborescens) contains cyanogenic glycosides (hydrangin) capable of releasing hydrogen cyanide and causing gastrointestinal and neurologic toxicity. Do not use during pregnancy, breastfeeding, in children, or in kidney disease.',
  p_faq_safety_fr := 'La racine d''hortensia (Hydrangea arborescens) contient de l''hydrangine cyanogène pouvant libérer du cyanure. À éviter pendant la grossesse, l''allaitement, chez l''enfant et en cas de maladie rénale.',
  p_faq_dosage_en := 'No standardized safe human dose is established; avoid self-dosing hydrangea root or leaves.',
  p_faq_dosage_fr := 'Aucune dose humaine sûre n''est établie ; éviter l''automédication.',
  p_review_note := 'Added hydrangin cyanogenic toxicity & pregnancy contraindication on hydrangea-root'
);

-- 2.6 Andrographis (Andrographis paniculata) — TGA anaphylaxis (287 cases + fatality) & liver injury
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'andrographis',
  p_dosage_en := 'Short-term adult reference only (<=7–14 days, not weight-scalable): standardized extract supplying 48–60 mg andrographolides daily in clinical trials; discontinue immediately at first sign of rash, swelling, wheezing, or liver symptoms.',
  p_dosage_fr := 'Référence adulte à court terme uniquement (<=7–14 jours) : extrait standardisé apportant 48 à 60 mg d''andrographolides/jour dans les essais ; arrêter immédiatement au moindre signe allergique ou hépatique.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'SEVERE ANAPHYLAXIS HAZARD: Australia''s TGA documented 287 anaphylaxis cases and 1 fatality (occurring even on first exposure) and removed Andrographis paniculata from low-risk listed medicines — stop immediately and seek emergency care for hives, throat swelling, or breathing difficulty.',
    'Rare idiosyncratic acute liver injury reported; discontinue for jaundice, dark urine, or right upper abdominal pain.',
    'Contraindicated during pregnancy (antifertility/abortifacient preclinical data), breastfeeding, autoimmune diseases, bleeding disorders, hypotension, and with anticoagulants, immunosuppressants, or antidiabetics.'
  ],
  p_contraindications_fr := ARRAY[
    'RISQUE D''ANAPHYLAXIE GRAVE : la TGA australienne a recensé 287 cas d''anaphylaxie et 1 décès (y compris dès la première prise) et retiré Andrographis des médicaments à faible risque — urgence médicale en cas d''urticaire, d''œdème ou de gêne respiratoire.',
    'Cas rares d''atteinte hépatique aiguë idiopathique ; arrêter en cas d''ictère ou d''urines foncées.',
    'Contre-indiquée pendant la grossesse, l''allaitement, les maladies auto-immunes, les troubles hémorragiques et avec anticoagulants, immunosuppresseurs ou antidiabétiques.'
  ],
  p_faq_safety_en := 'Andrographis paniculata carries a serious, unpredictable risk of life-threatening anaphylaxis (287 cases and 1 fatality documented by Australia''s TGA, leading to removal from listed medicines) as well as rare liver injury. It is contraindicated in pregnancy, breastfeeding, autoimmune disease, and alongside anticoagulants, immunosuppressants, or antidiabetics.',
  p_faq_safety_fr := 'Andrographis paniculata expose à un risque grave et imprévisible d''anaphylaxie (287 cas et 1 décès recensés par la TGA australienne) ainsi qu''à de rares atteintes hépatiques. Contre-indiquée pendant la grossesse, l''allaitement, les maladies auto-immunes et sous anticoagulants ou immunosuppresseurs.',
  p_faq_dosage_en := 'Clinical trials used standardized extracts supplying ~48–60 mg andrographolides/day for short courses (<=7–14 days) in adults only, but unpredictable anaphylaxis can occur at any dose — consult a clinician before use.',
  p_faq_dosage_fr := 'Les essais cliniques adultes ont utilisé des extraits apportant ~48–60 mg d''andrographolides/jour sur de courtes durées (<=7–14 jours), mais une anaphylaxie imprévisible peut survenir à toute dose.',
  p_review_note := 'Added TGA anaphylaxis fatality/withdrawal, liver injury & pregnancy warnings on andrographis'
);

-- 2.7 Motherwort (Leonurus cardiaca) — EMA cardiac rule-out & pregnancy ban
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'motherwort-european',
  p_dosage_en := 'EMA HMPC (Leonuri cardiacae herba, adults >=18 yrs only): 1.5–4.5 g dried herb as tea up to 3 times daily (max 6–10 g/day depending on preparation); use for nervous palpitations ONLY after a physician rules out serious cardiac disease.',
  p_dosage_fr := 'Monographie EMA (adultes >=18 ans uniquement) : 1,5 à 4,5 g de plante séchée en infusion jusqu''à 3 fois/jour ; pour les palpitations nerveuses UNIQUEMENT après exclusion d''une pathologie cardiaque par un médecin.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Strictly contraindicated during pregnancy (uterine-stimulating emmenagogue risk), breastfeeding, and under 18 years (EMA HMPC).',
    'Never self-treat palpitations, chest pain, or dyspnea until a physician rules out arrhythmia, ischemia, or structural heart disease.',
    'Avoid in bradycardia, hypotension, heavy menstrual/uterine bleeding, or alongside sedatives, cardiac drugs, or anticoagulants.'
  ],
  p_contraindications_fr := ARRAY[
    'Formellement contre-indiquée pendant la grossesse (effet utérotonique), l''allaitement et avant 18 ans (EMA HMPC).',
    'Ne jamais automédiquer des palpitations ou douleurs thoraciques avant l''évaluation d''un médecin excluant une cardiopathie.',
    'À éviter en cas de bradycardie, d''hypotension, de saignements utérins abondants ou avec sédatifs, médicaments cardiaques ou anticoagulants.'
  ],
  p_faq_safety_en := 'Motherwort (Leonurus cardiaca) is contraindicated during pregnancy (uterine stimulant), breastfeeding, and under age 18 per EMA HMPC. Never use it for palpitations without first having a physician rule out serious heart disease, and avoid in hypotension, bradycardia, or with sedatives or cardiac drugs.',
  p_faq_safety_fr := 'L''agripaume (Leonurus cardiaca) est contre-indiquée pendant la grossesse, l''allaitement et avant 18 ans (EMA). Ne jamais l''utiliser contre des palpitations sans avis médical préalable excluant une maladie cardiaque.',
  p_faq_dosage_en := 'EMA HMPC lists adult-only (>=18) traditional tea doses of 1.5–4.5 g dried herb up to 3 times daily, strictly after cardiac evaluation by a physician.',
  p_faq_dosage_fr := 'L''EMA réserve l''infusion aux adultes (>=18 ans) : 1,5 à 4,5 g de plante séchée jusqu''à 3 fois/jour, après bilan cardiaque médical.',
  p_review_note := 'Aligned motherwort-european with EMA cardiac rule-out & pregnancy ban'
);

-- 2.8 Bitter Melon (Momordica charantia) — G6PD favism, hypoglycemia, pregnancy ban
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'bitter-melon-metabolic',
  p_dosage_en := 'No standardized safe supplemental dose established across monographs (unstandardized extracts carry severe hypoglycemia risk when combined with antidiabetic drugs).',
  p_dosage_fr := 'Aucune dose de supplément standardisée sûre n''est établie dans les monographies (risque d''hypoglycémie sévère avec les antidiabétiques).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'FAVISM / G6PD DEFICIENCY HAZARD: Contains vicine-like glycosides capable of triggering acute hemolytic anemia in individuals with G6PD deficiency (MSK About Herbs).',
    'Strictly contraindicated during pregnancy (abortifacient and embryotoxic proteins in fruit/seeds) and breastfeeding.',
    'May cause severe hypoglycemia, especially with insulin or sulfonylureas; avoid in children (pediatric hypoglycemic coma reported).'
  ],
  p_contraindications_fr := ARRAY[
    'RISQUE DE FAVISME (DÉFICIT EN G6PD) : contient des glycosides de type vicine pouvant déclencher une anémie hémolytique aiguë en cas de déficit en G6PD.',
    'Formellement contre-indiqué pendant la grossesse (effet abortif/embryotoxique) et l''allaitement.',
    'Risque d''hypoglycémie sévère (notamment sous insuline ou sulfonylurées) et chez l''enfant.'
  ],
  p_faq_safety_en := 'Bitter melon (Momordica charantia) is contraindicated in G6PD deficiency (contains vicine-like compounds that can trigger acute hemolytic anemia/favism), pregnancy (abortifacient/embryotoxic risk), breastfeeding, and children. Patients on insulin or oral hypoglycemics risk severe hypoglycemia.',
  p_faq_safety_fr := 'Le melon amer (Momordica charantia) est contre-indiqué en cas de déficit en G6PD (risque de favisme/hémolyse aiguë), pendant la grossesse, l''allaitement et chez l''enfant ; risque d''hypoglycémie sévère sous antidiabétiques.',
  p_faq_dosage_en := 'No standardized safe therapeutic supplement dose is established across monographs; culinary fruit is distinct from concentrated extracts, which require clinician glucose monitoring if used alongside diabetes drugs.',
  p_faq_dosage_fr := 'Aucune posologie standardisée sûre n''est établie pour les compléments concentrés ; surveiller étroitement la glycémie avec un médecin.',
  p_review_note := 'Added G6PD favism, pregnancy abortifacient & hypoglycemia warnings on bitter-melon-metabolic'
);

-- 2.9 Comfrey (Symphytum officinale) — EMA strictly external intact skin only; oral PA ban
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'comfrey',
  p_dosage_en := 'EMA HMPC — EXTERNAL / TOPICAL ON INTACT SKIN ONLY (adults >=18): apply PA-controlled ointment/cream to intact skin for <=10 days per episode (max 4–6 weeks/year). NEVER ingest orally.',
  p_dosage_fr := 'EMA HMPC — USAGE EXTERNE SUR PEAU INTACTE UNIQUEMENT (adultes >=18 ans) : pommade contrôlée en alcaloïdes pyrrolizidiniques sur peau intacte <=10 jours (max 4–6 semaines/an). NE JAMAIS INGÉRER.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'NEVER INGEST ORALLY: Contains hepatotoxic and carcinogenic unsaturated pyrrolizidine alkaloids (PAs) causing fatal hepatic veno-occlusive disease (HVOD) and cirrhosis; FDA/Health Canada warn against internal comfrey products.',
    'Topical preparations must ONLY be applied to intact skin — NEVER apply to open wounds, abrasions, or broken skin (greatly increases systemic PA absorption).',
    'Contraindicated in pregnancy, breastfeeding, children/adolescents under 18, and liver disease.'
  ],
  p_contraindications_fr := ARRAY[
    'NE JAMAIS INGÉRER : contient des alcaloïdes pyrrolizidiniques (AP) hépatotoxiques et cancérogènes provoquant une maladie veino-occlusive hépatique mortelle.',
    'Usage externe uniquement sur PEAU INTACTE — ne jamais appliquer sur une plaie ouverte ou peau lésée.',
    'Contre-indiquée pendant la grossesse, l''allaitement, avant 18 ans et en cas de maladie hépatique.'
  ],
  p_faq_safety_en := 'Comfrey (Symphytum officinale) must NEVER be taken orally due to hepatotoxic, carcinogenic pyrrolizidine alkaloids causing hepatic veno-occlusive disease. Per EMA HMPC, even topical PA-controlled products are restricted strictly to intact skin in adults (>=18) for short periods, and are contraindicated on broken skin, during pregnancy, breastfeeding, and in liver disease.',
  p_faq_safety_fr := 'La consoude ne doit JAMAIS être ingérée (alcaloïdes pyrrolizidiniques hépatotoxiques et cancérogènes). Selon l''EMA, les préparations externes sont réservées à la peau intacte chez l''adulte (>=18 ans) à court terme, et contre-indiquées sur plaie ouverte, pendant la grossesse, l''allaitement et en cas de maladie du foie.',
  p_faq_dosage_en := 'External intact skin only (adults >=18): apply EMA-compliant PA-controlled cream/ointment short term (<=10 days; max 4–6 weeks/year). Zero safe oral dose.',
  p_faq_dosage_fr := 'Usage externe sur peau intacte uniquement (adultes >=18 ans) à court terme (<=10 jours ; max 4–6 semaines/an). Aucune dose orale sûre.',
  p_review_note := 'Synced comfrey EMA intact-skin-only & oral PA ban across fields and FAQs'
);

-- 2.10 Sage (Salvia officinalis) & Wormwood (Artemisia absinthium) — EMA thujone & 2-week caps
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'sage',
  p_dosage_en := 'EMA HMPC (Salviae officinalis folium, adults >=18, short-term use only): 1–2 g leaf as infusion 3 times daily (or 2.5 g as oromucosal gargle) for <=2 weeks orally; keep daily thujone exposure <=6 mg/day and NEVER ingest sage essential oil.',
  p_dosage_fr := 'EMA HMPC (adultes >=18 ans, court terme) : 1 à 2 g de feuilles en infusion 3 fois/jour pendant <=2 semaines par voie orale (thuyone <=6 mg/j) ; ne jamais ingérer l''huile essentielle de sauge.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains neurotoxic thujone (seizures at high doses) — strictly avoid sage essential oil orally and limit adult medicinal leaf tea to <=2 weeks (EMA HMPC).',
    'Contraindicated in medicinal/supplemental doses during pregnancy (thujone/uterotonic risk), breastfeeding (may reduce milk supply), children/adolescents under 18, and seizure disorders.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient de la thuyone neurotoxique (risque convulsif à forte dose) — ne jamais ingérer l''huile essentielle et limiter l''infusion médicinale adulte à <=2 semaines (EMA).',
    'Contre-indiquée à dose médicinale pendant la grossesse, l''allaitement (peut réduire la lactation), avant 18 ans et en cas d''épilepsie.'
  ],
  p_faq_safety_en := 'Culinary amounts of sage are generally safe, but medicinal sage extracts and teas contain neurotoxic thujone and are contraindicated during pregnancy, breastfeeding, under age 18, and in seizure disorders (EMA HMPC). Never ingest sage essential oil.',
  p_faq_safety_fr := 'En dehors d''un usage culinaire, la sauge officinale contient de la thuyone neurotoxique et est contre-indiquée pendant la grossesse, l''allaitement, avant 18 ans et en cas d''épilepsie (EMA). Ne jamais ingérer l''huile essentielle.',
  p_faq_dosage_en := 'EMA HMPC (adults >=18): 1–2 g dried leaf infusion up to 3 times daily for no longer than 2 weeks orally (daily thujone <=6 mg/day), or 2.5 g infusion as gargle/mouthwash.',
  p_faq_dosage_fr := 'EMA (adultes >=18 ans) : infusion de 1 à 2 g de feuilles jusqu''à 3 fois/jour pendant 2 semaines maximum par voie orale (thuyone <=6 mg/j).',
  p_review_note := 'Enforced EMA sage thujone/2-week/seizure/pregnancy limits'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'wormwood',
  p_dosage_en := 'EMA HMPC (Absinthii herba, adults >=18, short-term use only): 1 g dried herb as herbal tea 2–3 times daily (max 3 g/day) for NOT more than 2 weeks; thujone intake must stay <=6 mg/day and NEVER ingest wormwood essential oil.',
  p_dosage_fr := 'EMA HMPC (Absinthii herba, adultes >=18 ans, court terme) : 1 g de plante séchée en infusion 2 à 3 fois/jour (max 3 g/j) pendant au plus 2 semaines (thuyone <=6 mg/j) ; ne jamais ingérer l''huile essentielle.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains neurotoxic alpha/beta-thujone causing tremors, seizures, and encephalopathy — strictly cap oral tea at <=2 weeks and NEVER ingest wormwood essential oil (EMA HMPC).',
    'Contraindicated in biliary obstruction, cholangitis, liver disease, seizure disorders, porphyria, Asteraceae allergy, pregnancy, breastfeeding, and under 18 years.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient de la thuyone neurotoxique (tremblements, convulsions) — limiter la tisane à <=2 semaines et ne jamais ingérer l''huile essentielle (EMA).',
    'Contre-indiquée en cas d''obstruction biliaire, de maladie hépatique, d''épilepsie, de porphyrie, d''allergie aux Astéracées, de grossesse, d''allaitement et avant 18 ans.'
  ],
  p_faq_safety_en := 'Wormwood (Artemisia absinthium) contains neurotoxic thujone and is contraindicated in pregnancy, breastfeeding, under 18 years, seizure disorders, liver disease, biliary obstruction, porphyria, and Asteraceae allergy (EMA HMPC). Never ingest wormwood essential oil or exceed 2 weeks of tea use.',
  p_faq_safety_fr := 'L''absinthe contient de la thuyone neurotoxique et est contre-indiquée pendant la grossesse, l''allaitement, avant 18 ans, en cas d''épilepsie, de maladie hépatique ou biliaire et d''allergie aux Astéracées (EMA).',
  p_faq_dosage_en := 'EMA HMPC restricts adult-only (>=18) wormwood tea to 1 g dried herb 2–3 times daily (max 3 g/day) for <=2 weeks, keeping thujone <=6 mg/day.',
  p_faq_dosage_fr := 'L''EMA limite la tisane d''absinthe aux adultes (>=18 ans) : 1 g 2 à 3 fois/jour (max 3 g/j) pendant 2 semaines maximum.',
  p_review_note := 'Synced wormwood EMA thujone, 2-week cap, seizure & biliary contraindications'
);

-- 2.11 Uva-ursi (Arctostaphylos uva-ursi) — EMA hydroquinone 1-week cap
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'uva-ursi',
  p_dosage_en := 'EMA HMPC (Uvae ursi folium, adult women >=18 only, short-term use only): herbal tea or extract delivering up to 400–800 mg arbutin/day for NOT longer than 1 week (and no more than 5 courses/year); seek medical care if fever, flank pain, or symptoms >4 days.',
  p_dosage_fr := 'EMA HMPC (femmes adultes >=18 ans uniquement, court terme) : tisane ou extrait apportant 400–800 mg d''arbutine/jour pendant AU PLUS 1 semaine (max 5 cures/an) ; consulter un médecin en cas de fièvre, douleur lombaire ou persistance >4 jours.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Arbutin metabolizes to potentially hepatotoxic, nephrotoxic, and genotoxic free hydroquinone — EMA HMPC restricts duration strictly to <=1 week (never long-term).',
    'Contraindicated in kidney disorders, pregnancy, breastfeeding, children/adolescents under 18, and men (EMA restricts OTC use to adult women after excluding pyelonephritis).',
    'Never delay prescribed antibiotics for fever, back/flank pain, blood in urine, or worsening urinary symptoms.'
  ],
  p_contraindications_fr := ARRAY[
    'L''arbutine libère de l''hydroquinone potentiellement hépatotoxique, néphrotoxique et génotoxique — l''EMA limite strictement la durée à <=1 semaine.',
    'Contre-indiquée en cas de maladie rénale, pendant la grossesse, l''allaitement, avant 18 ans et chez l''homme sans avis médical.',
    'Ne jamais retarder un traitement antibiotique en cas de fièvre, douleur lombaire ou hématurie.'
  ],
  p_faq_safety_en := 'Uva-ursi (bearberry) releases hydroquinone and must NOT be taken for longer than 1 week (EMA HMPC). It is contraindicated in kidney disease, pregnancy, breastfeeding, and under age 18, and must never replace medical antibiotic care for severe or febrile UTIs.',
  p_faq_safety_fr := 'La busserole libère de l''hydroquinone et ne doit PAS dépasser 1 semaine d''utilisation (EMA). Contre-indiquée en cas d''atteinte rénale, de grossesse, d''allaitement et avant 18 ans.',
  p_faq_dosage_en := 'EMA HMPC restricts uva-ursi to adult women (>=18) at standardized preparations supplying 400–800 mg arbutin/day for a maximum of 1 week (consult a doctor if symptoms persist past 4 days).',
  p_faq_dosage_fr := 'L''EMA limite la busserole aux femmes adultes (>=18 ans) : préparations apportant 400–800 mg d''arbutine/jour pendant 1 semaine maximum.',
  p_review_note := 'Enforced EMA uva-ursi 1-week hydroquinone cap & UTI medical-care warning'
);

-- 2.12 Chaga & Reishi — oxalate nephropathy & LiverTox/bleeding
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'chaga',
  p_dosage_en := 'No standardized safe long-term oral dose established (extremely high oxalate content; avoid chronic high-gram powder regimens).',
  p_dosage_fr := 'Aucune dose orale standardisée sûre au long cours (teneur très élevée en oxalates ; éviter les poudres à forte dose prolongée).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'OXALATE NEPHROPATHY HAZARD: Chaga (Inonotus obliquus) contains exceptionally high oxalates — chronic or high-dose powder consumption has caused acute and end-stage oxalate nephropathy/kidney failure (PubMed case reports).',
    'Contraindicated in kidney disease, history of calcium-oxalate kidney stones, pregnancy, and breastfeeding.',
    'May increase bleeding risk (antiplatelet effects) and lower blood glucose — caution with anticoagulants and antidiabetic drugs.'
  ],
  p_contraindications_fr := ARRAY[
    'RISQUE DE NÉPHROPATHIE AUX OXALATES : le chaga renferme des taux très élevés d''oxalates ayant causé des insuffisances rénales aiguës et chroniques sévères après consommation prolongée de poudre.',
    'Contre-indiqué en cas de maladie rénale, d''antécédent de calculs oxalocalciques, de grossesse et d''allaitement.',
    'Prudence avec les anticoagulants (risque hémorragique) et les antidiabétiques (hypoglycémie).'
  ],
  p_faq_safety_en := 'Avoid chaga in kidney disease, history of oxalate kidney stones, pregnancy, and breastfeeding: chaga is extremely high in oxalates and chronic high-dose powder use has caused acute and irreversible oxalate kidney failure. Use caution with blood thinners and diabetes medications.',
  p_faq_safety_fr := 'Éviter le chaga en cas de maladie rénale, de calculs oxalocalciques, de grossesse ou d''allaitement : sa très forte teneur en oxalates a provoqué des insuffisances rénales graves. Prudence avec anticoagulants et antidiabétiques.',
  p_faq_dosage_en := 'No standardized safe long-term human dose is established; avoid chronic multi-gram chaga powder consumption due to oxalate nephropathy risk.',
  p_faq_dosage_fr := 'Aucune dose sûre au long cours n''est établie ; éviter la consommation prolongée de poudre de chaga en raison du risque rénal lié aux oxalates.',
  p_review_note := 'Added chaga oxalate nephropathy / kidney failure warnings & synced dosage FAQ'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'reishi',
  p_dosage_en := 'Reference only (not weight-scalable): hot-water/standardized fruiting-body extract 1.5–3 g/day dried equivalent in short-term adult studies; avoid unextracted high-dose mushroom powder long term.',
  p_dosage_fr := 'Référence adulte uniquement : extrait aqueux standardisé équivalent à 1,5–3 g/j sur de courtes durées ; éviter les poudres brutes non extraites au long cours.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Rare cases of severe acute hepatotoxicity reported (LiverTox), primarily with unextracted reishi powder or prolonged high-dose supplements — stop immediately for jaundice, dark urine, or abdominal pain.',
    'Antiplatelet effects may increase bleeding risk; avoid in bleeding disorders, thrombocytopenia, or unmonitored combinations with anticoagulants/antiplatelets, and disclose use before scheduled surgery.',
    'Avoid during pregnancy, breastfeeding, and hypotension.'
  ],
  p_contraindications_fr := ARRAY[
    'Cas rares d''hépatotoxicité aiguë grave rapportés (LiverTox), surtout avec la poudre brute non extraite — arrêter en cas d''ictère ou d''urines foncées.',
    'Effet antiplaquettaire augmentant le risque hémorragique (prudence avec anticoagulants/antiplaquettaires ; signaler avant toute chirurgie).',
    'Éviter pendant la grossesse, l''allaitement et en cas d''hypotension.'
  ],
  p_faq_safety_en := 'Avoid reishi (Ganoderma lucidum) in bleeding disorders, thrombocytopenia, liver disease, pregnancy, and breastfeeding. Rare cases of acute hepatotoxicity (mostly with powdered unextracted mushroom) and additive bleeding risk with anticoagulants/antiplatelets are documented.',
  p_faq_safety_fr := 'Éviter le reishi en cas de troubles de la coagulation, de maladie hépatique, de grossesse ou d''allaitement : de rares cas d''hépatotoxicité aiguë (surtout avec la poudre brute) et un risque hémorragique accru avec les anticoagulants sont décrits.',
  p_faq_dosage_en := 'Adult studies typically use standardized hot-water extracts (1.5–3 g/day dried equivalent) short term; avoid prolonged unextracted powder due to rare hepatotoxicity reports.',
  p_faq_dosage_fr := 'Les études adultes utilisent surtout des extraits aqueux standardisés (1,5–3 g/j équivalent sec) à court terme ; éviter la poudre brute prolongée.',
  p_review_note := 'Synced reishi LiverTox powdered-mushroom hepatotoxicity & bleeding cautions'
);

-- 2.13 Skullcap, Cat's Claw, White Willow
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'skullcap',
  p_dosage_en := 'Short-term adult reference only (verify authenticated Scutellaria lateriflora free of germander adulteration): 1–2 g dried aerial herb as tea up to 3 times daily.',
  p_dosage_fr := 'Référence adulte à court terme uniquement (vérifier l''authenticité de Scutellaria lateriflora, sans adultération par la germandrée) : 1 à 2 g de plante séchée en infusion jusqu''à 3 fois/jour.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'ADULTERATION / HEPATOTOXICITY RISK: Historical skullcap liver-injury cases (LiverTox) were linked largely to adulteration with hepatotoxic germander (Teucrium spp.) — only use authenticated, third-party-tested Scutellaria lateriflora, and stop for any jaundice or dark urine.',
    'Avoid in liver disease, pregnancy, breastfeeding, children, and alongside sedatives, alcohol, or hepatotoxic drugs.'
  ],
  p_contraindications_fr := ARRAY[
    'RISQUE D''ADULTÉRATION HÉPATOTOXIQUE : des cas d''hépatite attribués à la scutellaire étaient liés à une adultération par la germandrée (Teucrium spp.) — n''utiliser que des produits authentifiés et arrêter en cas d''ictère.',
    'Éviter en cas de maladie hépatique, grossesse, allaitement, chez l''enfant et avec les sédatifs ou l''alcool.'
  ],
  p_faq_safety_en := 'Avoid unverified skullcap products and avoid use in liver disease, pregnancy, breastfeeding, or alongside sedatives: historical hepatotoxicity cases were linked largely to accidental substitution with toxic germander (Teucrium spp.).',
  p_faq_safety_fr := 'Éviter la scutellaire non authentifiée (risque d''adultération par la germandrée hépatotoxique) ainsi qu''en cas de maladie hépatique, grossesse, allaitement ou prise de sédatifs.',
  p_faq_dosage_en := 'Traditional adult reference is 1–2 g dried authenticated Scutellaria lateriflora aerial herb as tea up to 3 times daily; discontinue immediately if liver symptoms develop.',
  p_faq_dosage_fr := 'Référence adulte traditionnelle : 1 à 2 g de parties aériennes authentifiées de Scutellaria lateriflora en infusion jusqu''à 3 fois/jour.',
  p_review_note := 'Added skullcap germander-adulteration hepatotoxicity & sedation warnings'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'cats-claw',
  p_dosage_en := 'Short-term adult reference only: 20–60 mg/day standardized pentacyclic oxindole alkaloid extract (or 1 g dried inner bark 2–3 times daily); avoid long-term unmonitored use.',
  p_dosage_fr := 'Référence adulte à court terme uniquement : 20 à 60 mg/j d''extrait standardisé (ou 1 g d''écorce interne 2 à 3 fois/jour).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Strictly avoid during pregnancy (historical abortifacient/uterotonic risk; NCCIH) and breastfeeding.',
    'Avoid in autoimmune diseases (lupus, MS, rheumatoid arthritis) or organ transplantation due to immunostimulatory effects and interference with immunosuppressants.',
    'Caution in hypotension, bleeding disorders, leukemia, and with anticoagulants or antihypertensives.'
  ],
  p_contraindications_fr := ARRAY[
    'À éviter formellement pendant la grossesse (risque abortif/utérotonique ; NCCIH) et l''allaitement.',
    'À éviter en cas de maladie auto-immune ou de greffe d''organe (effet immunostimulant interférant avec les immunosuppresseurs).',
    'Prudence en cas d''hypotension, de troubles de la coagulation ou de prise d''anticoagulants.'
  ],
  p_faq_safety_en := 'Per NCCIH, cat''s claw (Uncaria tomentosa) is unsafe during pregnancy and breastfeeding and should be avoided in autoimmune diseases, organ transplants, bleeding disorders, or low blood pressure.',
  p_faq_safety_fr := 'Selon le NCCIH, la griffe de chat est déconseillée pendant la grossesse et l''allaitement et à éviter en cas de maladie auto-immune, de greffe ou de troubles hémorragiques.',
  p_review_note := 'Added NCCIH autoimmune & pregnancy warnings on cats-claw'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'white-willow',
  p_dosage_en := 'EMA HMPC (Salicis cortex, adults >=18 only, short-term use only): standardized bark extract providing 120–240 mg total salicin daily in divided doses (<=4 weeks for low back pain; <=3 days for fever/headache without physician review).',
  p_dosage_fr := 'EMA HMPC (adultes >=18 ans uniquement, court terme) : extrait standardisé apportant 120 à 240 mg de salicine/jour en prises divisées (<=4 semaines pour lombalgie ; <=3 jours pour fièvre/céphalée sans avis médical).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED UNDER AGE 18 (Reye''s syndrome risk from salicylates; EMA HMPC).',
    'Contraindicated in aspirin/NSAID hypersensitivity, asthma triggered by salicylates, active peptic ulcer disease, bleeding disorders, G6PD deficiency, severe renal/hepatic impairment, pregnancy (especially third trimester), and breastfeeding.',
    'Avoid combining with anticoagulants (warfarin, DOACs), antiplatelets (aspirin, clopidogrel), NSAIDs, or methotrexate.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉE AVANT 18 ANS (risque de syndrome de Reye lié aux salicylés ; EMA HMPC).',
    'Contre-indiquée en cas d''allergie à l''aspirine/AINS, d''asthme aux salicylés, d''ulcère gastro-duodénal actif, de troubles hémorragiques, de déficit en G6PD, de grossesse et d''allaitement.',
    'Éviter l''association avec les anticoagulants, antiplaquettaires, AINS ou le méthotrexate.'
  ],
  p_faq_safety_en := 'White willow bark contains salicin (metabolized to salicylic acid) and is CONTRAINDICATED under age 18 due to Reye''s syndrome risk (EMA HMPC), as well as in pregnancy, breastfeeding, aspirin/NSAID allergy, peptic ulcers, bleeding disorders, or with anticoagulants/NSAIDs.',
  p_faq_safety_fr := 'L''écorce de saule blanc contient de la salicine et est CONTRE-INDIQUÉE avant 18 ans (risque de syndrome de Reye ; EMA), pendant la grossesse, l''allaitement, en cas d''allergie à l''aspirine, d''ulcère actif ou sous anticoagulants/AINS.',
  p_faq_dosage_en := 'EMA HMPC restricts white willow bark strictly to adults (>=18): standardized extract supplying 120–240 mg salicin/day short term (seek medical care if fever/headache lasts >3 days).',
  p_faq_dosage_fr := 'L''EMA réserve le saule blanc aux adultes (>=18 ans) : extrait standardisé apportant 120 à 240 mg de salicine/jour à court terme.',
  p_review_note := 'Enforced EMA Reye syndrome <18 ban, salicylate allergy & ulcer/bleeding warnings on white-willow'
);

-- 2.14 Anthraquinone Stimulant Laxatives (aloe-vera, aloe-vera-leaf, senna-leaf, cassia-acutifolia, frangula-purshiana, rhamnus-frangula)
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'aloe-vera',
  p_dosage_en := 'Topical inner leaf gel: apply externally to minor burns/skin irritation. Oral anthraquinone latex (EMA HMPC, short-term use only): 10–30 mg hydroxyanthracene derivatives (as barbaloin) once at bedtime for NO MORE than 7 days; never exceed 1 week.',
  p_dosage_fr := 'Gel interne topique : application externe sur irritation cutanée légère. Latex oral à anthraquinones (EMA, court terme uniquement) : 10 à 30 mg de dérivés hydroxyanthracéniques le soir pendant AU PLUS 7 jours.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'IARC Group 2B: Non-decolorized whole-leaf Aloe vera extract (containing aloin/anthraquinones) is classified as possibly carcinogenic to humans; oral latex/whole-leaf use is linked to severe cramping, hypokalemia, acute kidney injury, and LiverTox B hepatotoxicity.',
    'EMA HMPC restricts oral anthraquinone laxative use strictly to <=7 days — contraindicated in pregnancy, breastfeeding, children under 12, intestinal obstruction, inflammatory bowel disease (Crohn''s, ulcerative colitis), appendicitis, and undiagnosed abdominal pain.',
    'Hypokalemia from stimulant laxative overuse potentiates digoxin and QT-prolonging antiarrhythmic toxicity.'
  ],
  p_contraindications_fr := ARRAY[
    'Groupe 2B CIRC : l''extrait de feuille entière non décoloré (contenant de l''aloïne) est classé cancérogène possible ; l''usage oral expose à crampes, hypokaliémie, atteinte rénale et hépatotoxicité (LiverTox B).',
    'L''EMA limite l''usage laxatif oral à <=7 jours — contre-indiqué pendant la grossesse, l''allaitement, avant 12 ans, en cas d''occlusion intestinale, de MICI ou de douleur abdominale inexpliquée.',
    'L''hypokaliémie majore la toxicité de la digoxine et des antiarythmiques allongeant le QT.'
  ],
  p_faq_safety_en := 'Distinguish topical inner-leaf gel (generally well tolerated on intact skin) from oral aloe latex/non-decolorized whole-leaf extract (IARC Group 2B possible carcinogen; LiverTox B hepatotoxicity; kidney injury and hypokalemia). Oral aloe laxatives are restricted to <=7 days (EMA) and contraindicated in pregnancy, breastfeeding, under age 12, IBD, and bowel obstruction.',
  p_faq_safety_fr := 'Distinguez le gel interne topique du latex/extrait de feuille entière oral (groupe 2B CIRC, hépatotoxicité LiverTox B, hypokaliémie). L''usage laxatif oral est limité à <=7 jours (EMA) et contre-indiqué pendant la grossesse, l''allaitement, avant 12 ans et en cas de MICI ou d''occlusion.',
  p_faq_dosage_en := 'Topical inner gel: apply externally as needed. Oral anthraquinone latex (adults only, EMA cap): 10–30 mg hydroxyanthracene derivatives once at bedtime for a maximum of 7 days.',
  p_faq_dosage_fr := 'Gel topique en usage externe. Latex oral (adultes, limite EMA) : 10 à 30 mg d''hydroxyanthracènes le soir pendant 7 jours maximum.',
  p_review_note := 'Aligned aloe-vera with IARC 2B, LiverTox B & EMA 7-day anthraquinone cap'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'aloe-vera-leaf',
  p_dosage_en := 'EMA HMPC (Aloes folii succus siccatus, short-term use only): standardized latex supplying 10–30 mg hydroxyanthracene derivatives (as aloin) once daily at night for NO MORE than 7 days. (Previously listed 100–300 mg aloin exceeded EMA safe limits 3–10x.)',
  p_dosage_fr := 'EMA HMPC (court terme uniquement) : latex standardisé apportant 10 à 30 mg de dérivés hydroxyanthracéniques (en aloïne) une fois le soir pendant AU PLUS 7 jours.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'IARC Group 2B possible human carcinogen (non-decolorized whole-leaf extract) and LiverTox B hepatotoxicity; oral anthraquinone latex causes severe cramping, hypokalemia, and acute renal/hepatic injury at high doses.',
    'Contraindicated in pregnancy, breastfeeding, children under 12, IBD (Crohn''s/ulcerative colitis), intestinal obstruction, severe dehydration, and alongside digoxin, diuretics, or QT-prolonging antiarrhythmics.',
    'Not effective for cancer or melanoma (MSK About Herbs); strictly cap oral laxative use at <=7 days.'
  ],
  p_contraindications_fr := ARRAY[
    'Cancérogène possible (groupe 2B CIRC, extrait de feuille entière non décoloré) et hépatotoxicité (LiverTox B) ; le latex oral provoque hypokaliémie et atteinte rénale/hépatique à forte dose.',
    'Contre-indiqué pendant la grossesse, l''allaitement, avant 12 ans, en cas de MICI, d''occlusion intestinale ou avec digoxine/diurétiques/antiarythmiques.',
    'Aucune efficacité clinique contre le cancer ou le mélanome ; limiter l''usage laxatif à <=7 jours.'
  ],
  p_modern_uses_en := ARRAY['Short-term relief of occasional constipation (standardized oral latex <=7 days per EMA)', 'Topical soothing of minor skin irritation (purified inner gel only)'],
  p_modern_uses_fr := ARRAY['Soulagement à court terme de la constipation occasionnelle (latex standardisé <=7 jours selon l''EMA)', 'Apaisement cutané topique (gel interne purifié uniquement)'],
  p_faq_safety_en := 'Oral aloe whole-leaf extract is an IARC Group 2B possible carcinogen linked to hypokalemia, kidney injury, and LiverTox B hepatotoxicity. Limit oral anthraquinone latex strictly to 10–30 mg aloin/night for <=7 days; contraindicated in pregnancy, breastfeeding, under 12, IBD, and bowel obstruction.',
  p_faq_safety_fr := 'L''extrait oral de feuille entière d''aloès est classé groupe 2B CIRC et associé à hypokaliémie, atteinte rénale et hépatotoxicité. Limiter à 10–30 mg d''aloïne/soir pendant <=7 jours ; contre-indiqué pendant la grossesse, l''allaitement, avant 12 ans et en cas de MICI.',
  p_faq_dosage_en := 'EMA HMPC maximum adult oral laxative dose is 10–30 mg hydroxyanthracene derivatives (as aloin) once nightly for no more than 7 days — do NOT take 100–300 mg aloin/day.',
  p_faq_dosage_fr := 'La posologie maximale EMA chez l''adulte est de 10 à 30 mg d''hydroxyanthracènes (en aloïne) le soir pendant 7 jours au plus.',
  p_review_note := 'Corrected 100-300 mg aloin overdose to EMA 10-30 mg <=7d, removed cancer claim & added IARC 2B/LiverTox B on aloe-vera-leaf'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'senna-leaf',
  p_dosage_en := 'EMA HMPC / Health Canada (short-term use only): standardized preparation supplying 15–30 mg hydroxyanthracene derivatives (as sennoside B) once at bedtime for NO MORE than 7 days (use lowest effective dose 2–3 times/week).',
  p_dosage_fr := 'EMA HMPC / Santé Canada (court terme uniquement) : préparation standardisée apportant 15 à 30 mg de sennosides B le soir pendant AU PLUS 7 jours (dose minimale efficace).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Short-term stimulant laxative ONLY (<=7 days) — chronic use causes electrolyte depletion (hypokalemia), laxative dependence, melanosis coli, and rare hepatotoxicity.',
    'Contraindicated in pregnancy, breastfeeding, children under 12, intestinal obstruction, Crohn''s disease, ulcerative colitis, appendicitis, and undiagnosed abdominal pain.',
    'Hypokalemia markedly increases toxicity of cardiac glycosides (digoxin), QT-prolonging antiarrhythmics, thiazide/loop diuretics, and corticosteroids.'
  ],
  p_contraindications_fr := ARRAY[
    'Laxatif stimulant à court terme UNIQUEMENT (<=7 jours) — l''usage prolongé expose à hypokaliémie, dépendance et rares atteintes hépatiques.',
    'Contre-indiqué pendant la grossesse, l''allaitement, avant 12 ans, en cas d''occlusion intestinale, de maladie de Crohn, de colite ulcéreuse ou de douleur abdominale inexpliquée.',
    'L''hypokaliémie majore la toxicité de la digoxine, des antiarythmiques allongeant le QT, des diurétiques hypokaliémiants et des corticoïdes.'
  ],
  p_faq_safety_en := 'Senna leaf is a short-term stimulant laxative (maximum 7 days) contraindicated in pregnancy, breastfeeding, children under 12, bowel obstruction, IBD, and undiagnosed abdominal pain. Potassium loss increases toxicity of digoxin and QT-prolonging antiarrhythmics.',
  p_faq_safety_fr := 'Le séné est un laxatif stimulant limité à 7 jours maximum, contre-indiqué pendant la grossesse, l''allaitement, avant 12 ans, en cas d''occlusion ou de MICI ; risque d''hypokaliémie avec la digoxine et les antiarythmiques.',
  p_faq_dosage_en := 'Adults: 15–30 mg sennosides once at bedtime using the lowest effective dose for no longer than 7 days without medical supervision.',
  p_faq_dosage_fr := 'Adultes : 15 à 30 mg de sennosides le soir à la dose minimale efficace pendant 7 jours au plus sans avis médical.',
  p_review_note := 'Capped senna-leaf at <=7 days & added digoxin/antiarrhythmic/IBD/pregnancy warnings'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'cassia-acutifolia',
  p_dosage_en := 'EMA HMPC (Sennae folium, short-term use only): standardized extract supplying 15–30 mg sennoside B once at bedtime for NO MORE than 7 days.',
  p_dosage_fr := 'EMA HMPC (court terme uniquement) : préparation standardisée apportant 15 à 30 mg de sennosides B le soir pendant AU PLUS 7 jours.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Stimulant anthraquinone laxative (<=7 days max) — contraindicated in pregnancy, breastfeeding, children under 12, bowel obstruction, IBD, and undiagnosed abdominal pain.',
    'Chronic overuse causes hypokalemia, potentiating cardiac glycosides (digoxin) and QT-prolonging antiarrhythmics.'
  ],
  p_contraindications_fr := ARRAY[
    'Laxatif stimulant à anthraquinones (<=7 jours max) — contre-indiqué pendant la grossesse, l''allaitement, avant 12 ans, en cas d''occlusion ou de MICI.',
    'Risque d''hypokaliémie majorant la toxicité de la digoxine et des antiarythmiques.'
  ],
  p_faq_safety_en := 'Alexandrian senna (Cassia acutifolia / Senna alexandrina) is restricted to <=7 days and contraindicated in pregnancy, breastfeeding, under age 12, IBD, bowel obstruction, and unmonitored use with digoxin or antiarrhythmics.',
  p_faq_safety_fr := 'Le séné d''Alexandrie est limité à <=7 jours et contre-indiqué pendant la grossesse, l''allaitement, avant 12 ans, en cas de MICI ou d''occlusion.',
  p_faq_dosage_en := 'Adults: 15–30 mg sennosides once nightly for up to 7 days maximum.',
  p_faq_dosage_fr := 'Adultes : 15 à 30 mg de sennosides le soir pendant 7 jours maximum.',
  p_review_note := 'Aligned cassia-acutifolia with EMA senna 7-day cap & hypokalemia/pregnancy warnings'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'frangula-purshiana',
  p_dosage_en := 'EMA HMPC (Rhamni purshianae cortex, short-term use only): standardized aged bark supplying 10–30 mg hydroxyanthracene derivatives (as cascaroside A) once at bedtime for NO MORE than 7 days.',
  p_dosage_fr := 'EMA HMPC (écorce vieillie, court terme uniquement) : 10 à 30 mg de dérivés hydroxyanthracéniques (en cascaroside A) le soir pendant AU PLUS 7 jours.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Short-term stimulant laxative ONLY (<=7 days; aged bark only — fresh bark causes violent emesis); linked to hypokalemia, LiverTox rare hepatotoxicity, and cardiac-glycoside/antiarrhythmic toxicity.',
    'Contraindicated in pregnancy, breastfeeding, children under 12, bowel obstruction, Crohn''s disease, ulcerative colitis, appendicitis, and undiagnosed abdominal pain.'
  ],
  p_contraindications_fr := ARRAY[
    'Laxatif stimulant à court terme UNIQUEMENT (<=7 jours, écorce vieillie uniquement) ; risque d''hypokaliémie, d''hépatotoxicité rare et de toxicité avec la digoxine ou les antiarythmiques.',
    'Contre-indiqué pendant la grossesse, l''allaitement, avant 12 ans, en cas d''occlusion intestinale ou de MICI.'
  ],
  p_faq_safety_en := 'Cascara sagrada (Frangula purshiana) must not exceed 7 days of use and is contraindicated in pregnancy, breastfeeding, under age 12, bowel obstruction, IBD, and unmonitored combinations with digoxin, diuretics, or QT-prolonging antiarrhythmics.',
  p_faq_safety_fr := 'Le cascara sagrada ne doit pas dépasser 7 jours et est contre-indiqué pendant la grossesse, l''allaitement, avant 12 ans, en cas d''occlusion ou de MICI.',
  p_faq_dosage_en := 'EMA HMPC adult dose: 10–30 mg cascarosides once at bedtime for a maximum of 7 days (use aged bark preparations only).',
  p_faq_dosage_fr := 'Posologie adulte EMA : 10 à 30 mg de cascarosides le soir pendant 7 jours maximum.',
  p_review_note := 'Aligned frangula-purshiana with EMA 7-day cap & hypokalemia/antiarrhythmic/pregnancy bans'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'rhamnus-frangula',
  p_dosage_en := 'EMA HMPC (Frangulae cortex, short-term use only): standardized aged bark supplying 10–30 mg glucofrangulins once at bedtime for NO MORE than 7 days.',
  p_dosage_fr := 'EMA HMPC (écorce vieillie de bourdaine, court terme uniquement) : 10 à 30 mg de glucofrangulines le soir pendant AU PLUS 7 jours.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC contraindicates alder buckthorn bark in intestinal obstruction, IBD (Crohn''s/ulcerative colitis), appendicitis, undiagnosed abdominal pain, severe dehydration, children under 12, pregnancy, and breastfeeding.',
    'Only properly aged/heat-treated bark may be used (fresh bark causes violent vomiting/cramping); hypokalemia from overuse potentiates digoxin and antiarrhythmic toxicity.'
  ],
  p_contraindications_fr := ARRAY[
    'L''EMA contre-indique l''écorce de bourdaine en cas d''occlusion intestinale, de MICI, d''appendicite, de douleur abdominale inexpliquée, avant 12 ans, pendant la grossesse et l''allaitement.',
    'Seule l''écorce vieillie peut être utilisée (l''écorce fraîche provoque de violents vomissements) ; l''hypokaliémie majore la toxicité de la digoxine et des antiarythmiques.'
  ],
  p_faq_safety_en := 'Per EMA HMPC, alder buckthorn (Rhamnus frangula) is contraindicated in pregnancy, breastfeeding, children under 12, bowel obstruction, IBD, and undiagnosed abdominal pain. Limit use strictly to <=7 days and watch for hypokalemia with digoxin or antiarrhythmics.',
  p_faq_safety_fr := 'Selon l''EMA, la bourdaine (Rhamnus frangula) est contre-indiquée pendant la grossesse, l''allaitement, avant 12 ans, en cas d''occlusion ou de MICI ; limiter à <=7 jours.',
  p_faq_dosage_en := 'EMA HMPC adult dose: 10–30 mg glucofrangulins from aged bark once nightly for <=7 days maximum.',
  p_faq_dosage_fr := 'Posologie adulte EMA : 10 à 30 mg de glucofrangulines le soir pendant 7 jours maximum.',
  p_review_note := 'Replaced denied-contraindication FAQ & added EMA 7-day/IBD/pregnancy bans on rhamnus-frangula'
);

-- 2.15 Kava, Red Yeast Rice, Butterbur, Arnica
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'kava',
  p_dosage_en := 'No weight-scalable safe self-care dose — LiverTox Category A hepatotoxin linked to severe acute hepatitis, liver failure, and liver transplants; large 2020 RCT (Sarris et al.) found kava did NOT outperform placebo for generalized anxiety disorder.',
  p_dosage_fr := 'Aucune dose sûre en automédication — hépatotoxine LiverTox catégorie A associée à des hépatites fulminantes et transplantations hépatiques ; l''essai 2020 de Sarris n''a pas montré d''efficacité supérieure au placebo dans le TAG.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'LIVERTOX CATEGORY A HEPATOTOXIN: Linked to severe idiosyncratic acute liver injury, fulminant hepatic failure, liver transplantation, and fatalities (NCCIH/FDA/Health Canada) — stop immediately for jaundice, dark urine, fatigue, or right upper abdominal pain.',
    'Contraindicated in any liver disease, alcohol consumption, pregnancy, breastfeeding, Parkinson''s disease, depression, and alongside hepatotoxic drugs, sedatives, or CYP450 substrates.',
    'May impair driving and cause kava dermopathy with prolonged use.'
  ],
  p_contraindications_fr := ARRAY[
    'HÉPATOTOXINE LIVERTOX CATÉGORIE A : associée à des hépatites aiguës sévères, insuffisances hépatiques fulminantes, greffes et décès — arrêter immédiatement en cas d''ictère ou d''urines foncées.',
    'Contre-indiqué en cas d''atteinte hépatique, de consommation d''alcool, de grossesse, d''allaitement, de maladie de Parkinson et avec les sédatifs ou médicaments hépatotoxiques.',
    'Altère la vigilance au volant et peut provoquer une dermopathie en usage prolongé.'
  ],
  p_faq_safety_en := 'Kava (Piper methysticum) is a LiverTox Category A hepatotoxin linked to severe acute liver failure, liver transplantation, and death (NCCIH/FDA), and the 2020 Sarris RCT found it no better than placebo for GAD. Avoid in liver disease, alcohol use, pregnancy, breastfeeding, and alongside sedatives or hepatotoxic medications.',
  p_faq_safety_fr := 'Le kava est classé LiverTox catégorie A (insuffisance hépatique aiguë, greffe, décès) et l''essai clinique de 2020 n''a pas démontré de supériorité sur le placebo dans l''anxiété généralisée. À éviter en cas de maladie hépatique, d''alcool, de grossesse, d''allaitement ou de sédatifs.',
  p_faq_dosage_en := 'No unmonitored safe self-care dose is established due to unpredictable idiosyncratic hepatotoxicity; do not self-dose kava without physician evaluation and liver monitoring.',
  p_faq_dosage_fr := 'Aucune dose sûre en automédication n''est établie en raison du risque imprévisible d''hépatotoxicité grave.',
  p_review_note := 'Reconciled kava with LiverTox A & Sarris 2020 negative GAD trial'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'red-yeast-rice',
  p_dosage_en := 'No standardized safe unmonitored OTC dose — monacolin K is chemically identical to prescription lovastatin; EFSA concluded no safe daily intake can be established and EU Regulation 2022/860 restricts monacolins to <3 mg/day (with further prohibition under EU review).',
  p_dosage_fr := 'Aucune dose OTC sûre non surveillée — la monacoline K est identique à la lovastatine sur ordonnance ; l''EFSA n''a pas pu établir de dose journalière sûre et le règlement UE 2022/860 limite les monacolines à <3 mg/j.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains monacolin K (identical to prescription lovastatin) with full statin toxicity risks: myopathy, rhabdomyolysis, acute kidney injury, and hepatotoxicity; commercial products vary wildly in potency and may contain nephrotoxic citrinin.',
    'Contraindicated in pregnancy (teratogenic statin risk), breastfeeding, liver disease, active myopathy, adults >70 without clinician review, and alongside statins, fibrates (gemfibrozil), niacin, macrolides, azoles, cyclosporine, grapefruit, or heavy alcohol.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient de la monacoline K (identique à la lovastatine) avec les mêmes risques graves : myopathie, rhabdomyolyse, hépatotoxicité ; risque de contamination par la citrinine néphrotoxique.',
    'Contre-indiquée pendant la grossesse (risque tératogène), l''allaitement, en cas de maladie hépatique et avec les statines, fibrates, macrolides, azolés, ciclosporine ou le pamplemousse.'
  ],
  p_faq_safety_en := 'Red yeast rice contains monacolin K — chemically identical to lovastatin — carrying risks of myopathy, rhabdomyolysis, hepatotoxicity, and citrinin contamination; EFSA concluded no safe intake level exists and the EU caps monacolins below 3 mg/day. Strictly avoid in pregnancy, breastfeeding, liver disease, or alongside statins, fibrates, or CYP3A4 inhibitors.',
  p_faq_safety_fr := 'La levure de riz rouge contient de la monacoline K (identique à la lovastatine), exposant à myopathie, rhabdomyolyse, hépatotoxicité et contamination par la citrinine. Strictement déconseillée pendant la grossesse, l''allaitement, en cas de maladie hépatique ou avec statines/fibrates/inhibiteurs CYP3A4.',
  p_faq_dosage_en := 'No safe unmonitored OTC dose is established (EFSA); EU Regulation 2022/860 restricts supplements to <3 mg total monacolins/day, while U.S. FDA treats lovastatin-containing products as unapproved drugs. Use prescription statins under physician supervision instead.',
  p_faq_dosage_fr := 'Aucune dose sûre non surveillée n''est établie (EFSA ; plafond UE <3 mg/j de monacolines). Privilégier un suivi médical.',
  p_review_note := 'Aligned red-yeast-rice with EFSA/EU 2022/860 <3 mg & lovastatin/citrinin toxicity'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'butterbur',
  p_dosage_en := 'Reference only (PA-free certified extract only, <=16 weeks max under clinician monitoring): 50–75 mg twice daily in migraine trials; NEVER use raw/unprocessed butterbur (contains carcinogenic PAs), and monitor liver symptoms even with PA-free extracts.',
  p_dosage_fr := 'Référence uniquement (extrait certifié sans AP, <=16 semaines max sous suivi médical) : 50 à 75 mg deux fois/jour ; NE JAMAIS consommer la plante brute (AP cancérogènes) et surveiller les signes hépatiques même avec un extrait sans AP.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Raw butterbur contains hepatotoxic and carcinogenic pyrrolizidine alkaloids (PAs). Even certified PA-free extracts (e.g., Petadolex) have been linked in pharmacovigilance and PubMed reports to rare severe acute hepatitis and liver transplantation — stop immediately for jaundice, dark urine, or right upper abdominal pain.',
    'Contraindicated in liver disease, pregnancy, breastfeeding, children, and Asteraceae (ragweed) allergy; limit use to <=16 weeks.'
  ],
  p_contraindications_fr := ARRAY[
    'La plante brute contient des alcaloïdes pyrrolizidiniques hépatotoxiques et cancérogènes. Même des extraits certifiés sans AP (ex. Petadolex) ont été associés à de rares hépatites aiguës sévères et greffes hépatiques — arrêter immédiatement en cas d''ictère ou d''urines foncées.',
    'Contre-indiquée en cas de maladie hépatique, grossesse, allaitement, chez l''enfant et en cas d''allergie aux Astéracées ; ne pas dépasser 16 semaines.'
  ],
  p_faq_safety_en := 'Never use raw butterbur (carcinogenic/hepatotoxic PAs). Even PA-free extracts (such as Petadolex) have rare documented cases of acute hepatitis and liver failure/transplant, so butterbur is contraindicated in liver disease, pregnancy, breastfeeding, and Asteraceae allergy and should not exceed 16 weeks.',
  p_faq_safety_fr := 'Ne jamais utiliser le pétasite brut (AP hépatotoxiques). Même les extraits sans AP sont associés à de rares hépatites graves ; contre-indiqué en cas de maladie hépatique, grossesse, allaitement et allergie aux Astéracées (max 16 semaines).',
  p_faq_dosage_en := 'Migraine clinical trials used PA-free certified extracts at 50–75 mg twice daily for <=16 weeks under medical supervision; discontinue immediately if signs of liver injury develop.',
  p_faq_dosage_fr := 'Les essais sur la migraine ont utilisé 50 à 75 mg d''extrait certifié sans AP 2 fois/jour pendant <=16 semaines sous surveillance médicale.',
  p_review_note := 'Corrected PA-free liver-safety overclaim & added Petadolex HILI/16-week cap on butterbur'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'arnica',
  p_dosage_en := 'EMA HMPC — STRICTLY EXTERNAL / CUTANEOUS ON INTACT SKIN ONLY (adults and adolescents >=12 yrs): apply diluted tincture/cream/gel thinly 2–3 times daily. NEVER ingest crude arnica orally.',
  p_dosage_fr := 'EMA HMPC — USAGE EXTERNE SUR PEAU INTACTE UNIQUEMENT (>=12 ans) : appliquer la crème/gel/teinture diluée 2 à 3 fois/jour. NE JAMAIS INGÉRER l''arnica brute.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'NEVER INGEST ORALLY (non-homeopathic): Contains helenalin sesquiterpene lactones causing severe gastroenteritis, cardiotoxicity/arrhythmias, organ failure, and death.',
    'Apply ONLY to intact skin — never on open wounds, broken skin, or mucous membranes; contraindicated in Asteraceae allergy, pregnancy, breastfeeding, and under age 12 (EMA HMPC).'
  ],
  p_contraindications_fr := ARRAY[
    'NE JAMAIS INGÉRER (hors dilutions homéopathiques) : l''hélénaline provoque gastro-entérite sévère, cardiotoxicité et défaillance d''organes.',
    'Appliquer UNIQUEMENT sur peau intacte (jamais sur plaie ouverte) ; contre-indiquée en cas d''allergie aux Astéracées, grossesse, allaitement et avant 12 ans (EMA).'
  ],
  p_faq_safety_en := 'Arnica montana is strictly for external use on intact skin (EMA HMPC) and must NEVER be swallowed in herbal/non-homeopathic form (helenalin causes severe GI and cardiac toxicity). Avoid on broken skin, in Asteraceae allergy, pregnancy, breastfeeding, and children under 12.',
  p_faq_safety_fr := 'L''arnica est strictement réservée à l''usage externe sur peau intacte (EMA) et ne doit JAMAIS être ingérée (hélénaline toxique). Éviter sur peau lésée, en cas d''allergie aux Astéracées, de grossesse, d''allaitement et avant 12 ans.',
  p_faq_dosage_en := 'External intact skin only: apply diluted EMA-compliant gel, ointment, or tincture thinly 2–3 times daily. Never ingest orally.',
  p_faq_dosage_fr := 'Usage externe sur peau intacte uniquement : appliquer 2 à 3 fois/jour. Aucune dose orale sûre.',
  p_review_note := 'Synced arnica EMA external-intact-skin-only & oral helenalin toxicity'
);

-- 2.16 Yerba Mate, Kelp, Dulse, Ascophyllum nodosum, Fennel, Anise, Clove, Papaya Leaf
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'yerba-mate',
  p_dosage_en := 'EMA HMPC (Mate folium, adults >=18): 2.5 g dried leaf infused in hot (NOT scalding >65°C) water up to 1–2 times daily; monitor total daily caffeine intake (keep <=400 mg/day adults; avoid in pregnancy/lactation).',
  p_dosage_fr := 'EMA HMPC (adultes >=18 ans) : 2,5 g de feuilles séchées en infusion (eau chaude <65 °C, jamais brûlante) 1 à 2 fois/jour ; limiter la caféine totale.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'IARC Group 2A: Drinking yerba mate or any beverage very hot (>65°C / 149°F) is classified as probably carcinogenic to humans (esophageal squamous cell carcinoma); allow infusions to cool below 65°C and avoid combining with tobacco/alcohol.',
    'High caffeine content (~30–85 mg/cup) — avoid in cardiac arrhythmias, uncontrolled hypertension, gastric/duodenal ulcers, hyperthyroidism, anxiety, pregnancy, breastfeeding, and under 18 (EMA HMPC).'
  ],
  p_contraindications_fr := ARRAY[
    'Groupe 2A CIRC : boire du maté ou toute boisson très chaude (>65 °C) est probablement cancérogène pour l''humain (cancer de l''œsophage) ; laisser tiédir sous 65 °C.',
    'Riche en caféine — contre-indiqué en cas d''arythmie, d''hypertension non contrôlée, d''ulcère gastrique, d''hyperthyroïdie, de grossesse, d''allaitement et avant 18 ans (EMA).'
  ],
  p_faq_safety_en := 'Allow yerba mate to cool below 65°C (149°F): IARC classifies very hot beverages (>65°C) as Group 2A probably carcinogenic for esophageal cancer. Due to caffeine, EMA also contraindicates medicinal use in arrhythmias, uncontrolled hypertension, ulcers, hyperthyroidism, pregnancy, breastfeeding, and under 18.',
  p_faq_safety_fr := 'Laissez tiédir le maté sous 65 °C (les boissons très chaudes >65 °C sont classées groupe 2A CIRC pour le cancer de l''œsophage). Contre-indiqué en cas d''arythmie, d''ulcère, d''hyperthyroïdie, de grossesse, d''allaitement et avant 18 ans.',
  p_faq_dosage_en := 'EMA HMPC adult dose: 2.5 g dried leaf infused and cooled below 65°C, 1–2 times daily, counting toward total daily caffeine limits.',
  p_faq_dosage_fr := 'Posologie adulte EMA : 2,5 g de feuilles infusées et tiédies sous 65 °C, 1 à 2 fois/jour.',
  p_review_note := 'Added IARC Group 2A >65C esophageal cancer & EMA caffeine contraindications on yerba-mate'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'kelp',
  p_dosage_en := 'EMA HMPC (Fuci thallus, adults >=18 only, short-term use only): standardized iodine-quantified preparations ONLY — total daily iodine intake from ALL sources must stay strictly below 400 µg/day (EMA) and NEVER exceed the NIH 1,100 µg/day adult UL.',
  p_dosage_fr := 'EMA HMPC (Fuci thallus, adultes >=18 ans, court terme) : préparations standardisées et dosées en iode UNIQUEMENT — apport total <400 µg/j (EMA) et jamais >1 100 µg/j (limite supérieure NIH).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'IODINE & THYROID HAZARD: Unstandardized Fucus vesiculosus/kelp contains highly variable, excessive iodine capable of triggering hyperthyroidism, hypothyroidism, goiter, or autoimmune thyroiditis (NIH ODS / EMA).',
    'HEAVY-METAL CONTAMINATION: Brown seaweeds bioaccumulate arsenic, cadmium, lead, and mercury — use only contaminant-tested, iodine-standardized products.',
    'Contraindicated in hyperthyroidism, Hashimoto''s/Graves'' or other thyroid disorders, iodine allergy, pregnancy, breastfeeding, under 18, and alongside levothyroxine, antithyroid drugs, amiodarone, or lithium.'
  ],
  p_contraindications_fr := ARRAY[
    'RISQUE THYROÏDIEN (IODE) : le varech/kelp non standardisé contient des taux d''iode excessifs et variables pouvant déclencher hyperthyroïdie, hypothyroïdie ou thyroïdite auto-immune.',
    'CONTAMINATION MÉTAUX LOURDS : bioaccumulation d''arsenic, cadmium, plomb et mercure — n''utiliser que des produits testés et dosés en iode.',
    'Contre-indiqué en cas de maladie thyroïdienne, grossesse, allaitement, avant 18 ans et avec lévothyroxine, antithyroïdiens, amiodarone ou lithium.'
  ],
  p_faq_safety_en := 'Kelp / bladderwrack (Fucus vesiculosus) carries serious risks of iodine-induced hyper- or hypothyroidism (exceeding the NIH 1,100 µg/day UL) and heavy-metal/arsenic contamination. Contraindicated in thyroid disease, pregnancy, breastfeeding, under 18, and with thyroid medications, amiodarone, or lithium.',
  p_faq_safety_fr := 'Le varech (Fucus vesiculosus) expose à des troubles thyroïdiens par excès d''iode et à une contamination par l''arsenic ou les métaux lourds. Contre-indiqué en cas de maladie thyroïdienne, grossesse, allaitement, avant 18 ans et avec médicaments thyroïdiens, amiodarone ou lithium.',
  p_faq_dosage_en := 'Use ONLY iodine-quantified, heavy-metal-tested adult preparations keeping total daily iodine strictly <=400 µg/day per EMA (never exceed NIH 1,100 µg/day UL).',
  p_faq_dosage_fr := 'Utiliser uniquement des préparations adultes testées et dosées en iode (<=400 µg/j d''iode total selon l''EMA ; jamais >1 100 µg/j).',
  p_review_note := 'Added NIH ODS iodine UL, heavy-metal/arsenic & thyroid contraindications on kelp'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'dulse',
  p_dosage_en := 'Culinary food amounts only (no standardized supplemental dose; monitor total daily iodine intake against NIH 1,100 µg/day adult UL and check heavy-metal testing).',
  p_dosage_fr := 'Usage alimentaire culinaire uniquement (aucune posologie de supplément standardisée ; surveiller l''apport en iode <1 100 µg/j et les métaux lourds).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Variable high iodine content can disrupt thyroid function (hypo- or hyperthyroidism) if consumed in concentrated supplements above the NIH 1,100 µg/day adult UL.',
    'Marine seaweeds can accumulate arsenic and heavy metals; avoid concentrated dulse supplements in thyroid disease, pregnancy, breastfeeding, or alongside levothyroxine, antithyroid drugs, or amiodarone.'
  ],
  p_contraindications_fr := ARRAY[
    'La teneur variable en iode peut perturber la fonction thyroïdienne en cas de supplémentation concentrée (>1 100 µg/j).',
    'Risque d''accumulation d''arsenic et métaux lourds ; éviter les suppléments concentrés en cas de maladie thyroïdienne, grossesse, allaitement ou traitement thyroïdien.'
  ],
  p_faq_safety_en := 'While culinary amounts of tested dulse (Palmaria palmata) are generally tolerated, concentrated supplements carry variable iodine (thyroid disruption above 1,100 µg/day) and heavy-metal/arsenic risks — avoid concentrated supplements in thyroid disease, pregnancy, or breastfeeding.',
  p_faq_safety_fr := 'Les suppléments concentrés de dulse présentent des risques d''excès d''iode (thyroïde) et de métaux lourds/arsenic ; à éviter en cas de maladie thyroïdienne, grossesse ou allaitement.',
  p_faq_dosage_en := 'No standardized medicinal dose is established; keep to moderate culinary intake and avoid high-dose iodine supplements exceeding NIH 1,100 µg/day UL.',
  p_faq_dosage_fr := 'Aucune posologie médicinale standardisée ; se limiter à un usage alimentaire modéré.',
  p_review_note := 'Added iodine UL & heavy-metal/thyroid warnings on dulse'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'ascophyllum-nodosum',
  p_dosage_en := 'No weight-scalable oral supplement dose — extremely high and variable iodine content can exceed NIH 1,100 µg/day UL in a single gram; use only iodine-quantified, heavy-metal-tested products.',
  p_dosage_fr := 'Aucune posologie orale standardisée — teneur très élevée et variable en iode pouvant dépasser 1 100 µg/j dès 1 g ; n''utiliser que des produits testés et dosés en iode.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Very high variable iodine content (frequently 500–1,200+ µg/g) risks iodine-induced thyroid dysfunction (hyperthyroidism, hypothyroidism, thyroiditis).',
    'Bioaccumulates inorganic arsenic and heavy metals; contraindicated in thyroid disease, pregnancy, breastfeeding, and with thyroid drugs, amiodarone, or lithium.'
  ],
  p_contraindications_fr := ARRAY[
    'Teneur en iode très élevée et variable exposant à une dysthyroïdie (hyper- ou hypothyroïdie).',
    'Bioaccumulation d''arsenic et de métaux lourds ; contre-indiquée en cas de maladie thyroïdienne, grossesse, allaitement ou traitement thyroïdien/amiodarone/lithium.'
  ],
  p_faq_safety_en := 'Ascophyllum nodosum (rockweed) contains very high, variable iodine and may bioaccumulate arsenic and heavy metals. Avoid in thyroid disease, pregnancy, breastfeeding, and alongside thyroid medications, amiodarone, or lithium.',
  p_faq_safety_fr := 'Ascophyllum nodosum renferme des taux très élevés et variables d''iode et peut accumuler de l''arsenic ; à éviter en cas de maladie thyroïdienne, grossesse ou allaitement.',
  p_faq_dosage_en := 'No weight-scalable safe supplement dose is established; total daily iodine from all sources must never exceed the NIH 1,100 µg/day adult UL.',
  p_faq_dosage_fr := 'Aucune posologie standardisée sûre ; l''apport total d''iode ne doit jamais dépasser 1 100 µg/j.',
  p_review_note := 'Added iodine UL & arsenic/thyroid warnings on ascophyllum-nodosum'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'fennel',
  p_dosage_en := 'EMA HMPC (Foeniculi dulcis fructus, adults >=18, short-term use only): 1.5–2.5 g crushed sweet fennel fruit as infusion up to 3 times daily for <=2 weeks; minimize estragole exposure and NEVER ingest fennel essential oil in pregnancy or young children.',
  p_dosage_fr := 'EMA HMPC (adultes >=18 ans, court terme) : 1,5 à 2,5 g de fruits écrasés en infusion jusqu''à 3 fois/jour pendant <=2 semaines ; limiter l''estragole et ne jamais donner aux jeunes enfants ou pendant la grossesse.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'ESTRAGOLE GENOTOXICITY PRECAUTION (EMA HMPC): Fennel fruit and essential oil contain estragole (genotoxic/carcinogenic in animal bioassays) — medicinal fennel tea/extracts are NOT recommended during pregnancy, breastfeeding, or in infants and children under 4 years.',
    'Avoid in Apiaceae (celery, carrot, mugwort, birch pollen) allergy and hormone-sensitive conditions (weak estrogenic activity); never ingest undiluted essential oil.'
  ],
  p_contraindications_fr := ARRAY[
    'PRÉCAUTION ESTRAGOLE (EMA HMPC) : le fenouil contient de l''estragole (génotoxique/cancérogène chez l''animal) — les tisanes/extraits médicinaux sont déconseillés pendant la grossesse, l''allaitement et chez les enfants de moins de 4 ans.',
    'Éviter en cas d''allergie aux Apiacées et de pathologies hormonodépendantes ; ne jamais ingérer l''huile essentielle.'
  ],
  p_faq_safety_en := 'Culinary spice amounts are generally safe, but medicinal fennel teas and extracts contain estragole (a genotoxic carcinogen in animal studies): EMA HMPC advises against medicinal fennel in pregnancy, breastfeeding, and infants/children under 4 years. Also avoid in Apiaceae allergy.',
  p_faq_safety_fr := 'Hors usage culinaire, le fenouil médicinal contient de l''estragole : l''EMA le déconseille pendant la grossesse, l''allaitement et chez les enfants de moins de 4 ans, ainsi qu''en cas d''allergie aux Apiacées.',
  p_faq_dosage_en := 'EMA HMPC adult dose: 1.5–2.5 g crushed sweet fennel fruit in boiling water up to 3 times daily for <=2 weeks. Do not give medicinal fennel tea to infants/children under 4.',
  p_faq_dosage_fr := 'Posologie adulte EMA : 1,5 à 2,5 g de fruits écrasés en infusion jusqu''à 3 fois/jour pendant <=2 semaines.',
  p_review_note := 'Enforced EMA estragole pregnancy/lactation/<4y ban on fennel'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'anise-green',
  p_dosage_en := 'EMA HMPC (Anisi fructus, adults >=18, short-term use only): 1–3.5 g crushed anise fruit as infusion up to 3 times daily for <=2 weeks; NEVER ingest undiluted anise essential oil.',
  p_dosage_fr := 'EMA HMPC (adultes >=18 ans, court terme) : 1 à 3,5 g de fruits écrasés en infusion jusqu''à 3 fois/jour pendant <=2 semaines ; ne jamais ingérer l''huile essentielle pure.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains estragole and trans-anethole — EMA HMPC advises against medicinal anise/oil during pregnancy, breastfeeding, and in children under 12 (essential oil is contraindicated under 18 and in seizure history).',
    'Contraindicated in Apiaceae or anethole allergy; never confuse edible Pimpinella anisum with toxic Japanese star anise (Illicium anisatum).'
  ],
  p_contraindications_fr := ARRAY[
    'Contient de l''estragole et de l''anéthole — l''EMA déconseille l''usage médicinal pendant la grossesse, l''allaitement et chez l''enfant ; ne jamais ingérer l''huile essentielle pure.',
    'Contre-indiqué en cas d''allergie aux Apiacées ou à l''anéthole.'
  ],
  p_faq_safety_en := 'Culinary anise is safe, but medicinal anise preparations contain estragole and anethole and are not recommended by EMA during pregnancy, breastfeeding, or in children. Avoid in Apiaceae/anethole allergy and never ingest undiluted essential oil.',
  p_faq_safety_fr := 'Hors usage culinaire, l''anis médicinal est déconseillé par l''EMA pendant la grossesse, l''allaitement et chez l''enfant, et contre-indiqué en cas d''allergie aux Apiacées ou à l''anéthole.',
  p_faq_dosage_en := 'EMA HMPC adult dose: 1–3.5 g crushed anise fruit as herbal tea up to 3 times daily for <=2 weeks.',
  p_faq_dosage_fr := 'Posologie adulte EMA : 1 à 3,5 g de fruits écrasés en infusion jusqu''à 3 fois/jour pendant <=2 semaines.',
  p_review_note := 'Enforced EMA estragole/anethole pregnancy/pediatric warnings on anise-green'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'clove',
  p_dosage_en := 'EMA HMPC (Caryophylli floris aetheroleum, adults >=18 ONLY — oromucosal topical use only): 1–5% diluted solution/gel applied locally to affected tooth/gum for <=1 week. NEVER swallow clove oil and NEVER use for infant teething.',
  p_dosage_fr := 'EMA HMPC (adultes >=18 ans UNIQUEMENT — usage oromuqueux local uniquement) : solution/gel dilué (1–5 %) appliqué localement pendant <=1 semaine. NE JAMAIS AVALER l''huile essentielle ni l''utiliser pour les poussées dentaires du nourrisson.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'SEVERE PEDIATRIC & HEPATIC OIL TOXICITY: Clove oil is 60–90% eugenol — ingesting even 5–10 mL (or smaller amounts in toddlers/infants) causes CNS depression, seizures, coagulopathy, and fulminant liver failure (Poison Control / NIH). NEVER use for infant teething.',
    'Eugenol inhibits platelet aggregation — avoid concentrated clove oil with anticoagulants/antiplatelets or bleeding disorders, and avoid medicinal clove oil during pregnancy, breastfeeding, or under age 18 (EMA).'
  ],
  p_contraindications_fr := ARRAY[
    'TOXICITÉ GRAVE DE L''HUILE (EUGÉNOL 60–90 %) : l''ingestion de faibles volumes (surtout chez le nourrisson/enfant) provoque coma, convulsions, troubles de coagulation et insuffisance hépatique fulminante. NE JAMAIS utiliser pour les poussées dentaires.',
    'Effet antiplaquettaire (risque hémorragique sous anticoagulants) ; usage médicinal déconseillé pendant la grossesse, l''allaitement et avant 18 ans (EMA).'
  ],
  p_faq_safety_en := 'Culinary cloves are safe, but clove essential oil (60–90% eugenol) is severely toxic if swallowed — causing seizures, coma, coagulopathy, and fulminant liver failure, especially in infants and young children (NEVER use for teething). EMA restricts topical diluted dental use to adults >=18 only and advises against pregnancy/breastfeeding use.',
  p_faq_safety_fr := 'L''huile essentielle de girofle (60–90 % eugénol) est gravement toxique par ingestion (convulsions, coma, insuffisance hépatique fulminante, surtout chez le nourrisson — jamais pour les dents). L''EMA limite l''usage local dilué aux adultes >=18 ans.',
  p_faq_dosage_en := 'EMA HMPC (adults >=18 only): apply 1–5% diluted clove oil locally to an aching tooth/gum for <=1 week while awaiting dental care; never swallow clove oil.',
  p_faq_dosage_fr := 'EMA (adultes >=18 ans uniquement) : application locale diluée (1–5 %) pendant <=1 semaine en attendant le dentiste ; ne jamais avaler.',
  p_review_note := 'Added clove oil eugenol pediatric liver-failure/seizure & EMA topical-only warnings'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'papaya-leaf',
  p_dosage_en := 'No standardized safe supplemental dose established; never use papaya leaf extracts to replace medical care for dengue fever or thrombocytopenia.',
  p_dosage_fr := 'Aucune posologie de supplément standardisée sûre établie ; ne jamais substituer aux soins médicaux pour la dengue ou une thrombopénie.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Strictly avoid papaya leaf extracts, unripe papaya, and crude papain/latex during pregnancy (uterotonic contraction/miscarriage risk in preclinical studies) and breastfeeding.',
    'High cross-reactivity in natural rubber latex allergy (latex-fruit syndrome) and papain hypersensitivity.',
    'Potential bleeding interaction with warfarin/anticoagulants; never self-manage dengue hemorrhagic fever without hospital care.'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter formellement les extraits de feuilles de papaye, la papaye verte et le latex/papaïne pendant la grossesse (effet utérotonique) et l''allaitement.',
    'Allergie croisée fréquente avec le latex naturel (syndrome latex-fruits) et la papaïne.',
    'Interaction potentielle avec la warfarine ; ne jamais automédiquer une dengue sans prise en charge médicale.'
  ],
  p_faq_safety_en := 'Avoid papaya leaf extracts, unripe papaya, and papain supplements during pregnancy (uterotonic risk), breastfeeding, natural rubber latex allergy (latex-fruit cross-reactivity), or alongside warfarin without clinician monitoring.',
  p_faq_safety_fr := 'Éviter les extraits de feuilles de papaye pendant la grossesse (effet utérotonique), l''allaitement, en cas d''allergie au latex ou sous warfarine.',
  p_faq_dosage_en := 'No standardized safe human therapeutic dose is established across regulatory monographs; clinical evidence for platelet support remains preliminary.',
  p_faq_dosage_fr := 'Aucune posologie thérapeutique standardisée n''est établie par les autorités réglementaires.',
  p_review_note := 'Added papaya-leaf pregnancy uterotonic & latex-fruit allergy warnings'
);

-- 2.17 Garcinia, Spirulina, Fo-Ti, Guduchi, Curcumin, Sweet Annie, Griffonia
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'garcinia-gummi-gutta',
  p_dosage_en := 'No weight-scalable safe supplement dose — linked to severe idiosyncratic hepatotoxicity including acute liver failure and transplantation (LiverTox / Health Canada); clinical weight-loss benefit is minimal/uncertain (NCCIH).',
  p_dosage_fr := 'Aucune dose de supplément sûre — associée à des hépatites aiguës sévères avec insuffisance hépatique et transplantation (LiverTox / Santé Canada) ; bénéfice pondéral minimal/incertain (NCCIH).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'HEPATOTOXICITY HAZARD (LiverTox / Health Canada): Linked to severe acute hepatitis, jaundice, and acute liver failure requiring transplantation — discontinue immediately for dark urine, yellowing of skin/eyes, nausea, or right upper abdominal pain.',
    'Case reports of mania and serotonin toxicity with SSRIs/serotonergic drugs.',
    'Contraindicated in liver disease, bipolar/psychiatric disorders, pregnancy, breastfeeding, and children.'
  ],
  p_contraindications_fr := ARRAY[
    'RISQUE D''HÉPATOTOXICITÉ GRAVE (LiverTox / Santé Canada) : cas d''hépatite aiguë et d''insuffisance hépatique nécessitant transplantation — arrêter immédiatement en cas d''ictère ou d''urines foncées.',
    'Cas rapportés de manie et de toxicité sérotoninergique avec les ISRS.',
    'Contre-indiquée en cas de maladie hépatique, trouble bipolaire, grossesse, allaitement et chez l''enfant.'
  ],
  p_faq_safety_en := 'Garcinia cambogia (Garcinia gummi-gutta) supplements have caused severe idiosyncratic liver injury, including acute liver failure and transplantation (LiverTox / Health Canada), and rare mania/serotonin toxicity with SSRIs. Avoid in liver disease, psychiatric illness, pregnancy, breastfeeding, and children.',
  p_faq_safety_fr := 'Garcinia cambogia a été associée à des atteintes hépatiques graves (insuffisance hépatique aiguë, greffe ; LiverTox / Santé Canada) et à des cas de manie avec les ISRS. À éviter en cas de maladie du foie, trouble bipolaire, grossesse ou allaitement.',
  p_faq_dosage_en := 'No safe unmonitored supplement dose is established given unpredictable hepatotoxicity and minimal clinical weight-loss efficacy (NCCIH).',
  p_faq_dosage_fr := 'Aucune dose sûre n''est établie vu le risque imprévisible d''hépatotoxicité et l''efficacité clinique minime.',
  p_review_note := 'Added LiverTox/Health Canada hepatotoxicity & SSRI/mania warnings on garcinia-gummi-gutta'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'spirulina',
  p_dosage_en := 'Adult dietary reference (third-party microcystin-tested products only): 1–3 g/day (up to 8–10 g/day in short-term adult trials).',
  p_dosage_fr := 'Référence adulte (produits testés sans microcystines uniquement) : 1 à 3 g/j (jusqu''à 8–10 g/j dans certains essais courts).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PHENYLKETONURIA (PKU): Spirulina contains high phenylalanine levels that can cause neurologic harm in PKU (MedlinePlus / NCCIH).',
    'MICROCYSTIN & HEAVY-METAL CONTAMINATION RISK: Unregulated blue-green algae may be contaminated with hepatotoxic microcystins or heavy metals — choose ONLY third-party-certified microcystin-free products.',
    'Avoid in autoimmune diseases (MS, lupus, rheumatoid arthritis), immunosuppressive therapy, and unverified products during pregnancy or breastfeeding.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉE EN CAS DE PHÉNYLCÉTONURIE (PCU) : teneur élevée en phénylalanine.',
    'RISQUE DE CONTAMINATION AUX MICROCYSTINES (HÉPATOTOXINES) ET MÉTAUX LOURDS : choisir uniquement des produits certifiés sans microcystines.',
    'Éviter en cas de maladie auto-immune, sous immunosuppresseurs et pendant la grossesse ou l''allaitement sans produit certifié et avis médical.'
  ],
  p_faq_safety_en := 'Spirulina is strictly contraindicated in phenylketonuria (PKU) and should be avoided in autoimmune diseases. Because blue-green algae can be contaminated with liver-damaging microcystins and heavy metals (NCCIH), only use third-party-tested products and avoid unverified supplements in pregnancy or breastfeeding.',
  p_faq_safety_fr := 'La spiruline est contre-indiquée en cas de phénylcétonurie (PCU) et déconseillée dans les maladies auto-immunes. N''utiliser que des produits testés sans microcystines (hépatotoxines) ni métaux lourds.',
  p_review_note := 'Added PKU, microcystin hepatotoxin & autoimmune contraindications on spirulina'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'fo-ti-prepared',
  p_dosage_en := 'No weight-scalable safe OTC dose — LiverTox Category A hepatotoxin linked to severe acute hepatitis, liver failure, and transplantation (even with prepared/processed root); do not self-dose.',
  p_dosage_fr := 'Aucune dose OTC sûre — hépatotoxine LiverTox catégorie A associée à des hépatites aiguës graves et greffes hépatiques (y compris avec la racine préparée) ; éviter l''automédication.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'LIVERTOX CATEGORY A HEPATOTOXIN: Polygonum multiflorum (both raw and prepared Fo-Ti / He Shou Wu) is a leading cause of severe herbal acute hepatitis, liver failure, transplantation, and death — stop immediately for jaundice, dark urine, fatigue, or upper abdominal pain.',
    'Contraindicated in liver disease, hormone-sensitive cancers (phytoestrogenic activity), pregnancy, breastfeeding, children, and alongside hepatotoxic drugs or anticoagulants.'
  ],
  p_contraindications_fr := ARRAY[
    'HÉPATOTOXINE LIVERTOX CATÉGORIE A : Polygonum multiflorum (cru ou préparé) provoque des hépatites aiguës graves, insuffisances hépatiques, greffes et décès — arrêter immédiatement en cas d''ictère ou d''urines foncées.',
    'Contre-indiqué en cas de maladie hépatique, cancers hormonodépendants, grossesse, allaitement et avec les médicaments hépatotoxiques.'
  ],
  p_modern_uses_en := ARRAY['No established safe clinical self-care indication (LiverTox Category A hepatotoxin)'],
  p_modern_uses_fr := ARRAY['Aucune indication clinique sûre en automédication (hépatotoxine LiverTox A)'],
  p_faq_safety_en := 'Fo-Ti (Polygonum multiflorum) is a LiverTox Category A hepatotoxin causing severe acute hepatitis, liver failure, and liver transplantation even in prepared forms. It is NOT a safe liver tonic and must be avoided in liver disease, hormone-sensitive conditions, pregnancy, and breastfeeding.',
  p_faq_safety_fr := 'Le Fo-Ti (Polygonum multiflorum) est une hépatotoxine LiverTox catégorie A responsable d''hépatites aiguës graves et de greffes hépatiques, même sous forme préparée. À éviter en automédication.',
  p_faq_dosage_en := 'No safe unmonitored OTC dose is established due to idiosyncratic LiverTox Category A hepatotoxicity (previously listed 9–15 g exceeded even Chinese Pharmacopoeia limits).',
  p_faq_dosage_fr := 'Aucune dose OTC sûre n''est établie en raison de l''hépatotoxicité grave (LiverTox catégorie A).',
  p_review_note := 'Removed liver-toning claim & enforced LiverTox A hepatotoxicity warnings on fo-ti-prepared'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'guduchi',
  p_dosage_en := 'No weight-scalable safe OTC dose — linked to LiverTox Category A acute hepatitis and autoimmune-like herb-induced liver injury (including fatal cases); avoid unmonitored self-dosing.',
  p_dosage_fr := 'Aucune dose OTC sûre — associée à des hépatites aiguës et atteintes hépatiques de type auto-immun (LiverTox A, cas mortels rapportés) ; éviter l''automédication.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'HEPATOTOXICITY / AUTOIMMUNE-LIKE HILI (LiverTox Category A): Tinospora cordifolia (and misidentified T. crispa) is linked to >50 documented cases of acute hepatitis mimicking autoimmune hepatitis, including progressive liver failure and fatalities — stop immediately for jaundice, dark urine, or abdominal pain.',
    'Contraindicated in chronic liver disease, autoimmune hepatitis or other autoimmune disorders, pregnancy, breastfeeding, and children.'
  ],
  p_contraindications_fr := ARRAY[
    'HÉPATOTOXICITÉ / HÉPATITE AUTO-IMMUNE (LiverTox A) : Tinospora cordifolia (et adultérations par T. crispa) est associée à de nombreux cas d''hépatite aiguë sévère de type auto-immun — arrêter immédiatement en cas d''ictère ou d''urines foncées.',
    'Contre-indiquée en cas de maladie hépatique, de maladie auto-immune, de grossesse, d''allaitement et chez l''enfant.'
  ],
  p_modern_uses_en := ARRAY['No established safe clinical self-care indication (autoimmune-like hepatotoxicity risk)'],
  p_modern_uses_fr := ARRAY['Aucune indication clinique sûre en automédication (risque d''hépatite auto-immune)'],
  p_faq_safety_en := 'Guduchi (Tinospora cordifolia / giloy) is linked to severe acute autoimmune-like herb-induced liver injury (LiverTox A, including fatal cases and T. crispa misidentification). It is NOT safe for liver protection and is contraindicated in liver disease, autoimmune disorders, pregnancy, and breastfeeding.',
  p_faq_safety_fr := 'Le guduchi (Tinospora cordifolia) est associé à des hépatites aiguës sévères de type auto-immun (LiverTox A). Il n''est PAS hépatoprotecteur et est contre-indiqué en cas de maladie hépatique ou auto-immune, de grossesse ou d''allaitement.',
  p_faq_dosage_en := 'No safe unmonitored OTC dose is established given documented autoimmune-like hepatotoxicity; consult a physician before any use.',
  p_faq_dosage_fr := 'Aucune dose OTC sûre n''est établie vu le risque documenté d''hépatite aiguë.',
  p_review_note := 'Removed liver-protection contradiction & added LiverTox A autoimmune-like HILI warning on guduchi'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'curcumin',
  p_dosage_en := 'Formulation-dependent adult trial reference only (not weight-scalable): 500–1,000 mg/day standard curcuminoids (lower for enhanced-bioavailability piperine/liposomal forms); enhanced-bioavailability formulations carry LiverTox Category A hepatotoxicity reports.',
  p_dosage_fr := 'Référence d''essais adultes dépendant de la formulation (non extrapolable au poids) : 500–1 000 mg/j de curcuminoïdes standards ; les formes à biodisponibilité augmentée (pipérine/liposomales) sont associées à de rares hépatites aiguës (LiverTox A).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'ENHANCED-BIOAVAILABILITY HEPATOTOXICITY (LiverTox A): Rare severe idiosyncratic liver injury is linked especially to piperine-enhanced or nanoparticle curcumin supplements (distinct from culinary turmeric) — stop immediately for jaundice, dark urine, nausea, or abdominal pain.',
    'Contraindicated in bile-duct obstruction, gallstones, active liver disease, pregnancy (concentrated supplements), and breastfeeding.',
    'Piperine-enhanced products inhibit CYP3A4/P-gp and raise levels of many medications; disclose use before scheduled surgery (bleeding risk).'
  ],
  p_contraindications_fr := ARRAY[
    'HÉPATOTOXICITÉ DES FORMES CONCENTRÉES (LiverTox A) : de rares atteintes hépatiques graves sont associées surtout aux extraits de curcumine avec pipérine ou nanoparticules — arrêter immédiatement en cas d''ictère ou d''urines foncées.',
    'Contre-indiquée en cas d''obstruction biliaire, calculs biliaires, maladie hépatique, grossesse et allaitement.',
    'La pipérine modifie le métabolisme de nombreux médicaments (CYP3A4/P-gp) ; risque hémorragique.'
  ],
  p_faq_safety_en := 'Concentrated curcumin supplements — especially piperine-enhanced or high-bioavailability formulations — have caused rare severe idiosyncratic liver injury (LiverTox A, distinct from culinary turmeric). Avoid in liver disease, gallstones/bile-duct obstruction, pregnancy, and breastfeeding, and screen medications for piperine CYP3A4/P-gp and bleeding interactions.',
  p_faq_safety_fr := 'Les suppléments concentrés de curcumine (surtout avec pipérine ou haute biodisponibilité) sont associés à de rares hépatites aiguës graves (LiverTox A). Éviter en cas de maladie hépatique, calculs biliaires, grossesse ou allaitement.',
  p_faq_dosage_en := 'Dosage depends heavily on formulation (500–1,000 mg/day standard extract; lower for bioavailable complexes) and cannot be weight-scaled safely; stop immediately if liver symptoms develop.',
  p_faq_dosage_fr := 'La posologie dépend fortement de la formulation (500–1 000 mg/j d''extrait standard) et ne doit pas être extrapolée au poids.',
  p_review_note := 'Added LiverTox A enhanced-bioavailability hepatotoxicity & piperine interaction warnings on curcumin'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'sweet-annie',
  p_dosage_en := 'No standardized safe self-care supplement dose — Artemisia annua supplements and teas are linked to acute cholestatic/hepatocellular liver injury (LiverTox / Medsafe / TGA) and must NEVER be used to self-treat malaria.',
  p_dosage_fr := 'Aucune dose de supplément sûre — Artemisia annua est associée à des hépatites aiguës (LiverTox / Medsafe / TGA) et ne doit JAMAIS remplacer un traitement médical du paludisme.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'HEPATOTOXICITY WARNING (LiverTox / TGA / Medsafe): Artemisia annua supplements and teas have caused acute cholestatic and hepatocellular liver injury — stop immediately for jaundice, dark urine, or upper abdominal pain.',
    'NEVER self-treat malaria or cancer with sweet wormwood tea/supplements (WHO advises against Artemisia tea monotherapy due to treatment failure and antimalarial drug resistance).',
    'Contraindicated in pregnancy (embryotoxic artemisinin risk), breastfeeding, liver disease, and Asteraceae allergy.'
  ],
  p_contraindications_fr := ARRAY[
    'HÉPATOTOXICITÉ (LiverTox / TGA / Medsafe) : des suppléments et tisanes d''Artemisia annua ont provoqué des hépatites aiguës — arrêter en cas d''ictère ou d''urines foncées.',
    'NE JAMAIS automédiquer le paludisme ou le cancer avec cette plante (l''OMS déconseille les tisanes d''Artemisia contre le paludisme).',
    'Contre-indiquée pendant la grossesse, l''allaitement, en cas de maladie hépatique et d''allergie aux Astéracées.'
  ],
  p_faq_safety_en := 'Sweet wormwood (Artemisia annua) supplements are linked to acute liver injury (LiverTox / TGA / Medsafe) and are contraindicated in pregnancy (embryotoxicity), breastfeeding, liver disease, and Asteraceae allergy. Never use herbal tea to treat malaria.',
  p_faq_safety_fr := 'L''armoise annuelle (Artemisia annua) est associée à des hépatites aiguës et contre-indiquée pendant la grossesse, l''allaitement et en cas de maladie hépatique. Ne jamais l''utiliser contre le paludisme.',
  p_faq_dosage_en := 'No safe unmonitored OTC dose is established; prescription artemisinin-based combination therapy (ACT) is strictly distinct from herbal supplements.',
  p_faq_dosage_fr := 'Aucune dose OTC sûre n''est établie ; les traitements antipaludiques prescrits (ACT) sont strictement distincts.',
  p_review_note := 'Added LiverTox/TGA/Medsafe hepatotoxicity, WHO malaria caveat & pregnancy ban on sweet-annie'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'griffonia-simplicifolia',
  p_dosage_en := 'Short-term adult reference only (standardized 5-HTP extract, not weight-scalable): 50–100 mg 5-HTP 1–3 times daily (max 300 mg/day per Health Canada NHP monograph) ONLY after screening out all serotonergic drugs.',
  p_dosage_fr := 'Référence adulte à court terme uniquement (extrait standardisé en 5-HTP) : 50 à 100 mg de 5-HTP 1 à 3 fois/jour (max 300 mg/j selon Santé Canada), uniquement en l''absence de tout médicament sérotoninergique.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'SEROTONIN SYNDROME HAZARD: 5-HTP directly increases CNS serotonin — strictly contraindicated with SSRIs, SNRIs, MAOIs, tricyclic antidepressants, tramadol, dextromethorphan, triptans, linezolid, or St. John''s wort.',
    'Avoid with carbidopa (causes scleroderma-like skin reactions), in scleroderma, eosinophilia-myalgia syndrome (EMS) history, pregnancy, breastfeeding, and children.'
  ],
  p_contraindications_fr := ARRAY[
    'RISQUE DE SYNDROME SÉROTONINERGIQUE : le 5-HTP est formellement contre-indiqué avec les ISRS, IRSN, IMAO, tricycliques, tramadol, dextrométhorphane, triptans ou millepertuis.',
    'Éviter avec la carbidopa (réactions sclérodermiformes), en cas de sclérodermie, d''antécédent de syndrome éosinophilie-myalgie (SEM), de grossesse, d''allaitement et chez l''enfant.'
  ],
  p_faq_safety_en := 'Griffonia simplicifolia (5-HTP) carries a serious risk of life-threatening serotonin syndrome if combined with SSRIs, SNRIs, MAOIs, tramadol, dextromethorphan, triptans, or St. John''s wort, and scleroderma-like reactions with carbidopa. Avoid in pregnancy, breastfeeding, scleroderma, or EMS history.',
  p_faq_safety_fr := 'Le griffonia (5-HTP) expose au syndrome sérotoninergique avec les antidépresseurs, le tramadol, le dextrométhorphane ou le millepertuis, et à des réactions sclérodermiformes avec la carbidopa. À éviter pendant la grossesse et l''allaitement.',
  p_faq_dosage_en := 'Health Canada NHP adult reference is 50–100 mg 5-HTP 1–3 times daily (max 300 mg/day), strictly avoiding serotonergic medications.',
  p_faq_dosage_fr := 'Référence adulte Santé Canada : 50 à 100 mg de 5-HTP 1 à 3 fois/jour (max 300 mg/j), hors tout médicament sérotoninergique.',
  p_review_note := 'Added 5-HTP serotonin syndrome, carbidopa & EMS contraindications on griffonia-simplicifolia'
);

-- 2.18 Remaining High-Risk Botanicals (Batch 2 tail: PA/thujone/cyanogenic/topical-oil/look-alike hazards)
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'boneset',
  p_dosage_en := 'No safe internal oral dose established — contains hepatotoxic pyrrolizidine alkaloids (lycopsamine, intermedine); avoid internal self-administration.',
  p_dosage_fr := 'Aucune dose orale sûre établie — contient des alcaloïdes pyrrolizidiniques hépatotoxiques ; éviter l''usage interne.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains hepatotoxic/carcinogenic unsaturated pyrrolizidine alkaloids (lycopsamine, intermedine) risking hepatic veno-occlusive disease.',
    'Contraindicated for internal use, in liver disease, pregnancy, breastfeeding, children, and Asteraceae allergy.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient des alcaloïdes pyrrolizidiniques hépatotoxiques et cancérogènes.',
    'Contre-indiquée par voie interne, en cas de maladie hépatique, grossesse, allaitement et allergie aux Astéracées.'
  ],
  p_faq_safety_en := 'Boneset (Eupatorium perfoliatum) contains hepatotoxic pyrrolizidine alkaloids and should not be taken internally, especially in liver disease, pregnancy, breastfeeding, children, or Asteraceae allergy.',
  p_faq_safety_fr := 'L''eupatoire perfoliée contient des alcaloïdes pyrrolizidiniques hépatotoxiques ; ne pas prendre par voie interne.',
  p_faq_dosage_en := 'No safe internal dose is established due to pyrrolizidine alkaloid hepatotoxicity.',
  p_faq_dosage_fr := 'Aucune dose interne sûre en raison des alcaloïdes pyrrolizidiniques.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'nutmeg',
  p_dosage_en := 'Culinary spice amounts ONLY (<1 g/day); doses >=5 g cause acute myristicin anticholinergic/CNS intoxication (hallucinations, tachycardia, seizures). No safe medicinal supplement dose.',
  p_dosage_fr := 'Usage culinaire UNIQUEMENT (<1 g/j) ; des doses >=5 g provoquent une intoxication aiguë à la myristicine (hallucinations, tachycardie, convulsions).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Myristicin and elemicin cause severe neurotoxicity (agitation, hallucinations, tachycardia, seizures, anticholinergic toxidrome) starting around 5 g (~1–2 teaspoons) and fatalities have occurred in high overdose.',
    'Strictly avoid medicinal/high doses during pregnancy (abortifacient/fetal tachycardia risk), breastfeeding, and in children.'
  ],
  p_contraindications_fr := ARRAY[
    'La myristicine provoque une neurotoxicité sévère (hallucinations, tachycardie, convulsions) dès ~5 g.',
    'Éviter toute dose médicinale pendant la grossesse, l''allaitement et chez l''enfant.'
  ],
  p_faq_safety_en := 'Culinary nutmeg is safe, but larger amounts (>=5 g) cause myristicin poisoning (hallucinations, tachycardia, seizures) and are contraindicated in pregnancy, breastfeeding, and children.',
  p_faq_safety_fr := 'Au-delà de l''usage culinaire (>=5 g), la muscade provoque une intoxication à la myristicine et est contre-indiquée pendant la grossesse, l''allaitement et chez l''enfant.',
  p_faq_dosage_en := 'Culinary spice amounts only; no safe therapeutic supplement dose exists.',
  p_faq_dosage_fr := 'Usage culinaire uniquement ; aucune dose thérapeutique sûre.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'tea-tree',
  p_dosage_en := 'EMA HMPC — STRICTLY TOPICAL / EXTERNAL ONLY (diluted oil/gel 5–10% on skin; NEVER ingest orally).',
  p_dosage_fr := 'EMA HMPC — USAGE EXTERNE / TOPIQUE UNIQUEMENT (jamais par voie orale).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'NEVER INGEST ORALLY: Swallowing tea tree oil causes CNS depression, ataxia, confusion, aspiration pneumonitis, and coma (especially hazardous in young children).',
    'Topical allergic contact dermatitis (especially with oxidized oil) and rare prepubertal gynecomastia with repeated topical products; avoid under age 12 and in pregnancy/breastfeeding (EMA).'
  ],
  p_contraindications_fr := ARRAY[
    'NE JAMAIS INGÉRER : l''ingestion provoque dépression du SNC, ataxie, pneumopathie d''inhalation et coma (surtout chez l''enfant).',
    'Risque d''eczéma de contact (huile oxydée) ; usage médicinal déconseillé avant 12 ans, pendant la grossesse et l''allaitement (EMA).'
  ],
  p_faq_safety_en := 'Tea tree oil (Melaleuca alternifolia) is strictly for diluted topical use and must NEVER be swallowed (causes CNS depression, ataxia, and coma, especially in children). Avoid oxidized oil and keep out of reach of children.',
  p_faq_safety_fr := 'L''huile d''arbre à thé est strictement réservée à l''usage externe dilué et ne doit JAMAIS être avalée (dépression du SNC, coma, surtout chez l''enfant).',
  p_faq_dosage_en := 'External topical use only (diluted 5–10% formulations in adults/adolescents >=12 per EMA). Zero safe oral dose.',
  p_faq_dosage_fr := 'Usage externe dilué uniquement (EMA). Aucune dose orale sûre.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'thuja',
  p_dosage_en := 'No safe oral self-administered dose — contains high concentrations of neurotoxic, convulsant, and abortifacient thujone.',
  p_dosage_fr := 'Aucune dose orale sûre en automédication — riche en thuyone neurotoxique, convulsivante et abortive.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains high levels of neurotoxic alpha/beta-thujone causing severe seizures, hepatic/renal injury, gastroenteritis, and fatalities — NEVER ingest thuja essential oil or crude extracts.',
    'Strictly contraindicated in pregnancy (abortifacient), breastfeeding, children, seizure disorders, and liver/kidney disease.'
  ],
  p_contraindications_fr := ARRAY[
    'Riche en thuyone neurotoxique provoquant convulsions, atteinte hépato-rénale et décès — ne jamais ingérer l''huile essentielle ou des extraits bruts.',
    'Formellement contre-indiqué pendant la grossesse, l''allaitement, chez l''enfant et en cas d''épilepsie.'
  ],
  p_faq_safety_en := 'Thuja contains high levels of neurotoxic, abortifacient thujone capable of causing seizures and organ toxicity. Never ingest thuja oil or unstandardized extracts.',
  p_faq_safety_fr := 'Le thuya contient de la thuyone neurotoxique et abortive pouvant causer convulsions et toxicité grave ; ne jamais ingérer.',
  p_faq_dosage_en := 'No safe self-administered oral dose exists.',
  p_faq_dosage_fr := 'Aucune dose orale sûre n''existe.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'melaleuca-cajuputi',
  p_dosage_en := 'External/topical diluted use ONLY (adults >=18) — NEVER ingest cajuput essential oil and NEVER apply near the face/nose of infants or young children (1,8-cineole laryngospasm/apnea risk).',
  p_dosage_fr := 'Usage externe dilué UNIQUEMENT (adultes >=18 ans) — NE JAMAIS INGÉRER et ne jamais appliquer près du visage des nourrissons ou jeunes enfants (risque de laryngospasme au 1,8-cinéole).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'High 1,8-cineole content: oral ingestion causes CNS depression, seizures, and respiratory failure; facial/nasal application in infants or young children can trigger fatal laryngospasm and apnea.',
    'Strictly topical diluted adult use only; avoid in asthma, seizure disorders, pregnancy, breastfeeding, and children.'
  ],
  p_contraindications_fr := ARRAY[
    'Riche en 1,8-cinéole : l''ingestion provoque dépression du SNC et convulsions ; l''application faciale chez le jeune enfant peut déclencher un laryngospasme mortel.',
    'Usage externe dilué réservé à l''adulte ; éviter en cas d''asthme, d''épilepsie, de grossesse, d''allaitement et chez l''enfant.'
  ],
  p_faq_safety_en := 'Cajuput oil (Melaleuca cajuputi) is rich in 1,8-cineole and must NEVER be ingested or applied near the face/nose of infants or young children (laryngospasm/apnea and CNS toxicity risk).',
  p_faq_safety_fr := 'L''huile de cajeput (riche en 1,8-cinéole) ne doit JAMAIS être ingérée ni appliquée près du visage des enfants (risque de laryngospasme et toxicité neurologique).',
  p_faq_dosage_en := 'Diluted external adult use only; zero safe oral dose.',
  p_faq_dosage_fr := 'Usage externe dilué chez l''adulte uniquement ; aucune dose orale sûre.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'pomegranate-peel',
  p_dosage_en := 'No standardized safe oral dose established for pomegranate peel, root, or stem bark (distinct from culinary pomegranate fruit/juice); root and stem bark contain toxic pelletierine alkaloids.',
  p_dosage_fr := 'Aucune dose orale sûre établie pour l''écorce de fruit, de racine ou de tige (distincte du fruit/jus culinaire) ; l''écorce de racine/tige contient des alcaloïdes toxiques (pelletiérine).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Pomegranate root and stem bark contain toxic pelletierine alkaloids causing dizziness, visual disturbance, weakness, and respiratory paralysis; concentrated peel extracts contain high hydrolysable tannins risking GI/hepatic irritation.',
    'Avoid oral peel/bark extracts in pregnancy, breastfeeding, children, and alongside warfarin or CYP2C9/CYP3A4 substrates.'
  ],
  p_contraindications_fr := ARRAY[
    'L''écorce de racine et de tige de grenadier contient de la pelletiérine toxique ; les extraits concentrés d''écorce du fruit sont très riches en tanins irritants.',
    'Éviter les extraits oraux d''écorce pendant la grossesse, l''allaitement, chez l''enfant et avec la warfarine.'
  ],
  p_faq_safety_en := 'Unlike culinary pomegranate fruit/juice, pomegranate root/stem bark contains toxic pelletierine alkaloids and concentrated peel extracts lack standardized oral safety data — avoid oral peel/bark supplements in pregnancy, breastfeeding, and with warfarin.',
  p_faq_safety_fr := 'Contrairement au fruit/jus, l''écorce de grenadier (surtout racine/tige à pelletiérine) est toxique ; éviter les suppléments d''écorce pendant la grossesse, l''allaitement et sous warfarine.',
  p_faq_dosage_en := 'No standardized safe oral dose is established for pomegranate peel or bark extracts.',
  p_faq_dosage_fr := 'Aucune posologie orale sûre n''est établie pour les extraits d''écorce de grenade.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'tongkat-ali',
  p_dosage_en := 'No weight-scalable safe OTC dose — EFSA (2021) did NOT authorize Eurycoma longifolia as a novel food due to in-vivo DNA-damage/genotoxicity signals at high doses and commercial heavy-metal/PDE5-inhibitor adulteration concerns.',
  p_dosage_fr := 'Aucune dose OTC sûre établie — l''EFSA (2021) a refusé son autorisation comme nouvel aliment en raison de signaux de génotoxicité à forte dose et de risques de contamination/adultération.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EFSA (2021) raised genotoxicity/DNA-damage safety concerns for Eurycoma longifolia extracts, and commercial supplements have been found contaminated with mercury/lead or adulterated with undeclared sildenafil/tadalafil.',
    'Contraindicated in hormone-sensitive cancers (prostate, breast), pregnancy, breastfeeding, children, liver/kidney disease, and immunosuppression.'
  ],
  p_contraindications_fr := ARRAY[
    'L''EFSA (2021) a relevé des signaux de génotoxicité et de nombreux produits commerciaux ont été contaminés au mercure/plomb ou adultérés par des inhibiteurs de PDE5.',
    'Contre-indiqué en cas de cancer hormonodépendant (prostate, sein), grossesse, allaitement, maladie hépatique/rénale et chez l''enfant.'
  ],
  p_faq_safety_en := 'EFSA (2021) declined to establish a safe intake for Tongkat Ali (Eurycoma longifolia) due to genotoxicity signals, and commercial products carry heavy-metal and undeclared-drug adulteration risks. Avoid in hormone-sensitive cancers, pregnancy, breastfeeding, and liver/kidney disease.',
  p_faq_safety_fr := 'L''EFSA (2021) n''a pas validé l''innocuité du tongkat ali (signaux de génotoxicité ; risques d''adultération et métaux lourds). À éviter en cas de cancer hormonodépendant, grossesse ou allaitement.',
  p_faq_dosage_en := 'No regulatory safe daily dose is established (EFSA 2021 concluded safety was not established).',
  p_faq_dosage_fr := 'Aucune dose journalière sûre n''est validée par l''EFSA (2021).'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'wild-lettuce',
  p_dosage_en := 'No standardized safe human dose established — concentrated lactucarium/resins have caused anticholinergic/sedative poisoning, dizziness, mydriasis, and respiratory depression.',
  p_dosage_fr := 'Aucune dose humaine sûre standardisée — le lactucarium concentré a provoqué des intoxications sédatives et anticholinergiques.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Concentrated wild lettuce (Lactuca virosa) extracts have caused acute toxicity (severe sedation, tachycardia, mydriasis, urinary retention, respiratory depression).',
    'Contraindicated in pregnancy, breastfeeding, children, glaucoma, BPH/urinary retention, Asteraceae allergy, and with sedatives or alcohol.'
  ],
  p_contraindications_fr := ARRAY[
    'Les extraits concentrés de laitue vireuse ont provoqué sédation sévère, tachycardie, mydriase et dépression respiratoire.',
    'Contre-indiquée pendant la grossesse, l''allaitement, en cas de glaucome, d''allergie aux Astéracées et avec les sédatifs.'
  ],
  p_faq_safety_en := 'Wild lettuce (Lactuca virosa) lacks safe dosing standards and concentrated extracts can cause sedative/anticholinergic poisoning. Avoid in pregnancy, breastfeeding, glaucoma, Asteraceae allergy, and with CNS depressants.',
  p_faq_safety_fr := 'La laitue vireuse manque de données d''innocuité et ses extraits concentrés exposent à une toxicité sédative/anticholinergique ; à éviter pendant la grossesse, l''allaitement et avec les sédatifs.',
  p_faq_dosage_en := 'No standardized safe human dose is established.',
  p_faq_dosage_fr := 'Aucune posologie humaine sûre n''est établie.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'tsuga-canadensis',
  p_dosage_en := 'No standardized safe internal dose established — NEVER swallow conifer essential oil, and NEVER confuse eastern hemlock tree (Tsuga canadensis) with lethally poisonous poison hemlock (Conium maculatum).',
  p_dosage_fr := 'Aucune dose interne sûre établie — NE JAMAIS avaler l''huile essentielle et ne jamais confondre la pruche du Canada (Tsuga canadensis) avec la grande ciguë mortelle (Conium maculatum).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CRITICAL NAME DISTINCTION: Eastern hemlock (Tsuga canadensis) is a conifer completely unrelated to lethal poison hemlock (Conium maculatum) or water hemlock (Cicuta spp.).',
    'NEVER ingest conifer essential oil internally (severe GI/renal/CNS toxicity); avoid unstandardized internal bark/oil extracts in pregnancy, breastfeeding, and children.'
  ],
  p_contraindications_fr := ARRAY[
    'DISTINCTION CRITIQUE : la pruche du Canada (Tsuga canadensis) est un conifère sans lien avec la grande ciguë mortelle (Conium maculatum).',
    'NE JAMAIS ingérer l''huile essentielle de conifère ; éviter l''usage interne non standardisé pendant la grossesse, l''allaitement et chez l''enfant.'
  ],
  p_faq_safety_en := 'Eastern hemlock (Tsuga canadensis) is a conifer — NOT the lethal poison hemlock (Conium maculatum). Still, NEVER swallow conifer essential oil (toxic internally) and avoid unstandardized extracts during pregnancy or breastfeeding.',
  p_faq_safety_fr := 'La pruche du Canada (Tsuga canadensis) est distincte de la grande ciguë mortelle (Conium maculatum), mais son huile essentielle ne doit JAMAIS être ingérée.',
  p_faq_dosage_en := 'No standardized safe internal therapeutic dose is established; never ingest essential oil.',
  p_faq_dosage_fr := 'Aucune posologie interne sûre n''est établie ; ne jamais ingérer l''huile essentielle.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'pine-needle',
  p_dosage_en := 'No standardized safe medicinal oil/extract dose — NEVER swallow pine essential oil, and positively confirm species to avoid lethal look-alike yew (Taxus spp.) or toxic ponderosa pine.',
  p_dosage_fr := 'Aucune dose médicinale d''huile essentielle sûre — ne jamais avaler l''huile essentielle et ne jamais confondre avec l''if mortel (Taxus spp.).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'FORAGING FATALITY HAZARD: Never confuse pine needles with lethally cardiotoxic yew needles (Taxus spp.) or abortifacient ponderosa pine (Pinus ponderosa).',
    'NEVER ingest pine essential oil internally; avoid concentrated pine products in asthma/bronchospasm, pregnancy, breastfeeding, and young children.'
  ],
  p_contraindications_fr := ARRAY[
    'RISQUE MORTEL DE CONFUSION : ne jamais confondre les aiguilles de pin avec celles de l''if mortel (Taxus spp.).',
    'NE JAMAIS ingérer l''huile essentielle de pin ; éviter en cas d''asthme, de grossesse, d''allaitement et chez les jeunes enfants.'
  ],
  p_faq_safety_en := 'Never ingest pine essential oil and never forage needles without positive botanical identification to rule out lethal yew (Taxus spp.) or abortifacient Pinus ponderosa. Avoid concentrated products in pregnancy, breastfeeding, and asthma.',
  p_faq_safety_fr := 'Ne jamais ingérer l''huile essentielle de pin et ne jamais confondre avec l''if mortel (Taxus spp.). Éviter pendant la grossesse, l''allaitement et en cas d''asthme.',
  p_faq_dosage_en := 'No standardized safe internal essential-oil or medicinal extract dose is established.',
  p_faq_dosage_fr := 'Aucune dose interne d''huile essentielle sûre n''est établie.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'iris-pallida',
  p_dosage_en := 'No safe oral dose established — fresh rhizome causes severe mucosal blistering, vomiting, and bloody diarrhea; avoid internal self-administration.',
  p_dosage_fr := 'Aucune dose orale sûre établie — le rhizome frais est vésicant et provoque vomissements et diarrhées sanglantes ; éviter l''usage interne.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Fresh Iris pallida (orris) rhizome contains caustic iridin/triterpenoids causing severe oral/skin vesication, vomiting, and hemorrhagic diarrhea.',
    'Do not ingest fresh root or unstandardized extracts; contraindicated in pregnancy, breastfeeding, and children.'
  ],
  p_contraindications_fr := ARRAY[
    'Le rhizome frais provoque brûlures muqueuses/cutanées, vomissements et diarrhées hémorragiques.',
    'Ne pas ingérer ; contre-indiqué pendant la grossesse, l''allaitement et chez l''enfant.'
  ],
  p_faq_safety_en := 'Fresh orris root (Iris pallida) is caustic and causes severe mucosal irritation, vomiting, and bloody diarrhea. Avoid internal ingestion, especially in pregnancy, breastfeeding, and children.',
  p_faq_safety_fr := 'Le rhizome frais d''iris pâle est caustique (vomissements, diarrhées sanglantes) ; éviter l''usage interne.',
  p_faq_dosage_en := 'No safe oral dose is established; do not self-dose.',
  p_faq_dosage_fr := 'Aucune dose orale sûre n''est établie.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'fabiana-imbricata',
  p_dosage_en := 'No standardized safe modern oral dose established — avoid in kidney disease, pregnancy, and breastfeeding.',
  p_dosage_fr := 'Aucune posologie orale moderne sûre établie — éviter en cas de maladie rénale, grossesse et allaitement.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contraindicated in acute or chronic structural kidney disease / nephritis (historical materia medica explicitly warns against use in renal degeneration).',
    'No modern human safety trials; contraindicated in pregnancy, breastfeeding, and children.'
  ],
  p_contraindications_fr := ARRAY[
    'Contre-indiquée en cas de maladie rénale aiguë ou chronique / néphrite.',
    'Absence d''essais de sécurité modernes ; contre-indiquée pendant la grossesse, l''allaitement et chez l''enfant.'
  ],
  p_faq_safety_en := 'Pichi (Fabiana imbricata) lacks modern human safety trials and is contraindicated in structural kidney disease/nephritis, pregnancy, breastfeeding, and children.',
  p_faq_safety_fr := 'Le pichi (Fabiana imbricata) est contre-indiqué en cas de maladie rénale/néphrite, pendant la grossesse, l''allaitement et chez l''enfant.',
  p_faq_dosage_en := 'No standardized safe human dose is established.',
  p_faq_dosage_fr := 'Aucune dose humaine sûre n''est établie.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'fagus-sylvatica',
  p_dosage_en := 'No standardized safe medicinal dose established — raw beechnuts cause GI/neurologic toxicity, and wood-tar creosote is distinct from IARC Group 2A coal-tar creosote (neither is safe for oral self-dosing).',
  p_dosage_fr := 'Aucune dose médicinale sûre établie — les faînes crues sont toxiques et la créosote de bois ne doit pas être consommée en automédication.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Raw beechnuts/mast contain saponin/fagine-type irritants causing nausea, vomiting, diarrhea, headache, and tremors if consumed raw in quantity.',
    'Do not ingest beechwood creosote/tar internally (caustic mucosal/renal/hepatic toxicity); wood-tar creosote is chemically distinct from coal-tar creosote (IARC Group 2A).'
  ],
  p_contraindications_fr := ARRAY[
    'Les faînes crues consommées en quantité provoquent nausées, vomissements, diarrhées et tremblements.',
    'Ne jamais ingérer de créosote/goudron de hêtre par voie orale.'
  ],
  p_faq_safety_en := 'Avoid raw beechnuts in quantity (GI/neurologic toxicity) and never ingest beechwood creosote internally. Avoid unstandardized beech preparations during pregnancy and breastfeeding.',
  p_faq_safety_fr := 'Éviter les faînes crues en quantité et ne jamais ingérer de créosote de hêtre.',
  p_faq_dosage_en := 'No standardized safe oral medicinal dose is established.',
  p_faq_dosage_fr := 'Aucune posologie orale médicinale sûre n''est établie.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'sumac-bark',
  p_dosage_en := 'No standardized safe medicinal bark dose established — positively distinguish smooth sumac (Rhus glabra) from toxic poison sumac (Toxicodendron vernix).',
  p_dosage_fr := 'Aucune posologie médicinale standardisée sûre — distinguer formellement le sumac glabre (Rhus glabra) du sumac vénéneux (Toxicodendron vernix).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CRITICAL DISTINCTION & CROSS-ALLERGY: Never confuse smooth sumac (Rhus glabra, red berries) with poison sumac (Toxicodendron vernix, white berries, severe urushiol dermatitis); Anacardiaceae cross-allergy (poison ivy, cashew, mango, pistachio) can occur.',
    'Avoid medicinal bark extracts during pregnancy, breastfeeding, and children.'
  ],
  p_contraindications_fr := ARRAY[
    'Ne jamais confondre Rhus glabra avec le sumac vénéneux (Toxicodendron vernix) ; allergie croisée possible aux Anacardiacées (herbe à puce, noix de cajou, mangue).',
    'Éviter les extraits d''écorce pendant la grossesse, l''allaitement et chez l''enfant.'
  ],
  p_faq_safety_en := 'Avoid sumac bark in Anacardiaceae allergy (poison ivy, cashew, mango), pregnancy, and breastfeeding, and never confuse Rhus glabra with poison sumac (Toxicodendron vernix).',
  p_faq_safety_fr := 'Éviter en cas d''allergie aux Anacardiacées, grossesse ou allaitement ; ne jamais confondre avec Toxicodendron vernix.',
  p_faq_dosage_en := 'No standardized safe internal bark dose is established.',
  p_faq_dosage_fr := 'Aucune dose interne standardisée n''est établie.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'rhus-aromatica',
  p_dosage_en := 'No standardized safe oral dose established; avoid in Anacardiaceae allergy, pregnancy, and breastfeeding.',
  p_dosage_fr := 'Aucune dose orale standardisée sûre établie ; éviter en cas d''allergie aux Anacardiacées, grossesse et allaitement.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Anacardiaceae family cross-allergy risk (poison ivy/oak, cashew, mango); never confuse with Toxicodendron species.',
    'Lacks modern clinical safety trials — contraindicated in pregnancy, breastfeeding, and children.'
  ],
  p_contraindications_fr := ARRAY[
    'Risque d''allergie croisée aux Anacardiacées (herbe à puce, cajou, mangue).',
    'Absence d''essais de sécurité modernes — éviter pendant la grossesse, l''allaitement et chez l''enfant.'
  ],
  p_faq_safety_en := 'Fragrant sumac (Rhus aromatica) belongs to Anacardiaceae (poison-ivy/cashew cross-allergy risk) and lacks modern safety trials; avoid during pregnancy, breastfeeding, and in children.',
  p_faq_safety_fr := 'Rhus aromatica appartient aux Anacardiacées (risque d''allergie croisée) et manque d''essais de sécurité ; éviter pendant la grossesse et l''allaitement.',
  p_faq_dosage_en := 'No standardized safe human dose is established.',
  p_faq_dosage_fr := 'Aucune posologie sûre n''est établie.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'yerba-mansa',
  p_dosage_en := 'No standardized safe internal oral dose established — essential oil contains carcinogenic/hepatotoxic phenylpropanoids (methyleugenol, elemicin, safrole); restrict to external/traditional context only.',
  p_dosage_fr := 'Aucune dose orale sûre établie — l''huile essentielle contient des phénylpropanoïdes toxiques (méthyleugénol, safrole) ; éviter l''usage interne.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains methyleugenol and safrole-class phenylpropanoids (genotoxic/hepatocarcinogenic in animal studies) — avoid internal self-dosing and essential oil ingestion.',
    'Contraindicated in pregnancy, breastfeeding, liver disease, and children.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient du méthyleugénol et des phénylpropanoïdes apparentés au safrole (hépatocancérogènes chez l''animal) — éviter l''usage interne.',
    'Contre-indiquée pendant la grossesse, l''allaitement, en cas de maladie hépatique et chez l''enfant.'
  ],
  p_faq_safety_en := 'Yerba mansa (Anemopsis californica) contains methyleugenol and related phenylpropanoids with hepatocarcinogenic concerns; avoid internal ingestion, especially in pregnancy, breastfeeding, and liver disease.',
  p_faq_safety_fr := 'Yerba mansa contient du méthyleugénol et des composés apparentés au safrole ; éviter l''usage interne, surtout pendant la grossesse, l''allaitement et en cas d''atteinte hépatique.',
  p_faq_dosage_en := 'No standardized safe internal dose is established.',
  p_faq_dosage_fr := 'Aucune posologie interne sûre n''est établie.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'spotted-bee-balm',
  p_dosage_en := 'No standardized safe medicinal oil/extract dose established — essential oil is rich in irritating thymol/carvacrol (never ingest undiluted oil).',
  p_dosage_fr := 'Aucune dose médicinale d''extrait ou d''huile sûre — riche en thymol/carvacrol irritants (ne jamais ingérer l''huile essentielle).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'High thymol/carvacrol essential oil content causes mucosal burns, GI irritation, and systemic toxicity if ingested undiluted.',
    'Avoid medicinal doses during pregnancy (traditional emmenagogue caution), breastfeeding, and in young children.'
  ],
  p_contraindications_fr := ARRAY[
    'Teneur élevée en thymol/carvacrol irritants — ne jamais ingérer l''huile essentielle.',
    'Éviter à dose médicinale pendant la grossesse, l''allaitement et chez les jeunes enfants.'
  ],
  p_faq_safety_en := 'Spotted bee balm (Monarda punctata) is rich in thymol; never ingest essential oil undiluted and avoid medicinal doses in pregnancy, breastfeeding, and children.',
  p_faq_safety_fr := 'Monarda punctata est riche en thymol ; ne jamais ingérer l''huile essentielle et éviter pendant la grossesse, l''allaitement et chez l''enfant.',
  p_faq_dosage_en := 'No standardized safe medicinal dose is established.',
  p_faq_dosage_fr := 'Aucune posologie médicinale standardisée n''est établie.'
);

-- Concise high-risk safety & pregnancy/dosage alignment for remaining Batch 2 herbs
SELECT pg_temp.remediate_herb_00115(
  p_slug := 'asafoetida',
  p_dosage_en := 'Culinary spice amounts only; no standardized safe therapeutic supplement dose (infant methemoglobinemia reported with medicinal administration).',
  p_dosage_fr := 'Usage culinaire uniquement ; aucune dose de supplément standardisée sûre (méthémoglobinémie rapportée chez le nourrisson).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'NEVER give medicinally to infants (linked to methemoglobinemia) or use medicinal doses during pregnancy (historical abortifacient/emmenagogue caution) or breastfeeding.',
    'May increase bleeding risk (coumarin constituents) and lower blood pressure — avoid with anticoagulants or bleeding disorders.'
  ],
  p_contraindications_fr := ARRAY[
    'NE JAMAIS administrer au nourrisson (risque de méthémoglobinémie) ni à dose médicinale pendant la grossesse ou l''allaitement.',
    'Coumarines pouvant accroître le risque hémorragique sous anticoagulants.'
  ],
  p_faq_safety_en := 'Culinary asafoetida is tolerated, but medicinal doses are contraindicated in infants (methemoglobinemia risk), pregnancy, breastfeeding, and bleeding disorders/anticoagulant use.',
  p_faq_safety_fr := 'Hors usage culinaire, l''ase fétide est contre-indiquée chez le nourrisson (méthémoglobinémie), pendant la grossesse, l''allaitement et sous anticoagulants.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'turnera-aphrodisiaca',
  p_dosage_en := 'No standardized safe therapeutic dose established; contains small amounts of cyanogenic glycosides (tetraphyllin B) and arbutin — avoid high-dose extracts.',
  p_dosage_fr := 'Aucune posologie thérapeutique standardisée sûre ; contient de faibles taux d''hétérosides cyanogènes et d''arbutine — éviter les extraits concentrés.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'High doses have caused seizures/strychnine-like toxicity in case reports; contains cyanogenic glycosides and arbutin.',
    'Avoid in pregnancy, breastfeeding, children, hormone-sensitive conditions, and diabetes without glucose monitoring.'
  ],
  p_contraindications_fr := ARRAY[
    'Des doses élevées ont provoqué des convulsions ; contient des hétérosides cyanogènes et de l''arbutine.',
    'Éviter pendant la grossesse, l''allaitement, chez l''enfant et en cas de pathologie hormonodépendante.'
  ],
  p_faq_safety_en := 'Damiana (Turnera diffusa / aphrodisiaca) lacks modern safety trials and high doses have caused convulsions; avoid in pregnancy, breastfeeding, children, and monitor glucose in diabetes.',
  p_faq_safety_fr := 'La damiana manque d''essais de sécurité et des doses élevées ont causé des convulsions ; éviter pendant la grossesse et l''allaitement.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'blue-flag',
  p_dosage_en := 'No safe self-administered oral dose established — fresh rhizome (iridin) causes severe vomiting, bloody diarrhea, and mucosal burning.',
  p_dosage_fr := 'Aucune dose orale sûre en automédication — le rhizome frais (iridine) provoque vomissements sévères et diarrhées sanglantes.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Fresh Iris versicolor rhizome is caustic and violently emetic/cathartic, causing mucosal ulceration, nausea, vomiting, and bloody diarrhea.',
    'Contraindicated in pregnancy, breastfeeding, children, and GI inflammation.'
  ],
  p_contraindications_fr := ARRAY[
    'Le rhizome frais d''Iris versicolor est caustique et provoque vomissements et diarrhées sanglantes.',
    'Contre-indiqué pendant la grossesse, l''allaitement, chez l''enfant et en cas de troubles digestifs.'
  ],
  p_faq_safety_en := 'Blue flag (Iris versicolor) fresh rhizome is caustic and causes violent vomiting and bloody diarrhea; do not self-administer orally, especially in pregnancy, breastfeeding, or children.',
  p_faq_safety_fr := 'L''iris versicolore frais est caustique et émétique violent ; ne pas s''automédiquer par voie orale.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'elderflower',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Use ONLY properly separated Sambucus nigra flowers — raw bark, leaves, stems, and unripe berries contain cyanogenic glycosides (sambunigrin) releasing hydrogen cyanide.',
    'EMA HMPC notes safety during pregnancy, breastfeeding, and under 12 years is not established.'
  ],
  p_contraindications_fr := ARRAY[
    'Utiliser UNIQUEMENT les fleurs de Sambucus nigra — l''écorce, les feuilles, tiges et baies vertes contiennent de la sambunigrine cyanogène.',
    'Sécurité non établie pendant la grossesse, l''allaitement et avant 12 ans (EMA).'
  ],
  p_faq_safety_en := 'Only separated elderflowers (Sambucus nigra flos) are used in herbal tea; bark, leaves, stems, and unripe berries contain cyanogenic glycosides. Per EMA HMPC, medicinal use is not recommended in pregnancy, breastfeeding, or children under 12.',
  p_faq_safety_fr := 'Seules les fleurs de sureau sont utilisées en tisane (écorce, feuilles et baies vertes sont cyanogènes). Déconseillé pendant la grossesse, l''allaitement et avant 12 ans (EMA).'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'maitake',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'May lower blood glucose and blood pressure and inhibit platelet aggregation — monitor closely with antidiabetics, antihypertensives, or anticoagulants.',
    'Insufficient human safety data for concentrated extracts during pregnancy and breastfeeding.'
  ],
  p_contraindications_fr := ARRAY[
    'Peut abaisser la glycémie et la tension artérielle et interférer avec la coagulation — prudence sous antidiabétiques, antihypertenseurs ou anticoagulants.',
    'Données humaines insuffisantes pour les extraits concentrés pendant la grossesse et l''allaitement.'
  ],
  p_faq_safety_en := 'Culinary maitake is generally safe, but concentrated extracts may lower blood sugar and blood pressure or increase bleeding risk and lack safety data in pregnancy and breastfeeding.',
  p_faq_safety_fr := 'Les extraits concentrés de maïtaké peuvent abaisser glycémie/tension ou augmenter le risque hémorragique et manquent de données pendant la grossesse et l''allaitement.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'coffea-arabica',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'High caffeine intake (>400 mg/day adults; >200 mg/day in pregnancy per ACOG/Health Canada) increases risks of tachycardia, arrhythmias, severe hypertension, insomnia, anxiety, and adverse pregnancy outcomes.',
    'Avoid concentrated caffeine/green-coffee extracts in arrhythmias, uncontrolled hypertension, peptic ulcer/GERD, anxiety disorders, pregnancy, breastfeeding, and children.'
  ],
  p_contraindications_fr := ARRAY[
    'Un excès de caféine (>400 mg/j adulte ; >200 mg/j pendant la grossesse selon Santé Canada) expose à tachycardie, arythmies, hypertension, anxiété et risques obstétricaux.',
    'Éviter les extraits concentrés de caféine en cas d''arythmie, d''hypertension non contrôlée, d''ulcère, de grossesse, d''allaitement et chez l''enfant.'
  ],
  p_faq_safety_en := 'Concentrated coffee/caffeine extracts should be avoided in cardiac arrhythmias, uncontrolled hypertension, anxiety disorders, peptic ulcers, children, and kept strictly under 200 mg caffeine/day total during pregnancy (or avoided in concentrated supplement form).',
  p_faq_safety_fr := 'Éviter les extraits concentrés de caféine en cas d''arythmie, d''hypertension non contrôlée, d''ulcère, chez l''enfant et limiter strictement la caféine pendant la grossesse (<200 mg/j total).'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'syzygium-jambolanum',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'May cause additive hypoglycemia when combined with insulin or oral antidiabetic medications — monitor blood glucose closely.',
    'Concentrated seed extracts lack human safety data in pregnancy, breastfeeding, and children.'
  ],
  p_contraindications_fr := ARRAY[
    'Risque d''hypoglycémie additive avec l''insuline ou les antidiabétiques oraux — surveiller la glycémie.',
    'Données insuffisantes pour les extraits concentrés pendant la grossesse, l''allaitement et chez l''enfant.'
  ],
  p_faq_safety_en := 'Jamun / jambul seed (Syzygium cumini / jambolanum) extracts can lower blood glucose additively with diabetes drugs and lack safety data in pregnancy, breastfeeding, and children.',
  p_faq_safety_fr := 'Les extraits de graines de jamelonier peuvent majorer l''hypoglycémie sous antidiabétiques et manquent de données pendant la grossesse et l''allaitement.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'diospyros-virginiana',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Unripe persimmon fruit and tannin-rich preparations can form obstructing gastric phytobezoars (diospyrobezoars), especially in patients with prior gastric surgery or gastroparesis.',
    'Avoid unstandardized medicinal bark/leaf extracts in pregnancy, breastfeeding, and children.'
  ],
  p_contraindications_fr := ARRAY[
    'Les kakis non mûrs et préparations riches en tanins peuvent former des phytobézoards gastriques obstructifs.',
    'Éviter les extraits médicinaux non standardisés pendant la grossesse, l''allaitement et chez l''enfant.'
  ],
  p_faq_safety_en := 'Avoid unripe persimmons and high-tannin extracts (risk of gastric phytobezoars/bowel obstruction, especially after gastric surgery), and avoid medicinal extracts during pregnancy and breastfeeding.',
  p_faq_safety_fr := 'Éviter les fruits non mûrs et extraits riches en tanins (risque de phytobézoard gastrique) ainsi que les extraits pendant la grossesse et l''allaitement.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'echinacea-angustifolia',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contraindicated in Asteraceae allergy (risk of severe hypersensitivity/anaphylaxis) and progressive systemic autoimmune diseases, immunosuppression, or organ transplantation (EMA HMPC).',
    'Not recommended during pregnancy, breastfeeding, or children under 12 without clinician guidance; limit short-term use to <=10 days.'
  ],
  p_contraindications_fr := ARRAY[
    'Contre-indiquée en cas d''allergie aux Astéracées, de maladie auto-immune évolutive, d''immunosuppression ou de greffe d''organe (EMA).',
    'Déconseillée pendant la grossesse, l''allaitement et avant 12 ans ; usage court <=10 jours.'
  ],
  p_faq_safety_en := 'Echinacea angustifolia is contraindicated in Asteraceae allergy, autoimmune diseases, immunosuppression, and organ transplant recipients, and is not recommended in pregnancy, breastfeeding, or children under 12.',
  p_faq_safety_fr := 'Echinacea angustifolia est contre-indiquée en cas d''allergie aux Astéracées, de maladie auto-immune ou d''immunosuppression, et déconseillée pendant la grossesse, l''allaitement et avant 12 ans.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'elecampane-root',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Contains sesquiterpene lactones (alantolactone, isoalantolactone) causing severe allergic contact dermatitis and Asteraceae hypersensitivity; high doses cause vomiting, diarrhea, and spasms.',
    'Contraindicated in pregnancy (uterotonic caution), breastfeeding, Asteraceae allergy, and children.'
  ],
  p_contraindications_fr := ARRAY[
    'Contient de l''alantolactone pouvant provoquer dermatite allergique sévère et réactions aux Astéracées ; vomissements et spasmes à forte dose.',
    'Contre-indiquée pendant la grossesse, l''allaitement, en cas d''allergie aux Astéracées et chez l''enfant.'
  ],
  p_faq_safety_en := 'Elecampane root (Inula helenium) contains allergenic alantolactone and should be avoided in Asteraceae allergy, pregnancy, breastfeeding, and children.',
  p_faq_safety_fr := 'L''aunée (Inula helenium) contient de l''alantolactone allergène ; à éviter en cas d''allergie aux Astéracées, grossesse, allaitement et chez l''enfant.'
);

SELECT pg_temp.remediate_herb_00115(
  p_slug := 'collinsonia-canadensis-herb',
  p_dosage_en := 'No modern standardized clinical dose is established; avoid internal self-dosing during pregnancy, breastfeeding, or kidney/cardiac conditions.',
  p_dosage_fr := 'Aucune posologie clinique moderne standardisée n''est établie ; éviter l''automédication pendant la grossesse, l''allaitement ou en cas de maladie rénale/cardiaque.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Lacks modern human clinical safety trials or standardized dosing; avoid during pregnancy, breastfeeding, and children.',
    'Never use stone root to self-treat obstructing kidney stones, hematuria, or acute urinary retention — seek medical care.'
  ],
  p_contraindications_fr := ARRAY[
    'Absence d''essais cliniques de sécurité modernes ; éviter pendant la grossesse, l''allaitement et chez l''enfant.',
    'Ne jamais automédiquer des calculs rénaux obstructifs ou une hématurie.'
  ],
  p_faq_safety_en := 'Stone root (Collinsonia canadensis) lacks modern safety trials or established doses; avoid in pregnancy, breastfeeding, children, and never self-treat obstructing kidney stones without medical evaluation.',
  p_faq_safety_fr := 'Collinsonia canadensis manque d''essais de sécurité ; éviter pendant la grossesse, l''allaitement et ne jamais automédiquer des calculs rénaux obstructifs.'
);

-- =====================================================================
-- SECTION 3: Scrub Contradictory Efficacy/Safety Notes in PubMed Sheets
--            (Only where rows exist; 100% idempotent on CI fixtures)
-- =====================================================================

DO $$
BEGIN
  IF to_regclass('public.herb_pubmed_monographs') IS NOT NULL THEN
    -- Scrub "PA-free preparations do not appear to cause liver injury" on butterbur
    UPDATE public.herb_pubmed_monographs
    SET
      content = jsonb_set(
        content,
        '{safetyAndAdverseEffects}',
        to_jsonb(
          regexp_replace(
            COALESCE(content->>'safetyAndAdverseEffects', ''),
            'PA-free preparations do not appear to cause liver injury\.?',
            'While certified PA-free extracts eliminate pyrrolizidine alkaloids, rare cases of acute hepatitis and liver failure/transplantation have still been reported with PA-free products (including Petadolex); discontinue immediately if liver symptoms occur.',
            'gi'
          )
        ),
        true
      ),
      updated_at = now()
    WHERE slug = 'butterbur'
      AND COALESCE(content->>'safetyAndAdverseEffects', '') ~* 'PA-free preparations do not appear to cause liver injury';

    -- Scrub "minimal risks" monacolin K overclaim on red-yeast-rice
    UPDATE public.herb_pubmed_monographs
    SET
      content = jsonb_set(
        content,
        '{safetyAndAdverseEffects}',
        to_jsonb(
          regexp_replace(
            COALESCE(content->>'safetyAndAdverseEffects', ''),
            'minimal risks?',
            'statin-equivalent myopathy, rhabdomyolysis, and hepatotoxicity risks (EFSA concluded no safe daily monacolin intake can be established)',
            'gi'
          )
        ),
        true
      ),
      updated_at = now()
    WHERE slug = 'red-yeast-rice'
      AND COALESCE(content->>'safetyAndAdverseEffects', '') ~* 'minimal risks?';

    -- Scrub "quality-controlled products appear safe" on kava
    UPDATE public.herb_pubmed_monographs
    SET
      content = jsonb_set(
        content,
        '{safetyAndAdverseEffects}',
        to_jsonb(
          regexp_replace(
            COALESCE(content->>'safetyAndAdverseEffects', ''),
            'quality-controlled products appear safe',
            'kava carries LiverTox Category A risk of severe acute hepatotoxicity, liver failure, and transplantation regardless of extract marketing claims',
            'gi'
          )
        ),
        true
      ),
      updated_at = now()
    WHERE slug = 'kava'
      AND COALESCE(content->>'safetyAndAdverseEffects', '') ~* 'quality-controlled products appear safe';

    -- Scrub AI-garbled "heparinization" on aconite-processed
    UPDATE public.herb_pubmed_monographs
    SET
      content = replace(content::text, 'heparinization', 'traditional hydrothermal processing (paozhi)')::jsonb,
      updated_at = now()
    WHERE slug = 'aconite-processed'
      AND content::text ILIKE '%heparinization%';
  END IF;
END $$;

-- =====================================================================
-- SECTION 4: Enqueue ALL Touched Slugs in herb_bundle_dirty & Refresh
-- =====================================================================

DO $$
DECLARE n int;
BEGIN
  IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
    INSERT INTO public.herb_bundle_dirty (slug, queued_at)
    SELECT h.slug, now()
    FROM pg_temp.touched_herbs_00115 t
    JOIN public.herbs h ON h.slug = t.slug
    ON CONFLICT (slug) DO UPDATE SET queued_at = excluded.queued_at;
  END IF;

  IF to_regprocedure('public.refresh_herb_page_bundles(integer)') IS NOT NULL THEN
    LOOP
      n := public.refresh_herb_page_bundles(500);
      EXIT WHEN n = 0;
    END LOOP;
  END IF;
END $$;

COMMIT;
