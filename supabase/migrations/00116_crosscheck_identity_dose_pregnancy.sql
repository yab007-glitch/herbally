-- 00116_crosscheck_identity_dose_pregnancy.sql
-- Nov 22 Full Cross-Check Remediation — Batch 3: Identity, 00093 FAQ-Dosage Sync,
-- Pregnancy/Lactation/Pediatric Contradictions & Synonym FAQ Deduplication
--
-- Sections:
--   1. Atomic sync of herb_faqs (category = 'dosage', EN + FR) from herbs.dosage_adult
--      for the 65 remaining 00093-remediated slugs not already synced in 00115.
--   2. Bilingual (EN + FR) wrong-species / wrong-part / identity clarifications (37 herbs).
--   3. Bilingual (EN + FR) pregnancy, lactation, pediatric, over-monograph & safety
--      contradictions (93 herbs; Chamomile fixture and part1.ts/part2.ts untouched).
--   4. Internal synonym FAQ deduplication (burdock-seed/Lappa major, valerian/Valeriana
--      officinalis, milk-thistle/Carduus marianus + IV silibinin & LactMed fixes,
--      american-ginseng/Aralia quinquefolia, malpighia-emarginata, acacia-arabica,
--      vetiver/Anatherum muricatum, wood-avens/Herb Bennet, clove/Eugenia caryophyllata,
--      couch-grass, spirulina).
--   5. Enqueue all touched slugs in public.herb_bundle_dirty & refresh bundles.
--
-- Guardrails:
--   - NEVER sets provenance.review_status = 'human_reviewed' (always 'needs_re_review')
--   - Compatible with BOTH full replay (00001-latest) AND targeted PG16 fixture
--     (zero herb_faqs.updated_at, zero ON CONFLICT (herb_id, question), safe 'fr' JSONB)
--   - Zero PG16 regex lookbehinds; balanced BEGIN/COMMIT; 100% idempotent

BEGIN;

CREATE TEMP TABLE IF NOT EXISTS pg_temp.touched_herbs_00116 (
  slug text PRIMARY KEY
) ON COMMIT DROP;

CREATE OR REPLACE FUNCTION pg_temp.remediate_herb_00116(
  p_slug text,
  p_desc_en text DEFAULT NULL,
  p_desc_fr text DEFAULT NULL,
  p_dosage_en text DEFAULT NULL,
  p_dosage_fr text DEFAULT NULL,
  p_pregnancy_safe boolean DEFAULT NULL,
  p_nursing_safe boolean DEFAULT NULL,
  p_contraindications_en text[] DEFAULT NULL,
  p_contraindications_fr text[] DEFAULT NULL,
  p_faq_safety_en text DEFAULT NULL,
  p_faq_safety_fr text DEFAULT NULL,
  p_faq_dosage_en text DEFAULT NULL,
  p_faq_dosage_fr text DEFAULT NULL,
  p_review_note text DEFAULT 'Nov 22 cross-check Batch 3 identity/dose/pregnancy remediation'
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

  INSERT INTO pg_temp.touched_herbs_00116 (slug) VALUES (p_slug) ON CONFLICT DO NOTHING;

  SELECT COALESCE(translations->'fr', '{}'::jsonb) INTO v_fr FROM public.herbs WHERE id = v_id;

  IF p_desc_fr IS NOT NULL THEN
    v_fr := v_fr || jsonb_build_object('description', p_desc_fr);
  END IF;
  IF p_dosage_fr IS NOT NULL THEN
    v_fr := v_fr || jsonb_build_object('dosage_adult', p_dosage_fr);
  END IF;
  IF p_contraindications_fr IS NOT NULL THEN
    v_fr := v_fr || jsonb_build_object('contraindications', to_jsonb(p_contraindications_fr));
  END IF;

  UPDATE public.herbs
  SET
    description = COALESCE(p_desc_en, description),
    dosage_adult = COALESCE(p_dosage_en, dosage_adult),
    pregnancy_safe = CASE WHEN p_pregnancy_safe IS NOT NULL THEN p_pregnancy_safe ELSE pregnancy_safe END,
    nursing_safe = CASE WHEN p_nursing_safe IS NOT NULL THEN p_nursing_safe ELSE nursing_safe END,
    contraindications = COALESCE(p_contraindications_en, contraindications),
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
          'question', 'Qui devrait éviter ' || COALESCE(v_fr->>'name', v_label) || ' ?',
          'answer', COALESCE(p_faq_safety_fr, p_faq_safety_en)
        ))
      WHERE herb_id = v_id
        AND question = 'Who should avoid ' || v_label || '?';

      IF NOT FOUND THEN
        INSERT INTO public.herb_faqs (herb_id, question, answer, category, sort_order, translations)
        VALUES (
          v_id,
          'Who should avoid ' || v_label || '?',
          p_faq_safety_en,
          'safety',
          2,
          jsonb_build_object('fr', jsonb_build_object(
            'question', 'Qui devrait éviter ' || COALESCE(v_fr->>'name', v_label) || ' ?',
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
          'question', 'Quelle est la posologie de ' || COALESCE(v_fr->>'name', v_label) || ' ?',
          'answer', COALESCE(p_faq_dosage_fr, p_faq_dosage_en)
        ))
      WHERE herb_id = v_id
        AND question = 'What is the dosage of ' || v_label || '?';

      IF NOT FOUND THEN
        INSERT INTO public.herb_faqs (herb_id, question, answer, category, sort_order, translations)
        VALUES (
          v_id,
          'What is the dosage of ' || v_label || '?',
          p_faq_dosage_en,
          'dosage',
          1,
          jsonb_build_object('fr', jsonb_build_object(
            'question', 'Quelle est la posologie de ' || COALESCE(v_fr->>'name', v_label) || ' ?',
            'answer', COALESCE(p_faq_dosage_fr, p_faq_dosage_en)
          ))
        );
      END IF;
    END IF;
  END IF;
END $$;

-- =====================================================================
-- SECTION 1: Atomic Sync of Remaining 65 00093 Dosage-vs-FAQ Desyncs
-- =====================================================================

DO $$
DECLARE
  v_sync_slugs text[] := ARRAY[

    'monkshood',
    'nerium-oleander',
    'conium-maculatum-herb',
    'sanguinaria-canadensis-herb',
    'broom-herb',
    'betel-nut',
    'wild-ginger',
    'sassafras',
    'bitter-almond',
    'cinnamomum-camphora',
    'chelidonium-majus',
    'kratom',
    'blue-cohosh-root',
    'lobelia-inflata',
    'rue-herb',
    'gaulteria-wintergreen',
    'gobernadora',
    'ephedra-sinica',
    'corynanthe-yohimbe',
    'cinchona',
    'cinchona-calisaya',
    'annona-muricata',
    'red-poppy-petals',
    'illicium-verum',
    'european-mistletoe',
    'white-horehound-root',
    'buckthorn',
    'blueberry-leaf',
    'bilberry-leaf',
    'myrrh',
    'commiphora-molmol',
    'pasque-flower',
    'anemone-pulsatilla',
    'betula-pendula-bark',
    'birch-bark',
    'club-moss',
    'hemp',
    'oat-straw',
    'plantain',
    'rheum-officinale',
    'ricinus-communis',
    'red-clover',
    'serrapeptase',
    'bilberry',
    'borage-seed-oil',
    'fenugreek',
    'euphrasia-officinalis',
    'gymnema',
    'calendula',
    'cayenne',
    'vetiver',
    'saffron',
    'phaseolus-vulgaris',
    'amorphophallus',
    'hedera-helix',
    'black-haw',
    'partridge-berry',
    'cuscuta-seed',
    'false-unicorn',
    'goat-rue',
    'aletris-farinosa',
    'polygonum-punctatum',
    'viburnum-opulus-herb',
    'yellow-gentian-root',
    'nettle-leaf'
  ];
BEGIN
  UPDATE public.herb_faqs f
  SET
    answer = h.dosage_adult,
    translations = CASE
      WHEN NULLIF(btrim(h.translations->'fr'->>'dosage_adult'), '') IS NOT NULL THEN
        jsonb_set(
          CASE
            WHEN jsonb_typeof(COALESCE(f.translations, '{}'::jsonb)->'fr') = 'object'
              THEN COALESCE(f.translations, '{}'::jsonb)
            ELSE COALESCE(f.translations, '{}'::jsonb) || '{"fr":{}}'::jsonb
          END,
          '{fr,answer}',
          to_jsonb(h.translations->'fr'->>'dosage_adult'),
          true
        )
      ELSE f.translations
    END
  FROM public.herbs h
  WHERE f.herb_id = h.id
    AND f.category = 'dosage'
    AND h.slug = ANY(v_sync_slugs)
    AND NULLIF(btrim(h.dosage_adult), '') IS NOT NULL;

  INSERT INTO pg_temp.touched_herbs_00116 (slug)
  SELECT h.slug
  FROM public.herbs h
  WHERE h.slug = ANY(v_sync_slugs)
  ON CONFLICT DO NOTHING;
END $$;

-- =====================================================================
-- SECTION 2: Wrong-Species, Wrong-Part & Botanical Identity Clarifications
-- =====================================================================

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'daucus-carota-herb',
  p_desc_en := 'Wild or cultivated carrot (Daucus carota L., Apiaceae) encompasses distinct plant parts with very different clinical profiles: the edible taproot is a dietary source of beta-carotene, whereas wild carrot seed (Dauci carotae fructus) and seed oil contain volatile terpenoids and furanocoumarins studied only in small preliminary trials (e.g., 500 mg seed powder three times daily). Aerial foliage and wild sap can cause phytophotodermatitis on UV exposure, and medicinal seed extracts are contraindicated in pregnancy.',
  p_desc_fr := 'La carotte sauvage ou cultivée (Daucus carota L., Apiacées) regroupe des parties très distinctes : la racine comestible est un aliment riche en bêta-carotène, tandis que les graines et l''huile essentielle de graine de carotte contiennent des terpènes et des furanocoumarines (seuls de petits essais préliminaires existent). Les parties aériennes peuvent provoquer une phytophotodermatite aux UV et les extraits médicinaux de graines sont contre-indiqués pendant la grossesse.',
  p_dosage_en := 'Culinary carrot root has no medicinal dose ceiling; for medicinal carrot seed (Daucus carota), no authoritative EMA/Health Canada monograph dose is established (limited clinical trials used 500 mg seed powder 3 times daily; do not ingest essential oil).',
  p_dosage_fr := 'Aucun dosage monographique EMA/Santé Canada n''est établi pour la graine médicinale de Daucus carota (de petits essais ont utilisé 500 mg de poudre 3 fois/jour ; ne jamais ingérer l''huile essentielle).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid medicinal wild carrot seed preparations and essential oil during pregnancy (traditional uterine-stimulant/anti-implantation concerns) and breastfeeding.',
    'Avoid in Apiaceae (celery, parsley, mugwort, birch pollen) allergy; avoid UV sun exposure after skin contact with wild carrot sap or essential oil due to furanocoumarin phytophotodermatitis.',
    'Never confuse wild carrot (Queen Anne''s lace) with lethal poison hemlock (Conium maculatum) or giant hogweed when foraging.'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter les préparations médicinales de graines et l''huile essentielle pendant la grossesse et l''allaitement.',
    'Contre-indiqué en cas d''allergie aux Apiacées ; risque de phytophotodermatite aux UV avec la sève ou l''huile essentielle.',
    'Ne jamais confondre la carotte sauvage avec la grande ciguë (Conium maculatum), mortelle.'
  ],
  p_faq_safety_en := 'Culinary carrot root is safe as food, but medicinal carrot seed extracts and essential oil should be avoided in pregnancy, breastfeeding, and Apiaceae allergy. Wild carrot foliage/sap can trigger UV phytophotodermatitis, and wild Daucus carota must never be confused with deadly poison hemlock (Conium maculatum).',
  p_faq_safety_fr := 'La racine culinaire est sûre, mais les extraits médicinaux de graines et l''huile essentielle sont à éviter pendant la grossesse, l''allaitement et en cas d''allergie aux Apiacées. Risque de phototoxicité aux UV et de confusion mortelle avec la grande ciguë.',
  p_faq_dosage_en := 'No official EMA or Health Canada oral monograph exists for carrot seed; small clinical trials used 500 mg seed powder three times daily. Culinary carrot root is consumed as food; do not ingest essential oil.',
  p_faq_dosage_fr := 'Aucune posologie officielle EMA/Santé Canada pour la graine de carotte (essais limités à 500 mg 3 fois/jour). Ne pas ingérer l''huile essentielle.',
  p_review_note := 'Clarified root vs wild carrot seed identity, UV phototoxicity, pregnancy ban, and Conium look-alike risk'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'tamarindus-indica-leaf',
  p_desc_en := 'Tamarind leaf (Tamarindus indica L., Fabaceae) is distinct from culinary tamarind fruit pulp (a mild laxative and tart culinary ingredient) and tamarind seed xyloglucan polysaccharide (used in ophthalmic lubricant drops). Human clinical evidence specific to oral tamarind leaf extracts is limited; botanical allergies belong to the legume family (Fabaceae), not Asteraceae.',
  p_desc_fr := 'La feuille de tamarinier (Tamarindus indica L., Fabacées) est distincte de la pulpe du fruit (usage culinaire et laxatif doux) et du polysaccharide xyloglucane issu des graines (utilisé en collyres lubrifiants). Les données cliniques humaines propres aux feuilles orales sont limitées ; la plante appartient aux Fabacées (légumineuses), non aux Astéracées.',
  p_dosage_en := 'No authoritative EMA or Health Canada oral therapeutic monograph exists for tamarind leaf (separate from culinary tamarind fruit pulp and ophthalmic seed-polysaccharide preparations).',
  p_dosage_fr := 'Aucune monographie thérapeutique EMA ou Santé Canada n''établit de posologie orale pour la feuille de tamarinier (distincte de la pulpe alimentaire et du polysaccharide ophtalmique de graine).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid concentrated medicinal tamarind leaf extracts during pregnancy and breastfeeding due to insufficient human safety data (culinary fruit pulp in food amounts is distinct).',
    'Avoid in Fabaceae (legume) hypersensitivity; monitor blood glucose and bleeding risk when combining concentrated extracts with antidiabetic or antiplatelet/anticoagulant medications.'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter les extraits médicinaux concentrés de feuilles pendant la grossesse et l''allaitement faute de données suffisantes.',
    'Prudence en cas d''allergie aux Fabacées (légumineuses) ou de prise d''antidiabétiques ou d''anticoagulants/antiagrégants.'
  ],
  p_faq_safety_en := 'Tamarind belongs to Fabaceae (legumes), not Asteraceae. Avoid concentrated tamarind leaf extracts during pregnancy, breastfeeding, and legume allergy, and use caution with diabetes drugs or blood thinners (note: ophthalmic dry-eye drops use purified seed polysaccharide, not raw leaf).',
  p_faq_safety_fr := 'Le tamarinier appartient aux Fabacées (et non aux Astéracées). Éviter les extraits concentrés de feuilles pendant la grossesse, l''allaitement et en cas d''allergie aux légumineuses ; prudence avec antidiabétiques et anticoagulants.',
  p_faq_dosage_en := 'No standardized therapeutic adult dose is established for tamarind leaf; culinary fruit pulp and ophthalmic seed-polysaccharide eye drops are distinct preparations.',
  p_faq_dosage_fr := 'Aucune dose thérapeutique standardisée n''est établie pour la feuille de tamarinier (distincte de la pulpe alimentaire et des collyres à base de graines).',
  p_review_note := 'Separated tamarind leaf from fruit pulp & seed polysaccharide; corrected Fabaceae vs Asteraceae'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'betula-pubescens',
  p_desc_en := 'Downy birch leaf (Betula pubescens Ehrh. / Betula pendula Roth, Betulae folium) is the official medicinal plant part covered by the EMA HMPC monograph as a traditional diuretic/urinary tract flushing herbal tea—distinct from birch buds, heartwood, birch bark triterpene oleogel (Filsuvez/Episalvan), and birch tar oil.',
  p_desc_fr := 'La feuille de bouleau pubescent (Betula pubescens Ehrh. / Betula pendula Roth, Betulae folium) est la partie médicinale couverte par la monographie EMA HMPC pour le drainage urinaire traditionnel — distincte des bourgeons, du bois, de l''oléogel d''écorce (Filsuvez) et du goudron de bouleau.',
  p_dosage_en := 'EMA HMPC (Betulae folium — birch LEAF, adults and adolescents >=12 yrs): 2–3 g comminuted dried leaf as herbal infusion up to 4 times daily (max 12 g/day) for 2–4 weeks with abundant fluid intake.',
  p_dosage_fr := 'EMA HMPC (Betulae folium — FEUILLE de bouleau, adultes et >=12 ans) : 2 à 3 g de feuilles séchées en infusion jusqu''à 4 fois/jour (max 12 g/jour) pendant 2 à 4 semaines avec apport hydrique abondant.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC contraindication: do not use in conditions where reduced fluid intake is recommended (e.g., severe cardiac or renal disease / edema from heart or kidney failure).',
    'Contraindicated in birch pollen or salicylate hypersensitivity; not recommended during pregnancy, breastfeeding, or in children under 12 years.',
    'Ensure abundant fluid intake during urinary flushing therapy; consult a doctor if fever, dysuria, spasms, or blood in urine occur.'
  ],
  p_contraindications_fr := ARRAY[
    'Contre-indication EMA HMPC : ne pas utiliser en cas de restriction hydrique médicale (insuffisance cardiaque ou rénale sévère).',
    'Contre-indiqué en cas d''allergie au pollen de bouleau ou aux salicylés ; déconseillé pendant la grossesse, l''allaitement et avant 12 ans.',
    'Boire abondamment et consulter en cas de fièvre, douleur mictionnelle ou hématurie.'
  ],
  p_faq_safety_en := 'Birch leaf (Betulae folium) is contraindicated in severe heart or kidney disease requiring fluid restriction and in birch-pollen or salicylate allergy. EMA does not recommend medicinal birch leaf in pregnancy, breastfeeding, or children under 12.',
  p_faq_safety_fr := 'La feuille de bouleau est contre-indiquée en cas d''insuffisance cardiaque ou rénale avec restriction hydrique et d''allergie au pollen de bouleau ou aux salicylés ; déconseillée pendant la grossesse, l''allaitement et avant 12 ans.',
  p_faq_dosage_en := 'EMA HMPC adult birch leaf tea dose: 2–3 g dried leaf steeped in 150 mL boiling water up to 4 times daily (max 12 g/day) for 2–4 weeks with plenty of water (distinct from birch buds or bark).',
  p_faq_dosage_fr := 'EMA HMPC (feuille de bouleau adulte) : 2 à 3 g de feuilles séchées en infusion jusqu''à 4 fois/jour (max 12 g/jour) pendant 2 à 4 semaines avec hydratation abondante.',
  p_review_note := 'Clarified Betulae folium leaf vs buds/heartwood/bark and aligned with EMA HMPC monograph'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'beta-vulgaris',
  p_desc_en := 'Red garden beetroot (Beta vulgaris L. subsp. vulgaris, Conditiva group) is the dietary nitrate- and betalain-rich vegetable studied clinically for modest blood-pressure lowering and exercise endurance—distinct from industrial white sugar beet (Altissima group) grown for sucrose extraction.',
  p_desc_fr := 'La betterave potagère rouge (Beta vulgaris L., groupe Conditiva) est le légume riche en nitrates alimentaires et bétalaïnes étudié pour une baisse modeste de la tension artérielle et l''endurance — distincte de la betterave sucrière blanche industrielle.',
  p_dosage_en := 'Dietary/clinical trial reference (red beetroot juice, adults): typically 70–250 mL standardized nitrate-rich beetroot juice providing ~300–500 mg (5–8 mmol) dietary nitrate daily.',
  p_dosage_fr := 'Référence des essais cliniques (jus de betterave rouge, adultes) : généralement 70 à 250 mL de jus standardisé apportant ~300 à 500 mg (5 à 8 mmol) de nitrates alimentaires par jour.',
  p_contraindications_en := ARRAY[
    'High dietary oxalate content: use caution or limit concentrated beetroot juice/powders in patients with a history of calcium-oxalate kidney stones.',
    'May cause harmless red/pink discoloration of urine (beeturia) or stools; monitor blood pressure when combining concentrated nitrate shots with antihypertensive drugs or PDE-5 inhibitors.',
    'Do not give high-nitrate concentrated beetroot juice/extracts to young infants (methemoglobinemia risk from excess dietary nitrates).'
  ],
  p_contraindications_fr := ARRAY[
    'Teneur élevée en oxalates : limiter les jus ou poudres concentrés en cas d''antécédent de calculs rénaux d''oxalate de calcium.',
    'Peut colorer bénignement les urines (bééturie) ou les selles ; surveiller la tension en cas d''association avec des antihypertenseurs.',
    'Ne pas donner de jus concentrés riches en nitrates aux jeunes nourrissons (risque de méthémoglobinémie).'
  ],
  p_faq_safety_en := 'Red garden beetroot is safe as a normal food, though concentrated juices/powders are high in oxalates (caution in calcium-oxalate kidney stones), can cause harmless red urine (beeturia), and may add to antihypertensive blood-pressure lowering. Avoid concentrated high-nitrate shots in young infants.',
  p_faq_safety_fr := 'La betterave rouge est sûre en usage alimentaire, mais les extraits concentrés sont riches en oxalates (prudence en cas de calculs rénaux), peuvent colorer les urines et potentialiser les antihypertenseurs. Éviter les concentrés riches en nitrates chez les nourrissons.',
  p_faq_dosage_en := 'Clinical trials of red garden beetroot (distinct from sugar beet) typically use 70–250 mL/day of nitrate-standardized beetroot juice (~300–500 mg nitrate).',
  p_faq_dosage_fr := 'Les essais cliniques sur la betterave rouge potagère utilisent généralement 70 à 250 mL/jour de jus standardisé (~300 à 500 mg de nitrates).',
  p_review_note := 'Clarified red garden beetroot vs industrial sugar beet; added oxalate, beeturia & infant nitrate notes'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'black-garlic',
  p_desc_en := 'Aged black garlic is thermally fermented Allium sativum bulb in which unstable allicin is largely converted into water-soluble S-allylcysteine (SAC) and melanoidins (~95% lower allicin than fresh raw garlic). Raw-garlic Health Canada/WHO allicin monographs do not directly translate to black garlic; antiplatelet bleeding cautions still apply.',
  p_desc_fr := 'L''ail noir vieilli est un bulbe d''Allium sativum fermenté à chaud où l''allicine est majoritairement transformée en S-allylcystéine (SAC) hydrosoluble et mélanoïdines (~95 % moins d''allicine que l''ail cru). Les monographies d''ail cru ne s''appliquent pas directement, mais les précautions de saignement demeurent.',
  p_dosage_en := 'Clinical studies of aged black garlic extract (distinct from raw garlic allicin monographs) commonly use 250–1,200 mg/day standardized to S-allylcysteine (SAC); no standalone EMA/Health Canada black-garlic monograph exists.',
  p_dosage_fr := 'Les études cliniques sur l''extrait d''ail noir vieilli (distinct de l''ail cru) utilisent généralement 250 à 1 200 mg/jour standardisés en S-allylcystéine (SAC) ; aucune monographie EMA/Santé Canada dédiée n''existe.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid concentrated black garlic supplements during pregnancy and breastfeeding due to insufficient safety data (culinary amounts are generally safe).',
    'Antiplatelet/bleeding precaution: use caution with warfarin, DOACs, aspirin, clopidogrel, or bleeding disorders, and discontinue high-dose supplements 1–2 weeks before elective surgery.',
    'Avoid in Allium (garlic/onion) allergy.'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter les compléments concentrés d''ail noir pendant la grossesse et l''allaitement (usage culinaire distinct).',
    'Risque hémorragique/antiagrégant : prudence avec warfarine, AOD, aspirine, clopidogrel et arrêt 1 à 2 semaines avant chirurgie.',
    'Éviter en cas d''allergie aux Allium.'
  ],
  p_faq_safety_en := 'Culinary black garlic is well tolerated, but concentrated black garlic supplements should be avoided in pregnancy, breastfeeding, and Allium allergy. Use caution with anticoagulants/antiplatelets and stop concentrated supplements 1–2 weeks before surgery (do not equate black garlic SAC extracts with raw-garlic allicin monographs).',
  p_faq_safety_fr := 'Hors usage culinaire, éviter les extraits concentrés d''ail noir pendant la grossesse, l''allaitement et en cas d''allergie aux Allium ; prudence avec les anticoagulants/antiagrégants et avant chirurgie.',
  p_faq_dosage_en := 'Black garlic is fermented and contains minimal allicin compared to raw garlic; clinical studies typically use 250–1,200 mg/day of aged black garlic extract standardized to S-allylcysteine (SAC).',
  p_faq_dosage_fr := 'L''ail noir fermenté contient très peu d''allicine par rapport à l''ail cru ; les études utilisent typiquement 250 à 1 200 mg/jour d''extrait standardisé en S-allylcystéine (SAC).',
  p_review_note := 'Separated fermented black garlic (SAC) from raw garlic allicin monographs; added pregnancy/bleeding cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'kutki-tibetan',
  p_desc_en := 'Tibetan kutki (Neopicrorhiza scrophulariiflora) is a Himalayan alpine species closely related to—but taxonomically distinct from—endangered Indian kutki (Picrorhiza kurrooa, CITES Appendix II). Health Canada''s Picrorhiza kurrooa monograph should not be conflated with unstandardized N. scrophulariiflora preparations, and human clinical safety/dosing data specific to N. scrophulariiflora remain scarce.',
  p_desc_fr := 'Le kutki tibétain (Neopicrorhiza scrophulariiflora) est une espèce himalayenne distincte du kutki indien menacé (Picrorhiza kurrooa, CITES Annexe II). La monographie Santé Canada de Picrorhiza kurrooa ne doit pas être confondue avec N. scrophulariiflora, dont les données cliniques humaines propres restent limitées.',
  p_dosage_en := 'No authoritative EMA or Health Canada monograph dose is established specifically for Neopicrorhiza scrophulariiflora (distinct from Picrorhiza kurrooa); avoid unstandardized high-dose self-supplementation.',
  p_dosage_fr := 'Aucune posologie officielle EMA ou Santé Canada n''est établie spécifiquement pour Neopicrorhiza scrophulariiflora (distinct de Picrorhiza kurrooa) ; éviter l''automédication à forte dose.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid during pregnancy, breastfeeding, and in children due to lack of established human safety data.',
    'Immunomodulatory and choleretic bitter constituents: use caution in autoimmune conditions, biliary obstruction/gallstones, or liver disease (do not self-treat viral hepatitis or liver failure without hepatology care).'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter pendant la grossesse, l''allaitement et chez l''enfant faute de données cliniques de sécurité.',
    'Prudence en cas de maladie auto-immune, d''obstruction biliaire/calculs ou d''hépatopathie ; ne jamais remplacer une prise en charge médicale hépatique.'
  ],
  p_faq_safety_en := 'Avoid Neopicrorhiza scrophulariiflora (Tibetan kutki) during pregnancy, breastfeeding, and in children. Do not substitute it for medical care in liver disease, and use caution in autoimmune disorders or biliary obstruction (note: distinct from CITES-listed Picrorhiza kurrooa).',
  p_faq_safety_fr := 'Éviter le kutki tibétain (Neopicrorhiza scrophulariiflora, distinct de Picrorhiza kurrooa) pendant la grossesse, l''allaitement, chez l''enfant et en cas d''obstruction biliaire ou de maladie auto-immune.',
  p_faq_dosage_en := 'No verified EMA or Health Canada monograph dosage exists specifically for Neopicrorhiza scrophulariiflora (previous 400–1,500 mg figures were unverified/borrowed from Picrorhiza kurrooa).',
  p_faq_dosage_fr := 'Aucune dose monographique vérifiée n''existe spécifiquement pour Neopicrorhiza scrophulariiflora (distinct de Picrorhiza kurrooa).',
  p_review_note := 'Distinguished Neopicrorhiza scrophulariiflora from CITES Picrorhiza kurrooa; removed unverified 400-1500 mg dose'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'chamomile-roman',
  p_desc_en := 'Roman chamomile (Chamaemelum nobile (L.) All., Asteraceae; syn. Anthemis nobilis) is a distinct species from German chamomile (Matricaria recutita). The EMA HMPC monograph for Chamaemeli romani flos covers traditional oral use for mild spasmodic gastrointestinal complaints (bloating, flatulence) only—not the German chamomile mouth/throat rinse indications—and does not establish safety in children under 12, pregnancy, or breastfeeding.',
  p_desc_fr := 'La camomille romaine (Chamaemelum nobile (L.) All., Astéracées ; syn. Anthemis nobilis) est distincte de la camomille allemande (Matricaria recutita). La monographie EMA HMPC couvre uniquement l''usage oral traditionnel dans les troubles digestifs spasmodiques légers chez l''adulte et l''adolescent (>=12 ans), et non les bains de bouche de la camomille allemande.',
  p_dosage_en := 'EMA HMPC (Chamaemeli romani flos, adults and adolescents >=12 yrs, oral GI use only): 1–4 g dried flower heads as herbal infusion up to 3 times daily (or liquid extract 1:1 in 70% ethanol, 1–4 mL 3 times daily); consult a doctor if symptoms persist >2 weeks.',
  p_dosage_fr := 'EMA HMPC (Chamaemeli romani flos, adultes et >=12 ans, usage digestif oral uniquement) : 1 à 4 g de capitules séchés en infusion jusqu''à 3 fois/jour ; consulter si les symptômes persistent >2 semaines.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC contraindication: hypersensitivity to Roman chamomile or other members of the Asteraceae (ragweed, chrysanthemum, marigold, daisy) family.',
    'Not recommended during pregnancy, breastfeeding, or in children under 12 years (insufficient safety data; high doses of Roman chamomile have traditional emmenagogue/uterotonic cautions).',
    'Do not conflate with German chamomile (Matricaria recutita) or give medicinal extracts to infants.'
  ],
  p_contraindications_fr := ARRAY[
    'Contre-indication EMA HMPC : allergie à la camomille romaine ou aux Astéracées (ambroisie, chrysanthème, souci).',
    'Déconseillé pendant la grossesse, l''allaitement et chez les enfants de moins de 12 ans.',
    'Ne pas confondre avec la camomille allemande (Matricaria recutita) et ne pas donner d''extraits médicinaux aux nourrissons.'
  ],
  p_faq_safety_en := 'Roman chamomile (Chamaemelum nobile) is contraindicated in Asteraceae/ragweed allergy and is not recommended by EMA during pregnancy, breastfeeding, or in children under 12 years.',
  p_faq_safety_fr := 'La camomille romaine est contre-indiquée en cas d''allergie aux Astéracées et déconseillée par l''EMA pendant la grossesse, l''allaitement et chez les enfants de moins de 12 ans.',
  p_faq_dosage_en := 'EMA HMPC adult/adolescent (>=12 yrs) oral dose for mild digestive spasms: 1–4 g dried Roman chamomile flowers infused in boiling water up to 3 times daily (distinct from German chamomile).',
  p_faq_dosage_fr := 'Posologie EMA HMPC (>=12 ans, troubles digestifs) : 1 à 4 g de fleurs séchées en infusion jusqu''à 3 fois/jour (distincte de la camomille allemande).',
  p_review_note := 'Separated Roman chamomile from German chamomile; aligned with EMA oral GI monograph & removed pediatric promotion'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'yerba-buena',
  p_desc_en := 'Pacific Coast yerba buena (Clinopodium douglasii (Benth.) Kuntze, Lamiaceae; syn. Satureja douglasii / Micromeria douglasii) is a trailing North American mint relative—distinct from Philippine yerba buena (Mentha × villosa), spearmint (Mentha spicata), and corn mint (Mentha arvensis). Essential oil constituents include monoterpenes such as pulegone and menthone, warranting avoidance in pregnancy and liver disease.',
  p_desc_fr := 'La yerba buena de la côte Pacifique (Clinopodium douglasii, Lamiacées ; syn. Micromeria douglasii) est une espèce nord-américaine distincte de la yerba buena philippine (Mentha × villosa) et de la menthe verte (Mentha spicata). Sa richesse en monoterpènes (dont pulégone/menthone) impose d''éviter son usage médicinal pendant la grossesse.',
  p_dosage_en := 'No authoritative EMA or Health Canada therapeutic monograph dose is established for Clinopodium douglasii (do not confuse with Mentha × villosa clinical trials or ingest essential oil).',
  p_dosage_fr := 'Aucune posologie monographique EMA ou Santé Canada n''est établie pour Clinopodium douglasii (ne pas confondre avec Mentha × villosa ; ne pas ingérer l''huile essentielle).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid during pregnancy and breastfeeding (potential pulegone/monoterpene content and lack of human safety data).',
    'Avoid in liver disease, children, or Lamiaceae allergy; never ingest undiluted essential oil.'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter pendant la grossesse et l''allaitement (présence potentielle de pulégone et absence de données cliniques).',
    'Éviter en cas d''atteinte hépatique, chez l''enfant ou d''allergie aux Lamiacées ; ne pas ingérer d''huile essentielle.'
  ],
  p_faq_safety_en := 'Avoid Clinopodium douglasii (Pacific yerba buena) during pregnancy, breastfeeding, liver disease, and in children due to monoterpene/pulegone concerns and lack of clinical safety data. Do not confuse it with Philippine Mentha × villosa or spearmint.',
  p_faq_safety_fr := 'Éviter Clinopodium douglasii pendant la grossesse, l''allaitement, en cas de maladie hépatique et chez l''enfant ; ne pas confondre avec Mentha × villosa ou la menthe verte.',
  p_faq_dosage_en := 'No established therapeutic adult dose exists for Clinopodium douglasii; published analgesic trials pertain to Philippine Mentha × villosa, a different species.',
  p_faq_dosage_fr := 'Aucune dose thérapeutique établie pour Clinopodium douglasii (les essais publiés concernent Mentha × villosa).',
  p_review_note := 'Disambiguated Clinopodium douglasii from Mentha x villosa & spearmint; added pulegone/pregnancy cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'wild-sarsaparilla',
  p_desc_en := 'Wild sarsaparilla (Aralia nudicaulis L., Araliaceae) is a North American woodland relative of ginseng—botanically unrelated to true tropical sarsaparilla (Smilax spp., Smilacaceae) covered by historical Commission E/Health Canada sarsaparilla monographs. Do not extrapolate Smilax dosing or clinical claims to Aralia nudicaulis.',
  p_desc_fr := 'La salsepareille sauvage d''Amérique du Nord (Aralia nudicaulis L., Araliacées) est une parente du ginseng sans lien botanique avec la vraie salsepareille tropicale (Smilax spp., Smilacacées) des monographies Commission E. Ne pas transposer les doses de Smilax à Aralia nudicaulis.',
  p_dosage_en := 'No authoritative EMA, Commission E, or Health Canada therapeutic dose is established specifically for Aralia nudicaulis (Commission E sarsaparilla monographs apply to Smilax species, not Aralia).',
  p_dosage_fr := 'Aucune posologie thérapeutique officielle EMA, Commission E ou Santé Canada n''est établie pour Aralia nudicaulis (les monographies salsepareille concernent le genre Smilax).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid during pregnancy, breastfeeding, and in children due to lack of established human safety data.',
    'Avoid raw/unidentified berries or roots without verified botanical identification; consult a healthcare professional if taking prescription medications.'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter pendant la grossesse, l''allaitement et chez l''enfant faute de données cliniques.',
    'Ne pas confondre avec Smilax spp. ni consommer sans identification botanique certaine.'
  ],
  p_faq_safety_en := 'Avoid wild sarsaparilla (Aralia nudicaulis) in pregnancy, breastfeeding, and children due to lack of modern clinical safety data. Note that it is botanically unrelated to Smilax sarsaparilla.',
  p_faq_safety_fr := 'Éviter Aralia nudicaulis pendant la grossesse, l''allaitement et chez l''enfant (espèce distincte de la salsepareille Smilax).',
  p_faq_dosage_en := 'No verified clinical dose exists for Aralia nudicaulis; Commission E sarsaparilla dosing applies only to Smilax species.',
  p_faq_dosage_fr := 'Aucune dose clinique vérifiée pour Aralia nudicaulis (les doses de la Commission E s''appliquent uniquement à Smilax).',
  p_review_note := 'Disambiguated Aralia nudicaulis from Commission E Smilax sarsaparilla'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'boswellia-carteri',
  p_desc_en := 'Somali/Arabian frankincense resin (Boswellia sacra Flück., syn. Boswellia carteri Birdw., Burseraceae) is distinct from Indian frankincense (Boswellia serrata Roxb.), which accounts for nearly all human randomized controlled trials in osteoarthritis and inflammatory bowel disease. Clinical efficacy and oral dosing from B. serrata trials cannot be assumed equivalent for B. carteri.',
  p_desc_fr := 'L''encens de Somalie/d''Arabie (Boswellia sacra Flück., syn. Boswellia carteri, Burséracées) est distinct de l''encens indien (Boswellia serrata), qui fait l''objet de la quasi-totalité des essais cliniques humains dans l''arthrose. Les doses et l''efficacité de B. serrata ne doivent pas être transposées directement à B. carteri.',
  p_dosage_en := 'No authoritative oral clinical monograph dose is established specifically for Boswellia carteri / B. sacra (osteoarthritis trial doses apply to standardized Boswellia serrata extracts); never ingest undiluted frankincense essential oil.',
  p_dosage_fr := 'Aucune posologie orale monographique n''est établie spécifiquement pour Boswellia carteri / B. sacra (les doses d''essais concernent Boswellia serrata) ; ne jamais ingérer l''huile essentielle pure.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid oral frankincense resin/extracts during pregnancy (traditional emmenagogue concerns) and breastfeeding due to insufficient safety data.',
    'Never ingest undiluted Boswellia essential oil; use caution with anticoagulants/antiplatelets and CYP450-metabolized drugs.'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter l''usage oral pendant la grossesse et l''allaitement faute de données de sécurité.',
    'Ne jamais ingérer l''huile essentielle pure ; prudence avec les anticoagulants/antiagrégants et les substrats CYP450.'
  ],
  p_faq_safety_en := 'Avoid oral Boswellia carteri / B. sacra during pregnancy and breastfeeding, never ingest essential oil, and consult a clinician if taking blood thinners or CYP-metabolized medications. Note that osteoarthritis trial data belong primarily to Boswellia serrata.',
  p_faq_safety_fr := 'Éviter Boswellia carteri par voie orale pendant la grossesse et l''allaitement, ne pas ingérer l''huile essentielle, et noter que les essais cliniques sur l''arthrose concernent Boswellia serrata.',
  p_faq_dosage_en := 'No standardized human oral dose is established specifically for Boswellia carteri (clinical osteoarthritis doses belong to Boswellia serrata); never swallow essential oil.',
  p_faq_dosage_fr := 'Aucune dose orale standardisée n''est établie spécifiquement pour Boswellia carteri (essais réalisés avec Boswellia serrata).',
  p_review_note := 'Disambiguated Boswellia carteri/sacra from Boswellia serrata OA clinical trials'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'dragons-blood',
  p_desc_en := '"Dragon''s blood" refers to botanically unrelated red resins from multiple genera: Amazonian Croton lechleri (Euphorbiaceae) yields liquid red sap/latex from which the FDA-approved prescription antidiarrheal drug crofelemer (Mytesi) is purified, whereas Old World Daemonorops draco / Calamus draco (Arecaceae) and Dracaena cinnabari (Asparagaceae) yield hard dark-red resins used in traditional medicine and varnishes. Safety and clinical data for prescription crofelemer do not apply to unstandardized crude resins or botanical supplements.',
  p_desc_fr := 'L''appellation « sang-dragon » désigne des résines issues de genres botaniques sans lien : le latex liquide amazonien de Croton lechleri (dont est purifié le médicament sur ordonnance crofélémère / Mytesi) diffère totalement des résines dures de Daemonorops/Calamus draco et Dracaena cinnabari. Les données du crofélémère ne s''appliquent pas aux résines brutes non standardisées.',
  p_dosage_en := 'No standardized OTC oral herbal dose is established across the distinct dragon''s blood botanicals (FDA-approved crofelemer is a purified prescription drug derived from Croton lechleri sap, not equivalent to crude sap or Daemonorops/Dracaena resins).',
  p_dosage_fr := 'Aucune posologie orale grand public standardisée n''existe pour les différentes résines dites « sang-dragon » (le crofélémère est un médicament purifié sur ordonnance, non équivalent au latex brut ni aux résines de Daemonorops/Dracaena).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid unstandardized crude dragon''s blood sap or resins during pregnancy, breastfeeding, and in children due to lack of safety data and species variability.',
    'Do not substitute crude herbal sap/resin for prescription crofelemer or medical evaluation of chronic or infectious diarrhea; avoid oral use with anticoagulants/antiplatelets (potential bleeding risk from dracorhodin/resin extracts).'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter le latex ou les résines brutes non standardisées pendant la grossesse, l''allaitement et chez l''enfant.',
    'Ne pas substituer une résine brute au crofélémère sur ordonnance ni à un avis médical en cas de diarrhée infectieuse ; prudence avec les anticoagulants.'
  ],
  p_faq_safety_en := 'Crude dragon''s blood products vary widely by species (Croton lechleri vs Daemonorops/Dracaena) and are NOT equivalent to prescription crofelemer. Avoid unstandardized preparations during pregnancy, breastfeeding, in children, and alongside blood thinners.',
  p_faq_safety_fr := 'Les produits « sang-dragon » varient selon l''espèce (Croton lechleri vs Daemonorops/Dracaena) et ne sont pas équivalents au crofélémère sur ordonnance. Éviter pendant la grossesse, l''allaitement, chez l''enfant et avec les anticoagulants.',
  p_faq_dosage_en := 'No standardized OTC oral dose exists for crude dragon''s blood resins; only purified prescription crofelemer (from Croton lechleri) has established clinical dosing.',
  p_faq_dosage_fr := 'Aucune posologie grand public standardisée n''existe pour les résines brutes de sang-dragon (seul le crofélémère sur ordonnance possède un schéma posologique établi).',
  p_review_note := 'Disambiguated Croton lechleri latex/prescription crofelemer from Daemonorops/Calamus/Dracaena resins'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'matico',
  p_desc_en := 'Matico in Andean and herbal trade usually refers to Piper aduncum L. (syn. Piper angustifolium, Piperaceae), a tropical pepper shrub traditionally applied topically to minor wounds as an astringent, but the common name is also applied to unrelated Buddleja globosa (Scrophulariaceae) in Chile. Essential oil from Piper aduncum can contain high levels of dillapiole, and controlled human clinical efficacy/safety data are lacking.',
  p_desc_fr := 'Le matico désigne habituellement Piper aduncum L. (syn. Piper angustifolium, Pipéracées), arbuste andin utilisé traditionnellement en usage externe astringent, mais le même nom vernaculaire désigne aussi Buddleja globosa au Chili. L''huile essentielle de Piper aduncum peut être riche en dillapiole et les essais cliniques humains font défaut.',
  p_dosage_en := 'No authoritative EMA or Health Canada oral therapeutic dose is established for Piper aduncum (matico); never ingest essential oil (may contain dillapiole).',
  p_dosage_fr := 'Aucune posologie orale EMA ou Santé Canada n''est établie pour Piper aduncum ; ne jamais ingérer l''huile essentielle (riche en dillapiole).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid oral matico (Piper aduncum) during pregnancy and breastfeeding (dillapiole/phenylpropanoid concerns and lack of human safety data).',
    'Do not apply unsterile herbal powders to deep, infected, or heavily bleeding wounds; verify species identity (Piper aduncum vs Buddleja globosa).'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter l''usage oral pendant la grossesse et l''allaitement (présence potentielle de dillapiole et absence de données cliniques).',
    'Ne pas appliquer de poudres non stériles sur des plaies profondes ou infectées ; distinguer Piper aduncum de Buddleja globosa.'
  ],
  p_faq_safety_en := 'Avoid oral matico (Piper aduncum) in pregnancy, breastfeeding, and children due to dillapiole content and lack of clinical safety data. Do not confuse Piper aduncum with Chilean Buddleja globosa, and never ingest the essential oil.',
  p_faq_safety_fr := 'Éviter le matico (Piper aduncum) par voie orale pendant la grossesse, l''allaitement et chez l''enfant ; ne pas confondre avec Buddleja globosa et ne pas ingérer l''huile essentielle.',
  p_faq_dosage_en := 'No standardized therapeutic adult dose is established for Piper aduncum (matico); do not ingest essential oil.',
  p_faq_dosage_fr := 'Aucune posologie thérapeutique standardisée n''est établie pour Piper aduncum.',
  p_review_note := 'Disambiguated Piper aduncum/angustifolium from Buddleja globosa; added dillapiole & pregnancy cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'pellitory-spanish',
  p_desc_en := 'Spanish pellitory / Akarkara (Anacyclus pyrethrum (L.) Lag., Asteraceae) is a pungent North African and Ayurvedic root whose primary bioactive constituents are N-alkylamides—especially pellitorine—NOT insecticidal pyrethrins (which come from Tanacetum/Chrysanthemum cinerariifolium) and distinct from wall pellitory (Parietaria officinalis). Human clinical safety and efficacy data are very limited.',
  p_desc_fr := 'La pyrèthre d''Afrique / Akarkara (Anacyclus pyrethrum, Astéracées) est une racine piquante contenant des N-alkylamides (notamment la pellitorine) et NON des pyréthrines insecticides (issues de Tanacetum/Chrysanthemum cinerariifolium), et distincte de la pariétaire (Parietaria officinalis). Les données cliniques humaines restent très limitées.',
  p_dosage_en := 'No authoritative EMA or Health Canada oral monograph dose is established for Anacyclus pyrethrum root; excessive amounts cause severe mucosal irritation.',
  p_dosage_fr := 'Aucune posologie monographique EMA ou Santé Canada n''est établie pour la racine d''Anacyclus pyrethrum ; un excès provoque une irritation muqueuse marquée.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid during pregnancy, breastfeeding, and in children due to lack of human safety data.',
    'Contraindicated in Asteraceae (ragweed, chrysanthemum, daisy) allergy; pungent alkylamides (pellitorine) can irritate oral and gastric mucosa or worsen gastritis/peptic ulcers.'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter pendant la grossesse, l''allaitement et chez l''enfant faute de données de sécurité.',
    'Contre-indiqué en cas d''allergie aux Astéracées ; la pellitorine peut irriter les muqueuses et aggraver une gastrite ou un ulcère.'
  ],
  p_faq_safety_en := 'Anacyclus pyrethrum contains pungent alkylamides (pellitorine)—not chrysanthemum pyrethrin insecticides. Avoid in Asteraceae allergy, gastritis/peptic ulcers, pregnancy, breastfeeding, and children.',
  p_faq_safety_fr := 'Anacyclus pyrethrum contient de la pellitorine (et non des pyréthrines insecticides). Éviter en cas d''allergie aux Astéracées, de gastrite/ulcère, de grossesse, d''allaitement et chez l''enfant.',
  p_faq_dosage_en := 'No verified EMA or Health Canada oral dose is established for Anacyclus pyrethrum root.',
  p_faq_dosage_fr := 'Aucune dose orale vérifiée EMA ou Santé Canada n''est établie pour Anacyclus pyrethrum.',
  p_review_note := 'Corrected pellitorine (alkylamides) vs chrysanthemum pyrethrins; added Asteraceae & pregnancy cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'lamiaceae-betony',
  p_desc_en := 'Wood betony (Betonica officinalis L., syn. Stachys officinalis, Lamiaceae) is a European mint-family aerial herb traditionally used as a mild bitter/astringent tea—botanically unrelated to water betony (Scrophularia aquatica, Scrophulariaceae) and distinct from Persian Stachys lavandulifolia. Modern human clinical trial data are scarce.',
  p_desc_fr := 'La bétoine officinale (Betonica officinalis L., syn. Stachys officinalis, Lamiacées) est une plante européenne traditionnellement employée en infusion amère/astringente — distincte de la scrofulaire aquatique (Scrophularia aquatica) et de Stachys lavandulifolia.',
  p_dosage_en := 'No formal EMA HMPC monograph exists; traditional herbal references cite 1–2 g dried aerial herb steeped as tea up to 3 times daily for adults (avoid excessive doses).',
  p_dosage_fr := 'Aucune monographie EMA HMPC formelle ; les références traditionnelles mentionnent 1 à 2 g de parties aériennes séchées en infusion jusqu''à 3 fois/jour chez l''adulte.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid during pregnancy (traditional uterine-stimulant/stachydrine cautions) and breastfeeding due to insufficient safety data.',
    'High doses may cause gastric irritation or hypotension; avoid in children and in Lamiaceae allergy.'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter pendant la grossesse (présence de stachydrine / précaution utérotonique traditionnelle) et l''allaitement.',
    'Les fortes doses peuvent irriter l''estomac ou abaisser la tension ; éviter chez l''enfant et en cas d''allergie aux Lamiacées.'
  ],
  p_faq_safety_en := 'Avoid wood betony (Betonica officinalis / Stachys officinalis) during pregnancy, breastfeeding, and in children, and use caution with antihypertensive drugs or gastritis. Do not confuse with water betony (Scrophularia aquatica).',
  p_faq_safety_fr := 'Éviter la bétoine officinale pendant la grossesse, l''allaitement et chez l''enfant ; prudence en cas d''hypotension ou de gastrite.',
  p_faq_dosage_en := 'No official EMA/Health Canada monograph dose exists; traditional adult infusion references use 1–2 g dried aerial herb up to 3 times daily.',
  p_faq_dosage_fr := 'Aucune posologie officielle EMA/Santé Canada ; usage traditionnel adulte : 1 à 2 g de parties aériennes séchées en infusion jusqu''à 3 fois/jour.',
  p_review_note := 'Clarified Betonica/Stachys officinalis vs water betony & Stachys lavandulifolia; added pregnancy ban'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'black-willow',
  p_desc_en := 'Black willow bark (Salix nigra Marshall, Salicaceae) is a North American salicylate-containing willow species distinct from the European pharmacopoeial willow bark species (Salix purpurea, S. daphnoides, S. fragilis, S. alba) evaluated in EMA HMPC monographs. Like all salicin-containing willow barks, it carries full salicylate/aspirin allergy, GI bleeding, pregnancy, and pediatric Reye''s syndrome contraindications.',
  p_desc_fr := 'L''écorce de saule noir (Salix nigra, Salicacées) est une espèce nord-américaine contenant des dérivés salicylés, distincte des espèces européennes de la monographie EMA (Salix purpurea, S. daphnoides, S. fragilis, S. alba). Elle partage toutes les contre-indications des salicylés (allergie à l''aspirine, ulcère, grossesse, syndrome de Reye avant 18 ans).',
  p_dosage_en := 'No standalone EMA/Health Canada monograph exists specifically for Salix nigra (European Salicis cortex monographs standardize to 120–240 mg total salicin/day in adults >=18 yrs for <=4 weeks; Salix nigra salicin content varies widely).',
  p_dosage_fr := 'Aucune monographie EMA/Santé Canada dédiée à Salix nigra (les monographies Salicis cortex standardisent à 120–240 mg de salicine/jour chez l''adulte >=18 ans pendant <=4 semaines).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED in children and adolescents under 18 years (Reye''s syndrome risk, especially during viral illness such as influenza or chickenpox).',
    'Contraindicated in aspirin/NSAID/salicylate allergy, asthma triggered by NSAIDs, active peptic ulcer, bleeding disorders, severe hepatic/renal impairment, G6PD deficiency, and third-trimester pregnancy (avoid throughout pregnancy and breastfeeding).',
    'Avoid combining with warfarin, DOACs, antiplatelets, NSAIDs, or methotrexate due to additive bleeding and salicylate toxicity.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ chez les enfants et adolescents de moins de 18 ans (risque de syndrome de Reye, surtout lors d''infection virale).',
    'Contre-indiqué en cas d''allergie à l''aspirine/AINS, d''asthme aux AINS, d''ulcère gastroduodénal, de trouble hémorragique, de déficit en G6PD, de grossesse ou d''allaitement.',
    'Éviter avec warfarine, AOD, antiagrégants, AINS ou méthotrexate.'
  ],
  p_faq_safety_en := 'Black willow bark (Salix nigra) contains salicin/salicylates and MUST NOT be used in children/adolescents under 18 (Reye''s syndrome risk), pregnancy, breastfeeding, aspirin/NSAID allergy, peptic ulcer, bleeding disorders, or with anticoagulants/NSAIDs.',
  p_faq_safety_fr := 'L''écorce de saule noir contient des salicylés : contre-indiquée avant 18 ans (syndrome de Reye), pendant la grossesse, l''allaitement, en cas d''allergie à l''aspirine/AINS, d''ulcère ou avec anticoagulants/AINS.',
  p_faq_dosage_en := 'No standalone monograph exists for Salix nigra; standardized European Salicis cortex extracts supply 120–240 mg salicin/day for adults 18+ only (max 4 weeks for back/joint pain).',
  p_faq_dosage_fr := 'Aucune monographie dédiée à Salix nigra ; les extraits standardisés européens de Salicis cortex apportent 120 à 240 mg de salicine/jour chez l''adulte >=18 ans.',
  p_review_note := 'Clarified Salix nigra vs Salicis cortex monograph & enforced <18 Reye''s/salicylate/pregnancy bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'salvia-pratensis',
  p_desc_en := 'Meadow clary / meadow sage (Salvia pratensis L., Lamiaceae) is a wild European ornamental and meadow Salvia species—botanically distinct from medicinal garden sage (Salvia officinalis) covered by EMA HMPC monographs. Clinical trials and monograph dosing for Salvia officinalis do not apply to S. pratensis.',
  p_desc_fr := 'La sauge des prés (Salvia pratensis L., Lamiacées) est une espèce sauvage européenne distincte de la sauge officinale (Salvia officinalis) couverte par les monographies EMA HMPC. Les essais cliniques et doses de S. officinalis ne s''appliquent pas à S. pratensis.',
  p_dosage_en := 'No authoritative EMA or Health Canada therapeutic dosage is established for Salvia pratensis (monograph doses apply to Salvia officinalis, not S. pratensis).',
  p_dosage_fr := 'Aucune posologie thérapeutique EMA ou Santé Canada n''est établie pour Salvia pratensis (distincte de Salvia officinalis).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid medicinal use during pregnancy, breastfeeding, and in children due to lack of safety data and potential Salvia volatile-oil/monoterpene constituents.',
    'Avoid ingesting essential oil; use caution in seizure disorders or Lamiaceae allergy.'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter l''usage médicinal pendant la grossesse, l''allaitement et chez l''enfant faute de données de sécurité.',
    'Ne pas ingérer d''huile essentielle ; prudence en cas d''épilepsie ou d''allergie aux Lamiacées.'
  ],
  p_faq_safety_en := 'Avoid medicinal Salvia pratensis (meadow clary) during pregnancy, breastfeeding, and in children, and never ingest essential oil. Clinical safety and dosing for Salvia officinalis do not transfer to S. pratensis.',
  p_faq_safety_fr := 'Éviter Salvia pratensis (sauge des prés, distincte de S. officinalis) pendant la grossesse, l''allaitement et chez l''enfant ; ne jamais ingérer d''huile essentielle.',
  p_faq_dosage_en := 'No therapeutic dose is established for Salvia pratensis (distinct from EMA-monographed Salvia officinalis).',
  p_faq_dosage_fr := 'Aucune dose thérapeutique établie pour Salvia pratensis.',
  p_review_note := 'Separated Salvia pratensis from Salvia officinalis monograph & added pregnancy/child cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'thai-basil',
  p_desc_en := 'Thai basil (Ocimum basilicum var. thyrsiflora, Lamiaceae) is a culinary cultivar of sweet basil with an anise-like aroma driven by high levels of estragole (methyl chavicol) and sometimes methyleugenol—distinct from holy basil / tulsi (Ocimum tenuiflorum). While normal culinary herb seasoning is widely consumed, concentrated extracts and essential oils carry estragole/methyleugenol genotoxicity cautions and are not recommended in pregnancy, breastfeeding, or young children.',
  p_desc_fr := 'Le basilic thaï (Ocimum basilicum var. thyrsiflora, Lamiacées) est un cultivar culinaire à arôme anisé riche en estragole (méthylchavicol) et parfois méthyleugénol — distinct du basilic sacré / tulsi (Ocimum tenuiflorum). En dehors de l''usage culinaire normal, les extraits concentrés et huiles essentielles sont déconseillés pendant la grossesse, l''allaitement et chez l''enfant.',
  p_dosage_en := 'Culinary herb use only; no therapeutic oral supplement dose is established for Thai basil (limit concentrated estragole-rich extracts and NEVER ingest basil essential oil).',
  p_dosage_fr := 'Usage culinaire uniquement ; aucune posologie thérapeutique établie (limiter les extraits riches en estragole et NE JAMAIS ingérer l''huile essentielle).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'ESTRAGOLE / METHYLEUGENOL PRECAUTION: Concentrated Thai basil extracts and essential oils contain estragole (genotoxic/carcinogenic in rodent bioassays) — avoid medicinal extracts and essential oils during pregnancy, breastfeeding, and in young children (culinary food amounts are distinct).',
    'Never ingest undiluted basil essential oil; avoid in Lamiaceae allergy.'
  ],
  p_contraindications_fr := ARRAY[
    'PRÉCAUTION ESTRAGOLE / MÉTHYLEUGÉNOL : éviter les extraits concentrés et l''huile essentielle pendant la grossesse, l''allaitement et chez les jeunes enfants (l''assaisonnement culinaire est distinct).',
    'Ne jamais ingérer l''huile essentielle pure.'
  ],
  p_faq_safety_en := 'Culinary Thai basil is safe as food, but medicinal extracts and essential oils are high in estragole (genotoxic in animal studies) and must be avoided during pregnancy, breastfeeding, and in children. Do not confuse Thai basil with holy basil (Ocimum tenuiflorum).',
  p_faq_safety_fr := 'Sûr en cuisine, mais ses extraits concentrés et son huile essentielle contiennent de l''estragole et doivent être évités pendant la grossesse, l''allaitement et chez l''enfant (distinct du tulsi).',
  p_faq_dosage_en := 'Use as a culinary herb only; no safe therapeutic extract dose is established and basil essential oil must not be ingested.',
  p_faq_dosage_fr := 'Usage culinaire uniquement ; aucune dose thérapeutique établie et ne jamais ingérer l''huile essentielle.',
  p_review_note := 'Clarified Thai basil vs sweet/holy basil and added estragole/methyleugenol pregnancy/child cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'cornmint',
  p_desc_en := 'Cornmint / field mint (Mentha canadensis L. / Mentha arvensis L., Lamiaceae) is the primary industrial source of natural L-menthol and is botanically distinct from peppermint (Mentha × piperita). Crude cornmint essential oil often contains substantially higher menthol and variable pulegone/menthofuran levels than pharmacopoeial peppermint oil and must be dementholized/rectified before commercial use; never confuse with peppermint leaf or apply menthol oils near infants'' faces.',
  p_desc_fr := 'La menthe des champs (Mentha arvensis / Mentha canadensis, Lamiacées) est la principale source industrielle de L-menthol naturel et diffère de la menthe poivrée (Mentha × piperita). Son huile essentielle brute, très riche en menthol et contenant parfois pulégone/menthofurane, ne doit jamais être appliquée près du visage des nourrissons ni ingérée pure.',
  p_dosage_en := 'No standalone EMA/Health Canada oral therapeutic monograph exists for crude cornmint oil (EMA peppermint oil monographs apply strictly to pharmacopoeial Mentha × piperita oil with capped pulegone/menthofuran); never ingest crude cornmint oil.',
  p_dosage_fr := 'Aucune monographie orale EMA/Santé Canada pour l''huile brute de menthe des champs (les monographies concernent Mentha × piperita) ; ne jamais ingérer d''huile essentielle brute.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED in infants and young children (<2–4 years, and never apply menthol-containing oils to the face, chest, or nostrils of children under 2 years due to reflex laryngospasm/apnea risk).',
    'Avoid oral/medicinal cornmint oil in pregnancy, breastfeeding, GERD/hiatal hernia, gallstones/bile-duct obstruction, severe liver disease, or history of seizures.',
    'Rectified/dementholized oil differs from pharmacopoeial Mentha × piperita; excess pulegone/menthofuran is hepatotoxic.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ chez les nourrissons et jeunes enfants (ne jamais appliquer de menthol près du visage ou de la poitrine avant 2–4 ans : risque de laryngospasme/apnée).',
    'Éviter par voie orale pendant la grossesse, l''allaitement, en cas de RGO, calculs biliaires, maladie hépatique ou épilepsie.'
  ],
  p_faq_safety_en := 'Cornmint (Mentha arvensis) is distinct from peppermint (Mentha × piperita) and has very high menthol and variable pulegone levels. Never ingest crude oil, never apply near infants''/toddlers'' faces (laryngospasm/apnea risk), and avoid medicinal use in pregnancy, breastfeeding, GERD, gallstones, or liver disease.',
  p_faq_safety_fr := 'La menthe des champs diffère de la menthe poivrée par sa forte teneur en menthol et pulégone. Ne jamais ingérer l''huile brute ni appliquer près du visage des jeunes enfants (risque d''apnée) ; éviter en cas de grossesse, allaitement, RGO ou calculs biliaires.',
  p_faq_dosage_en := 'No standalone oral therapeutic dose is established for crude Mentha arvensis oil (EMA dosing applies only to pharmacopoeial Mentha × piperita).',
  p_faq_dosage_fr := 'Aucune dose orale thérapeutique établie pour l''huile brute de Mentha arvensis.',
  p_review_note := 'Distinguished Mentha arvensis from M. x piperita; added menthol infant apnea & pulegone cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'ferula-foetida-herb',
  p_desc_en := 'Asafoetida (Ferula foetida (Bunge) Regel / Ferula assa-foetida L., Apiaceae) is an oleo-gum-resin tapped from living rhizomes and roots—not a dried root powder. While tiny culinary pinches are traditional in South Asian cooking, medicinal resin extracts lack verified modern human dosing, are contraindicated in infants (methemoglobinemia case reported in a 5-week-old), and are unsafe in pregnancy due to historical abortifacient/emmenagogue effects.',
  p_desc_fr := 'L''ase fétide (Ferula foetida / F. assa-foetida, Apiacées) est une oléo-gomme-résine extraite du rhizome/racine (et non une poudre de racine). Hors pincées culinaires, les doses médicinales ne sont pas validées ; elle est contre-indiquée chez les nourrissons (risque de méthémoglobinémie) et pendant la grossesse.',
  p_dosage_en := 'Culinary spice pinch only; no authoritative EMA or Health Canada oral therapeutic dose is established for medicinal asafoetida oleo-gum-resin (do not use in infants or pregnancy).',
  p_dosage_fr := 'Usage culinaire (pincée) uniquement ; aucune posologie thérapeutique officielle EMA/Santé Canada n''est établie pour l''oléo-gomme-résine (contre-indiquée chez les nourrissons et pendant la grossesse).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN INFANTS AND YOUNG CHILDREN: Methemoglobinemia has been documented in a 5-week-old infant given asafoetida for colic; never give to infants.',
    'UNSAFE IN PREGNANCY AND BREASTFEEDING: Historical abortifacient/emmenagogue risks; resin constituents may transfer to breast milk and risk infant methemoglobinemia.',
    'Avoid medicinal amounts in bleeding disorders, epilepsy/CNS disorders, GI ulceration/inflammation, and with anticoagulants/antiplatelets or antihypertensives.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ CHEZ LE NOURRISSON ET LE JEUNE ENFANT : cas documenté de méthémoglobinémie chez un nourrisson de 5 semaines.',
    'DANGEREUX PENDANT LA GROSSESSE ET L''ALLAITEMENT (risque abortif historique et passage dans le lait).',
    'Éviter en cas de trouble de la coagulation, d''épilepsie, d''ulcère digestif ou de prise d''anticoagulants/antihypertenseurs.'
  ],
  p_faq_safety_en := 'Never give asafoetida (Ferula foetida) to infants (documented methemoglobinemia case) or use medicinal doses during pregnancy or breastfeeding. Also avoid medicinal amounts with anticoagulants/antiplatelets, bleeding disorders, epilepsy, or GI inflammation.',
  p_faq_safety_fr := 'Ne jamais donner d''ase fétide aux nourrissons (risque de méthémoglobinémie) ni utiliser de doses médicinales pendant la grossesse ou l''allaitement. Prudence avec anticoagulants, épilepsie et troubles digestifs.',
  p_faq_dosage_en := 'Culinary spice pinches only; no safe standardized medicinal dose is established for Ferula foetida oleo-gum-resin.',
  p_faq_dosage_fr := 'Usage culinaire uniquement ; aucune posologie médicinale standardisée n''est établie pour l''oléo-gomme-résine de Ferula foetida.',
  p_review_note := 'Reconciled Ferula foetida resin vs root identity & aligned infant methemoglobinemia/pregnancy bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'ferula-narthex',
  p_desc_en := 'Ferula narthex Boiss. (Apiaceae) is one of the Central Asian botanical sources of commercial asafoetida oleo-gum-resin (alongside Ferula assa-foetida and F. foetida). Medicinal preparations use the dried exudate oleo-gum-resin—not whole dried root—and carry the same infant methemoglobinemia and pregnancy/breastfeeding contraindications as asafoetida.',
  p_desc_fr := 'Ferula narthex Boiss. (Apiacées) est l''une des espèces sources de l''oléo-gomme-résine d''ase fétide (avec F. assa-foetida et F. foetida). La matière utilisée est la résine exsudée et non la racine sèche ; les contre-indications (nourrissons, grossesse, allaitement) sont identiques.',
  p_dosage_en := 'Culinary spice pinch only; no authoritative EMA or Health Canada oral therapeutic dose is established for Ferula narthex resin (not dried root; contraindicated in infants and pregnancy).',
  p_dosage_fr := 'Usage culinaire uniquement ; aucune posologie thérapeutique officielle pour la résine de Ferula narthex (contre-indiquée chez le nourrisson et pendant la grossesse).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN INFANTS AND YOUNG CHILDREN (asafoetida-associated methemoglobinemia risk).',
    'Avoid during pregnancy and breastfeeding (traditional abortifacient/emmenagogue concerns and infant milk transfer).',
    'Avoid medicinal use with anticoagulants/antiplatelets, bleeding disorders, or seizure disorders.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ CHEZ LE NOURRISSON ET LE JEUNE ENFANT (risque de méthémoglobinémie).',
    'Éviter pendant la grossesse et l''allaitement.',
    'Prudence avec les anticoagulants/antiagrégants, troubles de la coagulation ou épilepsie.'
  ],
  p_faq_safety_en := 'Ferula narthex yields asafoetida oleo-gum-resin and must NEVER be given to infants (methemoglobinemia risk) or taken medicinally during pregnancy or breastfeeding. Avoid with blood thinners or seizure disorders.',
  p_faq_safety_fr := 'Ferula narthex produit la résine d''ase fétide : contre-indiquée chez les nourrissons (méthémoglobinémie), pendant la grossesse, l''allaitement et avec les anticoagulants.',
  p_faq_dosage_en := 'No verified medicinal dose exists for Ferula narthex oleo-gum-resin (previous dried-root doses were misattributed); culinary pinches only.',
  p_faq_dosage_fr := 'Aucune dose médicinale vérifiée pour la résine de Ferula narthex (les doses de racine étaient erronées).',
  p_review_note := 'Reconciled Ferula narthex resin vs root identity & aligned infant methemoglobinemia/pregnancy bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'witch-hazel',
  p_desc_en := 'Witch hazel (Hamamelis virginiana L., Hamamelidaceae) has three distinct EMA HMPC monographs depending on preparation: (1) Hamamelidis folium et cortex (tannin-rich leaf/bark extracts for topical skin/hemorrhoid and oromucosal gargle use), (2) Hamamelidis aqua (steam distillate containing almost no tannins, used strictly cutaneously/ocularly), and (3) bark suppositories/ointments. Witch hazel preparations are for external or oromucosal use—NOT chronic internal ingestion.',
  p_desc_fr := 'L''hamamélis de Virginie (Hamamelis virginiana L.) fait l''objet de trois monographies EMA HMPC distinctes : les feuilles/écorces riches en tanins (usage cutané, hémorroïdaire ou bain de bouche) et le distillat (eau d''hamamélis, presque sans tanins, usage externe uniquement). L''hamamélis est destiné à un usage externe ou oromuqueux et non à une ingestion chronique.',
  p_dosage_en := 'EMA HMPC (external / oromucosal use ONLY, adults & adolescents >=12 yrs): (1) Cutaneous distillate (Hamamelidis aqua): 5–30% in semi-solid/liquid preparations applied 2–3 times daily; (2) Leaf/bark decoction (2–3 g in 150 mL water) as gargle or compress; (3) Rectal suppositories/ointments for hemorrhoids for <=2 weeks (consult doctor if rectal bleeding occurs). Do NOT swallow distillate.',
  p_dosage_fr := 'EMA HMPC (usage externe ou oromuqueux UNIQUEMENT, >=12 ans) : distillat cutané à 5–30 % 2–3 fois/jour, ou décoction de feuilles/écorces (2–3 g/150 mL) en gargarisme/compresse, ou suppositoires/pommades hémorroïdaires (<=2 semaines). Ne pas avaler le distillat.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EXTERNAL / OROMUCOSAL / RECTAL USE ONLY: Do NOT ingest witch hazel distillate (frequently contains denatured alcohol) or high-tannin bark extracts orally (gastric irritation and rare liver/kidney toxicity in excess).',
    'Contraindicated in Hamamelis hypersensitivity; EMA does not establish safety for medicinal preparations during pregnancy, breastfeeding, or in children under 12 years without medical advice.',
    'Seek immediate medical evaluation for rectal bleeding rather than self-treating prolonged hemorrhoids.'
  ],
  p_contraindications_fr := ARRAY[
    'USAGE EXTERNE / OROMUQUEUX / RECTAL UNIQUEMENT : ne pas ingérer le distillat ni les extraits concentrés riches en tanins.',
    'Contre-indiqué en cas d''allergie à l''hamamélis ; usage médicinal non établi pendant la grossesse, l''allaitement ou avant 12 ans.',
    'Consulter un médecin en cas de saignement rectal.'
  ],
  p_faq_safety_en := 'Witch hazel is for external, oromucosal, or short-term rectal hemorrhoid use only—do not swallow witch hazel distillate (often alcohol-based) or concentrated tannin extracts. Avoid in Hamamelis allergy, consult a doctor for rectal bleeding, and avoid unguided medicinal use in pregnancy, breastfeeding, or children under 12.',
  p_faq_safety_fr := 'L''hamamélis est réservé à un usage externe, oromuqueux ou rectal court : ne pas avaler le distillat. Éviter en cas d''allergie, consulter en cas de saignement rectal, et demander avis médical en cas de grossesse, allaitement ou avant 12 ans.',
  p_faq_dosage_en := 'EMA HMPC external/oromucosal dosing (>=12 yrs): 5–30% Hamamelis distillate topically 2–3×/day, or leaf/bark decoction (2–3 g/150 mL) as compress/gargle, or standardized hemorrhoid ointment/suppository for <=2 weeks.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans, usage externe/oromuqueux) : distillat 5–30 % en application 2–3×/jour, décoction de feuilles/écorces (2–3 g/150 mL) en compresse/gargarisme, ou pommade/suppositoire <=2 semaines.',
  p_review_note := 'Clarified EMA distillate vs leaf/bark monographs, external-only route, allergy & pregnancy cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'ribes-nigrum',
  p_desc_en := 'Black currant leaf (Ribes nigrum L., Ribis nigri folium, Grossulariaceae) is the plant part covered by the EMA HMPC monograph for minor articular pain and urinary tract flushing—distinct from black currant seed oil (a dietary source of gamma-linolenic acid, GLA) and black currant berries (rich in anthocyanins). Do not conflate EMA leaf tea indications with seed-oil GLA or berry eye-health claims.',
  p_desc_fr := 'La feuille de cassis (Ribes nigrum L., Ribis nigri folium) est la partie couverte par la monographie EMA HMPC pour les douleurs articulaires mineures et le drainage urinaire — distincte de l''huile de pépins de cassis (riche en acide gamma-linolénique, GLA) et des baies (riches en anthocyanes).',
  p_dosage_en := 'EMA HMPC (Ribis nigri folium — LEAF, adults >=18 yrs): 2–4 g comminuted dried leaf as herbal infusion 3 times daily (or 2–4 g powdered leaf twice daily) for 2–4 weeks with adequate fluid intake.',
  p_dosage_fr := 'EMA HMPC (Ribis nigri folium — FEUILLE, adultes >=18 ans) : 2 à 4 g de feuilles séchées en infusion 3 fois/jour pendant 2 à 4 semaines avec hydratation adéquate.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC contraindication: do not use black currant leaf for urinary flushing in conditions requiring reduced fluid intake (e.g., severe heart or kidney disease).',
    'Not recommended during pregnancy, breastfeeding, or in children/adolescents under 18 years (insufficient safety data for medicinal leaf preparations).',
    'Distinguish medicinal leaf preparations from culinary berries and GLA-rich seed oil (seed oil may theoretically add to antiplatelet bleeding risk).'
  ],
  p_contraindications_fr := ARRAY[
    'Contre-indication EMA HMPC : ne pas utiliser la feuille en drainage urinaire en cas de restriction hydrique médicale (insuffisance cardiaque ou rénale sévère).',
    'Déconseillé pendant la grossesse, l''allaitement et chez les moins de 18 ans.',
    'Distinguer la feuille médicinale des baies alimentaires et de l''huile de pépins riche en GLA.'
  ],
  p_faq_safety_en := 'Medicinal black currant leaf (Ribis nigri folium) is contraindicated in severe heart/kidney disease requiring fluid restriction and is not recommended by EMA in pregnancy, breastfeeding, or under 18 years. Do not confuse leaf monographs with seed-oil GLA or berry supplements.',
  p_faq_safety_fr := 'La feuille médicinale de cassis est contre-indiquée en cas de restriction hydrique (insuffisance cardiaque/rénale) et déconseillée pendant la grossesse, l''allaitement et avant 18 ans.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs) leaf dose: 2–4 g dried black currant leaves steeped as tea 3 times daily for 2–4 weeks with plenty of water (distinct from seed oil or berry extracts).',
  p_faq_dosage_fr := 'EMA HMPC (feuille adulte >=18 ans) : 2 à 4 g de feuilles séchées en infusion 3 fois/jour pendant 2 à 4 semaines.',
  p_review_note := 'Separated EMA Ribis nigri folium leaf monograph from seed-oil GLA & berry claims'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'apium-graveolens',
  p_desc_en := 'Celery (Apium graveolens L., Apiaceae) comprises culinary vegetable stalks/leaves and concentrated celery seed (Apium graveolens fructus) or seed oil, which contain furanocoumarins (psoralens), phthalides, and major cross-reactive food allergens. While dietary celery stalks are safe for non-allergic adults, medicinal celery seed extracts and essential oil are contraindicated in pregnancy (uterine stimulation), severe Apiaceae allergy (anaphylaxis), and UV-exposed skin.',
  p_desc_fr := 'Le céleri (Apium graveolens L., Apiacées) regroupe le légume alimentaire et la graine de céleri médicinale (ou son huile essentielle), riche en furanocoumarines (psoralènes), phtalides et allergènes majeurs. Contrairement aux tiges culinaires, les extraits concentrés de graines et l''huile essentielle sont contre-indiqués pendant la grossesse, en cas d''allergie sévère aux Apiacées et d''exposition UV.',
  p_dosage_en := 'No formal EMA HMPC monograph; Health Canada traditional adult (18+) references use 0.5–2 g dried celery seed up to 3 times daily (max 6 g/day); NEVER ingest celery seed essential oil.',
  p_dosage_fr := 'Aucune monographie EMA HMPC ; références traditionnelles adultes (18+) : 0,5 à 2 g de graines séchées jusqu''à 3 fois/jour (max 6 g/jour) ; ne jamais ingérer l''huile essentielle.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PREGNANCY AND BREASTFEEDING: Medicinal celery seed and seed oil may stimulate uterine contractions and trigger miscarriage; avoid medicinal doses.',
    'SEVERE ALLERGY RISK: Celery is a major priority food allergen (Apiaceae/birch-mugwort-celery syndrome) capable of causing anaphylaxis.',
    'PHOTOTOXICITY & KIDNEY/DRUG CAUTIONS: Furanocoumarins increase UV sunburn risk; avoid high-dose medicinal seed extracts in active kidney inflammation, bleeding disorders, or alongside anticoagulants, lithium, levothyroxine, or photosensitizing drugs.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE ET L''ALLAITEMENT : les graines médicinales et l''huile essentielle peuvent stimuler les contractions utérines.',
    'RISQUE ALLERGIQUE SÉVÈRE : allergène alimentaire majeur (syndrome céleri-armoise-bouleau), risque d''anaphylaxie.',
    'PHOTOTOXICITÉ ET INTERACTIONS : furanocoumarines photosensibilisantes ; éviter à dose médicinale en cas d''inflammation rénale ou avec anticoagulants, lithium, lévothyroxine ou médicaments photosensibilisants.'
  ],
  p_faq_safety_en := 'Avoid medicinal celery seed extracts and essential oil during pregnancy (uterine stimulation), breastfeeding, kidney inflammation, and celery/Apiaceae allergy (anaphylaxis risk). Celery seed contains phototoxic furanocoumarins and may interact with anticoagulants, lithium, and photosensitizing drugs.',
  p_faq_safety_fr := 'Éviter les graines médicinales de céleri et l''huile essentielle pendant la grossesse (stimulant utérin), l''allaitement, en cas d''inflammation rénale ou d''allergie au céleri/Apiacées (anaphylaxie). Risque de phototoxicité et d''interactions (anticoagulants, lithium).',
  p_faq_dosage_en := 'Culinary stalks are food; traditional adult (18+) celery seed preparations use 0.5–2 g dried seed up to 3 times daily (never ingest essential oil; avoid in pregnancy).',
  p_faq_dosage_fr := 'Usage culinaire distinct ; graines médicinales adultes (18+) : 0,5 à 2 g jusqu''à 3 fois/jour (ne pas ingérer l''huile essentielle).',
  p_review_note := 'Clarified celery seed vs garden celery; added pregnancy uterine ban, Apiaceae anaphylaxis & phototoxicity'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'berberis-vulgaris',
  p_desc_en := 'European barberry (Berberis vulgaris L., Berberidaceae) has sharply distinct plant parts: culinary dried red berries (zereshk) contain negligible-to-low berberine, whereas barberry root, rhizome, and stem bark are concentrated sources of the isoquinoline alkaloid berberine. Clinical trials of purified berberine or B. aristata cannot be assumed identical to culinary barberry fruit; berberine is contraindicated in pregnancy, breastfeeding, and neonates (kernicterus risk) and potently inhibits CYP2D6/2C9/3A4.',
  p_desc_fr := 'L''épine-vinette (Berberis vulgaris L.) présente des parties très distinctes : les baies rouges culinaires contiennent peu de berbérine, contrairement à la racine et à l''écorce riches en berbérine. La berbérine est contre-indiquée pendant la grossesse, l''allaitement et chez le nouveau-né (risque d''ictère nucléaire) et inhibe fortement les CYP2D6/2C9/3A4.',
  p_dosage_en := 'Culinary barberry fruit has no strict food limit; for berberine-containing root/bark extracts (adults >=18 yrs only), clinical berberine trials typically use 500 mg 2–3 times daily (max 1,500 mg berberine/day) under clinician supervision—do not extrapolate fruit trials to purified berberine or vice versa.',
  p_dosage_fr := 'Les baies culinaires sont distinctes des extraits de racine/écorce riches en berbérine (adultes >=18 ans uniquement : essais de berbérine à 500 mg 2–3 fois/jour, max 1 500 mg/jour sous suivi médical).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PREGNANCY, BREASTFEEDING, AND NEWBORNS/INFANTS: Berberine crosses the placenta, transfers into breast milk, and displaces bilirubin from albumin, risking fatal neonatal kernicterus (brain damage).',
    'MAJOR CYP450 & TRANSPLANT INTERACTION: Berberine inhibits CYP2D6, CYP2C9, and CYP3A4 and can nearly double blood levels of cyclosporine and tacrolimus (nephrotoxicity risk).',
    'Monitor closely with antidiabetic and antihypertensive medications (additive hypoglycemia/hypotension); avoid in children.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE, L''ALLAITEMENT ET CHEZ LE NOUVEAU-NÉ : la berbérine déplace la bilirubine de l''albumine et expose au risque d''ictère nucléaire (lésions cérébrales).',
    'INTERACTION MAJEURE CYP450 / GREFFE : inhibe CYP2D6, CYP2C9 et CYP3A4 et peut quasi doubler les taux de ciclosporine et de tacrolimus.',
    'Risque d''hypoglycémie et d''hypotension additive avec antidiabétiques/antihypertenseurs ; éviter chez l''enfant.'
  ],
  p_faq_safety_en := 'Berberine-containing barberry root/bark extracts are STRICTLY CONTRAINDICATED in pregnancy, breastfeeding, and infants/newborns because berberine displaces bilirubin and can cause neonatal kernicterus. Berberine also inhibits CYP2D6/2C9/3A4 and markedly raises cyclosporine and tacrolimus levels.',
  p_faq_safety_fr := 'Les extraits d''épine-vinette riches en berbérine sont strictement contre-indiqués pendant la grossesse, l''allaitement et chez le nouveau-né (risque d''ictère nucléaire par déplacement de la bilirubine), et augmentent fortement les taux de ciclosporine et de tacrolimus (inhibition CYP2D6/2C9/3A4).',
  p_faq_dosage_en := 'Distinguish culinary barberry fruit from berberine-rich root/bark: adult (18+) clinical trials of purified berberine typically use 500 mg 2–3 times daily (<=1,500 mg/day) with medical supervision.',
  p_faq_dosage_fr := 'Distinguer les baies culinaires de la racine/écorce : les essais adultes (18+) de berbérine utilisent 500 mg 2 à 3 fois/jour (<=1 500 mg/jour) sous avis médical.',
  p_review_note := 'Clarified fruit vs berberine root/bark; added neonatal kernicterus & cyclosporine/tacrolimus CYP warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'commiphora-mukul',
  p_desc_en := 'Guggul (Commiphora wightii (Arn.) Bhandari, syn. Commiphora mukul, Burseraceae) is an oleo-gum-resin traditionally used in Ayurveda for lipid disorders. Crucially, the landmark randomized placebo-controlled trial by Szapary et al. (JAMA 2003, n=103) found that standardized guggulipid did NOT lower LDL cholesterol—instead raising LDL by +4–5% compared with −5% on placebo—and triggered hypersensitivity skin rashes in 6 participants. Guggul also induces CYP3A4 (MSKCC warning) and affects thyroid and bleeding pathways.',
  p_desc_fr := 'Le guggul (Commiphora wightii, syn. Commiphora mukul) est une oléo-gomme-résine ayurvédique. L''essai clinique randomisé de référence de Szapary et al. (JAMA 2003, n = 103) a démontré que le guggulipide n''abaissait PAS le cholestérol LDL (hausse de +4 à +5 % vs −5 % sous placebo) et provoquait des éruptions d''hypersensibilité. Le guggul induit le CYP3A4 et interagit avec la thyroïde et la coagulation.',
  p_dosage_en := 'No authoritative EMA monograph; clinical trials (such as Szapary JAMA 2003, which failed to show LDL benefit) studied 1,000–2,000 mg guggulipid extract (25–50 mg guggulsterones) 3 times daily in adults—do NOT substitute guggul for prescribed statins or lipid-lowering therapy.',
  p_dosage_fr := 'Aucune monographie EMA ; les essais (dont Szapary JAMA 2003, négatif sur le LDL) ont étudié 1 000 à 2 000 mg d''extrait 3 fois/jour chez l''adulte. Ne jamais remplacer une statine prescrite.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PREGNANCY AND BREASTFEEDING: Guggul appears to stimulate menstrual flow and uterine contractions.',
    'MSKCC DRUG INTERACTION WARNING (CYP3A4): Guggulsterones activate PXR/CYP3A4 and can reduce blood levels of CYP3A4-metabolized drugs, propranolol, and diltiazem; avoid with anticoagulants/antiplatelets (bleeding risk) and stop 2 weeks before surgery.',
    'Avoid in thyroid disorders or on thyroid hormone therapy, hormone-sensitive conditions, and liver disease (rare hepatotoxicity and hypersensitivity rashes reported).'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE ET L''ALLAITEMENT (risque de stimulation utérine).',
    'INTERACTION MAJEURE CYP3A4 (MSKCC) : réduit les taux des substrats CYP3A4, du propranolol et du diltiazem ; prudence avec anticoagulants/antiagrégants et arrêt 2 semaines avant chirurgie.',
    'Éviter en cas de trouble thyroïdien, de cancer hormonodépendant ou de maladie hépatique (éruptions allergiques et rares hépatites rapportées).'
  ],
  p_faq_safety_en := 'Avoid guggul (Commiphora mukul / C. wightii) during pregnancy, breastfeeding, thyroid disorders, hormone-sensitive conditions, and bleeding disorders. Guggul induces CYP3A4 (lowering many prescription drug levels), reduces propranolol/diltiazem bioavailability, caused rashes and slightly raised LDL in the JAMA 2003 RCT, and must never replace statins.',
  p_faq_safety_fr := 'Éviter le guggul pendant la grossesse, l''allaitement, les troubles thyroïdiens ou hémorragiques et les cancers hormonodépendants. Il induit le CYP3A4, réduit propranolol/diltiazem, a augmenté le LDL dans l''essai JAMA 2003 et ne remplace pas les statines.',
  p_faq_dosage_en := 'Clinical trials used 1,000–2,000 mg guggulipid (25–50 mg guggulsterones) 3×/day in adults, but the JAMA 2003 RCT showed no LDL benefit (and a modest LDL rise). Do not substitute for prescribed cholesterol medications.',
  p_faq_dosage_fr := 'Les essais adultes ont évalué 1 000 à 2 000 mg de guggulipide 3×/jour sans bénéfice LDL dans l''essai JAMA 2003. Ne pas substituer aux traitements hypolipémiants prescrits.',
  p_review_note := 'Added JAMA 2003 Szapary negative LDL trial, MSKCC CYP3A4/thyroid/bleeding & pregnancy bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'nettle',
  p_desc_en := 'Stinging nettle (Urtica dioica L. / U. urens L., Urticaceae) comprises two pharmacologically distinct medicinal plant parts covered by separate EMA HMPC monographs: (1) Nettle leaf/herb (Urticae folium / herba), used traditionally for minor joint pain and urinary tract flushing (requires abundant fluid intake), and (2) Nettle root (Urticae radix), used exclusively by adult men for lower urinary tract symptoms of benign prostatic hyperplasia (BPH) after medical exclusion of prostate cancer.',
  p_desc_fr := 'L''ortie dioïque (Urtica dioica L.) comporte deux parties médicinales distinctes couvertes par des monographies EMA HMPC séparées : la feuille/parties aériennes (douleurs articulaires mineures et drainage urinaire) et la racine (symptômes urinaires de l''hypertrophie bénigne de la prostate chez l''homme adulte après avis médical).',
  p_dosage_en := 'Part-specific EMA HMPC adult dosing: (1) Nettle LEAF/HERB (>=12 yrs): 2–4 g dried leaf/herb as infusion 3–6 times daily (max ~12–18 g/day) for 2–4 weeks with abundant water; (2) Nettle ROOT (adult men >=18 yrs for BPH): 1.5 g crushed root decoction 3–4 times daily or 300–600 mg/day standardized dry extract.',
  p_dosage_fr := 'Posologie EMA HMPC selon la partie : (1) FEUILLE (>=12 ans) : 2 à 4 g en infusion 3–6 fois/jour pendant 2–4 semaines avec eau abondante ; (2) RACINE (hommes >=18 ans, HBP) : décoction 1,5 g 3–4 fois/jour ou 300–600 mg/jour d''extrait sec.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC & Health Canada contraindication: do NOT use medicinal nettle (leaf or root) during pregnancy or breastfeeding.',
    'Nettle leaf/herb urinary flushing is contraindicated in conditions requiring reduced fluid intake (severe cardiac or renal disease / edema).',
    'Nettle root is for adult men (>=18 yrs) only after a physician rules out prostate cancer; monitor blood glucose, blood pressure, and INR (nettle leaves contain vitamin K).'
  ],
  p_contraindications_fr := ARRAY[
    'Contre-indication EMA HMPC / Santé Canada : ne pas utiliser l''ortie médicinale (feuille ou racine) pendant la grossesse ou l''allaitement.',
    'Le drainage urinaire par la feuille est contre-indiqué en cas de restriction hydrique médicale (insuffisance cardiaque ou rénale sévère).',
    'La racine est réservée aux hommes adultes après exclusion médicale d''un cancer prostatique ; prudence avec warfarine (vitamine K dans les feuilles), antidiabétiques et antihypertenseurs.'
  ],
  p_faq_safety_en := 'EMA and Health Canada advise avoiding medicinal stinging nettle (both leaf and root) during pregnancy and breastfeeding. Nettle leaf urinary flushing is contraindicated in severe heart or kidney disease with fluid restriction; leaf vitamin K may reduce warfarin effect, and root use for BPH requires prior medical evaluation.',
  p_faq_safety_fr := 'L''EMA et Santé Canada déconseillent l''ortie médicinale pendant la grossesse et l''allaitement. La feuille est contre-indiquée en cas de restriction hydrique cardiaque/rénale et contient de la vitamine K (prudence sous warfarine) ; la racine pour l''HBP requiert un diagnostic médical.',
  p_faq_dosage_en := 'Part-specific EMA dosing: Nettle leaf tea (>=12 yrs) 2–4 g dried leaf 3–6×/day with plenty of water; Nettle root (adult men >=18 yrs for BPH) 300–600 mg/day dry extract or 1.5 g root decoction 3–4×/day.',
  p_faq_dosage_fr := 'EMA : feuille (>=12 ans) 2–4 g en infusion 3–6×/jour avec hydratation abondante ; racine (hommes >=18 ans, HBP) 300–600 mg/jour d''extrait ou décoction 1,5 g 3–4×/jour.',
  p_review_note := 'Disambiguated nettle leaf vs root monographs & aligned EMA/HC pregnancy/fluid-restriction/vitamin-K warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'nettle-root',
  p_desc_en := 'Stinging nettle root (Urticae radix, from Urtica dioica L. / U. urens L.) is covered by a dedicated EMA HMPC traditional monograph solely for relief of lower urinary tract symptoms related to benign prostatic hyperplasia (BPH) in adult men after serious conditions (including prostate cancer) have been excluded by a physician. Clinical trials show mixed/modest symptom improvements (e.g., Bazoton RCT did not show significant differences in peak urinary flow Qmax or post-void residual volume vs placebo). Unlike nettle leaf, nettle root is not a diuretic urinary-flushing herb.',
  p_desc_fr := 'La racine d''ortie (Urticae radix) est couverte par une monographie EMA HMPC dédiée uniquement aux symptômes urinaires de l''hypertrophie bénigne de la prostate (HBP) chez l''homme adulte après exclusion médicale d''un cancer de la prostate. Les essais cliniques montrent des effets symptomatiques modestes/mitigés (sans amélioration significative du Qmax ni du résidu post-mictionnel dans l''essai Bazoton). Contrairement à la feuille, la racine n''est pas utilisée comme diurétique.',
  p_dosage_en := 'EMA HMPC (Urticae radix, adult men >=18 yrs for BPH): 1.5 g comminuted dried root simmered as decoction 3–4 times daily (Commission E: 4–6 g crude root/day), OR standardized dry extract (e.g., 7–14:1 or 12–16:1) 300–600 mg/day.',
  p_dosage_fr := 'EMA HMPC (Urticae radix, hommes adultes >=18 ans pour HBP) : décoction de 1,5 g de racine séchée 3 à 4 fois/jour (Commission E : 4–6 g de racine brute/jour), ou 300 à 600 mg/jour d''extrait sec standardisé.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'INDICATED FOR ADULT MEN (>=18 YRS) ONLY: Not relevant for women, pregnancy, breastfeeding, or children/adolescents under 18.',
    'A physician must exclude prostate cancer or other serious urinary tract disorders before using nettle root for BPH symptoms; seek prompt medical care for fever, acute urinary retention, painful urination, or blood in urine.',
    'Mild GI upset and occasional allergic skin reactions may occur.'
  ],
  p_contraindications_fr := ARRAY[
    'RÉSERVÉ AUX HOMMES ADULTES (>=18 ANS) : non indiqué chez la femme, pendant la grossesse, l''allaitement ou avant 18 ans.',
    'Un médecin doit exclure un cancer de la prostate ou toute pathologie grave avant utilisation ; consulter rapidement en cas de fièvre, rétention aiguë ou hématurie.',
    'Troubles digestifs légers et réactions allergiques cutanées possibles.'
  ],
  p_faq_safety_en := 'Nettle root (Urticae radix) is strictly for adult men (>=18 yrs) with BPH symptoms AFTER a doctor rules out prostate cancer. It is not for pregnancy, breastfeeding, or children. Consult a doctor immediately for blood in urine, fever, or acute urinary retention.',
  p_faq_safety_fr := 'La racine d''ortie est réservée aux hommes adultes (>=18 ans) atteints d''HBP après exclusion médicale d''un cancer prostatique ; non indiquée pendant la grossesse, l''allaitement ou avant 18 ans.',
  p_faq_dosage_en := 'EMA HMPC / Commission E adult male BPH dosing: 4–6 g/day crude dried root (e.g., 1.5 g decoction 3–4×/day) OR 300–600 mg/day standardized dry extract (do not confuse crude root weight with extract mg).',
  p_faq_dosage_fr := 'EMA HMPC / Commission E (HBP homme adulte) : 4 à 6 g/jour de racine brute en décoction OU 300 à 600 mg/jour d''extrait sec standardisé.',
  p_review_note := 'Fixed nettle-root Bazoton Qmax claim, separated crude vs extract doses & removed leaf diuretic confusion'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'cinnamon',
  p_desc_en := 'Cinnamon supplements encompass distinct species with dramatically different coumarin hepatotoxicity profiles: Ceylon / true cinnamon (Cinnamomum verum / C. zeylanicum) contains trace coumarin, whereas Cassia cinnamon (Cinnamomum cassia / C. aromaticum, C. burmannii, C. loureiroi) contains high levels of coumarin (often 2–5 mg/g), which can exceed EFSA''s Tolerable Daily Intake (0.1 mg coumarin/kg body weight/day) and cause liver injury. Most glycemic clinical trials used Cassia cinnamon; NCCIH concludes evidence does not support cinnamon for any medical condition.',
  p_desc_fr := 'La cannelle regroupe des espèces très différentes quant à la coumarine hépatotoxique : la cannelle de Ceylan (Cinnamomum verum) n''en contient que des traces, alors que la cannelle de Chine / Cassia (C. cassia, C. burmannii) en est riche et peut dépasser la dose journalière tolérable de l''EFSA (0,1 mg/kg/jour). Le NCCIH souligne que les preuves ne confirment pas la cannelle pour traiter une pathologie.',
  p_dosage_en := 'Health Canada / WHO / EMA (Cinnamomum verum — Ceylon bark, adults >=18 yrs): 1–4 g/day dried bark (EMA digestive infusion 0.5–1 g up to 4×/day, max 4 g/day for <=2 weeks). For Cassia cinnamon, keep coumarin intake below EFSA TDI (0.1 mg/kg/day, ~6–7 mg coumarin/day for a 60–70 kg adult, roughly 1/2 to 1 tsp Cassia powder).',
  p_dosage_fr := 'Santé Canada / OMS / EMA (Cinnamomum verum, adultes >=18 ans) : 1 à 4 g/jour d''écorce séchée (EMA <=2 semaines). Pour la cannelle Cassia, ne pas dépasser la DJT EFSA de coumarine (0,1 mg/kg/jour, soit ~1/2 à 1 c. à café de poudre de Cassia).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'HEPATOTOXICITY (COUMARIN — CASSIA CINNAMON): High-dose Cassia cinnamon can exceed EFSA''s 0.1 mg/kg/day coumarin TDI and cause liver injury (LiverTox Likelihood D); avoid concentrated Cassia supplements in liver disease or alongside hepatotoxic drugs.',
    'PREGNANCY & LACTATION: Culinary food amounts are safe, but EMA and Health Canada advise against medicinal cinnamon bark supplements during pregnancy, breastfeeding, and in children under 18.',
    'BLEEDING, HYPOGLYCEMIA & ALLERGY: Use caution with anticoagulants/antiplatelets (coumarin/antiplatelet activity; bleeding cases reported) and insulin/sulfonylureas/metformin (monitor blood glucose). Avoid in cinnamon/Peru-balsam allergy or active gastric/duodenal ulcers; never inhale dry cinnamon powder.'
  ],
  p_contraindications_fr := ARRAY[
    'HÉPATOTOXICITÉ (COUMARINE — CASSIA) : la cannelle Cassia à forte dose peut dépasser la DJT EFSA (0,1 mg/kg/jour) et provoquer une atteinte hépatique ; éviter en cas de maladie du foie.',
    'GROSSESSE ET ALLAITEMENT : l''usage culinaire est sûr, mais l''EMA et Santé Canada déconseillent les compléments médicinaux pendant la grossesse, l''allaitement et avant 18 ans.',
    'SAIGNEMENT, HYPOGLYCÉMIE ET ALLERGIE : prudence avec anticoagulants/antiagrégants et antidiabétiques (insuline, sulfonylurées) ; éviter en cas d''allergie à la cannelle/baume du Pérou ou d''ulcère digestif.'
  ],
  p_faq_safety_en := 'Culinary cinnamon is generally safe, but medicinal cinnamon supplements—especially high-coumarin Cassia cinnamon—should be avoided in pregnancy, breastfeeding, liver disease, cinnamon/Peru-balsam allergy, and peptic ulcer. Monitor closely if taking anticoagulants/antiplatelets or diabetes medications (insulin/sulfonylureas), and never inhale dry powder.',
  p_faq_safety_fr := 'Hors cuisine, éviter les compléments de cannelle (surtout Cassia, riche en coumarine hépatotoxique) pendant la grossesse, l''allaitement, en cas de maladie hépatique, d''ulcère ou d''allergie au baume du Pérou ; surveiller sous anticoagulants ou antidiabétiques.',
  p_faq_dosage_en := 'Health Canada / WHO Ceylon cinnamon (C. verum) adult cap: 1–4 g/day (not 6 g/day). For Cassia cinnamon, EFSA limits coumarin to 0.1 mg/kg body weight/day (~6–7 mg/day for a 60–70 kg adult).',
  p_faq_dosage_fr := 'Santé Canada / OMS (C. verum adulte) : 1 à 4 g/jour maximum. Pour la cannelle Cassia, l''EFSA limite la coumarine à 0,1 mg/kg/jour.',
  p_review_note := 'Distinguished Cassia (EFSA coumarin TDI 0.1 mg/kg/d) vs Ceylon C. verum (<=4 g/d); added bleeding, diabetes & pregnancy warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'cordyceps',
  p_desc_en := 'Commercial cordyceps supplements are usually cultivated fruiting bodies or mycelium of Cordyceps militaris (covered by Health Canada''s Mushrooms monograph) or fermented Cs-4 mycelium—distinct from rare wild caterpillar fungus (Ophiocordyceps sinensis). Human clinical efficacy data remain preliminary and do not establish cordyceps as a cancer or disease treatment.',
  p_desc_fr := 'Les compléments commerciaux de cordyceps proviennent généralement de Cordyceps militaris cultivé (couvert par la monographie Champignons de Santé Canada) ou du mycélium fermenté Cs-4 — distincts du champignon sauvage Ophiocordyceps sinensis. Les preuves cliniques humaines restent préliminaires et ne démontrent pas d''efficacité anticancéreuse.',
  p_dosage_en := 'Health Canada Mushrooms Monograph / adult clinical trials (adults >=18 yrs): typically 1–3 g/day dried cultivated Cordyceps militaris fruiting body or standardized Cs-4 mycelium extract (distinguish species and extract ratio).',
  p_dosage_fr := 'Monographie Champignons Santé Canada / essais adultes (>=18 ans) : typiquement 1 à 3 g/jour de Cordyceps militaris cultivé ou d''extrait de mycélium Cs-4.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid during pregnancy, breastfeeding, and in children due to lack of established human safety data.',
    'MSKCC cautions: avoid in myelogenous cancers (preclinical proliferation of erythroid/myeloid progenitors), autoimmune diseases, or alongside immunosuppressant drugs.',
    'Use caution with antiplatelet/anticoagulant drugs (antiplatelet activity; stop before surgery) and antidiabetic medications (additive hypoglycemia risk).'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter pendant la grossesse, l''allaitement et chez l''enfant faute de données de sécurité.',
    'Précautions MSKCC : éviter en cas de cancers myéloïdes, de maladie auto-immune ou de traitement immunosuppresseur.',
    'Prudence avec antiagrégants/anticoagulants (arrêt avant chirurgie) et antidiabétiques.'
  ],
  p_faq_safety_en := 'Avoid cordyceps during pregnancy, breastfeeding, in children, and in autoimmune diseases, myelogenous cancers, or transplant/immunosuppressant therapy (MSKCC). Use caution with antiplatelet/anticoagulant and antidiabetic medications, and note that commercial Cordyceps militaris is distinct from wild Ophiocordyceps sinensis.',
  p_faq_safety_fr := 'Éviter le cordyceps pendant la grossesse, l''allaitement, chez l''enfant, en cas de maladie auto-immune, de cancer myéloïde ou de traitement immunosuppresseur ; prudence avec antiagrégants/anticoagulants et antidiabétiques.',
  p_faq_dosage_en := 'Adult (18+) clinical studies typically use 1–3 g/day of cultivated Cordyceps militaris or Cs-4 mycelium extract (distinct from wild Ophiocordyceps sinensis).',
  p_faq_dosage_fr := 'Les études adultes (18+) utilisent généralement 1 à 3 g/jour de Cordyceps militaris cultivé ou de mycélium Cs-4.',
  p_review_note := 'Disambiguated C. militaris vs Ophiocordyceps sinensis; added MSKCC myelogenous-cancer, autoimmune & diabetes cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'horse-chestnut',
  p_desc_en := 'Horse chestnut seed extract (Aesculus hippocastanum L., Hippocastani semen) is evaluated by the EMA HMPC and Cochrane ONLY as standardized, esculin-free oral extract (providing escin/aescin) for short-term relief of chronic venous insufficiency (CVI) symptoms (leg swelling, heaviness, cramps). RAW horse chestnut seeds, leaves, bark, and flowers contain toxic esculin and are POISONOUS if ingested. Claims for intravenous Chinese buckeye (Aesculus wilsonii) in cerebral edema or rutosides in post-thrombotic syndrome do NOT apply to oral horse chestnut.',
  p_desc_fr := 'L''extrait de graine de marronnier d''Inde (Aesculus hippocastanum) est évalué par l''EMA HMPC et Cochrane UNIQUEMENT sous forme d''extrait oral standardisé en aescine et DÉPOURVU d''esculine pour l''insuffisance veineuse chronique (jambes lourdes). Les graines crues, feuilles, fleurs et écorces contiennent de l''esculine toxique et sont TOXIQUES à l''ingestion.',
  p_dosage_en := 'EMA HMPC (standardized ESCULIN-FREE seed extract, adults >=18 yrs ONLY): typically 250–312.5 mg extract twice daily providing 100 mg escin/day (50 mg escin twice daily) with food; NEVER consume raw seeds, tea, or unstandardized extracts.',
  p_dosage_fr := 'EMA HMPC (extrait standardisé SANS ESCULINE, adultes >=18 ans UNIQUEMENT) : 50 mg d''aescine 2 fois/jour (100 mg/jour) aux repas ; NE JAMAIS consommer de graines crues ni d''extraits non standardisés.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'RAW PLANT POISONING HAZARD: Unprocessed horse chestnut seeds, bark, flowers, and leaves contain toxic esculin (severe GI toxicity, kidney injury, paralysis, death—especially dangerous to children); use ONLY commercial esculin-free standardized extracts.',
    'EMA HMPC: Not recommended during pregnancy, breastfeeding, or in children/adolescents under 18 years.',
    'Avoid in severe liver or kidney disease, active GI ulceration, or latex allergy (cross-reactivity); use caution with anticoagulants/antiplatelets and antidiabetic drugs. Seek urgent medical care for sudden one-sided leg swelling, warmth, redness, or skin ulceration (possible DVT).'
  ],
  p_contraindications_fr := ARRAY[
    'DANGER DE TOXICITÉ À L''ÉTAT BRUT : les graines crues, feuilles, fleurs et écorces contiennent de l''esculine toxique ; n''utiliser QUE des extraits commerciaux standardisés sans esculine.',
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et chez les moins de 18 ans.',
    'Éviter en cas d''insuffisance hépatique/rénale, d''ulcère digestif ou d''allergie au latex ; prudence avec anticoagulants et antidiabétiques. Consulter en urgence en cas de gonflement brutal d''une seule jambe (suspicion de thrombose).'
  ],
  p_faq_safety_en := 'NEVER eat raw horse chestnut seeds, leaves, bark, or flowers—they contain poisonous esculin. Even standardized esculin-free escin extracts are not recommended by EMA in pregnancy, breastfeeding, or under 18 years, and require caution in liver/kidney disease, GI ulcers, latex allergy, or with anticoagulants/antidiabetics.',
  p_faq_safety_fr := 'NE JAMAIS ingérer de graines crues de marronnier d''Inde (esculine toxique). Même les extraits standardisés sans esculine sont déconseillés pendant la grossesse, l''allaitement et avant 18 ans ; prudence en cas d''atteinte hépatique/rénale, d''ulcère ou sous anticoagulants.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs) standardized esculin-free extract dose for CVI: 50 mg escin twice daily (100 mg escin/day total); never use raw seeds or pediatric doses.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans, extrait standardisé sans esculine) : 50 mg d''aescine 2 fois/jour (100 mg/jour) ; jamais de graines crues ni d''usage pédiatrique.',
  p_review_note := 'Separated toxic raw esculin seeds from EMA esculin-free escin extract; removed IV A. wilsonii & rutoside claims'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'cowslip',
  p_desc_en := 'Cowslip (Primula veris L. / Primula elatior (L.) Hill, Primulaceae) is covered by single-herb EMA HMPC monographs for Primulae flos (flower) and Primulae radix (root) as traditional expectorants for productive cough—distinct from the common primrose (Primula vulgaris) and from fixed Thyme + Primula combination products.',
  p_desc_fr := 'La primevère officinale / coucou (Primula veris L. / P. elatior) est couverte par des monographies EMA HMPC monopréparation (fleur Primulae flos et racine Primulae radix) comme expectorant traditionnel de la toux grasse — distincte de la primevère vulgaire (P. vulgaris) et des associations Thym + Primevère.',
  p_dosage_en := 'EMA HMPC (single-herb Primulae flos, adults & adolescents >=12 yrs): 1 g dried flower in 150 mL boiling water up to 3 times daily (max 3 g/day); Primulae radix decoction: 0.2–0.5 g root up to 3 times daily. Consult a doctor if symptoms persist >1 week or fever/dyspnea occur.',
  p_dosage_fr := 'EMA HMPC (Primulae flos monopréparation, >=12 ans) : 1 g de fleurs séchées dans 150 mL d''eau bouillante jusqu''à 3 fois/jour (max 3 g/jour) ; racine : 0,2 à 0,5 g jusqu''à 3 fois/jour. Consulter au-delà d''une semaine ou en cas de fièvre/dyspnée.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Contraindicated in Primula/primine hypersensitivity (contact allergen); not recommended during pregnancy, breastfeeding, or in children under 12 years (flower) / under 4 years (root).',
    'Use caution in gastritis or active gastric ulcer (saponins can irritate gastric mucosa and cause nausea/vomiting in excess).',
    'Seek medical evaluation if cough is accompanied by dyspnea, fever, or purulent sputum.'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : contre-indiqué en cas d''allergie aux primevères (primine) ; déconseillé pendant la grossesse, l''allaitement et chez les enfants de moins de 12 ans (fleur).',
    'Prudence en cas de gastrite ou d''ulcère gastrique (saponines irritantes à forte dose).',
    'Consulter en cas de fièvre, essoufflement ou expectorations purulentes.'
  ],
  p_faq_safety_en := 'Cowslip (Primula veris) is contraindicated in Primula hypersensitivity and not recommended by EMA during pregnancy, breastfeeding, or in children under 12 (flower). Use caution in gastritis or gastric ulcers due to irritating saponins.',
  p_faq_safety_fr := 'La primevère officinale est contre-indiquée en cas d''allergie aux Primula et déconseillée pendant la grossesse, l''allaitement et avant 12 ans ; prudence en cas de gastrite ou d''ulcère.',
  p_faq_dosage_en := 'EMA HMPC single-herb Primulae flos tea (>=12 yrs): 1 g dried flowers per cup up to 3 times daily (max 3 g/day). Primula root dose is lower (0.2–0.5 g up to 3×/day).',
  p_faq_dosage_fr := 'EMA HMPC (fleur seule, >=12 ans) : 1 g de fleurs séchées par tasse jusqu''à 3 fois/jour (max 3 g/jour) ; racine : 0,2 à 0,5 g jusqu''à 3 fois/jour.',
  p_review_note := 'Fixed EMA Primulae flos tea dose (1 g 3x/d vs 0.2-0.5 g root), separated from P. vulgaris & Thyme combo'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'centaurium-minus-herb',
  p_desc_en := 'Common centaury (Centaurium erythraea Rafn, syn. Centaurium minus Moench, Gentianaceae) is covered by the EMA HMPC monograph (Centaurii herba) as a traditional bitter herbal medicine for mild dyspepsia/gastrointestinal disorders and temporary loss of appetite in adults >=18 years.',
  p_desc_fr := 'La petite centaurée (Centaurium erythraea, syn. C. minus, Gentianacées) est couverte par la monographie EMA HMPC (Centaurii herba) pour les troubles dyspeptiques légers et la perte d''appétit temporaire chez l''adulte (>=18 ans).',
  p_dosage_en := 'EMA HMPC (Centaurii herba, adults >=18 yrs ONLY): 1–4 g comminuted dried aerial herb as herbal infusion up to 3 times daily (or powdered herb 0.25–2 g up to 3×/day; liquid extract 1:1 in 25% ethanol, 2–4 mL up to 3×/day) taken before meals; consult a doctor if symptoms persist >2 weeks.',
  p_dosage_fr := 'EMA HMPC (Centaurii herba, adultes >=18 ans UNIQUEMENT) : 1 à 4 g de plante séchée en infusion jusqu''à 3 fois/jour avant les repas (ou extrait liquide 1:1 : 2 à 4 mL jusqu''à 3 fois/jour) ; consulter si persistance >2 semaines.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC CONTRAINDICATION: Active gastric or duodenal (peptic) ulcer (bitter secoiridoids stimulate gastric acid secretion).',
    'Not recommended during pregnancy, breastfeeding, or in children and adolescents under 18 years (insufficient safety data).',
    'Contraindicated in Centaurium/Gentianaceae hypersensitivity.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDICATION EMA HMPC : ulcère gastrique ou duodénal actif (les principes amers stimulent la sécrétion acide).',
    'Déconseillé pendant la grossesse, l''allaitement et chez les moins de 18 ans.',
    'Contre-indiqué en cas d''hypersensibilité.'
  ],
  p_faq_safety_en := 'Common centaury (Centaurium erythraea) is contraindicated by EMA in active gastric or duodenal ulcers and hypersensitivity, and is not recommended in pregnancy, breastfeeding, or under 18 years.',
  p_faq_safety_fr := 'La petite centaurée est contre-indiquée par l''EMA en cas d''ulcère gastrique ou duodénal et déconseillée pendant la grossesse, l''allaitement et avant 18 ans.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs) dose: 1–4 g dried centaury herb as infusion up to 3 times daily (or 2–4 mL 1:1 liquid extract up to 3×/day) before meals for <=2 weeks.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : 1 à 4 g de plante séchée en infusion jusqu''à 3 fois/jour avant les repas (<=2 semaines).',
  p_review_note := 'Fixed EMA Centaurii herba monograph dosing units & enforced active ulcer / pregnancy / <18 bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'eucalyptus',
  p_desc_en := 'Eucalyptus preparations (Eucalyptus globulus / E. polybractea / E. smithii, Myrtaceae) are covered by two distinct EMA HMPC monographs: dried eucalyptus leaf (Eucalypti folium) for herbal tea/steam inhalation and concentrated eucalyptus essential oil (Eucalypti aetheroleum, rich in 1,8-cineole)—both distinct from purified prescription/OTC 1,8-cineole enteric capsules. Eucalyptus oil is toxic if swallowed undiluted and can trigger laryngospasm, apnea, or seizures in young children.',
  p_desc_fr := 'L''eucalyptus fait l''objet de deux monographies EMA HMPC distinctes : la feuille séchée (Eucalypti folium) et l''huile essentielle concentrée (Eucalypti aetheroleum, riche en 1,8-cinéole) — toutes deux distinctes des gélules purifiées de 1,8-cinéole. L''huile essentielle pure est toxique à l''ingestion et peut provoquer laryngospasme, apnée ou convulsions chez le jeune enfant.',
  p_dosage_en := 'EMA HMPC (adults & adolescents >=12 yrs): (1) Eucalyptus LEAF tea: 1.5–3 g dried leaf in 150 mL boiling water up to 4 times daily (max 12 g/day); (2) Eucalyptus OIL steam inhalation: 3–8 drops in ~250 mL hot water up to 3 times daily, or diluted cutaneous rub (<=10% in carrier oil). NEVER swallow undiluted essential oil (oral ingestion of 3.5–5 mL can be fatal).',
  p_dosage_fr := 'EMA HMPC (>=12 ans) : (1) Infusion de FEUILLE : 1,5 à 3 g dans 150 mL d''eau bouillante jusqu''à 4 fois/jour ; (2) Inhalation d''HUILE ESSENTIELLE : 3 à 8 gouttes dans ~250 mL d''eau chaude jusqu''à 3 fois/jour, ou friction diluée (<=10 %). NE JAMAIS avaler d''huile essentielle pure (3,5 à 5 mL peuvent être mortels).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN YOUNG CHILDREN & SEIZURE HISTORY (EMA HMPC): Strictly contraindicated in children under 24–30 months (risk of fatal laryngospasm/apnea) and in children with a history of seizures (febrile or non-febrile); never apply near the face or nostrils of young children.',
    'NEVER INGEST UNDILUTED ESSENTIAL OIL: Oral ingestion of even 3.5–5 mL can cause rapid CNS depression, seizures, coma, and death.',
    'Contraindicated in bronchial asthma/whooping cough (inhalation/cutaneous risk of bronchospasm), active GI/biliary inflammation or severe liver disease (oral forms), and not recommended during pregnancy or breastfeeding.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ CHEZ LE JEUNE ENFANT ET EN CAS DE CONVULSIONS (EMA HMPC) : strictement contre-indiqué avant 24–30 mois (risque de laryngospasme/apnée) et en cas d''antécédent de convulsions fébriles ou non fébriles.',
    'NE JAMAIS INGÉRER L''HUILE ESSENTIELLE PURE (3,5 à 5 mL peuvent être mortels : coma, convulsions).',
    'Contre-indiqué en cas d''asthme/coqueluche (bronchospasme), d''atteinte hépatique/biliaire sévère (voie orale), et déconseillé pendant la grossesse et l''allaitement.'
  ],
  p_faq_safety_en := 'Eucalyptus oil is strictly contraindicated in infants/toddlers under 24–30 months (laryngospasm/apnea risk) and in anyone with a history of seizures, asthma/bronchospasm, or severe liver/biliary disease. Never swallow undiluted eucalyptus oil (as little as 3.5–5 mL can be fatal) and avoid medicinal use during pregnancy and breastfeeding.',
  p_faq_safety_fr := 'L''huile essentielle d''eucalyptus est strictement contre-indiquée avant 24–30 mois (laryngospasme/apnée), en cas d''antécédent de convulsions, d''asthme ou de maladie hépatique/biliaire. Ne jamais avaler d''huile pure (potentiellement mortelle) et éviter pendant la grossesse et l''allaitement.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs): Leaf tea 1.5–3 g dried leaf up to 4×/day; Oil steam inhalation 3–8 drops in hot water up to 3×/day (or <=10% topical dilution). Never swallow undiluted oil.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : infusion de feuilles 1,5 à 3 g jusqu''à 4×/jour ; inhalation 3 à 8 gouttes d''huile essentielle jusqu''à 3×/jour. Ne jamais avaler d''huile pure.',
  p_review_note := 'Separated leaf vs oil vs 1,8-cineole; added EMA <24-30m laryngospasm, seizure history & fatal ingestion warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'hawthorn',
  p_desc_en := 'Medicinal hawthorn (Crataegus monogyna / C. laevigata, Rosaceae) clinical trials—including the well-known WS 1442 standardized extract (~18.75% oligomeric procyanidins)—use hawthorn LEAVES WITH FLOWERS (Crataegi folium cum flore), NOT berries alone. NCCIH notes clinical evidence for heart failure is conflicting; hawthorn must NEVER replace prescribed heart-failure therapy. Separate warning: online weight-loss "tejocote root" (Mexican hawthorn, Crataegus mexicana) supplements have repeatedly been found by the FDA/CDC to be adulterated with lethal yellow oleander (Cascabela thevetia).',
  p_desc_fr := 'Les essais cliniques sur l''aubépine médicinale (dont l''extrait standardisé WS 1442 à ~18,75 % d''OPC) utilisent les FEUILLES ET FLEURS (Crataegi folium cum flore) et non les baies seules. Le NCCIH note des preuves contradictoires dans l''insuffisance cardiaque : l''aubépine ne doit JAMAIS remplacer un traitement cardiologique prescrit. Alerte FDA/CDC : des produits amaigrissants vendus comme « racine de tejocote » (aubépine mexicaine) étaient substitués par du laurier jaune mortel.',
  p_dosage_en := 'EMA HMPC / Clinical Trials (standardized LEAF-AND-FLOWER extract, e.g., WS 1442, adults >=18 yrs): 160–900 mg/day divided in 2–3 doses for short-term use (<=16 weeks in clinical trials; medical supervision mandatory for any cardiac symptom).',
  p_dosage_fr := 'EMA HMPC / Essais cliniques (extrait standardisé de FEUILLES ET FLEURS, ex. WS 1442, adultes >=18 ans) : 160 à 900 mg/jour en 2–3 prises (<=16 semaines ; suivi médical indispensable pour tout symptôme cardiaque).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'DO NOT REPLACE CONVENTIONAL HEART-FAILURE OR CARDIAC THERAPY: Heart failure, chest pain, dyspnea, or leg edema require prompt cardiology care—never self-treat or stop prescribed cardiac medications.',
    'FDA / CDC ADULTERATION WARNING: Avoid online weight-loss products sold as "tejocote root" (Mexican hawthorn, Crataegus mexicana), which have repeatedly tested positive for lethal yellow oleander cardiac glycosides.',
    'EMA HMPC: Not recommended during pregnancy, breastfeeding, or under 18 years; consult a physician before combining with digoxin, beta-blockers, calcium-channel blockers, nitrates, PDE-5 inhibitors, or antiplatelets/anticoagulants.'
  ],
  p_contraindications_fr := ARRAY[
    'NE JAMAIS REMPLACER UN TRAITEMENT CARDIOLOGIQUE PRESCRIT : toute insuffisance cardiaque, douleur thoracique, dyspnée ou œdème des jambes impose un suivi médical.',
    'ALERTE FDA/CDC : éviter les produits amaigrissants « racine de tejocote » (aubépine mexicaine), fréquemment adultérés avec du laurier jaune (cardiotoxique mortel).',
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et avant 18 ans ; prudence avec digoxine, bêta-bloquants, inhibiteurs calciques, dérivés nitrés et anticoagulants.'
  ],
  p_faq_safety_en := 'NEVER use hawthorn to replace prescribed heart-failure or blood-pressure medications, and never buy online "tejocote root" weight-loss products (FDA/CDC yellow oleander lethal adulteration alerts). Not recommended in pregnancy, breastfeeding, or under 18 years; check with a cardiologist before combining with digoxin, nitrates, beta-blockers, or calcium-channel blockers.',
  p_faq_safety_fr := 'Ne jamais remplacer un traitement cardiaque par l''aubépine et éviter les produits amaigrissants « racine de tejocote » (alertes FDA/CDC d''adultération mortelle au laurier jaune). Déconseillé pendant la grossesse, l''allaitement et avant 18 ans ; avis cardiologique requis avec digoxine, dérivés nitrés ou antihypertenseurs.',
  p_faq_dosage_en := 'Clinical trials of standardized hawthorn LEAF-AND-FLOWER extract (such as WS 1442, NOT berry) use 160–900 mg/day in adults 18+ for up to 16 weeks under medical supervision.',
  p_faq_dosage_fr := 'Les essais cliniques utilisent un extrait standardisé de FEUILLES ET FLEURS (ex. WS 1442, non les baies) à 160–900 mg/jour chez l''adulte (>=18 ans, <=16 semaines) sous suivi médical.',
  p_review_note := 'Fixed WS 1442 leaf-and-flower vs berry standardization; added heart-failure & FDA/CDC tejocote yellow-oleander warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'barosma-betulina',
  p_desc_en := 'Round-leaf buchu (Agathosma betulina (P.J.Bergius) Pillans, syn. Barosma betulina, Rutaceae) is a South African shrub whose volatile oil contains hepatotoxic and nephrotoxic monoterpene ketones—especially pulegone and diosphenol (buchu camphor). Modern clinical trials are absent, and buchu oil or high-dose leaf extracts are unsafe in pregnancy, kidney infection/disease, and liver disease.',
  p_desc_fr := 'Le buchu à feuilles rondes (Agathosma betulina, syn. Barosma betulina, Rutacées) renferme une huile essentielle riche en pulégone et diosphénol (camphre de buchu), composés hépatotoxiques et néphrotoxiques. Aucun essai clinique moderne ne valide son usage ; il est contre-indiqué pendant la grossesse et en cas d''atteinte rénale ou hépatique.',
  p_dosage_en := 'No authoritative EMA or Health Canada safe therapeutic dose is established for Agathosma/Barosma betulina (do NOT ingest buchu essential oil; never self-treat UTIs or kidney infections).',
  p_dosage_fr := 'Aucune posologie thérapeutique sûre EMA/Santé Canada n''est établie pour le buchu ; ne jamais ingérer d''huile essentielle ni automédiquer une infection urinaire.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'UNSAFE IN PREGNANCY AND BREASTFEEDING: Contains hepatotoxic/abortifacient pulegone; strictly avoid during pregnancy, breastfeeding, and in children.',
    'CONTRAINDICATED IN KIDNEY OR LIVER DISEASE: Diosphenol and pulegone irritate renal parenchyma and can worsen nephritis, UTIs, or liver injury—never substitute for prescribed antibiotics.',
    'Avoid with anticoagulants/antiplatelets, lithium, or hepatotoxic drugs; stop >=2 weeks before surgery.'
  ],
  p_contraindications_fr := ARRAY[
    'DANGEREUX PENDANT LA GROSSESSE ET L''ALLAITEMENT (présence de pulégone hépatotoxique et abortive) ; éviter chez l''enfant.',
    'CONTRE-INDIQUÉ EN CAS D''ATTEINTE RÉNALE OU HÉPATIQUE (irritation rénale par le diosphénol et la pulégone) ; ne jamais remplacer les antibiotiques.',
    'Éviter avec anticoagulants, lithium ou médicaments hépatotoxiques.'
  ],
  p_faq_safety_en := 'Avoid buchu (Barosma/Agathosma betulina) during pregnancy, breastfeeding, in children, and in any kidney, urinary tract, or liver disorder due to pulegone and diosphenol toxicity. Never ingest buchu oil or replace antibiotics for a UTI.',
  p_faq_safety_fr := 'Éviter le buchu pendant la grossesse, l''allaitement, chez l''enfant et en cas de trouble rénal, urinaire ou hépatique (toxicité de la pulégone et du diosphénol).',
  p_faq_dosage_en := 'No established safe therapeutic dose exists for buchu; do not ingest buchu essential oil.',
  p_faq_dosage_fr := 'Aucune dose thérapeutique sûre n''est établie pour le buchu ; ne pas ingérer l''huile essentielle.',
  p_review_note := 'Added pulegone/diosphenol renal/hepatic/pregnancy bans on barosma-betulina'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'carduus-benedictus',
  p_desc_en := 'Blessed thistle (Centaurea benedicta (L.) L., syn. Cnicus benedictus / Carduus benedictus, Asteraceae) is a bitter Asteraceae herb—botanically distinct from milk thistle (Silybum marianum, syn. Carduus marianus). Do NOT treat this synonym page as contradiction-free: blessed thistle carries Asteraceae allergy, active peptic ulcer, and pregnancy/breastfeeding contraindications (matching the canonical asteraceae-blessed-thistle entry).',
  p_desc_fr := 'Le chardon béni (Centaurea benedicta, syn. Cnicus benedictus / Carduus benedictus, Astéracées) est distinct du chardon-Marie (Silybum marianum / Carduus marianus). Il comporte des contre-indications nettes : allergie aux Astéracées, ulcère digestif actif, grossesse et allaitement.',
  p_dosage_en := 'Health Canada / Commission E traditional adult (>=18 yrs) bitter tonic dose: 1.5–2 g dried aerial herb as infusion up to 3 times daily (max 4–6 g/day); NOT for pregnancy, breastfeeding, or children (ignore unlabelled homeopathic drop counts).',
  p_dosage_fr := 'Référence traditionnelle adulte (>=18 ans) : 1,5 à 2 g de parties aériennes séchées en infusion jusqu''à 3 fois/jour (max 4–6 g/jour) ; contre-indiqué pendant la grossesse, l''allaitement et chez l''enfant.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PREGNANCY AND BREASTFEEDING (traditional emmenagogue/uterine-stimulant cautions and lack of safety data; LactMed notes no clinical proof as a galactagogue).',
    'Contraindicated in Asteraceae (ragweed, chrysanthemum, marigold, daisy) allergy and in active gastric/duodenal ulcers or inflammatory bowel disease (bitter cnicin irritates GI mucosa and causes vomiting at high doses >5 g/cup).',
    'Not for children or adolescents under 18; distinct from milk thistle (Silybum marianum / Carduus marianus).'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE ET L''ALLAITEMENT (aucune preuve clinique comme galactogogue selon LactMed).',
    'Contre-indiqué en cas d''allergie aux Astéracées et d''ulcère gastroduodénal actif (la cnicine est irritante et émétisante à forte dose).',
    'Déconseillé avant 18 ans ; ne pas confondre avec le chardon-Marie (Silybum marianum).'
  ],
  p_faq_safety_en := 'Blessed thistle (Carduus benedictus / Cnicus benedictus) is contraindicated in pregnancy, breastfeeding, Asteraceae/ragweed allergy, active peptic ulcers, and children under 18. High doses (>5 g per cup) can trigger nausea and vomiting.',
  p_faq_safety_fr := 'Le chardon béni est contre-indiqué pendant la grossesse, l''allaitement, en cas d''allergie aux Astéracées, d''ulcère digestif et avant 18 ans.',
  p_faq_dosage_en := 'Traditional adult (18+) infusion: 1.5–2 g dried aerial herb up to 3 times daily (max 4–6 g/day; doses >5 g per cup may induce vomiting).',
  p_faq_dosage_fr := 'Infusion adulte (18+) traditionnelle : 1,5 à 2 g de plante séchée jusqu''à 3 fois/jour (max 4–6 g/jour).',
  p_review_note := 'Replaced false ''No specific contraindication'' on carduus-benedictus & aligned with asteraceae-blessed-thistle'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'linden-blossom',
  p_desc_en := 'Linden flower / lime blossom (Tilia cordata Mill., Tilia platyphyllos Scop., and their hybrid Tilia × europaea L., Malvaceae) is covered by the EMA HMPC monograph (Tiliae flos) as a traditional herbal medicine for symptoms of the common cold and mild mental stress. Safety in pregnancy, breastfeeding, and young children has not been established by EMA (matching tilia-cordata-herb).',
  p_desc_fr := 'La fleur de tilleul (Tilia cordata, T. platyphyllos, T. × europaea) est couverte par la monographie EMA HMPC (Tiliae flos) pour les symptômes du rhume et le stress léger. L''EMA ne recommande pas l''usage médicinal pendant la grossesse, l''allaitement ni chez le jeune enfant.',
  p_dosage_en := 'EMA HMPC (Tiliae flos, adults & adolescents >=12 yrs): 1.5 g dried linden flower as herbal infusion 2–4 times daily (max 6 g/day); consult a doctor if cold symptoms persist >1 week or stress >2 weeks.',
  p_dosage_fr := 'EMA HMPC (Tiliae flos, adultes et >=12 ans) : 1,5 g de fleurs séchées en infusion 2 à 4 fois/jour (max 6 g/jour) ; consulter si les symptômes persistent.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Medicinal linden flower preparations are NOT recommended during pregnancy or breastfeeding due to insufficient safety data.',
    'Not recommended in children under 4 years (cold) or under 12 years (mild mental stress); ignore unlabelled homeopathic age-1 granule counts.',
    'Contraindicated in Tilia hypersensitivity; consult a clinician if taking lithium or diuretics or if pre-existing cardiac disease is present.'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : déconseillé en usage médicinal pendant la grossesse et l''allaitement faute de données de sécurité.',
    'Déconseillé avant 4 ans (rhume) ou avant 12 ans (stress léger).',
    'Contre-indiqué en cas d''allergie au tilleul ; prudence sous lithium ou diurétiques.'
  ],
  p_faq_safety_en := 'EMA HMPC does not recommend medicinal linden blossom preparations during pregnancy, breastfeeding, or in children under 4 years (cold) / under 12 years (stress). Avoid in Tilia allergy and consult a clinician if taking lithium or diuretics.',
  p_faq_safety_fr := 'L''EMA déconseille les préparations médicinales de tilleul pendant la grossesse, l''allaitement et chez les enfants de moins de 4 ans (rhume) / 12 ans (stress).',
  p_faq_dosage_en := 'EMA HMPC adult/adolescent (>=12 yrs) dose: 1.5 g dried linden flowers steeped in 150 mL boiling water 2–4 times daily (max 6 g/day).',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : 1,5 g de fleurs séchées en infusion 2 à 4 fois/jour (max 6 g/jour).',
  p_review_note := 'Replaced false ''No significant contraindications'' on linden-blossom & aligned with EMA Tiliae flos monograph'
);


-- =====================================================================
-- SECTION 3: Pregnancy, Lactation, Pediatric & Over-Monograph Safety Fixes
-- =====================================================================

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'black-cohosh',
  p_dosage_en := 'EMA HMPC / NCCIH (Actaea racemosa standardized rhizome extract, adults >=18 yrs): 40 mg dried root/rhizome equivalent daily (typically 20 mg extract twice daily) for up to 6 months; consult a physician beyond 6 months.',
  p_dosage_fr := 'EMA HMPC / NCCIH (extrait standardisé d''Actaea racemosa, adultes >=18 ans) : équivalent de 40 mg de rhizome séché/jour (généralement 20 mg 2 fois/jour) jusqu''à 6 mois ; avis médical au-delà.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'HEPATOTOXICITY WARNING (LiverTox Likelihood A/B, EMA, NCCIH): Rare but serious cases of acute liver injury, autoimmune hepatitis, and liver failure requiring transplantation have been reported—STOP immediately and seek medical care if jaundice, dark urine, right-upper abdominal pain, severe fatigue, or nausea develop; avoid in liver disease.',
    'CONTRAINDICATED IN PREGNANCY AND BREASTFEEDING (historical uterine-stimulant/abortifacient risk); do NOT confuse black cohosh (Actaea racemosa) with toxic blue cohosh (Caulophyllum thalictroides).',
    'Consult an oncologist before use in hormone-sensitive cancers (breast, uterine, ovarian); MSKCC warns of potential interactions with chemotherapy (doxorubicin, docetaxel), statins (simvastatin/atorvastatin), and CYP3A4 substrates.'
  ],
  p_contraindications_fr := ARRAY[
    'ALERTE HÉPATOTOXICITÉ (LiverTox A/B, EMA, NCCIH) : cas rares mais graves d''hépatite aiguë et d''insuffisance hépatique rapportés — ARRÊTER immédiatement et consulter en cas d''ictère, urines foncées, douleur abdominale ou fatigue intense ; éviter en cas de maladie du foie.',
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE ET L''ALLAITEMENT ; ne pas confondre l''actée à grappes noires (Actaea racemosa) avec l''actée bleue (Caulophyllum thalictroides), beaucoup plus toxique.',
    'Avis oncologique indispensable en cas de cancer hormonodépendant ; prudence avec chimiothérapies (doxorubicine, docétaxel), statines et substrats CYP3A4 (MSKCC).'
  ],
  p_faq_safety_en := 'Avoid black cohosh (Actaea racemosa) in liver disease, pregnancy, breastfeeding, and children. Stop immediately if signs of liver injury (jaundice, dark urine, abdominal pain) occur. Consult an oncologist in hormone-sensitive cancers or during chemotherapy (doxorubicin, docetaxel), and never confuse black cohosh with toxic blue cohosh (Caulophyllum thalictroides).',
  p_faq_safety_fr := 'Éviter l''actée à grappes noires en cas de maladie hépatique, grossesse, allaitement et chez l''enfant. Arrêter immédiatement en cas d''ictère ou d''urines foncées. Avis médical en cas de cancer hormonodépendant ou de chimiothérapie ; ne pas confondre avec l''actée bleue (Caulophyllum).',
  p_faq_dosage_en := 'EMA HMPC adult dose: standardized extract equivalent to 40 mg dried rhizome/day (typically 20 mg twice daily) for up to 6 months without new medical evaluation.',
  p_faq_dosage_fr := 'EMA HMPC adulte : extrait standardisé équivalent à 40 mg de rhizome séché/jour (20 mg 2 fois/jour) jusqu''à 6 mois.',
  p_review_note := 'Added LiverTox hepatotoxicity signs, blue-cohosh disambiguation, pregnancy ban & MSKCC chemo/CYP3A4 warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'dong-quai',
  p_dosage_en := 'Health Canada Traditional Monograph (Angelica sinensis root, adults >=18 yrs): 4.5–15 g/day dried root equivalent (typically 1.5–5 g three times daily); not for children, pregnancy, or breastfeeding.',
  p_dosage_fr := 'Monographie Santé Canada (racine d''Angelica sinensis, adultes >=18 ans) : 4,5 à 15 g/jour d''équivalent racine séchée (1,5 à 5 g 3 fois/jour) ; réservé à l''adulte hors grossesse et allaitement.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PREGNANCY AND BREASTFEEDING (uterine-stimulating/abortifacient activity and lack of safety data).',
    'SEVERE BLEEDING & WARFARIN INTERACTION: Contains coumarin derivatives that can significantly elevate INR and bleeding risk with warfarin, DOACs, aspirin, clopidogrel, or NSAIDs; contraindicated in hemorrhagic disorders, heavy menstrual bleeding, or diarrhea, and stop >=2 weeks before surgery.',
    'PHOTOTOXICITY & HORMONAL CAUTIONS: Furanocoumarins increase UV sunburn sensitivity; avoid in hormone-sensitive cancers (breast, uterine, ovarian) or with HRT/estrogen therapy without oncology guidance; avoid in Apiaceae allergy.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE ET L''ALLAITEMENT (risque de stimulation utérine).',
    'RISQUE HÉMORRAGIQUE / WARFARINE : les coumarines peuvent élever fortement l''INR et le risque de saignement avec warfarine, AOD, aspirine, clopidogrel et AINS ; contre-indiqué en cas de règles abondantes, troubles hémorragiques ou diarrhée, et arrêt >=2 semaines avant chirurgie.',
    'PHOTOTOXICITÉ ET HORMONES : furanocoumarines photosensibilisantes ; éviter en cas de cancer hormonodépendant, d''hormonothérapie ou d''allergie aux Apiacées.'
  ],
  p_faq_safety_en := 'Dong quai (Angelica sinensis) is contraindicated in pregnancy, breastfeeding, heavy menstrual bleeding, bleeding disorders, diarrhea, and Apiaceae allergy. It can markedly raise warfarin INR/bleeding risk, causes furanocoumarin UV phototoxicity, and should be avoided in hormone-sensitive cancers or before surgery.',
  p_faq_safety_fr := 'Le dong quai est contre-indiqué pendant la grossesse, l''allaitement, en cas de règles abondantes, de troubles hémorragiques, de diarrhée ou d''allergie aux Apiacées. Risque d''élévation de l''INR sous warfarine, phototoxicité aux UV et prudence en cas de cancer hormonodépendant.',
  p_faq_dosage_en := 'Health Canada adult (18+) monograph range: 4.5–15 g/day dried root equivalent (do not use under 18 or during pregnancy/breastfeeding).',
  p_faq_dosage_fr := 'Monographie Santé Canada (adultes 18+) : 4,5 à 15 g/jour d''équivalent racine séchée.',
  p_review_note := 'Aligned dong-quai dose to Health Canada 4.5-15 g/d & added warfarin, phototoxicity, hormone & bleeding bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'feverfew',
  p_dosage_en := 'EMA HMPC / Health Canada (Tanacetum parthenium aerial parts, adults >=18 yrs): 100–600 mg/day dried powdered herb (EMA well-established migraine prophylaxis: 100 mg/day dried leaf powder); taper gradually rather than stopping abruptly after prolonged use.',
  p_dosage_fr := 'EMA HMPC / Santé Canada (Tanacetum parthenium, adultes >=18 ans) : 100 à 600 mg/jour de poudre de plante séchée (EMA : 100 mg/jour pour la prévention de la migraine) ; arrêt progressif recommandé après usage prolongé.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PREGNANCY AND BREASTFEEDING (EMA HMPC / NCCIH: may stimulate uterine contractions and increase miscarriage risk).',
    'Contraindicated in Asteraceae (ragweed, chrysanthemum, marigold, daisy) hypersensitivity and not recommended under 18 years.',
    'BLEEDING, SURGERY & CYP3A4 CAUTIONS: Avoid with anticoagulants/antiplatelets and stop >=2 weeks before surgery; MSKCC notes CYP3A4 substrate interactions. Sudden discontinuation after long-term use can trigger post-feverfew rebound headaches, stiffness, and insomnia; chewing fresh leaves causes mouth ulcers.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE ET L''ALLAITEMENT (risque de contractions utérines).',
    'Contre-indiqué en cas d''allergie aux Astéracées et déconseillé avant 18 ans.',
    'PRUDENCE SAIGNEMENT / CHIRURGIE / CYP3A4 : éviter avec anticoagulants/antiagrégants, arrêter >=2 semaines avant chirurgie et prudence avec les substrats CYP3A4. L''arrêt brutal peut provoquer un syndrome de sevrage (céphalées rebond).'
  ],
  p_faq_safety_en := 'Feverfew (Tanacetum parthenium) is contraindicated in pregnancy (uterine contraction risk), breastfeeding, Asteraceae/ragweed allergy, and under 18 years. Stop >=2 weeks before surgery, avoid with anticoagulants/antiplatelets or CYP3A4 substrates (MSKCC), and taper gradually after prolonged use to prevent rebound headaches.',
  p_faq_safety_fr := 'La grande camomille est contre-indiquée pendant la grossesse, l''allaitement, en cas d''allergie aux Astéracées et avant 18 ans. Arrêter >=2 semaines avant chirurgie, éviter avec anticoagulants/substrats CYP3A4 et diminuer progressivement pour éviter les céphalées de rebond.',
  p_faq_dosage_en := 'EMA HMPC / Health Canada adult (>=18 yrs) dose: 100–600 mg/day dried feverfew leaf/herb (EMA standard 100 mg/day); taper gradually on discontinuation.',
  p_faq_dosage_fr := 'EMA HMPC / Santé Canada (adulte >=18 ans) : 100 à 600 mg/jour de plante séchée (EMA : 100 mg/jour) ; arrêt progressif.',
  p_review_note := 'Aligned feverfew dose to EMA 100-600 mg/d & enforced pregnancy, rebound-headache, surgery & CYP3A4 warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'bitter-orange',
  p_desc_en := 'Bitter orange (Citrus × aurantium L., Rutaceae) peel extracts contain p-synephrine, a sympathomimetic amine structurally related to ephedrine, while bitter orange JUICE (not furanocoumarin-free peel extracts) contains furanocoumarins that inhibit intestinal CYP3A4 like grapefruit juice. NCCIH and NIH ODS warn that bitter orange weight-loss supplements—especially when combined with caffeine or other stimulants—have been linked to elevated blood pressure, rapid/irregular heartbeat, fainting, heart attack, and stroke.',
  p_desc_fr := 'Les extraits d''écorce d''orange amère (Citrus × aurantium) contiennent de la p-synéphrine, amine sympathomimétique proche de l''éphédrine, tandis que le JUS d''orange amère renferme des furanocoumarines inhibant le CYP3A4 intestinal (comme le pamplemousse). Le NCCIH et le NIH ODS avertissent que les compléments amaigrissants à l''orange amère—surtout associés à la caféine—ont été liés à hypertension, tachycardie, arythmies, infarctus et AVC.',
  p_dosage_en := 'No safe weight-loss supplement dose is endorsed by NCCIH (Health Canada restricts p-synephrine to <=50 mg/day in adults >=18 yrs with strict cardiovascular exclusions and advises against combining with caffeine/stimulants); culinary marmalade/flavoring amounts are distinct.',
  p_dosage_fr := 'Aucune posologie amaigrissante sûre n''est validée par le NCCIH (Santé Canada limite la p-synéphrine chez l''adulte >=18 ans avec contre-indications cardiovasculaires strictes et déconseille l''association à la caféine).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CARDIOVASCULAR HAZARD (NCCIH / NIH ODS): Synephrine-containing bitter orange supplements—especially combined with caffeine—can raise blood pressure and heart rate and have been associated with arrhythmias, syncope, myocardial infarction, and stroke. Contraindicated in hypertension, heart disease, arrhythmias, stroke history, hyperthyroidism, and narrow-angle glaucoma.',
    'DRUG INTERACTIONS (SEPARATE EXTRACT VS JUICE): Avoid combining synephrine extracts with MAOIs, stimulants/caffeine, or QT-prolonging drugs. Bitter orange JUICE (furanocoumarins) inhibits intestinal CYP3A4 like grapefruit juice (raising statin, CCB, immunosuppressant, and midazolam levels), whereas furanocoumarin-free peel extract does not meaningfully inhibit CYP3A4/2D6.',
    'CONTRAINDICATED IN PREGNANCY, BREASTFEEDING, AND CHILDREN/ADOLESCENTS UNDER 18 (aromatherapy inhalation trials do not establish safety of oral synephrine).'
  ],
  p_contraindications_fr := ARRAY[
    'RISQUE CARDIOVASCULAIRE (NCCIH / NIH ODS) : les compléments à la p-synéphrine—surtout avec caféine—peuvent déclencher hypertension, tachycardie, arythmies, infarctus ou AVC. Contre-indiqué en cas d''HTA, cardiopathie, arythmie, hyperthyroïdie ou glaucome à angle fermé.',
    'INTERACTIONS (DISTINGUER EXTRAIT ET JUS) : éviter l''extrait avec IMAO, stimulants/caféine ou médicaments allongeant le QT. Le JUS d''orange amère (furanocoumarines) inhibe le CYP3A4 intestinal comme le pamplemousse.',
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE, L''ALLAITEMENT ET AVANT 18 ANS.'
  ],
  p_faq_safety_en := 'Avoid bitter orange (Citrus aurantium) supplements in hypertension, heart disease, arrhythmias, glaucoma, hyperthyroidism, pregnancy, breastfeeding, and under 18 years—and do not combine with caffeine, stimulants, or MAOIs. Note that bitter orange JUICE inhibits CYP3A4 like grapefruit juice, whereas furanocoumarin-free peel extracts carry sympathomimetic p-synephrine cardiovascular risk.',
  p_faq_safety_fr := 'Éviter les compléments d''orange amère en cas d''HTA, cardiopathie, arythmie, glaucome, hyperthyroïdie, grossesse, allaitement, avant 18 ans ou avec caféine/IMAO. Le jus inhibe le CYP3A4 comme le pamplemousse ; l''écorce contient de la p-synéphrine cardiotrope.',
  p_faq_dosage_en := 'NCCIH does not endorse bitter orange for weight loss; if used by healthy adults (18+), never exceed regulatory p-synephrine caps (<=50 mg/day) and never combine with caffeine or stimulants.',
  p_faq_dosage_fr := 'Le NCCIH ne recommande pas l''orange amère pour maigrir ; ne jamais dépasser les plafonds de p-synéphrine ni associer à la caféine ou aux stimulants.',
  p_review_note := 'Removed ''no CV effects'' contradiction; separated juice CYP3A4 vs extract p-synephrine & pregnancy route'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'lemon-balm',
  p_dosage_en := 'EMA HMPC (Melissae folium, adults & adolescents >=12 yrs): 1.5–4.5 g dried leaf as herbal infusion 1–3 times daily (or dry/liquid extract per label) for mild stress, sleep aid, or mild GI complaints; consult a doctor if symptoms persist >2 weeks.',
  p_dosage_fr := 'EMA HMPC (Melissae folium, adultes et >=12 ans) : 1,5 à 4,5 g de feuilles séchées en infusion 1 à 3 fois/jour ; consulter si les symptômes persistent >2 semaines.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Medicinal lemon balm preparations are NOT recommended during pregnancy, breastfeeding, or in children under 12 years (insufficient safety data).',
    'SEDATION & DRIVING IMPAIRMENT (EMA): May cause drowsiness and impair ability to drive or operate machinery; avoid combining with alcohol, sedatives, benzodiazepines, or opioids.',
    'THYROID PRECAUTION: Preclinical and limited data suggest lemon balm may inhibit TSH binding/thyroid hormone activity—use caution in hypothyroidism or when taking levothyroxine.'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : déconseillé en usage médicinal pendant la grossesse, l''allaitement et chez les enfants de moins de 12 ans.',
    'SOMNOLENCE / CONDUITE (EMA) : peut altérer la vigilance au volant ; éviter avec alcool, sédatifs, benzodiazépines et opioïdes.',
    'THYROÏDE : prudence en cas d''hypothyroïdie ou de traitement par lévothyroxine.'
  ],
  p_faq_safety_en := 'EMA HMPC does not recommend medicinal lemon balm during pregnancy, breastfeeding, or in children under 12 years. It can cause drowsiness (caution driving and with alcohol, sedatives, or opioids) and may interfere with thyroid hormone therapy (levothyroxine).',
  p_faq_safety_fr := 'L''EMA déconseille la mélisse médicinale pendant la grossesse, l''allaitement et avant 12 ans. Elle peut provoquer une somnolence (prudence au volant et avec alcool/sédatifs/opioïdes) et interférer avec la lévothyroxine.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs): 1.5–4.5 g dried lemon balm leaves steeped as tea 1–3 times daily (do not exceed 3 cups/day; consult a clinician if symptoms last >2 weeks).',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : 1,5 à 4,5 g de feuilles séchées en infusion 1 à 3 fois/jour.',
  p_review_note := 'Resolved EMA pregnancy/lactation/<12y conflict, capped tea to 1-3x/d & added driving/alcohol/opioid/thyroid cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'cranberry',
  p_dosage_en := 'Adult UTI-prevention reference (adults >=18 yrs, prevention ONLY—NEVER for active UTI): standardized cranberry extract providing >=36 mg/day proanthocyanidins (PACs), typically 250–500 mg extract twice daily, or 240–300 mL/day unsweetened cranberry juice cocktail.',
  p_dosage_fr := 'Référence adulte pour la PRÉVENTION des cystites récidivantes uniquement (JAMAIS pour une infection active) : extrait standardisé apportant >=36 mg/jour de proanthocyanidines (PAC) ou 240–300 mL/jour de jus.',
  p_contraindications_en := ARRAY[
    'DOES NOT TREAT ACTIVE UTIs: Cranberry is studied ONLY for preventing recurrent UTIs in select groups—NEVER delay or replace prescribed antibiotics for an active urinary tract infection (dysuria, fever, flank pain require prompt medical care).',
    'PREGNANCY NUANCE (Cochrane 2023 / NCCIH): Culinary amounts are generally safe, but the 2023 Cochrane review found little to no proven UTI-prevention benefit in pregnant women, and concentrated supplements lack definitive pregnancy safety data—consult an obstetric clinician.',
    'KIDNEY STONES & DRUG INTERACTIONS: High oxalate content in concentrated extracts may raise calcium-oxalate stone risk in stone-formers. Monitor INR with warfarin (conflicting case reports) and monitor tacrolimus levels in transplant recipients (MSKCC notes decreased tacrolimus levels).'
  ],
  p_contraindications_fr := ARRAY[
    'NE TRAITE PAS UNE INFECTION URINAIRE ACTIVE : la canneberge est étudiée uniquement en prévention ; ne jamais retarder ni remplacer un traitement antibiotique prescrit.',
    'GROSSESSE (Cochrane 2023 / NCCIH) : sûre en quantité alimentaire, mais la revue Cochrane 2023 ne démontre pas de bénéfice préventif chez la femme enceinte ; demander un avis obstétrical avant tout complément concentré.',
    'CALCULS RÉNAUX ET INTERACTIONS : teneur en oxalates (prudence en cas d''antécédent de calculs), surveillance de l''INR sous warfarine et des taux de tacrolimus chez les patients greffés (MSKCC).'
  ],
  p_faq_safety_en := 'Cranberry DOES NOT treat active UTIs—never substitute it for antibiotics. In pregnancy, food amounts are fine, but Cochrane 2023 found no proven UTI-prevention benefit in pregnant women and concentrated extracts warrant obstetric advice. Use caution in calcium-oxalate kidney stone history, warfarin therapy (monitor INR), and transplant patients on tacrolimus (MSKCC).',
  p_faq_safety_fr := 'La canneberge ne traite PAS une infection urinaire active (ne jamais remplacer les antibiotiques). Cochrane 2023 ne montre pas de bénéfice préventif chez la femme enceinte ; prudence en cas de calculs d''oxalate, sous warfarine ou sous tacrolimus.',
  p_faq_dosage_en := 'For recurrent UTI prevention in non-pregnant adults only: standardized extract supplying >=36 mg/day proanthocyanidins (PACs) or 240–300 mL/day cranberry juice. Seek antibiotics for any active UTI.',
  p_faq_dosage_fr := 'Pour la prévention adulte uniquement : extrait standardisé apportant >=36 mg/jour de PAC ou 240–300 mL/jour de jus ; consulter pour antibiotiques en cas d''infection active.',
  p_review_note := 'DB-only cranberry update (part2.ts untouched): active-UTI antibiotic disclaimer, Cochrane 2023 pregnancy nuance, oxalate & tacrolimus/warfarin'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'pau-d-arco',
  p_dosage_en := 'No authoritative EMA or Health Canada safe oral therapeutic dose is established for pau d''arco (Handroanthus impetiginosus / Tabebuia avellanedae) inner bark—high doses (>1.5–2 g/day lapachol-containing extracts) caused severe nausea, vomiting, anemia, and coagulopathy in early NCI clinical studies; avoid prolonged or high-dose self-use.',
  p_dosage_fr := 'Aucune posologie orale sûre EMA/Santé Canada n''est établie pour le pau d''arco (lapacho) — les fortes doses contenant du lapachol ont provoqué nausées sévères, anémie et troubles de la coagulation dans les essais cliniques initiaux ; éviter l''automédication prolongée.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PREGNANCY AND BREASTFEEDING (lapachol is embryotoxic/teratogenic in animal models and unsafe in pregnancy).',
    'BLEEDING & HEMATOLOGIC TOXICITY (MSKCC): Lapachol interferes with vitamin K / clotting pathways and high doses caused severe nausea, vomiting, diarrhea, dark/discolored urine, anemia, and prolonged bleeding time in human studies—avoid in bleeding disorders, with anticoagulants/antiplatelets, and stop >=2 weeks before surgery.',
    'No human clinical trials prove pau d''arco treats cancer or systemic infections; avoid in children.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE ET L''ALLAITEMENT (le lapachol est embryotoxique/tératogène chez l''animal).',
    'RISQUE HÉMORRAGIQUE ET HÉMATOLOGIQUE (MSKCC) : le lapachol perturbe la coagulation et les fortes doses provoquent nausées, diarrhée, coloration des urines et anémie ; éviter avec anticoagulants/antiagrégants et >=2 semaines avant chirurgie.',
    'Aucune preuve clinique humaine contre le cancer ; éviter chez l''enfant.'
  ],
  p_faq_safety_en := 'Pau d''arco (lapacho) is contraindicated in pregnancy (lapachol is embryotoxic in animal studies), breastfeeding, children, and bleeding disorders. High doses cause nausea, anemia, urine discoloration, and anticoagulant/bleeding effects—avoid with blood thinners and before surgery.',
  p_faq_safety_fr := 'Le pau d''arco est contre-indiqué pendant la grossesse (lapachol embryotoxique), l''allaitement, chez l''enfant et en cas de trouble de la coagulation. Éviter avec les anticoagulants et avant chirurgie.',
  p_faq_dosage_en := 'No verified safe therapeutic adult dose is established (uncapped 12 g/day decoction figures are unsafe; high-dose lapachol causes severe GI toxicity, anemia, and bleeding).',
  p_faq_dosage_fr := 'Aucune dose thérapeutique sûre n''est établie (les fortes doses de lapachol sont toxiques sur le plan digestif et hématologique).',
  p_review_note := 'Removed uncapped 12 g/d decoction; added lapachol bleeding/anemia/urine-discoloration & embryotoxic pregnancy bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'olive-leaf',
  p_dosage_en := 'EMA HMPC (Oleae folium, adults >=18 yrs): 6–10 g comminuted dried leaf as herbal infusion daily in divided doses (or powdered leaf 210–275 mg 3–5×/day) for mild water retention; consult a doctor if symptoms persist >1 week. Clinical BP trials typically used 500 mg standardized extract (16–20% oleuropein) twice daily (1,000 mg/day).',
  p_dosage_fr := 'EMA HMPC (Oleae folium, adultes >=18 ans) : 6 à 10 g de feuilles séchées en infusion/jour (ou 210–275 mg de poudre 3–5 fois/jour) ; consulter au-delà d''une semaine. Essais tensionnels : 500 mg d''extrait standardisé 2 fois/jour.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC CONTRAINDICATION: Do NOT use olive leaf for mild water retention in conditions where reduced fluid intake is recommended (e.g., severe cardiac or renal disease).',
    'Not recommended during pregnancy, breastfeeding, or in children/adolescents under 18 years (insufficient safety data).',
    'May cause additive blood-pressure lowering or blood-glucose lowering—monitor closely with antihypertensive or antidiabetic medications (note: claims of "Herxheimer die-off reactions" are unverified folklore, not evidence-based safety guidance).'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDICATION EMA HMPC : ne pas utiliser en cas de restriction hydrique médicale (insuffisance cardiaque ou rénale sévère).',
    'Déconseillé pendant la grossesse, l''allaitement et chez les moins de 18 ans.',
    'Surveiller la tension et la glycémie en cas de prise d''antihypertenseurs ou d''antidiabétiques.'
  ],
  p_faq_safety_en := 'EMA HMPC contraindicates olive leaf (Oleae folium) in severe heart or kidney disease requiring fluid restriction and does not recommend it in pregnancy, breastfeeding, or under 18 years. Monitor blood pressure and blood sugar if taking antihypertensive or diabetes medications.',
  p_faq_safety_fr := 'L''EMA contre-indique la feuille d''olivier en cas de restriction hydrique cardiaque/rénale et la déconseille pendant la grossesse, l''allaitement et avant 18 ans ; surveiller sous antihypertenseurs ou antidiabétiques.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs): 6–10 g/day dried leaf as tea (consult doctor if symptoms >1 week); standardized BP trials used 500 mg extract twice daily.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : 6 à 10 g/jour de feuilles en infusion (consulter >1 semaine) ; essais tensionnels : 500 mg d''extrait 2×/jour.',
  p_review_note := 'Removed ''safe even at high doses'' & Herxheimer folklore; enforced EMA severe heart/kidney fluid-restriction & pregnancy/<18 bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'vitex',
  p_dosage_en := 'EMA HMPC (Agni casti fructus, adult women >=18 yrs for PMS): 20 mg/day standardized dry extract (DER 6–12:1, ethanol 60% m/m, e.g., Ze 440) once daily for >=3 menstrual cycles (or traditional preparations 40–180 mg fruit equivalent/day).',
  p_dosage_fr := 'EMA HMPC (Agni casti fructus, femmes adultes >=18 ans pour le SPM) : 20 mg/jour d''extrait sec standardisé (DER 6–12:1, éthanol 60 %) pendant >=3 cycles.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PREGNANCY AND BREASTFEEDING (EMA HMPC / LactMed: dopaminergic prolactin inhibition can impair lactation; no indication in pregnancy); not recommended under 18 years.',
    'HORMONAL & PITUITARY CAUTIONS (EMA / MSKCC): Consult a physician in estrogen-sensitive cancers (breast, uterine, ovarian), pituitary disorders (prolactinoma), or when taking oral contraceptives/HRT.',
    'DOPAMINERGIC INTERACTIONS: May interact with dopamine agonists (bromocriptine, levodopa, pramipexole) and dopamine antagonists/antipsychotics (haloperidol, metoclopramide, risperidone). Note: acne is a reported side effect, not a validated use, and MSKCC notes vitex does not relieve menopause symptoms.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE ET L''ALLAITEMENT (effet dopaminergique inhibant la prolactine/lactation) ; déconseillé avant 18 ans.',
    'PRÉCAUTIONS HORMONALES / HYPOPHYSAIRES (EMA / MSKCC) : avis médical indispensable en cas de cancer hormonodépendant, d''antécédent de trouble hypophysaire ou de contraception/THM.',
    'INTERACTIONS DOPAMINERGIQUES : agonistes dopaminergiques (lévodopa, bromocriptine) et antipsychotiques/antagonistes D2. L''acné est un effet indésirable rapporté et non une indication validée.'
  ],
  p_faq_safety_en := 'Chasteberry (Vitex agnus-castus) is contraindicated in pregnancy and breastfeeding (dopaminergic prolactin suppression) and not recommended under 18. Avoid or consult a specialist in hormone-sensitive cancers, pituitary disorders, or alongside dopamine agonists, antipsychotics, or hormonal medications.',
  p_faq_safety_fr := 'Le gattilier est contre-indiqué pendant la grossesse et l''allaitement (inhibition de la prolactine) et avant 18 ans ; prudence en cas de cancer hormonodépendant, trouble hypophysaire ou traitement dopaminergique/hormonal.',
  p_faq_dosage_en := 'EMA HMPC well-established PMS dose (adult women >=18 yrs): 20 mg once daily of standardized dry extract (DER 6–12:1, 60% ethanol) for at least 3 months.',
  p_faq_dosage_fr := 'EMA HMPC (SPM, femmes adultes >=18 ans) : 20 mg/jour d''extrait sec standardisé (DER 6–12:1) pendant au moins 3 cycles.',
  p_review_note := 'Aligned vitex with EMA D2/pituitary/hormonal/pregnancy/lactation bans & corrected acne/menopause claims'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'licorice-root',
  p_dosage_en := 'EMA HMPC (Liquiritiae radix, adults >=18 yrs, SHORT-TERM <=4 WEEKS ONLY): 1.5–4.5 g dried root as infusion up to 2–3 times daily (do NOT exceed ~100 mg/day glycyrrhizin or 4 weeks of continuous use; use deglycyrrhizinated licorice [DGL] when glycyrrhizin-free gastric soothing is desired).',
  p_dosage_fr := 'EMA HMPC (Liquiritiae radix, adultes >=18 ans, COURT TERME <=4 SEMAINES UNIQUEMENT) : 1,5 à 4,5 g de racine en infusion 2–3 fois/jour (ne pas dépasser ~100 mg/jour de glycyrrhizine ni 4 semaines ; privilégier la réglisse déglycyrrhizinée DGL pour l''estomac).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'PSEUDOALDOSTERONISM & HYPOKALEMIA (EMA / NCCIH / FDA): Glycyrrhizin causes sodium/water retention, hypertension, severe hypokalemia, rhabdomyolysis, and life-threatening cardiac arrhythmias—STRICTLY LIMIT whole licorice to <=4 weeks and avoid in hypertension, heart failure, hypokalemia, cholestatic liver/cirrhosis, and severe kidney disease.',
    'CONTRAINDICATED IN PREGNANCY, BREASTFEEDING, AND UNDER 18 YEARS: High maternal glycyrrhizin intake is linked to preterm delivery and adverse offspring neurodevelopmental outcomes.',
    'MAJOR DRUG INTERACTIONS: Contraindicated or high risk with thiazide/loop diuretics, corticosteroids, stimulant laxatives, digoxin, QT-prolonging antiarrhythmics, antihypertensives, warfarin, and oral contraceptives.'
  ],
  p_contraindications_fr := ARRAY[
    'PSEUDO-HYPERALDOSTÉRONISME ET HYPOKALIÉMIE (EMA / NCCIH) : la glycyrrhizine provoque HTA, œdèmes, hypokaliémie sévère et arythmies — limiter impérativement à <=4 semaines et contre-indiquer en cas d''HTA, insuffisance cardiaque, hypokaliémie, maladie hépatique cholestatique ou rénale.',
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE, L''ALLAITEMENT ET AVANT 18 ANS (risque d''accouchement prématuré et effets neurodéveloppementaux).',
    'INTERACTIONS MAJEURES : diurétiques hypokaliémiants, corticoïdes, laxatifs stimulants, digoxine, antiarythmiques allongeant le QT, warfarine et contraceptifs oraux.'
  ],
  p_faq_safety_en := 'Whole glycyrrhizin-containing licorice root is capped at <=4 weeks and contraindicated in pregnancy (preterm birth/fetal risk), breastfeeding, under 18 years, hypertension, heart failure, hypokalemia, kidney disease, and cholestatic liver disease. Avoid combining with diuretics, corticosteroids, digoxin, antiarrhythmics, stimulant laxatives, or warfarin.',
  p_faq_safety_fr := 'La réglisse entière (glycyrrhizine) est limitée à 4 semaines maximum et contre-indiquée pendant la grossesse, l''allaitement, avant 18 ans, en cas d''HTA, insuffisance cardiaque/rénale, hypokaliémie ou hépatopathie, ainsi qu''avec diurétiques, corticoïdes, digoxine, antiarythmiques ou warfarine.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs): 1.5–4.5 g dried root as infusion 2–3×/day for NO MORE than 4 weeks (keep glycyrrhizin <=100 mg/day; DGL removes glycyrrhizin).',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : 1,5 à 4,5 g de racine en infusion 2–3×/jour pendant 4 semaines MAXIMUM (glycyrrhizine <=100 mg/jour).',
  p_review_note := 'Enforced EMA 4-week cap, <18/pregnancy preterm ban, hypokalemia/hypertension & cardiac/warfarin warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'ginseng',
  p_dosage_en := 'EMA HMPC / Health Canada (Panax ginseng root, adults >=18 yrs): 0.5–2 g/day dried root (or 200–400 mg/day standardized extract containing 4–7% ginsenosides) for up to 3 months; consult a clinician before repeating.',
  p_dosage_fr := 'EMA HMPC / Santé Canada (racine de Panax ginseng, adultes >=18 ans) : 0,5 à 2 g/jour de racine séchée (ou 200 à 400 mg/jour d''extrait standardisé à 4–7 % de ginsénosides) pendant 3 mois maximum.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Not recommended during pregnancy, breastfeeding, or in children/adolescents under 18 years.',
    'WARFARIN & DRUG INTERACTIONS: Panax ginseng may DECREASE warfarin INR (reducing anticoagulation effectiveness and increasing clot risk) while also carrying theoretical antiplatelet concerns—monitor INR closely or avoid. Also monitor blood glucose with antidiabetics and avoid with MAOIs (phenelzine), stimulants, or uncontrolled hypertension.',
    'May cause insomnia, nervousness, headache, or palpitations; avoid in hormone-sensitive cancers without oncology clearance.'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et chez les moins de 18 ans.',
    'INTERACTION WARFARINE ET MÉDICAMENTS : le ginseng asiatique peut RÉDUIRE l''INR sous warfarine (risque thrombotique) ; surveiller l''INR et la glycémie (antidiabétiques) ; éviter avec IMAO, stimulants ou HTA non contrôlée.',
    'Peut provoquer insomnie, nervosité ou palpitations ; avis oncologique en cas de cancer hormonodépendant.'
  ],
  p_faq_safety_en := 'Panax ginseng is not recommended by EMA in pregnancy, breastfeeding, or under 18 years. It can REDUCE warfarin anticoagulation (lowering INR), lower blood glucose with diabetes medications, trigger insomnia/elevated blood pressure, and interact with MAOIs (phenelzine) or stimulants.',
  p_faq_safety_fr := 'Le ginseng asiatique est déconseillé pendant la grossesse, l''allaitement et avant 18 ans. Il peut diminuer l''INR sous warfarine, abaisser la glycémie, provoquer insomnie/HTA et interagir avec les IMAO ou stimulants.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs) dose: 0.5–2 g/day dried root or 200–400 mg/day standardized extract (4–7% ginsenosides) for up to 3 months.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : 0,5 à 2 g/jour de racine ou 200 à 400 mg/jour d''extrait standardisé jusqu''à 3 mois.',
  p_review_note := 'Aligned Panax ginseng EMA 3-month/<18/pregnancy limits & reconciled warfarin INR-reduction warning'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'rosemary',
  p_dosage_en := 'EMA HMPC Rev. 1 (May 2024 — Rosmarini folium, adults & adolescents >=12 yrs): 1–2 g dried leaf as herbal infusion 2–3 times daily (max 6 g/day) for <=2 weeks (or 50 g dried leaf in full bath). Rosemary oil is for CUTANEOUS/BATH use ONLY (never swallow essential oil).',
  p_dosage_fr := 'EMA HMPC Rév. 1 (mai 2024 — Rosmarini folium, >=12 ans) : 1 à 2 g de feuilles séchées en infusion 2 à 3 fois/jour (max 6 g/jour, <=2 semaines). L''huile essentielle est réservée à l''usage cutané/bain (ne jamais ingérer).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC & Health Canada: Medicinal rosemary preparations are NOT recommended during pregnancy (traditional emmenagogue/uterotonic cautions), breastfeeding, or in children under 12 years (culinary spice amounts are safe).',
    'BILIARY / LIVER CONTRAINDICATION (EMA): Contraindicated in bile-duct obstruction, cholangitis, liver disease, gallstones, and any other biliary disorders.',
    'Never ingest rosemary essential oil (camphor/1,8-cineole neurotoxicity and seizure risk); avoid oil baths in open wounds, fever, severe heart failure, or severe hypertension.'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC et Santé Canada : usage médicinal déconseillé pendant la grossesse, l''allaitement et chez les enfants de moins de 12 ans (usage culinaire sûr).',
    'CONTRE-INDICATION BILIAIRE/HÉPATIQUE (EMA) : obstruction des voies biliaires, angiocholite, maladie hépatique ou calculs biliaires.',
    'Ne jamais ingérer l''huile essentielle de romarin (risque convulsif dû au camphre/1,8-cinéole).'
  ],
  p_faq_safety_en := 'Culinary rosemary is safe, but EMA HMPC (May 2024 Rev. 1) advises against medicinal rosemary in pregnancy, breastfeeding, and children under 12, and contraindicates it in bile-duct obstruction, gallstones, cholangitis, and liver disease. Never swallow rosemary essential oil (seizure risk).',
  p_faq_safety_fr := 'Hors cuisine, l''EMA (mai 2024) déconseille le romarin médicinal pendant la grossesse, l''allaitement et avant 12 ans, et le contre-indique en cas d''obstruction biliaire, calculs biliaires ou maladie hépatique. Ne jamais avaler l''huile essentielle.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs): 1–2 g dried rosemary leaf steeped as tea 2–3 times daily (max 6 g/day) for <=2 weeks; rosemary essential oil is strictly for diluted topical/bath use.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : 1 à 2 g de feuilles séchées en infusion 2 à 3 fois/jour (max 6 g/jour, <=2 semaines) ; huile essentielle en usage externe uniquement.',
  p_review_note := 'Aligned rosemary with EMA May 2024 Rev. 1: pregnancy/lactation/<12y, biliary/gallstones & oil seizure bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'thyme',
  p_dosage_en := 'EMA HMPC (single-herb Thymi herba, adults & adolescents >=12 yrs): 1–2 g dried thyme herb as infusion 3–4 times daily for productive cough (consult a doctor if symptoms persist >1 week or fever/dyspnea occur); NEVER ingest undiluted thyme essential oil.',
  p_dosage_fr := 'EMA HMPC (Thymi herba monopréparation, >=12 ans) : 1 à 2 g de plante séchée en infusion 3 à 4 fois/jour pour la toux grasse (consulter au-delà d''une semaine) ; ne jamais ingérer l''huile essentielle pure.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Medicinal thyme preparations are NOT recommended during pregnancy or breastfeeding due to insufficient safety data (culinary amounts are safe).',
    'Contraindicated in Lamiaceae (thyme, oregano, mint, basil) hypersensitivity; seek medical care if cough involves fever, dyspnea, or purulent sputum.',
    'NEVER ingest undiluted thyme essential oil (high thymol/carvacrol causes severe mucosal burns and systemic toxicity); keep essential oil away from young children (<4–12 yrs depending on form).'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : préparations médicinales déconseillées pendant la grossesse et l''allaitement (usage culinaire sûr).',
    'Contre-indiqué en cas d''allergie aux Lamiacées ; consulter en cas de fièvre, dyspnée ou expectorations purulentes.',
    'NE JAMAIS ingérer l''huile essentielle pure de thym (thymol/carvacrol corrosifs) ; tenir hors de portée des jeunes enfants.'
  ],
  p_faq_safety_en := 'Culinary thyme is safe, but EMA HMPC does not recommend medicinal thyme extracts during pregnancy or breastfeeding. Avoid in Lamiaceae allergy, never swallow undiluted thyme essential oil, and note that single-herb Thymi herba is distinct from Thyme + Primula combination products.',
  p_faq_safety_fr := 'Hors cuisine, l''EMA déconseille les préparations médicinales de thym pendant la grossesse et l''allaitement. Éviter en cas d''allergie aux Lamiacées et ne jamais avaler d''huile essentielle pure.',
  p_faq_dosage_en := 'EMA HMPC single-herb Thymi herba (>=12 yrs): 1–2 g dried herb steeped in boiling water 3–4 times daily for <=1 week; never ingest essential oil.',
  p_faq_dosage_fr := 'EMA HMPC (thym seul, >=12 ans) : 1 à 2 g de plante séchée en infusion 3 à 4 fois/jour (<=1 semaine) ; ne pas ingérer l''huile essentielle.',
  p_review_note := 'Aligned single-herb EMA Thymi herba dosing, pregnancy/lactation & essential-oil cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'oregano',
  p_desc_en := 'Oregano (Origanum vulgare L., Lamiaceae) is a widely used culinary herb whose essential oil contains carvacrol and thymol. Although essential-oil components show in vitro antimicrobial activity, NO randomized human clinical trials support oregano or oregano oil as a substitute for prescribed antibiotics. Undiluted oregano oil causes chemical mucosal burns and lacks established human therapeutic dosing.',
  p_desc_fr := 'L''origan (Origanum vulgare L., Lamiacées) est une herbe culinaire dont l''huile essentielle renferme du carvacrol et du thymol. Bien que des effets antimicrobiens soient observés in vitro, AUCUN essai clinique humain ne valide l''origan comme « antibiotique naturel » de substitution. L''huile essentielle pure est caustique pour les muqueuses.',
  p_dosage_en := 'Culinary herb use is safe; no authoritative EMA or Health Canada oral therapeutic dose is established for oregano oil or concentrated extracts (NEVER swallow undiluted oregano essential oil; NEVER replace prescribed antibiotics).',
  p_dosage_fr := 'Usage culinaire sûr ; aucune posologie thérapeutique EMA/Santé Canada établie pour l''huile essentielle ou les extraits concentrés (ne jamais avaler d''huile pure ni remplacer un antibiotique).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'NOT AN ANTIBIOTIC ALTERNATIVE: Never use oregano or oregano oil to replace prescribed antibiotics for bacterial infections.',
    'CONTRAINDICATED IN PREGNANCY, BREASTFEEDING, AND CHILDREN (medicinal doses/essential oil; culinary amounts are safe).',
    'NEVER INGEST UNDILUTED ESSENTIAL OIL (carvacrol/thymol cause severe esophageal/gastric burns); avoid in Lamiaceae allergy, bleeding disorders, or before surgery (potential antiplatelet activity), and monitor blood glucose with antidiabetics.'
  ],
  p_contraindications_fr := ARRAY[
    'NE REMPLACE PAS UN ANTIBIOTIQUE : ne jamais substituer l''origan ou son huile essentielle à un traitement antibiotique prescrit.',
    'ÉVITER EN USAGE MÉDICINAL PENDANT LA GROSSESSE, L''ALLAITEMENT ET CHEZ L''ENFANT (usage culinaire sûr).',
    'NE JAMAIS AVALER D''HUILE ESSENTIELLE PURE (brûlures muqueuses par carvacrol/thymol) ; prudence en cas d''allergie aux Lamiacées, d''anticoagulants ou d''antidiabétiques.'
  ],
  p_faq_safety_en := 'Oregano is safe as a culinary spice, NOT as a "natural antibiotic alternative"—never replace prescribed antibiotics. Avoid medicinal extracts and essential oil during pregnancy, breastfeeding, in children, and in Lamiaceae allergy; never swallow undiluted oil (mucosal burns) and use caution with anticoagulants/antidiabetics.',
  p_faq_safety_fr := 'L''origan est sûr en cuisine mais ne remplace JAMAIS un antibiotique prescrit. Éviter les extraits médicinaux et l''huile essentielle pendant la grossesse, l''allaitement et chez l''enfant ; ne jamais ingérer l''huile pure.',
  p_faq_dosage_en := 'Culinary seasoning only; no established safe clinical dose exists for concentrated oregano oil, which must never be swallowed undiluted.',
  p_faq_dosage_fr := 'Usage culinaire uniquement ; aucune posologie clinique établie pour l''huile essentielle d''origan, qui ne doit jamais être avalée pure.',
  p_review_note := 'Removed ''natural antibiotic alternative'' claim; added pregnancy/lactation, caustic oil & bleeding cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'lavender',
  p_dosage_en := 'EMA HMPC (Lavandulae flos / aetheroleum, adults & adolescents >=12 yrs): (1) Flower infusion: 1–2 g dried flowers in 150 mL boiling water up to 3 times daily; (2) Whole-flower bath: 20–100 g dried flowers per full bath (OR essential oil bath additive: 1–3 g lavender oil per bath — do NOT confuse oil bath grams with dried flowers); (3) Oral standardized pharmaceutical lavender oil (Silexan): 80 mg once daily (adults >=18 yrs).',
  p_dosage_fr := 'EMA HMPC (>=12 ans) : (1) Infusion de fleurs : 1 à 2 g dans 150 mL d''eau bouillante jusqu''à 3 fois/jour ; (2) Bain : 20 à 100 g de fleurs séchées OU 1 à 3 g d''huile essentielle (ne pas confondre) ; (3) Huile essentielle orale standardisée (adultes >=18 ans) : 80 mg/jour.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Medicinal lavender preparations (oral, oil, bath) are NOT recommended during pregnancy, breastfeeding, or in children under 12 years (oral essential oil: adults >=18 yrs only).',
    'SEDATION & DRIVING (EMA): Oral lavender preparations may impair driving and machine operation; avoid combining with sedatives/CNS depressants and discontinue 2 weeks before general anesthesia.',
    'ENDOCRINE PRECAUTION: Repeated topical application of lavender essential oil products has been linked in case reports to reversible prepubertal gynecomastia in young boys (weak estrogenic/anti-androgenic activity in vitro); avoid full baths in open wounds, fever, or severe heart failure/hypertension.'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : préparations médicinales déconseillées pendant la grossesse, l''allaitement et avant 12 ans (huile essentielle orale : adultes >=18 ans uniquement).',
    'SOMNOLENCE / CONDUITE (EMA) : peut altérer la vigilance au volant ; éviter avec sédatifs et arrêter 2 semaines avant anesthésie.',
    'PRÉCAUTION ENDOCRINIENNE : des cas de gynécomastie prépubertaire réversible chez de jeunes garçons ont été associés à l''application cutanée répétée d''huile essentielle de lavande.'
  ],
  p_faq_safety_en := 'EMA HMPC advises against medicinal lavender during pregnancy, breastfeeding, and in children under 12 (oral oil: 18+ only). Oral lavender can impair driving and add to sedative effects; repeated topical lavender oil has been linked to rare prepubertal gynecomastia in boys.',
  p_faq_safety_fr := 'L''EMA déconseille la lavande médicinale pendant la grossesse, l''allaitement et avant 12 ans. Risque de somnolence au volant/avec sédatifs et rares cas de gynécomastie prépubertaire avec l''huile essentielle cutanée.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs): Flower tea 1–2 g up to 3×/day; Whole-flower bath 20–100 g flowers (vs 1–3 g lavender OIL per bath); Standardized oral lavender oil (adults 18+) 80 mg/day.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : infusion 1–2 g jusqu''à 3×/jour ; bain 20–100 g de fleurs (ou 1–3 g d''HUILE essentielle) ; huile orale standardisée (18+) 80 mg/jour.',
  p_review_note := 'Fixed EMA flower bath (20-100 g) vs oil bath (1-3 g) & 3x/d tea; added pregnancy/<12y, driving & gynecomastia warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'peppermint',
  p_dosage_en := 'EMA HMPC (Menthae piperitae folium & aetheroleum): (1) Leaf tea (adults & >=12 yrs): 1.5–3 g dried leaf in 150 mL boiling water up to 3 times daily; (2) Gastro-resistant (enteric-coated) peppermint oil capsules for IBS (adults & >=12 yrs): 0.2–0.4 mL (180–360 mg) 3 times daily swallowed WHOLE before meals (do NOT chew/crush; separate from antacids/PPIs by >=2 hours).',
  p_dosage_fr := 'EMA HMPC : (1) Infusion de feuilles (>=12 ans) : 1,5 à 3 g jusqu''à 3 fois/jour ; (2) Gélules gastro-résistantes d''huile essentielle pour le SII (>=12 ans) : 0,2 à 0,4 mL (180–360 mg) 3 fois/jour, à AVALER ENTIÈRES avant les repas (espacer des antiacides/IPP de >=2 h).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC AGE & PEDIATRIC BAN: Oral peppermint oil capsules are NOT recommended in children under 8 years; NEVER apply peppermint oil near the face, chest, or nostrils of children under 2 years (risk of reflex laryngospasm/apnea) or in children with seizure history.',
    'GERD, BILIARY & LIVER CONTRAINDICATIONS (EMA): Peppermint oil relaxes the lower esophageal sphincter and worsens heartburn/GERD/hiatal hernia (swallow enteric-coated capsules whole; do not take with antacids). Contraindicated in liver disease, cholangitis, achlorhydria, gallstones, and biliary tract disorders.',
    'PREGNANCY, LACTATION & PULEGONE LIMIT: Medicinal peppermint oil is not recommended during pregnancy or breastfeeding; pharmacopoeial oil must stay within strict EMA pulegone/menthofuran hepatotoxicity limits.'
  ],
  p_contraindications_fr := ARRAY[
    'LIMITES D''ÂGE EMA HMPC : gélules d''huile essentielle déconseillées avant 8 ans ; ne jamais appliquer d''huile essentielle près du visage des enfants de moins de 2 ans (laryngospasme/apnée) ni en cas d''antécédent de convulsions.',
    'RGO ET VOIES BILIAIRES (EMA) : aggrave le reflux/hernie hiatale (avaler les gélules gastro-résistantes entières, loin des antiacides) ; contre-indiqué en cas de calculs biliaires, angiocholite, achlorhydrie ou maladie hépatique.',
    'GROSSESSE/ALLAITEMENT : huile essentielle médicinale déconseillée ; respecter les limites EMA en pulégone/menthofurane.'
  ],
  p_faq_safety_en := 'Oral peppermint oil is not recommended under age 8 (and topical oil must never be applied near the face of children under 2 due to apnea/laryngospasm) or during pregnancy/breastfeeding. It worsens GERD/heartburn (swallow enteric-coated capsules whole, away from antacids) and is contraindicated in gallstones, cholangitis, achlorhydria, and liver disease.',
  p_faq_safety_fr := 'L''huile essentielle orale de menthe poivrée est déconseillée avant 8 ans, pendant la grossesse et l''allaitement (et jamais près du visage avant 2 ans). Elle aggrave le RGO (avaler les gélules entières loin des antiacides) et est contre-indiquée en cas de calculs biliaires, angiocholite ou maladie hépatique.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs): Leaf tea 1.5–3 g dried leaf up to 3×/day; Enteric-coated peppermint oil capsules for IBS 0.2–0.4 mL (180–360 mg) 3×/day swallowed whole before meals.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : infusion 1,5 à 3 g de feuilles jusqu''à 3×/jour ; gélules gastro-résistantes d''huile essentielle 0,2 à 0,4 mL 3×/jour avalées entières avant les repas.',
  p_review_note := 'Aligned peppermint with EMA oil monograph (<8y/<2y apnea, GERD/swallow-whole, gallstones/biliary, pulegone cap)'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'dandelion',
  p_dosage_en := 'EMA HMPC (adults & adolescents >=12 yrs, <=2 weeks): (1) Dandelion LEAF (Taraxaci folium, urinary flushing): 4–10 g dried leaf as infusion up to 3 times daily with abundant water; (2) Dandelion ROOT with herb (Taraxaci radix cum herba, dyspepsia/appetite): 3–4 g dried root/herb boiled as decoction up to 3 times daily.',
  p_dosage_fr := 'EMA HMPC (>=12 ans, <=2 semaines) : (1) FEUILLE (drainage urinaire) : 4 à 10 g en infusion jusqu''à 3 fois/jour avec eau abondante ; (2) RACINE avec parties aériennes (dyspepsie) : 3 à 4 g en décoction jusqu''à 3 fois/jour.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC CONTRAINDICATIONS: Strictly contraindicated in bile-duct obstruction, cholangitis, liver disease, gallstones, active peptic ulcer, and Asteraceae (ragweed, daisy, marigold) allergy.',
    'FLUID-RESTRICTION CONTRAINDICATION: Do NOT use dandelion for urinary flushing in conditions requiring reduced fluid intake (severe cardiac or renal failure).',
    'PREGNANCY, AGE & DRUG INTERACTIONS: Not recommended in pregnancy, breastfeeding, or children under 12 years; MSKCC notes preclinical CYP1A2/CYP3A4 inhibition and weak estrogenic activity (caution in hormone-sensitive cancers), plus additive effects with diuretics, lithium, and diabetes medications.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDICATIONS EMA HMPC : obstruction biliaire, angiocholite, maladie hépatique, calculs biliaires, ulcère gastroduodénal actif et allergie aux Astéracées.',
    'RESTRICTION HYDRIQUE : ne pas utiliser en drainage urinaire en cas d''insuffisance cardiaque ou rénale sévère.',
    'GROSSESSE, ÂGE ET INTERACTIONS : déconseillé pendant la grossesse, l''allaitement et avant 12 ans ; prudence avec diurétiques, lithium, antidiabétiques, substrats CYP1A2/3A4 et cancers hormonodépendants (MSKCC).'
  ],
  p_faq_safety_en := 'EMA HMPC contraindicates medicinal dandelion in bile-duct obstruction, gallstones, liver disease, active peptic ulcer, Asteraceae allergy, and severe heart/kidney failure requiring fluid restriction, and advises against use in pregnancy, breastfeeding, or under 12. MSKCC also notes potential CYP1A2/3A4 inhibition and caution with diuretics, lithium, and hormone-sensitive cancers.',
  p_faq_safety_fr := 'L''EMA contre-indique le pissenlit médicinal en cas d''obstruction biliaire, calculs biliaires, maladie hépatique, ulcère actif, allergie aux Astéracées ou insuffisance cardiaque/rénale sévère, et le déconseille pendant la grossesse, l''allaitement et avant 12 ans.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs, <=2 weeks): Leaf infusion 4–10 g up to 3×/day (with abundant water) OR root/herb decoction 3–4 g up to 3×/day.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans, <=2 semaines) : infusion de feuilles 4–10 g jusqu''à 3×/jour OU décoction de racine 3–4 g jusqu''à 3×/jour.',
  p_review_note := 'Aligned dandelion leaf vs root doses & enforced EMA biliary/ulcer/fluid-restriction/pregnancy/<12y + MSKCC CYP1A2 warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'slippery-elm',
  p_dosage_en := 'FDA OTC Monograph M022 covers slippery elm inner bark (Ulmus rubra, Ulmaceae) ONLY as oral demulcent throat LOZENGES; traditional adult mucilage gruel/tea uses 1–2 tbsp (~4 g) powdered inner bark mixed in >=250 mL warm water up to 3 times daily, taken >=2 hours apart from all oral medications.',
  p_dosage_fr := 'La monographie OTC FDA M022 couvre l''orme rouge (Ulmus rubra, Ulmacées) UNIQUEMENT en pastilles adoucissantes pour la gorge ; en poudre mucilagineuse traditionnelle adulte : ~4 g dans >=250 mL d''eau, impérativement à >=2 heures de tout médicament oral.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'ORAL DRUG ABSORPTION DELAY: Thick mucilage coats the GI tract and can reduce or delay absorption of ALL oral prescription medications—separate slippery elm from oral drugs by at least 2 hours.',
    'PREGNANCY & LACTATION: Avoid oral slippery elm bark during pregnancy (historical abortifacient concern with whole bark/mechanical use; insufficient safety data in pregnancy and breastfeeding); take powdered bark with ample liquid to prevent choking/esophageal obstruction.',
    'Botanical note: Slippery elm belongs to Ulmaceae (elm family), NOT Asteraceae.'
  ],
  p_contraindications_fr := ARRAY[
    'RETARD D''ABSORPTION MÉDICAMENTEUSE : le mucilage peut réduire l''absorption de tous les médicaments oraux — espacer d''au moins 2 heures.',
    'GROSSESSE ET ALLAITEMENT : éviter l''usage oral médicinal pendant la grossesse et l''allaitement ; toujours prendre la poudre avec beaucoup d''eau (risque d''étouffement).',
    'Famille botanique : Ulmacées (et non Astéracées).'
  ],
  p_faq_safety_en := 'Always separate slippery elm from ALL oral medications by at least 2 hours because its mucilage slows drug absorption, and take powdered bark with >=250 mL water. Avoid oral supplements in pregnancy and breastfeeding (FDA OTC M022 covers lozenges only). Slippery elm is Ulmaceae, not Asteraceae.',
  p_faq_safety_fr := 'Espacer l''orme rouge d''au moins 2 heures de tout médicament oral (le mucilage freine l''absorption) et boire suffisamment d''eau. Éviter les compléments oraux pendant la grossesse et l''allaitement (famille Ulmacées, non Astéracées).',
  p_faq_dosage_en := 'FDA OTC M022 applies strictly to throat lozenges; traditional adult mucilage preparation is ~4 g powdered inner bark in >=250 mL water up to 3×/day, separated >=2 hours from oral medications.',
  p_faq_dosage_fr := 'Monographie FDA M022 limitée aux pastilles pour la gorge ; poudre adulte traditionnelle : ~4 g dans >=250 mL d''eau, à >=2 heures de tout médicament.',
  p_review_note := 'Clarified FDA M022 lozenge scope, >=2h drug-absorption separation, pregnancy ban & Ulmaceae taxonomy'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'marshmallow-root',
  p_dosage_en := 'EMA HMPC (Althaeae radix, Malvaceae, adults & adolescents >=12 yrs): 0.5–3 g dried root as cold macerate (soak in 150 mL cold water) up to 5 times daily for dry cough/pharyngeal irritation, or 3–5 g up to 3 times daily for mild gastric irritation; take 1–2 hours apart from other oral medicines.',
  p_dosage_fr := 'EMA HMPC (Althaeae radix, Malvacées, >=12 ans) : macération à froid de 0,5 à 3 g de racine séchée (150 mL d''eau froide) jusqu''à 5 fois/jour (toux sèche) ou 3 à 5 g 3 fois/jour (irritation gastrique) ; espacer de 1 à 2 h des autres médicaments.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'ORAL DRUG ABSORPTION DELAY (EMA HMPC): Mucilage may delay absorption of simultaneously taken oral medications—take marshmallow root 30–60 minutes (ideally 1–2 hours) before or after other medicines.',
    'PREGNANCY, LACTATION & AGE LIMITS (EMA): Not recommended during pregnancy, breastfeeding, or in children under 3 years (dry cough) / under 12 years (mild GI irritation).',
    'Botanical note: Marshmallow belongs to Malvaceae, NOT Asteraceae; consult a doctor if cough involves fever, dyspnea, or purulent sputum.'
  ],
  p_contraindications_fr := ARRAY[
    'ABSORPTION MÉDICAMENTEUSE (EMA HMPC) : le mucilage peut retarder l''absorption d''autres médicaments — espacer de 1 à 2 heures.',
    'GROSSESSE, ALLAITEMENT ET ÂGE (EMA) : déconseillé pendant la grossesse, l''allaitement, avant 3 ans (toux sèche) et avant 12 ans (troubles gastriques).',
    'Famille botanique : Malvacées (et non Astéracées).'
  ],
  p_faq_safety_en := 'Separate marshmallow root (Althaea officinalis) by 1–2 hours from all other oral medications because its mucilage delays absorption. EMA HMPC does not recommend it during pregnancy, breastfeeding, or in children under 3 years (dry cough) / under 12 years (gastric use). Marshmallow is Malvaceae, not Asteraceae.',
  p_faq_safety_fr := 'Espacer la racine de guimauve de 1 à 2 heures de tout médicament oral (retard d''absorption par le mucilage). Déconseillée par l''EMA pendant la grossesse, l''allaitement, avant 3 ans (toux) et avant 12 ans (gastrique).',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs): 0.5–3 g dried root prepared as a cold-water macerate up to 5×/day (dry cough) or 3–5 g up to 3×/day (mild GI irritation), separated 1–2 hours from oral drugs.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : macération à froid de 0,5 à 3 g jusqu''à 5×/jour (toux sèche) ou 3 à 5 g 3×/jour (gastrique), à distance des médicaments.',
  p_review_note := 'Aligned marshmallow-root with EMA Althaeae radix monograph, drug-separation, <3y/<12y & Malvaceae taxonomy'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'parsley',
  p_dosage_en := 'Culinary parsley leaf is safe as food; for medicinal dried herb/root (adults >=18 yrs only, Commission E): up to 6 g/day dried herb/root in divided infusions with abundant water—NEVER ingest parsley seed oil or concentrated apiol/myristicin extracts.',
  p_dosage_fr := 'La feuille culinaire est sûre ; en usage médicinal adulte (>=18 ans, Commission E) : jusqu''à 6 g/jour de plante/racine séchée en infusions avec hydratation abondante — NE JAMAIS ingérer d''huile essentielle de graine ni d''extraits riches en apiol/myristicine.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PREGNANCY (MEDICINAL DOSES / SEED / OIL): Parsley seed, root, and essential oil contain apiol and myristicin—uterine stimulants historically causing miscarriage, severe liver/kidney damage, and fatal poisoning; culinary garnish amounts are distinct.',
    'WARFARIN / VITAMIN K INTERACTION: Fresh and dried parsley leaves are very high in vitamin K and can antagonize warfarin anticoagulation (keep dietary intake consistent; avoid concentrated supplements without INR monitoring).',
    'KIDNEY, FLUID-RESTRICTION & ALLERGY: Contraindicated in inflammatory kidney disease or edema from heart/kidney failure, Apiaceae allergy, and UV-exposed skin (furanocoumarin phototoxicity).'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE (DOSES MÉDICINALES / GRAINES / HUILE) : l''apiol et la myristicine sont utérotoniques, hépatotoxiques et néphrotoxiques (l''assaisonnement culinaire est distinct).',
    'INTERACTION WARFARINE / VITAMINE K : les feuilles sont très riches en vitamine K et peuvent diminuer l''effet de la warfarine.',
    'REINS, ALLERGIE ET PHOTOTOXICITÉ : contre-indiqué en cas d''inflammation rénale, d''insuffisance cardiaque/rénale avec œdème ou d''allergie aux Apiacées ; furanocoumarines photosensibilisantes.'
  ],
  p_faq_safety_en := 'Culinary parsley garnish is safe, but medicinal parsley—especially seeds and essential oil containing toxic apiol/myristicin—is STRICTLY CONTRAINDICATED in pregnancy, kidney inflammation, and heart/kidney failure edema. Parsley leaf is very rich in vitamin K (interacts with warfarin) and belongs to Apiaceae (allergy and UV phototoxicity risk).',
  p_faq_safety_fr := 'Hors usage culinaire, le persil médicinal (surtout graines et huile essentielle à apiol/myristicine) est strictement contre-indiqué pendant la grossesse et en cas de néphrite ou d''insuffisance cardiaque/rénale. Les feuilles riches en vitamine K interagissent avec la warfarine.',
  p_faq_dosage_en := 'Culinary amounts as food; medicinal adult (18+) Commission E ceiling for herb/root is 6 g/day with ample water. Never ingest parsley seed oil or concentrated apiol extracts.',
  p_faq_dosage_fr := 'Usage culinaire alimentaire ; plafond médicinal adulte (18+) de 6 g/jour de plante/racine en infusion. Ne jamais ingérer l''huile essentielle de graine.',
  p_review_note := 'Separated culinary leaf from toxic apiol/myristicin seed oil; added vitamin K/warfarin & kidney/pregnancy bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'yarrow',
  p_dosage_en := 'EMA HMPC (Millefolii herba, adults & adolescents >=12 yrs): 2–4 g dried aerial herb in 250 mL boiling water 3–4 times daily between meals (or 100 g dried herb per sitz bath) for <=2 weeks.',
  p_dosage_fr := 'EMA HMPC (Millefolii herba, >=12 ans) : 2 à 4 g de sommités fleuries séchées dans 250 mL d''eau bouillante 3 à 4 fois/jour (<=2 semaines).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC CONTRAINDICATION: Hypersensitivity to yarrow (Achillea millefolium) or other Asteraceae (ragweed, chrysanthemum, daisy, marigold) plants.',
    'CONTRAINDICATED IN PREGNANCY AND BREASTFEEDING (EMA HMPC: insufficient safety data plus traditional emmenagogue/thujone-trace concerns) and not recommended in children under 12 years.',
    'Use caution with anticoagulants/antiplatelets, sedatives, or antihypertensives, and stop >=2 weeks before surgery; never ingest yarrow essential oil.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDICATION EMA HMPC : allergie à l''achillée millefeuille ou aux Astéracées.',
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE ET L''ALLAITEMENT et déconseillé avant 12 ans.',
    'Prudence avec anticoagulants/antiagrégants, sédatifs et avant chirurgie ; ne jamais ingérer l''huile essentielle.'
  ],
  p_faq_safety_en := 'Yarrow (Achillea millefolium) is contraindicated by EMA in Asteraceae/ragweed allergy, pregnancy, breastfeeding, and children under 12 years. Use caution with blood thinners or before surgery and never ingest yarrow essential oil.',
  p_faq_safety_fr := 'L''achillée millefeuille est contre-indiquée en cas d''allergie aux Astéracées, de grossesse, d''allaitement et avant 12 ans ; prudence avec les anticoagulants et ne pas ingérer l''huile essentielle.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs): 2–4 g dried yarrow herb steeped in 250 mL boiling water 3–4 times daily for <=2 weeks.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : 2 à 4 g de plante séchée en infusion 3 à 4 fois/jour pendant <=2 semaines.',
  p_review_note := 'Aligned yarrow with EMA Millefolii herba monograph (pregnancy/lactation/<12y/Asteraceae)'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'horsetail-equisetum',
  p_dosage_en := 'EMA HMPC (Equiseti herba — Equisetum arvense, adults & adolescents >=12 yrs, <=2–4 weeks): 2–3 g dried sterile aerial stems boiled/infused 3–4 times daily with abundant water (ensure verified Equisetum arvense free of toxic marsh horsetail E. palustre).',
  p_dosage_fr := 'EMA HMPC (Equiseti herba — Equisetum arvense, >=12 ans, <=2–4 semaines) : 2 à 3 g de tiges stériles séchées en infusion/décoction 3 à 4 fois/jour avec hydratation abondante (vérifier l''absence de prêle des marais E. palustre toxique).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC CONTRAINDICATION: Do NOT use horsetail for urinary flushing in conditions requiring reduced fluid intake (e.g., severe cardiac or renal disease / edema).',
    'PREGNANCY, LACTATION & AGE: Not recommended during pregnancy, breastfeeding, or in children under 12 years; contains trace nicotine and thiaminase enzyme (can deplete vitamin B1 / thiamine in alcohol use disorder or prolonged high-dose use).',
    'INTERACTIONS & ADULTERATION: Can alter lithium clearance (lithium toxicity risk) and potassium balance (caution with digoxin, loop/thiazide diuretics, corticosteroids). Never confuse Equisetum arvense with toxic marsh horsetail (Equisetum palustre, containing palustrine alkaloids).'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDICATION EMA HMPC : ne pas utiliser en cas de restriction hydrique médicale (insuffisance cardiaque ou rénale sévère).',
    'GROSSESSE, ALLAITEMENT ET THIAMINASE : déconseillé pendant la grossesse, l''allaitement et avant 12 ans ; contient des traces de nicotine et une thiaminase (risque de carence en vitamine B1).',
    'INTERACTIONS ET CONFUSION : risque d''accumulation de lithium et de perte potassique (digoxine, diurétiques) ; ne jamais confondre avec la prêle des marais (Equisetum palustre), toxique.'
  ],
  p_faq_safety_en := 'Horsetail (Equisetum arvense) is contraindicated by EMA in severe heart or kidney disease requiring fluid restriction and is not recommended in pregnancy, breastfeeding, or under 12. It may raise lithium levels, deplete potassium (risk with digoxin/diuretics) and vitamin B1 (thiaminase), and must never be confused with toxic marsh horsetail (E. palustre).',
  p_faq_safety_fr := 'La prêle des champs est contre-indiquée en cas d''insuffisance cardiaque/rénale avec restriction hydrique et déconseillée pendant la grossesse, l''allaitement et avant 12 ans. Risques d''interaction avec lithium, digoxine et diurétiques, de carence en vitamine B1 et de confusion avec Equisetum palustre toxique.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs, <=2–4 weeks): 2–3 g dried Equisetum arvense herb as infusion/decoction 3–4 times daily with abundant water.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans, <=2–4 semaines) : 2 à 3 g d''Equisetum arvense séché en infusion/décoction 3 à 4 fois/jour avec eau abondante.',
  p_review_note := 'Enforced EMA fluid-restriction, thiaminase, E. palustre adulteration, lithium/digoxin & pregnancy bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'juniper-communis',
  p_dosage_en := 'EMA HMPC (Juniperi galbulus — crushed juniper BERRY, adults >=18 yrs, SHORT-TERM <=2 WEEKS ONLY): 2 g crushed dried berry in 150 mL boiling water 2–3 times daily (or chewed berries starting at 1 berry 3×/day up to max 5 berries 3×/day) with abundant water. Do NOT confuse with juniper essential oil or Oil of Cade (Juniperus oxycedrus).',
  p_dosage_fr := 'EMA HMPC (Juniperi galbulus — BAIE de genièvre écrasée, adultes >=18 ans, COURT TERME <=2 SEMAINES UNIQUEMENT) : 2 g de baies écrasées en infusion 2 à 3 fois/jour avec hydratation abondante. Ne pas confondre avec l''huile essentielle ni l''huile de cade (J. oxycedrus).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC CONTRAINDICATION (KIDNEY DISEASE): Strictly contraindicated in severe renal disease, infectious interstitial nephritis, pyelitis, pyelonephritis, and conditions requiring reduced fluid intake (severe cardiac/renal disease); limit continuous use strictly to <=2 weeks.',
    'CONTRAINDICATED IN PREGNANCY, BREASTFEEDING, AND UNDER 18 YEARS (uterine-stimulant/abortifacient concerns and renal irritation).',
    'Do NOT ingest undiluted juniper essential oil (nephrotoxic/hepatotoxic) and do not confuse Juniperus communis berries with carcinogenic Oil of Cade (Juniperus oxycedrus tar); monitor blood glucose and blood pressure with medications.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDICATION EMA HMPC (REINS) : strictement contre-indiqué en cas d''insuffisance rénale sévère, néphrite, pyélonéphrite ou restriction hydrique ; limiter strictement à <=2 semaines.',
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE, L''ALLAITEMENT ET AVANT 18 ANS.',
    'Ne jamais ingérer l''huile essentielle pure et ne pas confondre avec l''huile de cade (Juniperus oxycedrus).'
  ],
  p_faq_safety_en := 'Medicinal juniper berry (Juniperus communis) is limited by EMA to <=2 weeks and is strictly contraindicated in kidney disease/nephritis, severe heart/kidney fluid restriction, pregnancy, breastfeeding, and under 18 years. Never ingest undiluted juniper oil or confuse with Oil of Cade (J. oxycedrus).',
  p_faq_safety_fr := 'La baie de genièvre médicinale est limitée à 2 semaines maximum et strictement contre-indiquée en cas de maladie rénale/néphrite, restriction hydrique, grossesse, allaitement et avant 18 ans. Ne jamais ingérer l''huile essentielle.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs, <=2 weeks max): 2 g crushed dried juniper berries steeped in 150 mL boiling water 2–3 times daily with plenty of water (not essential oil).',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans, <=2 semaines max) : 2 g de baies écrasées en infusion 2 à 3 fois/jour avec hydratation abondante.',
  p_review_note := 'Fixed EMA Juniperi galbulus 2-week berry dose, kidney/pregnancy/<18 bans & Oil of Cade disambiguation'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'schisandra',
  p_desc_en := 'Schisandra (Schisandra chinensis (Turcz.) Baill., Schisandraceae) fruit is an East Asian adaptogenic botanical covered by Health Canada''s traditional monograph. Clinically, schisandra is a POTENT modulator of CYP3A4 and P-glycoprotein that dramatically elevates tacrolimus and cyclosporine blood levels (documented tacrolimus AUC increases of +126–343% in human trials), can reduce warfarin levels via CYP induction, and lowers serum ALT/AST—potentially masking underlying drug-induced liver injury (MSKCC).',
  p_desc_fr := 'La baie de schisandra (Schisandra chinensis, Schisandracées) est une plante traditionnelle d''Asie de l''Est. Sur le plan clinique, le schisandra module fortement le CYP3A4 et la glycoprotéine P : il augmente massivement les taux sanguins de tacrolimus (+126 à +343 % d''ASC) et de ciclosporine, peut diminuer l''effet de la warfarine par induction CYP et abaisse les transaminases ALT/AST, risquant de masquer une toxicité hépatique (MSKCC).',
  p_dosage_en := 'Health Canada Traditional Monograph (adults >=18 yrs): 1.5–6 g/day dried fruit (or 500–1,500 mg/day standardized extract); NEVER combine with tacrolimus, cyclosporine, or narrow-therapeutic-index CYP3A4 substrates.',
  p_dosage_fr := 'Monographie Santé Canada (adultes >=18 ans) : 1,5 à 6 g/jour de fruits séchés (ou 500 à 1 500 mg/jour d''extrait standardisé) ; NE JAMAIS associer au tacrolimus, à la ciclosporine ou aux substrats CYP3A4 à marge étroite.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'MAJOR TRANSPLANT / CYP3A4 INTERACTION: Markedly increases tacrolimus (AUC +126–343%), cyclosporine, sirolimus, and midazolam levels via CYP3A4/P-gp inhibition—risk of acute nephrotoxicity and drug toxicity; may also alter warfarin INR via CYP induction.',
    'MSKCC LAB-MASKING WARNING: Schisandra can lower serum ALT/AST enzymes without resolving underlying pathology, potentially masking drug-induced liver injury.',
    'CONTRAINDICATED IN PREGNANCY (uterine stimulant), breastfeeding, children, epilepsy, GERD/peptic ulcers, and elevated intracranial pressure.'
  ],
  p_contraindications_fr := ARRAY[
    'INTERACTION MAJEURE GREFFE / CYP3A4 : augmente fortement les taux de tacrolimus (+126 à +343 % d''ASC), ciclosporine, sirolimus et midazolam (risque de néphrotoxicité) ; peut aussi modifier l''INR sous warfarine.',
    'ALERTE MSKCC : peut abaisser les transaminases ALT/AST et masquer une hépatotoxicité sous-jacente.',
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE (stimulant utérin), l''allaitement, chez l''enfant, en cas d''épilepsie, de RGO/ulcère ou d''hypertension intracrânienne.'
  ],
  p_faq_safety_en := 'Schisandra is contraindicated in pregnancy (uterine stimulation), breastfeeding, epilepsy, peptic ulcer/GERD, and high intracranial pressure. It causes major drug interactions—raising tacrolimus AUC by +126–343% and cyclosporine/midazolam levels via CYP3A4/P-gp, potentially reducing warfarin via CYP induction—and can mask liver injury by lowering ALT/AST (MSKCC).',
  p_faq_safety_fr := 'Le schisandra est contre-indiqué pendant la grossesse, l''allaitement, en cas d''épilepsie ou d''ulcère/RGO. Il augmente fortement les taux de tacrolimus (+126–343 % d''ASC) et de ciclosporine (CYP3A4/P-gp), peut réduire la warfarine et masquer une atteinte hépatique en abaissant ALT/AST.',
  p_faq_dosage_en := 'Health Canada adult (18+) monograph: 1.5–6 g/day dried fruit (or 500–1,500 mg/day extract) ONLY after screening for CYP3A4/P-gp/transplant/warfarin interactions.',
  p_faq_dosage_fr := 'Santé Canada (adultes 18+) : 1,5 à 6 g/jour de fruit séché (ou 500–1 500 mg/jour d''extrait) après vérification stricte des interactions CYP3A4/P-gp.',
  p_review_note := 'Removed self-damning intro admission; added tacrolimus +126-343% AUC, ALT/AST masking & pregnancy/epilepsy bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'guarana-seed',
  p_dosage_en := 'EMA HMPC (Paulliniae semen, adults >=18 yrs): 450 mg–1 g powdered seed up to 3–5 times daily (max 3 g seed/day). Because guarana seeds contain 2.5–6% caffeine (2–4× coffee beans), count ALL guarana caffeine toward Health Canada/FDA daily limits (<=400 mg/day total caffeine for healthy adults; avoid in pregnancy/lactation/children).',
  p_dosage_fr := 'EMA HMPC (Paulliniae semen, adultes >=18 ans) : 450 mg à 1 g de poudre jusqu''à 3–5 fois/jour (max 3 g/jour). Le guarana contenant 2,5 à 6 % de caféine, comptabiliser toute la caféine dans la limite quotidienne adulte (<=400 mg/jour).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'HIGH-CAFFEINE STIMULANT WARNING (EMA HMPC): Guarana seeds contain 2.5–6% caffeine—avoid in hypertension, cardiac arrhythmias, severe cardiovascular disease, hyperthyroidism, peptic ulcers, anxiety/panic disorders, and insomnia.',
    'EMA HMPC: Not recommended during pregnancy, breastfeeding (caffeine transfers into breast milk), or in children/adolescents under 18 years.',
    'Avoid combining with other caffeine sources, ephedra/bitter orange (synephrine), MAOIs, stimulants, or lithium (caffeine alters lithium levels); botanical family is Sapindaceae, not Asteraceae.'
  ],
  p_contraindications_fr := ARRAY[
    'STIMULANT RICHE EN CAFÉINE (EMA HMPC, 2,5 à 6 %) : éviter en cas d''HTA, arythmies, cardiopathie, hyperthyroïdie, ulcère digestif, anxiété ou insomnie.',
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et chez les moins de 18 ans.',
    'Ne pas cumuler avec caféine, orange amère (synéphrine), IMAO, stimulants ou lithium ; famille Sapindacées (non Astéracées).'
  ],
  p_faq_safety_en := 'Guarana seed is a potent caffeine source (2.5–6% caffeine) and is not recommended by EMA during pregnancy, breastfeeding, or under 18 years. Avoid in hypertension, arrhythmias, hyperthyroidism, anxiety, or peptic ulcers, and never stack with caffeine, bitter orange/synephrine, stimulants, or MAOIs.',
  p_faq_safety_fr := 'Le guarana (2,5 à 6 % de caféine) est déconseillé par l''EMA pendant la grossesse, l''allaitement et avant 18 ans ; éviter en cas d''HTA, arythmie, hyperthyroïdie, anxiété, ulcère ou avec stimulants/IMAO/lithium.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs): 450 mg–1 g powdered seed up to 3–5×/day (max 3 g/day), keeping total daily caffeine from all sources <=400 mg/day.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : 450 mg à 1 g de poudre jusqu''à 3–5×/jour (max 3 g/jour), sans dépasser 400 mg/jour de caféine totale.',
  p_review_note := 'Enforced EMA Paulliniae semen caffeine limits, CV/pregnancy/<18 bans & Sapindaceae taxonomy'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'angelica-root',
  p_dosage_en := 'Health Canada / Commission E (Angelica archangelica root, adults >=18 yrs): 1.5–4.5 g/day dried root as infusion/decoction (typically 1.5 g three times daily) for mild dyspepsia; avoid prolonged UV sun exposure during use.',
  p_dosage_fr := 'Santé Canada / Commission E (racine d''Angelica archangelica, adultes >=18 ans) : 1,5 à 4,5 g/jour de racine séchée en infusion/décoction ; éviter l''exposition prolongée aux UV.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'FURANOCOUMAINS & PHYTOPHOTODERMATITIS: Contains psoralens/bergapten that cause severe UV sunburn/blistering—avoid prolonged sunlight or tanning beds during internal or topical use.',
    'CONTRAINDICATED IN PREGNANCY AND BREASTFEEDING (traditional emmenagogue/uterotonic concerns and furanocoumarin genotoxicity); avoid in children under 18.',
    'Contraindicated in active peptic/duodenal ulcers, Apiaceae allergy, and bleeding disorders; use caution with warfarin/anticoagulants (coumarins) and photosensitizing drugs.'
  ],
  p_contraindications_fr := ARRAY[
    'FURANOCOUMARINES ET PHOTOTOXICITÉ : risque de brûlures/cloques aux UV — éviter soleil intense et cabines UV pendant l''utilisation.',
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE, L''ALLAITEMENT ET AVANT 18 ANS.',
    'Contre-indiqué en cas d''ulcère gastroduodénal actif ou d''allergie aux Apiacées ; prudence avec warfarine/anticoagulants et médicaments photosensibilisants.'
  ],
  p_faq_safety_en := 'Angelica root (Angelica archangelica) contains phototoxic furanocoumarins (avoid intense UV/sunlight) and coumarins (caution with warfarin/anticoagulants). It is contraindicated in pregnancy, breastfeeding, children under 18, active peptic ulcers, and Apiaceae allergy.',
  p_faq_safety_fr := 'La racine d''angélique contient des furanocoumarines phototoxiques (éviter les UV) et des coumarines (prudence sous warfarine). Contre-indiquée pendant la grossesse, l''allaitement, avant 18 ans, en cas d''ulcère actif ou d''allergie aux Apiacées.',
  p_faq_dosage_en := 'Commission E / Health Canada adult (18+) dose: 1.5–4.5 g/day dried root (1.5 g 3×/day as infusion) for mild digestive complaints; avoid UV exposure.',
  p_faq_dosage_fr := 'Commission E / Santé Canada (adultes 18+) : 1,5 à 4,5 g/jour de racine séchée en infusion ; éviter l''exposition UV.',
  p_review_note := 'Enforced furanocoumarin phototoxicity, warfarin/coumarin, ulcer & pregnancy/lactation bans on angelica-root'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'bergamot-orange',
  p_dosage_en := 'Clinical lipid studies use standardized, BERGAPTEN-FREE (furanocoumarin-free) bergamot polyphenol fraction (BPF) 500–1,000 mg/day in adults >=18 yrs; NEVER ingest cold-pressed bergamot essential oil and do NOT apply non-bergapten-free oil to sun-exposed skin.',
  p_dosage_fr := 'Les études cliniques lipidiques utilisent un extrait polyphénolique standardisé SANS BERGAPTÈNE (BPF) à 500–1 000 mg/jour chez l''adulte (>=18 ans) ; ne jamais ingérer l''huile essentielle pressée à froid ni l''appliquer avant exposition solaire.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'SEVERE PHOTOTOXICITY (BERGAPTEN / 5-MOP): Cold-pressed bergamot oil is strongly phototoxic and causes severe UV blistering/hyperpigmentation (berloque dermatitis)—use ONLY bergapten-free (FCF) products topically before sun exposure, and avoid with photosensitizing drugs.',
    'POTASSIUM-CHANNEL & NEUROTOXICITY AT EXCESS INTAKE: Very high chronic intake of bergamot-flavored Earl Grey tea (>4 L/day) has been linked to muscle cramps, fasciculations, and paresthesias; avoid medicinal extracts during pregnancy, breastfeeding, and in children.',
    'Use caution with CYP3A4 substrates (bergamottin in whole juice/oil inhibits CYP3A4 like grapefruit), statins, and antidiabetic drugs (additive hypoglycemia).'
  ],
  p_contraindications_fr := ARRAY[
    'PHOTOTOXICITÉ SÉVÈRE (BERGAPTÈNE) : l''huile essentielle pressée à froid provoque de graves brûlures aux UV (dermite en breloque) — n''utiliser que des formes sans furanocoumarines (FCF) avant le soleil.',
    'Éviter les extraits médicinaux pendant la grossesse, l''allaitement et chez l''enfant ; l''excès extrême d''huile de bergamote (ex. >4 L/jour de thé Earl Grey) a provoqué crampes et paresthésies.',
    'Prudence avec les substrats CYP3A4 (bergamottine), statines, antidiabétiques et médicaments photosensibilisants.'
  ],
  p_faq_safety_en := 'Cold-pressed bergamot oil contains bergapten and causes severe UV blistering (phytophotodermatitis)—never apply before sun exposure unless certified bergapten-free (FCF), and never swallow essential oil. Avoid concentrated extracts during pregnancy, breastfeeding, and in children, and use caution with CYP3A4 drugs, photosensitizers, and diabetes medications.',
  p_faq_safety_fr := 'L''huile de bergamote pressée à froid est fortement phototoxique aux UV (bergaptène) et ne doit pas être ingérée ni appliquée avant le soleil sauf forme sans bergaptène (FCF). Éviter les extraits pendant la grossesse, l''allaitement et chez l''enfant ; prudence avec substrats CYP3A4 et photosensibilisants.',
  p_faq_dosage_en := 'Adult clinical studies use bergapten-free bergamot polyphenol extract (BPF) 500–1,000 mg/day (never ingest cold-pressed bergamot essential oil).',
  p_faq_dosage_fr := 'Études adultes : extrait polyphénolique sans bergaptène (BPF) 500 à 1 000 mg/jour (ne jamais ingérer l''huile essentielle).',
  p_review_note := 'Added bergapten UV phototoxicity, CYP3A4 bergamottin, Earl-Grey cramp toxicity & pregnancy cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'hyssop-herb',
  p_desc_en := 'Hyssop (Hyssopus officinalis L., Lamiaceae) is an aromatic Mediterranean herb whose essential oil is rich in pinocamphone and isopinocamphone—convulsant monoterpene ketones capable of triggering tonic-clonic seizures in humans (including at modest essential-oil doses and in children). No authoritative EMA or Health Canada monograph establishes a safe therapeutic oral dose for hyssop.',
  p_desc_fr := 'L''hysope officinale (Hyssopus officinalis L., Lamiacées) renferme une huile essentielle riche en pinocamphone et isopinocamphone, cétones neurotoxiques pouvant déclencher des crises convulsives chez l''humain (y compris chez l''enfant). Aucune monographie EMA ou Santé Canada n''établit de posologie orale sûre.',
  p_dosage_en := 'No authoritative EMA or Health Canada safe oral therapeutic dose is established for Hyssopus officinalis; NEVER ingest hyssop essential oil (convulsant pinocamphone/isopinocamphone).',
  p_dosage_fr := 'Aucune posologie orale sûre EMA/Santé Canada n''est établie pour l''hysope ; NE JAMAIS ingérer d''huile essentielle d''hysope (pinocamphone convulsivante).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'SEIZURE / NEUROTOXICITY HAZARD: Hyssop essential oil contains pinocamphone and isopinocamphone, which have caused human tonic-clonic seizures (as little as 2–3 drops in a child or 10–30 drops in an adult)—STRICTLY CONTRAINDICATED in epilepsy/seizure history, children, and anyone taking anticonvulsants or seizure-threshold-lowering drugs.',
    'CONTRAINDICATED IN PREGNANCY AND BREASTFEEDING (emmenagogue/abortifacient and neurotoxic ketone risks).',
    'Never ingest undiluted essential oil; avoid in Lamiaceae allergy.'
  ],
  p_contraindications_fr := ARRAY[
    'DANGER CONVULSIF / NEUROTOXICITÉ : la pinocamphone et l''isopinocamphone de l''huile essentielle ont provoqué des crises convulsives (dès quelques gouttes chez l''enfant) — STRICTEMENT CONTRE-INDIQUÉ en cas d''épilepsie, chez l''enfant et sous antiépileptiques.',
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE ET L''ALLAITEMENT.',
    'Ne jamais ingérer l''huile essentielle.'
  ],
  p_faq_safety_en := 'Hyssop essential oil contains convulsant pinocamphone and isopinocamphone and has caused human seizures—it is strictly contraindicated in epilepsy/seizure history, children, pregnancy, and breastfeeding. Never ingest hyssop essential oil.',
  p_faq_safety_fr := 'L''huile essentielle d''hysope contient de la pinocamphone convulsivante : strictement contre-indiquée en cas d''épilepsie, chez l''enfant, pendant la grossesse et l''allaitement. Ne jamais ingérer l''huile essentielle.',
  p_faq_dosage_en := 'No verified safe oral therapeutic dose is established for hyssop; NEVER ingest hyssop essential oil.',
  p_faq_dosage_fr := 'Aucune dose orale sûre n''est établie pour l''hysope ; ne jamais ingérer l''huile essentielle.',
  p_review_note := 'Removed self-contradictory intro; added pinocamphone seizure neurotoxicity, epilepsy, pediatric & pregnancy bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'meadowsweet',
  p_dosage_en := 'EMA HMPC (Filipendulae ulmariae flos / herba, adults >=18 yrs ONLY): 1.5–6 g dried flower or herb as herbal infusion up to 3 times daily (max 6 g/day flower or 18 g/day herb) for supportive relief of common cold or minor joint pain; consult a doctor if symptoms persist >1 week or fever >39 °C.',
  p_dosage_fr := 'EMA HMPC (Filipendulae ulmariae flos/herba, adultes >=18 ans UNIQUEMENT) : 1,5 à 6 g de fleurs/sommités séchées en infusion (max 6 g/jour de fleurs) ; consulter si les symptômes persistent >1 semaine.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN SALICYLATE/ASPIRIN ALLERGY & UNDER 18 YEARS (EMA HMPC): Meadowsweet (Filipendula ulmaria, Rosaceae) contains salicylates—do NOT use in aspirin/NSAID allergy, aspirin-sensitive asthma, or in children/adolescents under 18 years (Reye''s syndrome risk during viral illness).',
    'NOT RECOMMENDED IN PREGNANCY OR BREASTFEEDING (salicylate fetal/ductus arteriosus and bleeding risks).',
    'Avoid in active peptic ulcer, bleeding disorders, or alongside warfarin, DOACs, aspirin, antiplatelets, NSAIDs, or methotrexate; botanical family is Rosaceae, not Asteraceae.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ EN CAS D''ALLERGIE AUX SALICYLÉS/ASPIRINE ET AVANT 18 ANS (EMA HMPC) : la reine-des-prés contient des dérivés salicylés (risque de syndrome de Reye chez l''enfant/adolescent et de bronchospasme chez l''asthmatique sensible aux AINS).',
    'DÉCONSEILLÉ PENDANT LA GROSSESSE ET L''ALLAITEMENT.',
    'Éviter en cas d''ulcère gastroduodénal, de trouble hémorragique ou avec warfarine, AOD, aspirine, AINS ou méthotrexate ; famille Rosacées (non Astéracées).'
  ],
  p_faq_safety_en := 'Meadowsweet (Filipendula ulmaria) contains salicylates and is contraindicated by EMA in aspirin/salicylate allergy, aspirin-sensitive asthma, and children/adolescents under 18 years (Reye''s syndrome risk). Avoid in pregnancy, breastfeeding, active peptic ulcers, and alongside anticoagulants or NSAIDs.',
  p_faq_safety_fr := 'La reine-des-prés contient des salicylés : contre-indiquée en cas d''allergie à l''aspirine, d''asthme aux AINS et avant 18 ans (syndrome de Reye). Éviter pendant la grossesse, l''allaitement, en cas d''ulcère ou avec anticoagulants/AINS.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs) infusion: 1.5–6 g dried meadowsweet flowers/herb per day (max 6 g/day flower) for <=1 week; not for under 18.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : 1,5 à 6 g/jour de fleurs/sommités en infusion pendant <=1 semaine ; interdit avant 18 ans.',
  p_review_note := 'Enforced EMA salicylate, <18 Reye''s syndrome, aspirin-asthma, pregnancy & Rosaceae taxonomy'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'black-walnut',
  p_dosage_en := 'No authoritative EMA or Health Canada oral therapeutic dose is established for black walnut hull (Juglans nigra, Juglandaceae); high juglone/tannin extracts lack clinical trial support and should NEVER be taken long-term or internally in pregnancy/children.',
  p_dosage_fr := 'Aucune posologie orale thérapeutique EMA ou Santé Canada n''est établie pour le brou de noyer noir (Juglans nigra, Juglandacées) ; riche en juglone et tanins, éviter l''usage interne prolongé.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'JUGLONE & HIGH-TANNIN TOXICITY: Black walnut green hulls contain juglone (mutagenic/cytotoxic naphthoquinone) and high tannins—long-term or high-dose oral use risks GI irritation, liver/kidney strain, and mucosal injury; topical juglone stains skin and causes contact dermatitis.',
    'CONTRAINDICATED IN PREGNANCY, BREASTFEEDING, CHILDREN, AND TREE-NUT ALLERGY (Juglandaceae — NOT Oleaceae).',
    'ORAL DRUG BINDING: High tannins bind iron, alkaloids, and oral medications—separate any oral use by >=2 hours; do not use black walnut to self-treat intestinal parasites instead of prescribed antiparasitic therapy.'
  ],
  p_contraindications_fr := ARRAY[
    'TOXICITÉ DE LA JUGLONE ET DES TANINS : le brou vert contient de la juglone (naphtoquinone cytotoxique/mutagène) et des tanins concentrés ; éviter tout usage interne prolongé.',
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE, L''ALLAITEMENT, CHEZ L''ENFANT ET EN CAS D''ALLERGIE AUX NOIX (Juglandacées, non Oléacées).',
    'Les tanins réduisent l''absorption du fer et des médicaments oraux (espacer >=2 h) ; ne pas remplacer un antiparasitaire prescrit.'
  ],
  p_faq_safety_en := 'Black walnut hull (Juglans nigra) contains juglone and high tannins and is contraindicated in pregnancy, breastfeeding, children, and walnut/tree-nut allergy. Avoid prolonged internal use (GI/liver/kidney irritation), separate from oral medications by >=2 hours, and never substitute for prescribed antiparasitic drugs.',
  p_faq_safety_fr := 'Le brou de noyer noir contient de la juglone et des tanins élevés : contre-indiqué pendant la grossesse, l''allaitement, chez l''enfant et en cas d''allergie aux noix. Éviter l''usage oral prolongé et espacer >=2 h des médicaments.',
  p_faq_dosage_en := 'No verified EMA or Health Canada oral dose is established for black walnut hull; avoid prolonged internal supplementation.',
  p_faq_dosage_fr := 'Aucune posologie orale vérifiée EMA/Santé Canada pour le brou de noyer noir ; éviter la prise prolongée.',
  p_review_note := 'Added juglone mutagenicity/tannin drug-binding, pregnancy/nut-allergy bans & corrected Juglandaceae taxonomy'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'white-oak-bark',
  p_dosage_en := 'EMA HMPC (Quercus cortex — oak bark, adults >=18 yrs): (1) Short-term oral symptomatic mild diarrhea ONLY: 3 g dried bark/day as decoction for <=3 days; (2) Cutaneous/oromucosal/sitz-bath use: 20 g bark boiled in 1 L water (or 5 g/L full bath) for <=1–2 weeks. Separate oral use >=2 hours from all medications.',
  p_dosage_fr := 'EMA HMPC (Quercus cortex, adultes >=18 ans) : (1) Diarrhée légère aiguë uniquement : 3 g d''écorce/jour en décoction pendant <=3 jours ; (2) Usage externe/gargarisme/bain de siège : 20 g/L d''eau (<=1–2 semaines). Espacer >=2 h de tout médicament oral.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'ORAL DRUG & MINERAL BINDING (EMA HMPC): Very high tannin content reduces absorption of iron, alkaloids, and oral prescription medications—separate oral oak bark from ALL oral drugs by >=2 hours and limit oral use strictly to <=3 days.',
    'EMA HMPC: Not recommended during pregnancy, breastfeeding, or in children/adolescents under 18 years; avoid full baths in extensive skin damage, acute skin inflammation, fever, heart failure, or severe hypertension.',
    'Consult a physician immediately for bloody/febrile diarrhea; botanical family is Fagaceae, not Asteraceae.'
  ],
  p_contraindications_fr := ARRAY[
    'FIXATION DES MÉDICAMENTS PAR LES TANINS (EMA HMPC) : espacer la voie orale d''au moins 2 heures de tout médicament ou supplément de fer, et limiter strictement la prise orale à <=3 jours.',
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et avant 18 ans ; éviter les bains complets en cas de plaies étendues, fièvre, insuffisance cardiaque ou HTA sévère.',
    'Consulter en cas de diarrhée fébrile ou sanglante ; famille Fagacées (non Astéracées).'
  ],
  p_faq_safety_en := 'Oak bark (Quercus alba / Quercus cortex) is very high in tannins—limit oral diarrhea use strictly to <=3 days, separate from ALL oral drugs by >=2 hours, and avoid in pregnancy, breastfeeding, and under 18 years (EMA). Seek care for bloody/febrile diarrhea.',
  p_faq_safety_fr := 'L''écorce de chêne blanc, très riche en tanins, est limitée à <=3 jours par voie orale, espacée d''au moins 2 heures de tout médicament, et déconseillée pendant la grossesse, l''allaitement et avant 18 ans.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs): oral mild diarrhea 3 g/day decoction for <=3 days max; external/gargle/sitz bath 20 g/L water for <=1–2 weeks.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : voie orale 3 g/jour <=3 jours max ; usage externe/bain de siège 20 g/L <=1–2 semaines.',
  p_review_note := 'Enforced EMA Quercus cortex <=3-day oral cap, >=2h drug-binding, pregnancy/<18 bans & Fagaceae taxonomy'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'carthamus-tinctorius',
  p_desc_en := 'Safflower flower (Carthamus tinctorius L., Asteraceae; Hong Hua) is covered by WHO Monographs Vol. 3 (Flos Carthami)—distinct from culinary safflower seed cooking oil. Medicinal safflower flowers inhibit platelet aggregation and stimulate uterine contractions, so they are STRICTLY CONTRAINDICATED in pregnancy and hemorrhagic disorders; historical 19th-century mentions of treating infant measles or scarlet fever are obsolete and unsafe.',
  p_desc_fr := 'La fleur de carthame (Carthamus tinctorius L., Astéracées ; Hong Hua) est couverte par la monographie OMS Vol. 3 — distincte de l''huile alimentaire de graines de carthame. Les fleurs médicinales inhibent l''agrégation plaquettaire et stimulent l''utérus : elles sont STRICTEMENT CONTRE-INDIQUÉES pendant la grossesse et en cas de saignement ; les anciens usages pédiatriques (rougeole/scarlatine) sont obsolètes et dangereux.',
  p_dosage_en := 'WHO Monographs Vol. 3 (Flos Carthami, adults >=18 yrs ONLY): 3–9 g/day dried flowers as decoction/infusion (distinct from culinary safflower seed oil); strictly contraindicated in pregnancy and children.',
  p_dosage_fr := 'OMS Monographies Vol. 3 (Flos Carthami, adultes >=18 ans UNIQUEMENT) : 3 à 9 g/jour de fleurs séchées en décoction/infusion (distincte de l''huile culinaire) ; strictement contre-indiqué pendant la grossesse et chez l''enfant.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'STRICTLY CONTRAINDICATED IN PREGNANCY (WHO Vol. 3): Safflower flowers stimulate uterine contractions and can induce miscarriage; avoid during breastfeeding and in infants/children (obsolete measles/scarlet-fever folklore is dangerous).',
    'BLEEDING & ANTICOAGULANT CONTRAINDICATION (WHO Vol. 3): Contraindicated in hemorrhagic diseases, active peptic ulcers, heavy menstrual bleeding, and alongside warfarin, DOACs, aspirin, clopidogrel, or NSAIDs; stop >=2 weeks before surgery.',
    'Contraindicated in Asteraceae (ragweed, chrysanthemum, daisy) allergy.'
  ],
  p_contraindications_fr := ARRAY[
    'STRICTEMENT CONTRE-INDIQUÉ PENDANT LA GROSSESSE (OMS Vol. 3) : stimule les contractions utérines (risque de fausse couche) ; éviter pendant l''allaitement et chez les enfants.',
    'CONTRE-INDICATION HÉMORRAGIQUE (OMS Vol. 3) : troubles de la coagulation, ulcères, règles abondantes et association aux anticoagulants/antiagrégants (arrêt >=2 semaines avant chirurgie).',
    'Contre-indiqué en cas d''allergie aux Astéracées.'
  ],
  p_faq_safety_en := 'Medicinal safflower flowers (Carthamus tinctorius) are STRICTLY CONTRAINDICATED in pregnancy (uterine stimulant/miscarriage risk), breastfeeding, children, bleeding disorders, heavy menses, active ulcers, and Asteraceae allergy. Avoid with anticoagulants/antiplatelets and stop >=2 weeks before surgery.',
  p_faq_safety_fr := 'Les fleurs médicinales de carthame sont strictement contre-indiquées pendant la grossesse (stimulant utérin), l''allaitement, chez l''enfant, en cas de troubles hémorragiques, d''ulcère ou d''allergie aux Astéracées ; éviter avec les anticoagulants.',
  p_faq_dosage_en := 'WHO Vol. 3 adult (18+) dose for dried Flos Carthami flowers: 3–9 g/day as decoction/infusion (distinct from culinary safflower seed oil).',
  p_faq_dosage_fr := 'OMS Vol. 3 (adulte 18+, fleurs séchées) : 3 à 9 g/jour en décoction/infusion.',
  p_review_note := 'Removed infant measles/scarlet-fever use; enforced WHO Vol. 3 pregnancy uterine & bleeding contraindications'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'melilot',
  p_dosage_en := 'EMA HMPC (Meliloti herba — Melilotus officinalis, adults >=18 yrs ONLY): oral infusion/extracts supplying 3–30 mg coumarin/day (typically 1–2 g dried herb in 150 mL boiling water 2–3×/day, staying within EFSA coumarin safety guidance) for minor venous insufficiency symptoms; or topical poultice/ointment for bruises/sprains.',
  p_dosage_fr := 'EMA HMPC (Meliloti herba, adultes >=18 ans UNIQUEMENT) : 1 à 2 g de sommités fleuries en infusion 2 à 3 fois/jour (apportant 3 à 30 mg/jour de coumarine selon la monographie) pour l''insuffisance veineuse légère, ou usage externe sur contusions.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'COUMARIN HEPATOTOXICITY & BLEEDING HAZARD (EMA HMPC): Melilot contains coumarin (and moldy/improperly dried melilot forms dicoumarol, a potent anticoagulant)—contraindicated in liver disease/elevated transaminases, bleeding disorders, or with anticoagulants/antiplatelets; stop immediately if jaundice or dark urine occur.',
    'EMA HMPC: Not recommended during pregnancy, breastfeeding, or in children and adolescents under 18 years (never use in pediatric populations).',
    'Seek urgent medical evaluation for sudden unilateral leg swelling, warmth, or skin ulceration (rule out DVT).'
  ],
  p_contraindications_fr := ARRAY[
    'HÉPATOTOXICITÉ DE LA COUMARINE ET RISQUE HÉMORRAGIQUE (EMA HMPC) : le mélilot contient de la coumarine (et peut former du dicoumarol anticoagulant s''il est mal séché) — contre-indiqué en cas de maladie hépatique, de trouble hémorragique ou sous anticoagulants/antiagrégants.',
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et chez les moins de 18 ans (aucun usage pédiatrique).',
    'Consulter en urgence en cas de gonflement brutal d''une jambe (suspicion de phlébite).'
  ],
  p_faq_safety_en := 'Sweet clover / melilot (Melilotus officinalis) contains coumarin (hepatotoxicity risk; improperly dried herb forms anticoagulant dicoumarol). EMA contraindicates/advises against use in liver disease, bleeding disorders, anticoagulant/antiplatelet therapy, pregnancy, breastfeeding, and under 18 years.',
  p_faq_safety_fr := 'Le mélilot contient de la coumarine (hépatotoxique ; risque de dicoumarol si mal séché) : à éviter en cas de maladie hépatique, trouble de la coagulation, sous anticoagulants, pendant la grossesse, l''allaitement et avant 18 ans.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs) dose: 1–2 g dried melilot herb as infusion 2–3×/day (3–30 mg coumarin/day); never use in children or with anticoagulants.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : 1 à 2 g en infusion 2–3×/jour ; jamais chez l''enfant ni sous anticoagulants.',
  p_review_note := 'Enforced EMA Meliloti herba coumarin/dicoumarol hepatotoxicity, bleeding, pregnancy & <18 bans; removed pediatric promotion'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'epilobium-angustifolium',
  p_dosage_en := 'EMA HMPC (Epilobii herba — Epilobium angustifolium / E. parviflorum, ADULT MEN >=18 YRS ONLY for BPH): 1.5–2 g dried aerial herb as herbal infusion twice daily (max 4 g/day) after a physician has excluded prostate cancer.',
  p_dosage_fr := 'EMA HMPC (Epilobii herba, HOMMES ADULTES >=18 ANS UNIQUEMENT pour l''HBP) : 1,5 à 2 g de plante séchée en infusion 2 fois/jour (max 4 g/jour) après exclusion médicale d''un cancer prostatique.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'ADULT MEN (>=18 YRS) ONLY (EMA HMPC): Indicated solely for lower urinary tract symptoms of benign prostatic hyperplasia (BPH) AFTER serious conditions (including prostate cancer) have been ruled out by a physician.',
    'NOT FOR PREGNANCY, BREASTFEEDING, WOMEN, OR CHILDREN/ADOLESCENTS UNDER 18 (remove any pediatric promotion).',
    'Seek immediate medical care for fever, acute urinary retention, painful urination, or blood in urine.'
  ],
  p_contraindications_fr := ARRAY[
    'HOMMES ADULTES (>=18 ANS) UNIQUEMENT (EMA HMPC) : uniquement pour les symptômes urinaires de l''HBP après exclusion médicale d''un cancer de la prostate.',
    'NON INDIQUÉ PENDANT LA GROSSESSE, L''ALLAITEMENT OU CHEZ LES MOINS DE 18 ANS.',
    'Consulter en urgence en cas de fièvre, rétention urinaire ou hématurie.'
  ],
  p_faq_safety_en := 'Willowherb (Epilobium angustifolium) is covered by EMA strictly for adult men (>=18 yrs) with BPH symptoms AFTER a doctor excludes prostate cancer. It is not for pregnancy, breastfeeding, or children/adolescents under 18.',
  p_faq_safety_fr := 'L''épilobe (Epilobium angustifolium) est réservé selon l''EMA aux hommes adultes (>=18 ans) atteints d''HBP après exclusion médicale d''un cancer prostatique ; non indiqué pendant la grossesse, l''allaitement ou avant 18 ans.',
  p_faq_dosage_en := 'EMA HMPC (adult men >=18 yrs, BPH only): 1.5–2 g dried herb steeped in boiling water twice daily (max 4 g/day).',
  p_faq_dosage_fr := 'EMA HMPC (hommes adultes >=18 ans, HBP uniquement) : 1,5 à 2 g en infusion 2 fois/jour (max 4 g/jour).',
  p_review_note := 'Enforced EMA Epilobii herba adult-male BPH scope & removed pediatric/pregnancy promotion'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'boswellia',
  p_dosage_en := 'NCCIH / Clinical Trials (Boswellia serrata standardized gum-resin extract, adults >=18 yrs): typically 100–250 mg enriched extract (e.g., 5-Loxin/Aflapin) daily OR 300–333 mg standard extract (60–65% boswellic acids) 3 times daily (NCCIH notes doses up to 1,000 mg/day appear generally well tolerated for up to 6 months; higher doses up to 1,500 mg/day are studied only short-term <=1 month).',
  p_dosage_fr := 'NCCIH / Essais cliniques (extrait standardisé de Boswellia serrata, adultes >=18 ans) : généralement 300 à 333 mg 3 fois/jour (jusqu''à 1 000 mg/jour jusqu''à 6 mois selon le NCCIH ; les doses jusqu''à 1 500 mg/jour ne concernent qu''un usage court <=1 mois).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid during pregnancy (traditional emmenagogue concerns), breastfeeding, and in children due to lack of established human safety data.',
    'Use caution with anticoagulants/antiplatelets, NSAIDs, and CYP450/P-gp-metabolized drugs (in vitro CYP2C9/2C19/3A4 inhibition reported); may cause mild GI reflux, nausea, or diarrhea.'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter pendant la grossesse, l''allaitement et chez l''enfant faute de données de sécurité.',
    'Prudence avec les anticoagulants/antiagrégants, AINS et médicaments métabolisés par les CYP450 ; troubles digestifs légers possibles.'
  ],
  p_faq_safety_en := 'Avoid Boswellia serrata extracts during pregnancy, breastfeeding, and in children. Use caution with anticoagulants/antiplatelets, NSAIDs, and CYP-metabolized medications; stop if significant GI upset or rash occurs.',
  p_faq_safety_fr := 'Éviter Boswellia serrata pendant la grossesse, l''allaitement et chez l''enfant ; prudence avec anticoagulants/antiagrégants, AINS et substrats CYP450.',
  p_faq_dosage_en := 'NCCIH / clinical adult dosing: 100–250 mg/day enriched extract or up to 1,000 mg/day standard Boswellia serrata extract (e.g., 300–333 mg 3×/day) for up to 6 months (higher 1,500 mg/day doses only short-term <=1 month).',
  p_faq_dosage_fr := 'NCCIH / essais adultes : jusqu''à 1 000 mg/jour d''extrait standard de Boswellia serrata (jusqu''à 6 mois) ; 1 500 mg/jour uniquement à court terme (<=1 mois).',
  p_review_note := 'Aligned boswellia to NCCIH <=1,000 mg/d (>1 month) & added pregnancy/CYP/bleeding cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'hibiscus-sabdariffa',
  p_dosage_en := 'Clinical BP Trials (Hibiscus sabdariffa dried calyces, adults >=18 yrs): typically 1.25–3.75 g dried calyces steeped in 240 mL boiling water 2–3 times daily (total 3.75–10 g dried calyces/day across trials; culinary iced tea is milder).',
  p_dosage_fr := 'Essais cliniques tensionnels (calices séchés d''Hibiscus sabdariffa, adultes >=18 ans) : généralement 1,25 à 3,75 g par tasse 2 à 3 fois/jour (3,75 à 10 g/jour au total).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'PREGNANCY & LACTATION: Culinary iced tea in modest amounts is common, but medicinal/high-dose hibiscus infusions are NOT recommended during pregnancy (emmenagogue/animal developmental concerns) or breastfeeding.',
    'HYPOTENSION & DRUG INTERACTIONS: May add to antihypertensive blood-pressure lowering and antidiabetic blood-glucose lowering; human pharmacokinetic studies show hibiscus can alter clearance of acetaminophen (paracetamol), hydrochlorothiazide, and chloroquine (avoid combining with chloroquine).',
    'Botanical family is Malvaceae (NOT Apiaceae or Asteraceae).'
  ],
  p_contraindications_fr := ARRAY[
    'GROSSESSE ET ALLAITEMENT : éviter les doses médicinales élevées pendant la grossesse et l''allaitement.',
    'HYPOTENSION ET INTERACTIONS : effet additif avec antihypertenseurs et antidiabétiques ; modifie la pharmacocinétique du paracétamol, de l''hydrochlorothiazide et de la chloroquine (éviter avec la chloroquine).',
    'Famille botanique : Malvacées (non Apiacées ni Astéracées).'
  ],
  p_faq_safety_en := 'Avoid high-dose medicinal hibiscus tea/extracts during pregnancy and breastfeeding. Monitor blood pressure and glucose if taking antihypertensives or diabetes drugs, and avoid combining hibiscus with chloroquine (reduces drug levels) or use caution with hydrochlorothiazide and acetaminophen.',
  p_faq_safety_fr := 'Éviter les doses médicinales d''hibiscus pendant la grossesse et l''allaitement ; surveiller sous antihypertenseurs ou antidiabétiques et éviter avec la chloroquine (prudence avec hydrochlorothiazide et paracétamol).',
  p_faq_dosage_en := 'Clinical blood-pressure trials typically use 3.75–10 g/day total dried Hibiscus sabdariffa calyces steeped in 2–3 daily cups of tea.',
  p_faq_dosage_fr := 'Les essais cliniques tensionnels utilisent typiquement 3,75 à 10 g/jour de calices séchés en 2 à 3 tasses.',
  p_review_note := 'Aligned hibiscus clinical tea dose (3.75-10 g/d), added pregnancy/chloroquine/HCTZ/acetaminophen cautions & Malvaceae'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'ginger',
  p_dosage_en := 'EMA HMPC (Zingiberis rhizoma, adults >=18 yrs): (1) Motion sickness prevention: 1–2 g powdered rhizome 1 hour before travel; (2) Mild GI/nausea: 180–500 mg powdered rhizome up to 3 times daily (EMA adult maximum <=2.5 g/day; for pregnancy nausea consult an obstetric clinician and typically cap at <=1 g/day divided).',
  p_dosage_fr := 'EMA HMPC (Zingiberis rhizoma, adultes >=18 ans) : (1) Mal des transports : 1 à 2 g 1 h avant le départ ; (2) Troubles digestifs légers : 180 à 500 mg jusqu''à 3 fois/jour (maximum EMA <=2,5 g/jour ; nausées de grossesse : avis obstétrical, généralement <=1 g/jour).',
  p_contraindications_en := ARRAY[
    'PREGNANCY & LACTATION CAUTION: Culinary ginger is safe and clinical trials support short-term low-dose ginger (<=1 g/day) for pregnancy-related nausea under obstetric guidance, but EMA notes safety of high medicinal doses is not fully established—avoid high doses (>1 g/day), history of miscarriage/vaginal bleeding, or near delivery without medical oversight.',
    'BLEEDING & WARFARIN/DOAC CAUTION: High-dose ginger supplements may increase bleeding risk with warfarin, DOACs, aspirin, or clopidogrel—monitor INR/bleeding signs and avoid high doses before surgery.',
    'Use caution in gallstones (choleretic effect), active GI reflux/ulcer irritation, and alongside antidiabetic or antihypertensive medications.'
  ],
  p_contraindications_fr := ARRAY[
    'GROSSESSE ET ALLAITEMENT (PRUDENCE) : les essais appuient de faibles doses à court terme (<=1 g/jour) contre les nausées de grossesse sous suivi obstétrical, mais l''EMA recommande d''éviter les fortes doses médicinales sans avis médical (notamment en cas de saignements ou antécédent de fausse couche).',
    'RISQUE HÉMORRAGIQUE : les fortes doses en compléments peuvent majorer le risque de saignement sous warfarine, AOD, aspirine ou clopidogrel.',
    'Prudence en cas de calculs biliaires, de reflux gastro-œsophagien ou de prise d''antidiabétiques/antihypertenseurs.'
  ],
  p_faq_safety_en := 'Culinary ginger is safe, and low-dose ginger (<=1 g/day) is studied for pregnancy nausea under obstetric guidance, but high medicinal doses should be avoided in pregnancy, gallstones, bleeding disorders, or with warfarin/DOACs/antiplatelets without medical supervision.',
  p_faq_safety_fr := 'Le gingembre culinaire est sûr et de faibles doses (<=1 g/jour) sont étudiées contre les nausées de grossesse sous suivi médical, mais les fortes doses sont à éviter pendant la grossesse, en cas de calculs biliaires ou sous anticoagulants/antiagrégants.',
  p_faq_dosage_en := 'EMA HMPC adult dose: up to 3 times daily, NOT exceeding 2.5 g/day dried ginger rhizome (motion sickness: 1–2 g once 1 hour before travel; pregnancy nausea under medical guidance: <=1 g/day).',
  p_faq_dosage_fr := 'EMA HMPC adulte : jusqu''à 3 fois/jour sans dépasser 2,5 g/jour de rhizome séché (mal des transports : 1–2 g avant le départ ; grossesse sous suivi : <=1 g/jour).',
  p_review_note := 'Aligned ginger DB dosage/FAQs to EMA 3x/d max 2.5 g/d, nuanced pregnancy <=1 g/d & bleeding/gallstone cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'ginkgo-biloba',
  p_dosage_en := 'EMA HMPC (standardized Ginkgo biloba leaf dry extract EGb 761, 22–27% flavone glycosides & 5–7% terpene lactones, <5 ppm ginkgolic acids; adults >=18 yrs ONLY): single dose 120–240 mg once or twice daily, MAXIMUM 240 mg/day TOTAL. NEVER consume raw or roasted ginkgo seeds.',
  p_dosage_fr := 'EMA HMPC (extrait sec standardisé de feuilles EGb 761, <5 ppm d''acides ginkgoliques ; adultes >=18 ans UNIQUEMENT) : 120 à 240 mg/jour en 1 ou 2 prises, MAXIMUM 240 mg/jour AU TOTAL. NE JAMAIS consommer de graines de ginkgo.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'SEVERE BLEEDING & INTRACRANIAL HEMORRHAGE RISK (EMA / NCCIH): Ginkgo inhibits platelet-activating factor and has been linked to serious spontaneous bleeding—contraindicated in bleeding disorders, avoid with warfarin, DOACs, aspirin, clopidogrel, or NSAIDs, and stop >=1–2 weeks before surgery.',
    'CONTRAINDICATED IN PREGNANCY (EMA HMPC), BREASTFEEDING, AND UNDER 18 YEARS (NCCIH also concludes ginkgo does not prevent dementia or cognitive decline).',
    'SEIZURE & SEED TOXICITY: Avoid in epilepsy/seizure disorders (may lower seizure threshold and interact with anticonvulsants) and NEVER eat raw or roasted ginkgo seeds (contain neurotoxic ginkgotoxin causing fatal seizures).'
  ],
  p_contraindications_fr := ARRAY[
    'RISQUE HÉMORRAGIQUE GRAVE / HÉMORRAGIE INTRACRÂNIENNE (EMA / NCCIH) : contre-indiqué en cas de trouble hémorragique ; éviter avec warfarine, AOD, aspirine, clopidogrel et AINS ; arrêter >=1–2 semaines avant chirurgie.',
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE (EMA HMPC), L''ALLAITEMENT ET AVANT 18 ANS (le NCCIH confirme qu''il ne prévient pas la démence).',
    'CONVULSIONS ET GRAINES TOXIQUES : éviter en cas d''épilepsie et NE JAMAIS manger de graines de ginkgo crues ou grillées (ginkgotoxine convulsivante mortelle).'
  ],
  p_faq_safety_en := 'Ginkgo biloba leaf extract is contraindicated in pregnancy (EMA), breastfeeding, under 18 years, and bleeding disorders. It carries serious bleeding risk with warfarin, DOACs, aspirin, clopidogrel, and NSAIDs (stop before surgery), may lower seizure threshold in epilepsy, and raw/roasted ginkgo SEEDS contain toxic ginkgotoxin and must never be eaten.',
  p_faq_safety_fr := 'L''extrait de feuilles de ginkgo est contre-indiqué pendant la grossesse, l''allaitement, avant 18 ans et en cas de trouble hémorragique. Risque de saignement grave avec warfarine/AOD/antiagrégants (arrêt avant chirurgie), risque convulsif et toxicité mortelle des graines.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs) standardized leaf extract (EGb 761, <5 ppm ginkgolic acids): 120 mg twice daily OR 240 mg once daily—MAXIMUM 240 mg/day TOTAL.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans, extrait standardisé EGb 761) : 120 mg 2 fois/jour ou 240 mg 1 fois/jour — MAXIMUM 240 mg/jour AU TOTAL.',
  p_review_note := 'Fixed EMA ginkgo 120-240 mg single vs 240 mg/d max; added pregnancy, bleeding, seizure & ginkgotoxin seed bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'ashwagandha',
  p_dosage_en := 'Clinical Trials (Withania somnifera standardized root extract, adults >=18 yrs): typically 300 mg twice daily (600 mg/day) for 8–12 weeks (NCCIH notes long-term safety beyond 3 months is not established; use verified root extract, not leaves).',
  p_dosage_fr := 'Essais cliniques (extrait standardisé de racine de Withania somnifera, adultes >=18 ans) : généralement 300 mg 2 fois/jour (600 mg/jour) pendant 8 à 12 semaines (sécurité à long terme >3 mois non établie selon le NCCIH).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'HEPATOTOXICITY WARNING (LiverTox Likelihood B, NCCIH): Documented cases of acute cholestatic or mixed liver injury—including severe decompensation/cirrhosis—have occurred within 2–12 weeks; STOP immediately if jaundice, dark urine, severe itching, or abdominal pain develop, and avoid in pre-existing liver disease.',
    'CONTRAINDICATED IN PREGNANCY (NCCIH: may cause miscarriage/spontaneous abortion), breastfeeding, and children under 18.',
    'THYROID, AUTOIMMUNE, PROSTATE & SURGERY CAUTIONS (NCCIH / MSKCC): Can elevate thyroid hormones and trigger thyrotoxicosis (avoid in hyperthyroidism or monitor closely on levothyroxine); avoid in autoimmune diseases, hormone-sensitive prostate cancer (may raise testosterone), and stop >=2 weeks before surgery; monitor with sedatives, antidiabetics, antihypertensives, and anticonvulsants.'
  ],
  p_contraindications_fr := ARRAY[
    'ALERTE HÉPATOTOXICITÉ (LiverTox B, NCCIH) : cas documentés d''hépatite cholestatique/mixte et de décompensation hépatique — ARRÊTER immédiatement en cas d''ictère, urines foncées ou prurit ; éviter en cas de maladie du foie.',
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE (risque de fausse couche selon le NCCIH), l''allaitement et avant 18 ans.',
    'THYROÏDE, AUTO-IMMUNITÉ, PROSTATE ET CHIRURGIE : peut déclencher une thyrotoxicose (éviter en cas d''hyperthyroïdie ou surveiller sous lévothyroxine), éviter en cas de maladie auto-immune ou de cancer de la prostate hormonodépendant, et arrêter >=2 semaines avant chirurgie.'
  ],
  p_faq_safety_en := 'Avoid ashwagandha in pregnancy (miscarriage risk), breastfeeding, children, liver disease/cirrhosis (LiverTox B hepatotoxicity—stop immediately if jaundice or dark urine occurs), hyperthyroidism, autoimmune diseases, and hormone-sensitive prostate cancer. Stop >=2 weeks before surgery and monitor with thyroid, sedative, diabetes, blood-pressure, or anticonvulsant medications.',
  p_faq_safety_fr := 'Éviter l''ashwagandha pendant la grossesse (risque de fausse couche), l''allaitement, chez l''enfant, en cas de maladie hépatique (LiverTox B), d''hyperthyroïdie, de maladie auto-immune ou de cancer prostatique hormonodépendant ; arrêter >=2 semaines avant chirurgie.',
  p_faq_dosage_en := 'Adult (18+) clinical trials typically use 300 mg standardized root extract twice daily (600 mg/day) for up to 8–12 weeks (long-term safety beyond 3 months is unknown).',
  p_faq_dosage_fr := 'Essais adultes (18+) : 300 mg d''extrait standardisé de racine 2 fois/jour (600 mg/jour) pendant 8 à 12 semaines (sécurité >3 mois non établie).',
  p_review_note := 'Added ashwagandha LiverTox B cirrhosis, pregnancy, breastfeeding, thyroid, prostate cancer & surgery bans to DB'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'turmeric',
  p_dosage_en := 'EMA HMPC (Curcumae longae rhizoma — whole turmeric root, adults >=18 yrs): 1.5–3 g/day powdered whole rhizome or infusion for mild dyspepsia (distinct from high-bioavailability piperine/nanomicellar curcumin supplements, which carry higher liver-injury risk; culinary spice amounts are safe).',
  p_dosage_fr := 'EMA HMPC (Curcumae longae rhizoma — racine entière, adultes >=18 ans) : 1,5 à 3 g/jour de rhizome en poudre ou infusion pour la dyspepsie légère (distinct des extraits de curcumine à biodisponibilité augmentée à risque hépatique plus élevé).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'HEPATOTOXICITY WARNING (LiverTox Likelihood A, DILIN / NCCIH): Concentrated and bioavailability-enhanced turmeric/curcumin supplements (especially combined with piperine/black pepper) are an established rare cause of severe acute hepatocellular liver injury, including cases of acute liver failure—STOP immediately if jaundice, dark urine, fatigue, or right-upper abdominal pain appear, and avoid in liver disease.',
    'BILIARY CONTRAINDICATION (EMA HMPC): Contraindicated in bile-duct obstruction, cholangitis, gallstones, liver disease, or other biliary disorders.',
    'PREGNANCY, BLEEDING & DRUG INTERACTIONS: Culinary amounts are safe, but medicinal turmeric/curcumin supplements are NOT recommended during pregnancy (uterine-stimulant concerns) or breastfeeding. Use caution with anticoagulants/antiplatelets (warfarin/DOACs/aspirin), antidiabetics, iron deficiency (chelates iron), and chemotherapy (consult oncologist).'
  ],
  p_contraindications_fr := ARRAY[
    'ALERTE HÉPATOTOXICITÉ (LiverTox A, DILIN / NCCIH) : les compléments concentrés de curcuma/curcumine—surtout avec pipérine—sont une cause reconnue d''hépatite aiguë parfois grave ; ARRÊTER immédiatement en cas d''ictère, urines foncées ou douleur abdominale, et éviter en cas de maladie du foie.',
    'CONTRE-INDICATION BILIAIRE (EMA HMPC) : obstruction biliaire, angiocholite, calculs biliaires ou maladie hépatique.',
    'GROSSESSE ET INTERACTIONS : hors cuisine, déconseillé en complément pendant la grossesse et l''allaitement ; prudence avec anticoagulants/antiagrégants, antidiabétiques, carence en fer et chimiothérapies.'
  ],
  p_faq_safety_en := 'Culinary turmeric is safe, but concentrated or piperine-enhanced turmeric supplements carry a LiverTox Score A risk of acute liver injury (stop immediately for jaundice or dark urine) and are contraindicated in bile-duct obstruction, gallstones, liver disease, pregnancy, and breastfeeding. Use caution with anticoagulants/antiplatelets and chemotherapy.',
  p_faq_safety_fr := 'Le curcuma culinaire est sûr, mais les compléments concentrés (surtout avec pipérine) comportent un risque d''hépatite aiguë (LiverTox A) et sont contre-indiqués en cas d''obstruction biliaire, calculs biliaires, maladie hépatique, grossesse et allaitement.',
  p_faq_dosage_en := 'EMA HMPC whole turmeric rhizome adult dose: 1.5–3 g/day (distinct from enhanced-bioavailability curcumin extracts, which carry elevated liver-injury risk and should not exceed conservative clinical ranges).',
  p_faq_dosage_fr := 'EMA HMPC (rhizome entier adulte) : 1,5 à 3 g/jour (ne pas confondre avec les extraits de curcumine à biodisponibilité augmentée).',
  p_review_note := 'Added LiverTox A enhanced-bioavailability warning, biliary/gallstone & pregnancy/lactation bans to turmeric DB'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'green-tea',
  p_dosage_en := 'Health Canada / EFSA / NCCIH: Brewed green tea beverage is generally safe for healthy adults (count caffeine toward <=400 mg/day adult / <=200 mg/day pregnancy ceiling; note a 16-oz cup contains ~60–100 mg caffeine). For concentrated green tea EXTRACT supplements (adults >=18 yrs ONLY): take WITH FOOD, stay WELL BELOW 800 mg/day EGCG (EFSA & MSKCC flag elevated liver enzymes at >=800 mg/day EGCG), and stop immediately if liver-injury symptoms appear.',
  p_dosage_fr := 'Santé Canada / EFSA / NCCIH : l''infusion de thé vert est sûre chez l''adulte sain (caféine <=400 mg/jour ; <=200 mg/jour grossesse). Pour les EXTRAITS concentrés (adultes >=18 ans UNIQUEMENT) : prendre AVEC UN REPAS, rester NETTEMENT SOUS 800 mg/jour d''EGCG (risque d''hépatotoxicité dès >=800 mg/jour) et arrêter dès tout signe hépatique.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'HEPATOTOXICITY OF CONCENTRATED EXTRACTS (LiverTox Likelihood A, EFSA, Health Canada, MSKCC): Concentrated green tea extract (EGCG) supplements—especially at >=800 mg/day EGCG or taken on an empty stomach—can cause severe acute liver injury and liver failure. Adults >=18 yrs ONLY; always take extracts with food, avoid in liver disease, and stop immediately if jaundice, dark urine, or abdominal pain develop.',
    'PREGNANCY, LACTATION & IRON: Avoid concentrated green tea extracts during pregnancy, breastfeeding, and under 18 years; limit brewed tea caffeine during pregnancy to <200 mg/day (16-oz cup ≈ 60–100 mg caffeine). Catechins reduce non-heme iron absorption and can interfere with folate levels at high intake.',
    'MAJOR DRUG INTERACTIONS (NCCIH / MSKCC): Green tea extract REDUCES blood levels of nadolol (up to ~85%), atorvastatin, rosuvastatin, lisinopril, raloxifene, and bortezomib (strictly avoid during bortezomib chemotherapy!), and brewed tea vitamin K/catechins may alter warfarin, tamoxifen, and verapamil.'
  ],
  p_contraindications_fr := ARRAY[
    'HÉPATOTOXICITÉ DES EXTRAITS CONCENTRÉS (LiverTox A, EFSA, Santé Canada) : les extraits concentrés (EGCG >=800 mg/jour ou à jeun) peuvent causer une hépatite aiguë grave. Réservés aux adultes >=18 ans, AVEC REPAS uniquement ; éviter en cas de maladie hépatique et arrêter en cas d''ictère ou d''urines foncées.',
    'GROSSESSE ET ALLAITEMENT : éviter les extraits concentrés pendant la grossesse, l''allaitement et avant 18 ans ; limiter la caféine du thé infusé à <200 mg/jour pendant la grossesse.',
    'INTERACTIONS MAJEURES (NCCIH / MSKCC) : réduit les taux de nadolol, atorvastatine, rosuvastatine, lisinopril, raloxifène et bortézomib (strictement interdit sous bortézomib) ; prudence avec warfarine, tamoxifène et vérapamil.'
  ],
  p_faq_safety_en := 'Brewed green tea is generally safe in moderation (<200 mg/day caffeine in pregnancy), but concentrated green tea EXTRACT supplements (adults 18+ only) carry LiverTox Score A hepatotoxicity risk (especially >=800 mg/day EGCG or fasting—always take with food and avoid in liver disease, pregnancy, and breastfeeding). Green tea extracts also REDUCE levels of nadolol, atorvastatin, rosuvastatin, raloxifene, and bortezomib.',
  p_faq_safety_fr := 'Le thé vert infusé est sûr avec modération (<200 mg/jour de caféine en grossesse), mais les EXTRAITS concentrés (adultes 18+ uniquement, avec repas) exposent à une hépatotoxicité grave (EGCG >=800 mg/jour) et réduisent les taux de nadolol, atorvastatine, rosuvastatine, raloxifène et bortézomib.',
  p_faq_dosage_en := 'Brewed tea: moderate daily cups within caffeine limits (<400 mg/day adults, <200 mg/day pregnancy). Concentrated green tea extracts (adults 18+ only): always take with food and stay strictly below 800 mg/day EGCG.',
  p_faq_dosage_fr := 'Thé infusé : avec modération selon la limite de caféine. Extraits concentrés (18+ uniquement) : toujours avec un repas et nettement sous 800 mg/jour d''EGCG.',
  p_review_note := 'Fixed EGCG >=800 mg/d hepatotoxicity threshold, HC 18+/with-food/stop-use liver rules, pregnancy caffeine & drug reduction list'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'goldenseal',
  p_dosage_en := 'Health Canada Oral Goldenseal Monograph (Hydrastis canadensis root/rhizome, ADULTS >=18 YRS ONLY): 0.5–3 g/day dried root/rhizome equivalent (typically 0.5–1 g three times daily) for short-term digestive use only; NEVER give to infants, children, or during pregnancy/breastfeeding.',
  p_dosage_fr := 'Monographie Santé Canada (Hydrastis canadensis, ADULTES >=18 ANS UNIQUEMENT) : 0,5 à 3 g/jour d''équivalent racine/rhizome séché à court terme ; NE JAMAIS donner aux nourrissons, enfants ni pendant la grossesse/allaitement.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'STRICTLY CONTRAINDICATED IN PREGNANCY, BREASTFEEDING, NEWBORNS, AND CHILDREN (NCCIH / Health Canada): Contains berberine and hydrastine—berberine crosses the placenta, enters breast milk, and displaces bilirubin from albumin, risking fatal neonatal kernicterus (brain damage); adults >=18 yrs ONLY.',
    'MAJOR CYP3A4, CYP2D6 & METFORMIN INTERACTIONS (NCCIH / MSKCC): Goldenseal potently inhibits CYP3A4 and CYP2D6 (raising cyclosporine, bosutinib, and many Rx drugs) and REDUCES metformin blood concentrations by ~25% (potentially worsening glycemic control).',
    'Avoid in hypertension, cardiovascular disease, or kidney disease; note wild goldenseal is CITES Appendix II threatened (use only cultivated sources).'
  ],
  p_contraindications_fr := ARRAY[
    'STRICTEMENT CONTRE-INDIQUÉ PENDANT LA GROSSESSE, L''ALLAITEMENT, CHEZ LE NOUVEAU-NÉ ET L''ENFANT (NCCIH / Santé Canada) : la berbérine déplace la bilirubine et expose au risque d''ictère nucléaire (lésions cérébrales) ; adultes >=18 ans UNIQUEMENT.',
    'INTERACTIONS MAJEURES CYP3A4 / CYP2D6 / METFORMINE (NCCIH / MSKCC) : inhibe fortement CYP3A4 et CYP2D6 (augmente ciclosporine, bosutinib, etc.) et RÉDUIT d''environ 25 % les taux de metformine.',
    'Prudence en cas d''HTA ou de maladie rénale ; espèce menacée (CITES Annexe II).'
  ],
  p_faq_safety_en := 'Goldenseal (Hydrastis canadensis) is STRICTLY CONTRAINDICATED in pregnancy, breastfeeding, newborns, and anyone under 18 because berberine causes bilirubin displacement and neonatal kernicterus. It potently inhibits CYP3A4 and CYP2D6 (interacting with cyclosporine, bosutinib, and many Rx drugs) and DECREASES metformin levels by ~25%.',
  p_faq_safety_fr := 'L''hydraste du Canada est strictement contre-indiqué pendant la grossesse, l''allaitement et chez les moins de 18 ans (risque d''ictère nucléaire néonatal par la berbérine). Il inhibe fortement CYP3A4/CYP2D6 et diminue les taux de metformine d''environ 25 %.',
  p_faq_dosage_en := 'Health Canada oral monograph (adults >=18 yrs ONLY): 0.5–3 g/day dried root/rhizome equivalent short-term (never use pediatric/infant teaspoon doses).',
  p_faq_dosage_fr := 'Monographie Santé Canada (adultes >=18 ans UNIQUEMENT) : 0,5 à 3 g/jour d''équivalent racine/rhizome à court terme (aucun usage pédiatrique).',
  p_review_note := 'Enforced goldenseal 18+ only, neonatal kernicterus, metformin ~25% decrease & CYP3A4/2D6/bosutinib warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'rhodiola',
  p_dosage_en := 'EMA HMPC (Rhodiolae roseae rhizoma et radix, adults >=18 yrs): 144–400 mg/day standardized dry extract (DER 1.5–5:1, e.g., SHR-5/WS 1375) taken in the morning/early afternoon; consult a doctor if symptoms persist >2 weeks (NCCIH notes clinical safety data extend only up to 12 weeks).',
  p_dosage_fr := 'EMA HMPC (Rhodiolae roseae rhizoma et radix, adultes >=18 ans) : 144 à 400 mg/jour d''extrait sec standardisé pris le matin ; consulter si les symptômes persistent >2 semaines (données cliniques <=12 semaines selon le NCCIH).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Not recommended during pregnancy, breastfeeding, or in children/adolescents under 18 years (insufficient safety data).',
    'PSYCHIATRIC & DRUG INTERACTIONS: Avoid in bipolar disorder (stimulating/activating effects may precipitate mania or irritability) and avoid combining with MAOIs, serotonergic antidepressants (SSRIs/SNRIs), stimulants, or immunosuppressants without medical oversight.',
    'MSKCC / CYP2C9 & GLYCEMIC CAUTIONS: May inhibit CYP2C9 (caution with warfarin, phenytoin, losartan) and lower blood glucose or blood pressure (monitor with antidiabetics/antihypertensives).'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et chez les moins de 18 ans.',
    'PSYCHIATRIE ET INTERACTIONS : éviter en cas de trouble bipolaire (risque de virage maniaque) et sans avis médical avec IMAO, antidépresseurs sérotoninergiques ou stimulants.',
    'PRUDENCE CYP2C9 / GLYCÉMIE (MSKCC) : inhibition potentielle du CYP2C9 (warfarine, phénytoïne, losartan) et risque d''hypoglycémie/hypotension additive.'
  ],
  p_faq_safety_en := 'Rhodiola rosea is not recommended by EMA in pregnancy, breastfeeding, or under 18 years. Avoid in bipolar disorder (mania risk) and consult a clinician before combining with MAOIs, antidepressants, stimulants, warfarin/CYP2C9 substrates, or diabetes medications.',
  p_faq_safety_fr := 'La rhodiole est déconseillée par l''EMA pendant la grossesse, l''allaitement et avant 18 ans. Éviter en cas de trouble bipolaire et vérifier les interactions avec IMAO, antidépresseurs, warfarine/CYP2C9 et antidiabétiques.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs) dose: 144–400 mg/day standardized dry extract taken earlier in the day (consult a clinician if symptoms persist >2 weeks; trials <=12 weeks).',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : 144 à 400 mg/jour d''extrait sec standardisé (consulter si >2 semaines).',
  p_review_note := 'Capped rhodiola to EMA 144-400 mg/d (<=12 wks) & added bipolar, pregnancy/<18, MAOI & CYP2C9/diabetes warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'holy-basil',
  p_dosage_en := 'Adult clinical trials (Ocimum tenuiflorum / O. sanctum leaf extract, adults >=18 yrs): typically 250–600 mg/day standardized extract (e.g., 125 mg twice daily Holixer or 300 mg twice daily leaf extract) for 6–8 weeks; culinary leaf tea is distinct.',
  p_dosage_fr := 'Essais cliniques adultes (extrait de feuilles d''Ocimum tenuiflorum / tulsi, adultes >=18 ans) : généralement 250 à 600 mg/jour d''extrait standardisé pendant 6 à 8 semaines.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'PREGNANCY, BREASTFEEDING & FERTILITY CONTRADICTION RESOLVED: Animal studies show anti-fertility/anti-implantation and uterine-stimulating effects (and extracts may contain estragole/eugenol)—avoid medicinal holy basil during pregnancy, breastfeeding, and when actively trying to conceive (historical folklore about treating infertility is NOT clinically supported).',
    'BLEEDING, HYPOGLYCEMIA & THYROID CAUTIONS: May slow blood clotting (caution with warfarin, DOACs, aspirin, clopidogrel; stop >=2 weeks before surgery), lower blood sugar (monitor with insulin/sulfonylureas), and lower thyroxine (T4) in animal models (caution in hypothyroidism/levothyroxine therapy).'
  ],
  p_contraindications_fr := ARRAY[
    'GROSSESSE, ALLAITEMENT ET FERTILITÉ : des études animales montrent des effets antifertilité et utérotoniques — éviter le tulsi médicinal pendant la grossesse, l''allaitement et en cas de désir de grossesse.',
    'SAIGNEMENT, GLYCÉMIE ET THYROÏDE : prudence avec anticoagulants/antiagrégants (arrêt >=2 semaines avant chirurgie), antidiabétiques (hypoglycémie) et en cas d''hypothyroïdie/lévothyroxine.'
  ],
  p_faq_safety_en := 'Avoid medicinal holy basil (tulsi) during pregnancy, breastfeeding, and when trying to conceive (animal antifertility/uterine effects). Use caution with anticoagulants/antiplatelets (stop >=2 weeks before surgery), antidiabetic medications, antihypertensives, and hypothyroidism/levothyroxine.',
  p_faq_safety_fr := 'Éviter le basilic sacré médicinal pendant la grossesse, l''allaitement et en cas de projet de grossesse. Prudence avec anticoagulants/antiagrégants (arrêt avant chirurgie), antidiabétiques, antihypertenseurs et lévothyroxine.',
  p_faq_dosage_en := 'Adult (18+) clinical studies typically use 250–600 mg/day standardized Ocimum tenuiflorum leaf extract (e.g., 125–300 mg twice daily) for 6–8 weeks.',
  p_faq_dosage_fr := 'Études adultes (18+) : 250 à 600 mg/jour d''extrait standardisé de feuilles de tulsi pendant 6 à 8 semaines.',
  p_review_note := 'Resolved holy-basil fertility contradiction; aligned dosing & added bleeding/hypoglycemia/thyroid/surgery warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'bacopa',
  p_dosage_en := 'Adult clinical trials (Bacopa monnieri standardized extract, ~45–55% bacosides, adults >=18 yrs): typically 300 mg/day taken with a meal for 8–12 weeks (MSD Manual notes clinical evidence for cognition remains limited/mixed; take with food to reduce GI cramping/diarrhea).',
  p_dosage_fr := 'Essais cliniques adultes (extrait standardisé de Bacopa monnieri à ~45–55 % de bacosides, adultes >=18 ans) : généralement 300 mg/jour avec un repas pendant 8 à 12 semaines.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'THYROID HORMONE INTERACTION (MSD Manual): Bacopa can increase T4 thyroid hormone levels—people taking levothyroxine or with hyperthyroidism should AVOID bacopa unless specifically monitored by a physician.',
    'CHOLINERGIC & CYP450 CAUTIONS: Increases acetylcholine activity—avoid or use strict caution in bradycardia, GI/urinary tract obstruction, peptic ulcers, asthma/COPD, and with acetylcholinesterase inhibitors (donepezil, rivastigmine) or anticholinergics. May inhibit CYP enzymes (caution with warfarin, anticonvulsants, antidepressants) and add to sedation.',
    'Avoid during pregnancy, breastfeeding, and in children/adolescents under 18 due to lack of established safety data.'
  ],
  p_contraindications_fr := ARRAY[
    'INTERACTION THYROÏDIENNE (Manuel MSD) : le bacopa peut élever la T4 — les patients sous lévothyroxine ou hyperthyroïdiens doivent ÉVITER le bacopa.',
    'EFFETS CHOLINERGIQUES ET CYP450 : prudence en cas de bradycardie, ulcère digestif, asthme/BPCO, obstruction urinaire/digestive, et avec inhibiteurs de l''acétylcholinestérase (donépézil), anticholinergiques, sédatifs ou substrats CYP.',
    'Éviter pendant la grossesse, l''allaitement et chez les moins de 18 ans.'
  ],
  p_faq_safety_en := 'People taking thyroid hormone medications (levothyroxine) or with hyperthyroidism should NOT take bacopa (MSD Manual). Avoid in pregnancy, breastfeeding, and under 18 years, and use caution in bradycardia, asthma/COPD, peptic ulcers, GI/urinary obstruction, or alongside donepezil/cholinergic drugs, sedatives, antiplatelets, and CYP-metabolized medications.',
  p_faq_safety_fr := 'Les personnes sous hormones thyroïdiennes (lévothyroxine) ou hyperthyroïdiennes doivent éviter le bacopa (Manuel MSD). Éviter également pendant la grossesse, l''allaitement, avant 18 ans, et en cas de bradycardie, asthme, ulcère ou traitement cholinergique/sédatif.',
  p_faq_dosage_en := 'Adult (18+) clinical studies typically use 300 mg/day standardized Bacopa monnieri extract (~45–55% bacosides) taken with a meal for 8–12 weeks.',
  p_faq_dosage_fr := 'Essais adultes (18+) : 300 mg/jour d''extrait standardisé (~45–55 % bacosides) avec un repas pendant 8 à 12 semaines.',
  p_review_note := 'Upgraded bacopa thyroid avoidance (MSD), added cholinergic/CYP/sedative & pregnancy/<18 warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'passionflower',
  p_dosage_en := 'EMA HMPC (Passiflorae herba — Passiflora incarnata, adults & adolescents >=12 yrs): 1–2 g dried aerial herb as herbal infusion up to 3–4 times daily (max 8 g/day), or dry extract equivalent to 0.5–2 g herb up to 3–4×/day; consult a doctor if symptoms persist >2 weeks.',
  p_dosage_fr := 'EMA HMPC (Passiflorae herba, >=12 ans) : 1 à 2 g de parties aériennes séchées en infusion jusqu''à 3–4 fois/jour (max 8 g/jour) ; consulter au-delà de 2 semaines.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC & NCCIH: Not recommended during pregnancy (may stimulate uterine contractions), breastfeeding, or in children under 12 years.',
    'SEDATION & DRIVING WARNING (EMA): Passionflower can cause drowsiness and impair ability to drive or operate machinery—do NOT combine with synthetic sedatives, benzodiazepines, barbiturates, opioids, or alcohol, and stop >=2 weeks before anesthesia/surgery.'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC et NCCIH : déconseillé pendant la grossesse (risque de contractions utérines), l''allaitement et chez les enfants de moins de 12 ans.',
    'SOMNOLENCE / CONDUITE (EMA) : peut altérer la vigilance au volant ; éviter l''association avec benzodiazépines, sédatifs, opioïdes ou alcool, et arrêter >=2 semaines avant chirurgie.'
  ],
  p_faq_safety_en := 'Passionflower (Passiflora incarnata) is not recommended by EMA/NCCIH during pregnancy (uterine-contraction risk), breastfeeding, or in children under 12. It can cause drowsiness and impair driving—avoid combining with sedatives, benzodiazepines, opioids, or alcohol, and stop >=2 weeks before surgery.',
  p_faq_safety_fr := 'La passiflore est déconseillée pendant la grossesse, l''allaitement et avant 12 ans. Elle peut provoquer une somnolence et altérer la conduite : éviter avec sédatifs, benzodiazépines, opioïdes ou alcool, et arrêter >=2 semaines avant chirurgie.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs): 1–2 g dried Passiflora incarnata herb infused in boiling water up to 3–4 times daily (max 8 g/day).',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : 1 à 2 g de plante séchée en infusion jusqu''à 3–4 fois/jour (max 8 g/jour).',
  p_review_note := 'Resolved passionflower sedation/driving contradiction & aligned EMA pregnancy/<12y/sedative/surgery warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'hops',
  p_dosage_en := 'EMA HMPC (Lupuli flos — Humulus lupulus strobiles, Cannabaceae, adults & adolescents >=12 yrs): 0.5 g dried hop strobiles as infusion up to 4 times daily (or 1 g before bedtime), OR 125–250 mg standardized dry extract (DER 4–8:1) 1–3 times daily (max ~500 mg/day dry extract).',
  p_dosage_fr := 'EMA HMPC (Lupuli flos, Cannabacées, >=12 ans) : 0,5 g de cônes séchés en infusion jusqu''à 4 fois/jour (ou 1 g au coucher), OU 125 à 250 mg d''extrait sec standardisé (DER 4–8:1) 1 à 3 fois/jour.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Not recommended during pregnancy, breastfeeding, or in children under 12 years; may impair driving/machinery operation and add to sedatives/alcohol.',
    'PHYTOESTROGENIC CAUTION (MSKCC): Contains potent phytoestrogen 8-prenylnaringenin—avoid in estrogen-sensitive cancers (breast, uterine, ovarian), endometriosis, or uterine fibroids unless cleared by an oncologist.',
    'Avoid in major depression (CNS depressant effect) and consult a clinician if taking CYP-metabolized drugs or anticoagulants; botanical family is Cannabaceae (NOT Apiaceae).'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et avant 12 ans ; peut altérer la conduite et potentialiser les sédatifs/alcool.',
    'PHYTO-ŒSTROGÈNES (MSKCC) : contient de la 8-prénylnaringénine œstrogénique — éviter en cas de cancer hormonodépendant (sein, utérus, ovaire) ou d''endométriose.',
    'Éviter en cas de dépression sévère ; famille Cannabacées (et non Apiacées).'
  ],
  p_faq_safety_en := 'Hops (Humulus lupulus, Cannabaceae) is not recommended by EMA during pregnancy, breastfeeding, or under 12 years. Because hops contains potent phytoestrogens (8-prenylnaringenin), MSKCC advises avoiding it in hormone-sensitive cancers; also avoid with sedatives/alcohol, in depression, and before driving.',
  p_faq_safety_fr := 'Le houblon (Cannabacées, non Apiacées) est déconseillé par l''EMA pendant la grossesse, l''allaitement et avant 12 ans. En raison de ses phyto-œstrogènes, éviter en cas de cancer hormonodépendant, dépression, conduite automobile ou prise de sédatifs.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs): 0.5 g dried hop strobiles as infusion up to 4×/day (1 g at bedtime) OR 125–250 mg dry extract 1–3×/day.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : 0,5 g de cônes en infusion jusqu''à 4×/jour (1 g au coucher) OU 125 à 250 mg d''extrait sec 1–3×/jour.',
  p_review_note := 'Aligned hops to EMA 125-250 mg extract, <12y, hormone-sensitive cancers, sedation & Cannabaceae taxonomy'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'devils-claw',
  p_dosage_en := 'EMA HMPC (Harpagophyti radix, adults >=18 yrs ONLY): (1) Mild articular pain: 4.5 g/day dried root as decoction (1.5 g 3×/day) or dry extract equivalent for <=4 weeks; (2) Mild dyspepsia: 1.5 g/day root decoction for <=2 weeks.',
  p_dosage_fr := 'EMA HMPC (Harpagophyti radix, adultes >=18 ans UNIQUEMENT) : (1) Douleurs articulaires mineures : 4,5 g/jour de racine en décoction (<=4 semaines) ; (2) Dyspepsie légère : 1,5 g/jour (<=2 semaines).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC CONTRAINDICATION (PEPTIC ULCERS & GALLSTONES): Strictly contraindicated in active gastric or duodenal ulcers (bitter iridoids stimulate gastric acid and GI bleeding risk—do NOT use to ''treat ulcers''); use in gallstones ONLY under physician supervision.',
    'EMA HMPC: Not recommended during pregnancy (uterotonic potential), breastfeeding, or in children/adolescents under 18 years.',
    'CARDIOVASCULAR, GLYCEMIC & BLEEDING CAUTIONS: Consult a physician in cardiovascular disease/arrhythmias, hypertension, or diabetes; may interact with warfarin/antiplatelets/NSAIDs (GI bleeding risk), antiarrhythmics/digoxin, antidiabetics, antihypertensives, and CYP/P-gp substrates; stop >=2 weeks before surgery.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDICATION EMA HMPC (ULCÈRES ET CALCULS BILIAIRES) : strictement contre-indiqué en cas d''ulcère gastrique ou duodénal actif (stimule l''acidité gastrique) ; avis médical obligatoire en cas de calculs biliaires.',
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et chez les moins de 18 ans.',
    'PRUDENCE CARDIOVASCULAIRE / GLYCÉMIQUE / HÉMORRAGIQUE : prudence en cas d''arythmie, HTA, diabète ou prise de warfarine, AINS, antiarythmiques, antidiabétiques ou antihypertenseurs ; arrêt >=2 semaines avant chirurgie.'
  ],
  p_faq_safety_en := 'Devil''s claw (Harpagophytum procumbens) is CONTRAINDICATED by EMA in active gastric or duodenal ulcers (never use it to treat ulcers) and not recommended in pregnancy, breastfeeding, or under 18 years. Consult a doctor in gallstones, heart disease/arrhythmias, or when taking warfarin/NSAIDs, blood-pressure, or diabetes medications.',
  p_faq_safety_fr := 'L''harpagophytum est contre-indiqué par l''EMA en cas d''ulcère gastrique ou duodénal actif et déconseillé pendant la grossesse, l''allaitement et avant 18 ans. Avis médical requis en cas de calculs biliaires, cardiopathie ou prise de warfarine, AINS, antidiabétiques ou antihypertenseurs.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs) dose: 4.5 g/day dried root decoction (or standardized extract equivalent) for <=4 weeks for mild joint pain; 1.5 g/day for <=2 weeks for dyspepsia.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : 4,5 g/jour de racine séchée (<=4 semaines, douleurs articulaires) ou 1,5 g/jour (<=2 semaines, dyspepsie).',
  p_review_note := 'Resolved ulcer contradiction; enforced EMA ulcer/gallstone/<18/pregnancy & CV/diabetes/bleeding warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'gotu-kola',
  p_dosage_en := 'EMA HMPC (Sept 2022, Centellae asiaticae herba): covers CUTANEOUS (topical) traditional use for minor wounds (adults >=18 yrs, <=1 week) and does NOT establish a monograph oral dose. Clinical oral venous-insufficiency studies typically used 60–120 mg/day standardized triterpene extract (TTFCA) short-term (<=4–8 weeks) under medical monitoring for liver safety.',
  p_dosage_fr := 'EMA HMPC (sept. 2022) : couvre uniquement l''usage CUTANÉ traditionnel des plaies mineures (adultes >=18 ans, <=1 semaine) sans posologie orale monographique. Les études orales veineuses ont utilisé 60 à 120 mg/jour d''extrait titré en triterpènes à court terme sous surveillance hépatique.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'HEPATOTOXICITY WARNING (LiverTox Likelihood C): Rare but serious cases of acute granulomatous hepatitis and liver injury (typically 2–8 weeks after starting oral gotu kola, including bridging fibrosis/liver failure) have been reported—STOP immediately if jaundice, dark urine, severe itching, nausea, or right-upper abdominal pain develop, and avoid oral use in liver disease.',
    'EMA HMPC: Not recommended during pregnancy, breastfeeding, or in children/adolescents under 18 years; avoid in Apiaceae (celery, carrot, fennel) allergy.',
    'DRUG INTERACTIONS (MSKCC): Oral gotu kola may inhibit CYP2C9/2C19/3A4, add to hepatotoxic drugs or sedatives, and affect blood glucose, cholesterol, or blood pressure—stop >=2 weeks before surgery.'
  ],
  p_contraindications_fr := ARRAY[
    'ALERTE HÉPATOTOXICITÉ (LiverTox C) : rares cas graves d''hépatite aiguë granulomateuse (délai typique 2 à 8 semaines après prise orale) — ARRÊTER immédiatement en cas d''ictère, urines foncées ou douleur abdominale, et éviter en cas de maladie du foie.',
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement, avant 18 ans et en cas d''allergie aux Apiacées.',
    'INTERACTIONS (MSKCC) : prudence avec médicaments hépatotoxiques, sédatifs, substrats CYP450, antidiabétiques et anticoagulants ; arrêt >=2 semaines avant chirurgie.'
  ],
  p_faq_safety_en := 'Oral gotu kola (Centella asiatica) carries a LiverTox Score C risk of rare acute hepatitis (onset typically 2–8 weeks—stop immediately for jaundice or dark urine) and should be avoided in liver disease, pregnancy, breastfeeding, under 18 years, and Apiaceae allergy. Note that the 2022 EMA HMPC monograph covers cutaneous topical use only (<=1 week).',
  p_faq_safety_fr := 'Le gotu kola par voie orale comporte un risque rare d''hépatite aiguë (LiverTox C, délai 2 à 8 semaines — arrêter en cas d''ictère) et doit être évité en cas de maladie hépatique, grossesse, allaitement, avant 18 ans et allergie aux Apiacées. La monographie EMA 2022 ne couvre que l''usage cutané.',
  p_faq_dosage_en := 'EMA HMPC (2022) covers cutaneous wound use only (adults 18+, <=1 week). Oral venous trials used 60–120 mg/day standardized triterpene extract short-term; avoid prolonged oral self-use.',
  p_faq_dosage_fr := 'La monographie EMA 2022 couvre uniquement l''usage cutané (<=1 semaine, adultes 18+). Essais oraux courts : 60 à 120 mg/jour d''extrait titré en triterpènes.',
  p_review_note := 'Aligned gotu-kola to EMA 2022 cutaneous scope & LiverTox C 2-8 wk hepatotoxicity/jaundice warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'astragalus',
  p_dosage_en := 'WHO Vol. 1 / Traditional adult reference (Astragalus membranaceus / A. mongholicus dried root, adults >=18 yrs): 9–30 g/day dried root as decoction (note: doses >28 g/day have been reported to paradoxically suppress immune function in preliminary observations) or 500–1,500 mg/day standardized extract.',
  p_dosage_fr := 'OMS Vol. 1 / Référence adulte (racine d''Astragalus membranaceus, adultes >=18 ans) : 9 à 30 g/jour de racine en décoction (les doses >28 g/jour pourraient inverser l''effet immunitaire) ou 500 à 1 500 mg/jour d''extrait.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'TRANSPLANT REJECTION & AUTOIMMUNE CONTRAINDICATION (MSKCC / NCCIH): Astragalus stimulates immune function and has been linked to a ~50% drop in tacrolimus blood levels—STRICTLY AVOID in organ transplant recipients, alongside immunosuppressants (tacrolimus, cyclosporine, sirolimus, corticosteroids, cyclophosphamide), and in autoimmune diseases (lupus, MS, rheumatoid arthritis).',
    'HYPOTENSION & DIURETIC/GLYCEMIC EFFECTS (MSKCC): Astragalus may LOWER blood pressure (hypotension—NOT high blood pressure) and lower blood glucose; monitor with antihypertensives, diuretics, lithium, and antidiabetics.',
    'PREGNANCY, LACTATION & TOXIC LOCOWEED DISTINCTION: Avoid medicinal astragalus during pregnancy and breastfeeding (insufficient human data). Never confuse medicinal Astragalus membranaceus with toxic swainsonine- or selenium-accumulating Astragalus locoweed species (neurotoxic).'
  ],
  p_contraindications_fr := ARRAY[
    'REJET DE GREFFE ET MALADIES AUTO-IMMUNES (MSKCC / NCCIH) : l''astragale stimule l''immunité et a été associé à une chute d''environ 50 % des taux de tacrolimus — ÉVITER STRICTEMENT chez les patients greffés, sous immunosuppresseurs (tacrolimus, ciclosporine, corticoïdes) et en cas de maladie auto-immune.',
    'HYPOTENSION ET GLYCÉMIE (MSKCC) : peut ABAISSER la tension artérielle (hypotension) et la glycémie ; prudence avec antihypertenseurs, diurétiques, lithium et antidiabétiques.',
    'GROSSESSE/ALLAITEMENT ET ESPÈCES TOXIQUES : éviter pendant la grossesse et l''allaitement ; ne jamais confondre Astragalus membranaceus avec les espèces toxiques d''Astragalus (« locoweeds » contenant de la swainsonine).'
  ],
  p_faq_safety_en := 'Astragalus (Astragalus membranaceus) must be STRICTLY AVOIDED by organ-transplant recipients, anyone taking immunosuppressants (documented ~50% drop in tacrolimus levels), and people with autoimmune diseases (lupus, MS, RA). It can cause hypotension (low blood pressure, not high BP), may interact with lithium/antidiabetics, should be avoided in pregnancy/breastfeeding, and must not be confused with toxic swainsonine-containing locoweed species.',
  p_faq_safety_fr := 'L''astragale doit être strictement évité chez les patients greffés, sous immunosuppresseurs (chute d''environ 50 % du tacrolimus) et en cas de maladie auto-immune. Il peut provoquer une hypotension (et non une HTA), interagir avec le lithium/antidiabétiques, et doit être évité pendant la grossesse et l''allaitement.',
  p_faq_dosage_en := 'WHO Vol. 1 adult reference: 9–30 g/day dried Astragalus membranaceus root as decoction (avoid exceeding 28–30 g/day) or 500–1,500 mg/day standardized extract.',
  p_faq_dosage_fr := 'OMS Vol. 1 (adulte) : 9 à 30 g/jour de racine d''Astragalus membranaceus en décoction ou 500 à 1 500 mg/jour d''extrait.',
  p_review_note := 'Fixed astragalus BP direction (hypotension), elevated transplant/tacrolimus/autoimmune bans & added locoweed warning'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'echinacea',
  p_dosage_en := 'EMA HMPC (Echinaceae purpureae herba, adults & adolescents >=12 yrs, SHORT-TERM <=10 DAYS): 6–9 mL/day expressed fresh-herb juice (or dry-extract equivalent per product label) started at the first sign of a common cold; do NOT take continuously >10 days.',
  p_dosage_fr := 'EMA HMPC (Echinaceae purpureae herba, >=12 ans, COURT TERME <=10 JOURS) : 6 à 9 mL/jour de suc frais exprimé (ou équivalent extrait sec) dès les premiers signes du rhume, pendant 10 jours maximum.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC CONTRAINDICATIONS: Hypersensitivity to Echinacea or Asteraceae (ragweed, daisy, marigold, chrysanthemum) plants; risk of severe allergic reactions/anaphylaxis in atopic individuals.',
    'PROGRESSIVE SYSTEMIC / AUTOIMMUNE & IMMUNOSUPPRESSED EXCLUSIONS (EMA): Contraindicated in progressive systemic disorders (tuberculosis, sarcoidosis), autoimmune diseases (lupus, MS, collagenosis), immunodeficiencies (HIV/AIDS), hematologic malignancies (leukemia), and alongside immunosuppressant therapy.',
    'AGE & PREGNANCY LIMITS (EMA): Not recommended in children under 12 years (especially <1–6 yrs due to rash/allergy risk) or during pregnancy and breastfeeding without medical advice; limit continuous use to <=10 days.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDICATIONS EMA HMPC : allergie à l''échinacée ou aux Astéracées (risque de réaction allergique sévère/anaphylaxie chez les sujets atopiques).',
    'MALADIES SYSTÉMIQUES / AUTO-IMMUNES / IMMUNOSUPPRESSION (EMA) : contre-indiqué en cas de tuberculose, sarcoïdose, maladie auto-immune (lupus, SEP), VIH/SIDA, leucémie ou traitement immunosuppresseur.',
    'ÂGE ET GROSSESSE (EMA) : déconseillé chez les enfants de moins de 12 ans, pendant la grossesse et l''allaitement ; limiter la cure à <=10 jours.'
  ],
  p_faq_safety_en := 'Echinacea is contraindicated by EMA in Asteraceae/ragweed allergy, autoimmune diseases (lupus, MS), progressive systemic conditions (tuberculosis, sarcoidosis), HIV/AIDS, leukemia, and immunosuppressant therapy. It is not recommended in children under 12 years or during pregnancy/breastfeeding, and should be limited to <=10 days per episode.',
  p_faq_safety_fr := 'L''échinacée est contre-indiquée par l''EMA en cas d''allergie aux Astéracées, de maladie auto-immune, de tuberculose/sarcoïdose, de VIH, de leucémie ou de traitement immunosuppresseur, et déconseillée avant 12 ans, pendant la grossesse et l''allaitement (<=10 jours).',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs, <=10 days max): 6–9 mL/day expressed Echinacea purpurea juice (or equivalent standardized dry extract) started at cold onset.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans, <=10 jours max) : 6 à 9 mL/jour de suc frais exprimé d''Echinacea purpurea dès les premiers symptômes.',
  p_review_note := 'Enforced EMA Asteraceae allergy, autoimmune/systemic exclusions, <12y & <=10-day cap on echinacea'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'elderberry',
  p_dosage_en := 'Adult clinical cold/flu syrup studies (COOKED/PROCESSED ripe Sambucus nigra berry extract ONLY, adults >=18 yrs): typically 15 mL standardized syrup (or 175–300 mg standardized extract) 2–4 times daily for 3–5 days at symptom onset; NEVER consume raw/unripe berries, leaves, stems, or bark.',
  p_dosage_fr := 'Études adultes (extrait de baies mûres CUITES/TRANSFORMÉES de Sambucus nigra UNIQUEMENT) : typiquement 15 mL de sirop standardisé (ou 175–300 mg d''extrait) 2 à 4 fois/jour pendant 3–5 jours ; NE JAMAIS consommer de baies crues/vertes, feuilles, tiges ou écorce.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CYANOGENIC GLYCOSIDE POISONING HAZARD (NCCIH): Raw or unripe elderberries, leaves, stems, bark, and roots contain sambunigrin (releases toxic hydrogen cyanide), causing severe nausea, vomiting, diarrhea, weakness, and poisoning—use ONLY commercially processed or thoroughly cooked fully ripe berries.',
    'PREGNANCY, LACTATION & PEDIATRIC CAUTION (NCCIH): Safety of concentrated elderberry supplements is not established in pregnancy or breastfeeding (avoid); ignore unlabelled homeopathic infant/child granule counts.',
    'Use caution in autoimmune diseases or alongside immunosuppressant drugs; never rely on elderberry to replace influenza antivirals or medical care for severe respiratory illness.'
  ],
  p_contraindications_fr := ARRAY[
    'DANGER DE GLYCOSIDES CYANOGÈNES (NCCIH) : les baies crues ou vertes, feuilles, tiges, écorces et racines contiennent de la sambunigrine (libérant du cyanure) — n''utiliser QUE des baies parfaitement mûres et bien cuites ou des extraits commerciaux traités.',
    'GROSSESSE ET ALLAITEMENT (NCCIH) : éviter les compléments concentrés pendant la grossesse et l''allaitement faute de données ; ignorer les granules homéopathiques non étiquetés pour nourrissons.',
    'Prudence en cas de maladie auto-immune ou de traitement immunosuppresseur.'
  ],
  p_faq_safety_en := 'NEVER eat raw or unripe elderberries, leaves, stems, or bark—they contain cyanogenic glycosides (sambunigrin) that release cyanide and cause severe vomiting/poisoning (NCCIH). Only thoroughly cooked ripe berries or processed extracts should be consumed; avoid concentrated supplements in pregnancy, breastfeeding, and autoimmune/immunosuppressed states without medical advice.',
  p_faq_safety_fr := 'NE JAMAIS consommer de baies de sureau crues ou vertes, ni de feuilles, tiges ou écorces (glycosides cyanogènes toxiques). Utiliser uniquement des baies mûres cuites ou des extraits commerciaux ; éviter les compléments pendant la grossesse et l''allaitement.',
  p_faq_dosage_en := 'Adult clinical trials of processed/cooked ripe Sambucus nigra extract use 15 mL standardized syrup (or 175–300 mg extract) 2–4 times daily for 3–5 days. Never consume raw/unripe plant parts.',
  p_faq_dosage_fr := 'Essais adultes (extrait cuit/traité de baies mûres uniquement) : 15 mL de sirop standardisé ou 175–300 mg d''extrait 2–4×/jour pendant 3–5 jours.',
  p_review_note := 'Added NCCIH raw-part cyanogenic/sambunigrin poisoning warning & pregnancy/lactation/homeopathic cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'pumpkin-seed',
  p_dosage_en := 'EMA HMPC (Cucurbitae semen — Cucurbita pepo seed, adults >=18 yrs ONLY for BPH/overactive bladder after medical check): 2.5–7.5 g whole/crushed seeds twice daily (5–15 g/day), OR 1–2 g pumpkin seed oil 3 times daily, OR 500 mg dry extract twice daily.',
  p_dosage_fr := 'EMA HMPC (Cucurbitae semen, adultes >=18 ans UNIQUEMENT pour HBP / vessie hyperactive après avis médical) : 2,5 à 7,5 g de graines 2 fois/jour (5–15 g/jour) ou 1–2 g d''huile 3 fois/jour.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC MEDICAL EXCLUSION REQUIREMENT: Medicinal pumpkin seed for lower urinary tract symptoms (BPH stages I–II or overactive bladder) should be used ONLY after a physician excludes serious conditions such as prostate cancer or urinary tract infection; seek prompt care for fever, acute urinary retention, painful urination, or blood in urine.',
    'EMA HMPC: Medicinal preparations are NOT recommended during pregnancy, breastfeeding, or in children/adolescents under 18 years (culinary roasted pumpkin seeds as food are distinct).',
    'Contraindicated in Cucurbitaceae (pumpkin, squash, melon) hypersensitivity.'
  ],
  p_contraindications_fr := ARRAY[
    'EXCLUSION MÉDICALE REQUISE (EMA HMPC) : l''usage médicinal pour les troubles urinaires (HBP ou vessie hyperactive) impose d''écarter d''abord un cancer prostatique ou une infection urinaire ; consulter en cas de fièvre, rétention ou hématurie.',
    'EMA HMPC : préparations médicinales déconseillées pendant la grossesse, l''allaitement et chez les moins de 18 ans (usage culinaire distinct).',
    'Contre-indiqué en cas d''allergie aux Cucurbitacées.'
  ],
  p_faq_safety_en := 'While culinary pumpkin seeds are a safe food, medicinal pumpkin seed (Cucurbitae semen) for BPH/overactive bladder requires a doctor to rule out serious urinary/prostate disease first, and EMA does NOT recommend medicinal preparations in pregnancy, breastfeeding, or under 18 years.',
  p_faq_safety_fr := 'Hors usage alimentaire, les graines de courge médicinales (HBP/vessie hyperactive) exigent un diagnostic médical préalable et sont déconseillées par l''EMA pendant la grossesse, l''allaitement et avant 18 ans.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs) medicinal dose: 2.5–7.5 g seeds twice daily (5–15 g/day) or 1–2 g seed oil 3×/day after medical evaluation.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : 2,5 à 7,5 g de graines 2 fois/jour (5–15 g/jour) ou 1–2 g d''huile 3×/jour après avis médical.',
  p_review_note := 'Replaced ''Very safe - minimal contraindications'' on pumpkin-seed with EMA BPH medical check & pregnancy/<18 rules'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'acai-berry-antioxidant',
  p_dosage_en := 'Dietary food/beverage only; no authoritative EMA or Health Canada therapeutic supplement dose is established for acai berry (Euterpe oleracea) — consume ONLY pasteurized/thermally processed pulp or reputable commercial products.',
  p_dosage_fr := 'Aliment/boisson uniquement ; aucune posologie thérapeutique EMA/Santé Canada établie pour l''açaï (Euterpe oleracea) — consommer UNIQUEMENT de la pulpe pasteurisée ou traitée thermiquement.',
  p_contraindications_en := ARRAY[
    'CHAGAS DISEASE RISK FROM RAW/UNPASTEURIZED JUICE (NCCIH / CDC): Consuming raw, unpasteurized artisan acai juice/pulp in endemic regions has caused oral outbreaks of Chagas disease (Trypanosoma cruzi)—use ONLY pasteurized or blanched products.',
    'MRI IMAGING INTERFERENCE (NCCIH): Large oral intakes of acai pulp can interfere with gastrointestinal MRI scan results—inform your radiologist/physician before an abdominal MRI.',
    'PREGNANCY & LACTATION (NCCIH): Food amounts of pasteurized acai are common, but safety of concentrated acai dietary supplements in pregnancy and breastfeeding is unknown; avoid in palm/Arecaceae allergy.'
  ],
  p_contraindications_fr := ARRAY[
    'RISQUE DE MALADIE DE CHAGAS (JUS CRU NON PASTEURISÉ — NCCIH / CDC) : la pulpe d''açaï artisanale non pasteurisée peut transmettre Trypanosoma cruzi — consommer UNIQUEMENT des produits pasteurisés.',
    'INTERFÉRENCE IRM (NCCIH) : de grandes quantités d''açaï peuvent altérer les résultats d''une IRM gastro-intestinale — prévenir le radiologue.',
    'GROSSESSE/ALLAITEMENT (NCCIH) : sécurité des compléments concentrés inconnue ; prudence en cas d''allergie aux Arécacées.'
  ],
  p_faq_safety_en := 'Pasteurized acai food products are generally well tolerated, but NCCIH warns of three specific issues: (1) raw/unpasteurized acai juice carries a risk of Chagas disease (Trypanosoma cruzi), (2) large amounts can affect gastrointestinal MRI results, and (3) concentrated acai supplements lack safety data in pregnancy and breastfeeding.',
  p_faq_safety_fr := 'L''açaï pasteurisé est bien toléré comme aliment, mais le NCCIH signale trois précautions : risque de maladie de Chagas avec le jus cru non pasteurisé, interférence possible avec les IRM digestives, et sécurité inconnue des compléments concentrés pendant la grossesse et l''allaitement.',
  p_faq_dosage_en := 'No therapeutic supplement dose is established by EMA or Health Canada; consume pasteurized acai pulp/berries in normal dietary amounts.',
  p_faq_dosage_fr := 'Aucune posologie thérapeutique établie ; consommer de l''açaï pasteurisé en quantités alimentaires normales.',
  p_review_note := 'Replaced ''Very safe - minimal contraindications'' on acai with NCCIH Chagas disease, MRI interference & pregnancy notes'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'mallow',
  p_dosage_en := 'EMA HMPC (Malvae folium / Malvae sylvestris flos, adults & adolescents >=12 yrs): 1.5–2 g dried leaf or flower as herbal tea/macerate 3–4 times daily (max 5–6 g/day) for oral/pharyngeal irritation, dry cough, or mild GI discomfort; separate from oral medications by >=1 hour.',
  p_dosage_fr := 'EMA HMPC (Malvae folium / flos, >=12 ans) : 1,5 à 2 g de feuilles ou fleurs séchées en infusion/macération 3 à 4 fois/jour (max 5–6 g/jour) ; espacer d''au moins 1 heure des médicaments oraux.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Medicinal mallow preparations are NOT recommended during pregnancy, breastfeeding, or in children under 12 years (insufficient safety data—do NOT state ''none known'').',
    'ORAL DRUG ABSORPTION DELAY: Mucilage can slow absorption of concurrently taken oral drugs—separate by at least 1 hour.',
    'Contraindicated in Malvaceae hypersensitivity; consult a doctor if cough involves fever, dyspnea, or purulent sputum.'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : préparations médicinales déconseillées pendant la grossesse, l''allaitement et chez les enfants de moins de 12 ans.',
    'RETARD D''ABSORPTION MÉDICAMENTEUSE : espacer la mauve d''au moins 1 heure de tout médicament oral (mucilages).',
    'Contre-indiqué en cas d''allergie aux Malvacées ; consulter en cas de fièvre ou dyspnée.'
  ],
  p_faq_safety_en := 'EMA HMPC does NOT recommend medicinal mallow (Malva sylvestris) during pregnancy, breastfeeding, or in children under 12 years. Separate from other oral medications by >=1 hour (mucilage may slow absorption) and avoid in Malvaceae allergy.',
  p_faq_safety_fr := 'L''EMA déconseille la mauve médicinale pendant la grossesse, l''allaitement et avant 12 ans. Espacer d''au moins 1 heure des médicaments oraux (mucilages).',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs): 1.5–2 g dried mallow leaves or flowers as infusion 3–4 times daily (max 5–6 g/day), taken >=1 hour apart from oral medications.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : 1,5 à 2 g de feuilles ou fleurs en infusion 3–4 fois/jour (max 5–6 g/jour), à >=1 heure des médicaments.',
  p_review_note := 'Replaced ''None known at therapeutic doses'' on mallow with EMA pregnancy/lactation/<12y & mucilage drug-separation rules'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'st-johns-wort',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EXTENSIVE LIFE-THREATENING DRUG INTERACTIONS (EMA / NCCIH / FDA): Potent inducer of CYP3A4, CYP2C9, CYP2C19, and P-glycoprotein—CONTRAINDICATED with cyclosporine, tacrolimus, HIV antiretrovirals (saquinavir, indinavir, ritonavir), HCV antivirals, irinotecan, imatinib, warfarin, DOACs (rivaroxaban, apixaban, dabigatran, edoxaban), digoxin, and hormonal contraceptives (unintended pregnancy); SEROTONIN SYNDROME risk with SSRIs, SNRIs, TCAs, MAOIs, triptans, and tramadol.',
    'PREGNANCY, BREASTFEEDING & SURGERY: Not recommended during pregnancy or breastfeeding (EMA/NCCIH; infant colic/drowsiness reported via breast milk) or in children/adolescents under 18; STOP at least 1–2 weeks before elective surgery (anesthesia interactions).',
    'Avoid in severe/suicidal depression (requires urgent medical care), bipolar disorder (mania risk), and intense UV exposure (hypericin photosensitivity).'
  ],
  p_contraindications_fr := ARRAY[
    'INTERACTIONS MÉDICAMENTEUSES MAJEURES ET POTENTIELLEMENT MORTELLES (EMA / NCCIH) : inducteur puissant des CYP3A4/2C9/2C19 et de la P-gp — CONTRE-INDIQUÉ avec ciclosporine, tacrolimus, antirétroviraux VIH, anticancéreux (irinotécan, imatinib), warfarine, AOD, digoxine et contraceptifs hormonaux (risque de grossesse non désirée) ; risque de SYNDROME SÉROTONINERGIQUE avec ISRS/IRSN/IMAO/triptans.',
    'GROSSESSE, ALLAITEMENT ET CHIRURGIE : déconseillé pendant la grossesse, l''allaitement et avant 18 ans ; ARRÊTER au moins 1 à 2 semaines avant chirurgie.',
    'Photosensibilisation aux UV ; contre-indiqué en cas de dépression sévère ou de trouble bipolaire.'
  ],
  p_faq_safety_en := 'St. John''s wort (Hypericum perforatum) has life-threatening drug interactions (CYP3A4/P-gp induction + serotonin syndrome) and is CONTRAINDICATED with transplant drugs (cyclosporine, tacrolimus), HIV/cancer drugs, warfarin, DOACs, digoxin, oral contraceptives, and antidepressants (SSRIs/SNRIs/MAOIs). Also avoid in pregnancy, breastfeeding, under 18, bipolar disorder, intense sun exposure, and stop >=1–2 weeks before surgery.',
  p_faq_safety_fr := 'Le millepertuis présente des interactions majeures potentiellement mortelles (ciclosporine, tacrolimus, VIH, chimiothérapies, warfarine, AOD, digoxine, pilule contraceptive, antidépresseurs/syndrome sérotoninergique). Éviter aussi pendant la grossesse, l''allaitement, avant 18 ans, en cas de trouble bipolaire et arrêter >=1–2 semaines avant chirurgie.',
  p_review_note := 'Added missing pregnancy, breastfeeding, <18, pre-surgery stop & comprehensive CYP/serotonin avoid-list to st-johns-wort'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'garlic',
  p_contraindications_en := ARRAY[
    'BLEEDING & SURGERY PRECAUTION (NCCIH / EMA): Concentrated garlic supplements inhibit platelet aggregation—avoid or monitor closely with warfarin, DOACs, aspirin, clopidogrel, or bleeding disorders, and STOP high-dose garlic supplements 7–14 days before elective surgery.',
    'ANTIRETROVIRAL / CYP INTERACTION (FDA / NCCIH): Garlic supplements significantly reduce blood levels of HIV protease inhibitors (saquinavir) and may alter CYP2E1/3A4/P-gp substrates (including isoniazid and cyclosporine).',
    'PREGNANCY & LACTATION: Culinary food amounts are safe, but EMA does not recommend concentrated medicinal garlic supplements during pregnancy or breastfeeding due to insufficient safety data (may also alter breast-milk odor).'
  ],
  p_contraindications_fr := ARRAY[
    'RISQUE HÉMORRAGIQUE ET CHIRURGIE (NCCIH / EMA) : les compléments concentrés d''ail inhibent l''agrégation plaquettaire — prudence avec warfarine, AOD, aspirine, clopidogrel et ARRÊT 7 à 14 jours avant chirurgie.',
    'INTERACTION ANTIRÉTROVIRAUX (FDA / NCCIH) : réduit nettement les taux de saquinavir et peut interagir avec l''isoniazide ou la ciclosporine.',
    'GROSSESSE ET ALLAITEMENT : sûr en cuisine, mais l''EMA déconseille les compléments concentrés pendant la grossesse et l''allaitement.'
  ],
  p_faq_safety_en := 'Culinary garlic is safe, but concentrated garlic supplements should be avoided in pregnancy and breastfeeding (EMA), in active bleeding disorders, alongside saquinavir/HIV protease inhibitors, and should be stopped 7–14 days before surgery. Use caution with warfarin, DOACs, aspirin, and clopidogrel.',
  p_faq_safety_fr := 'Hors cuisine, éviter les compléments concentrés d''ail pendant la grossesse, l''allaitement, en cas de trouble hémorragique ou sous saquinavir ; arrêter 7 à 14 jours avant chirurgie et prudence avec anticoagulants/antiagrégants.',
  p_review_note := 'Added missing pregnancy/breastfeeding, surgery, bleeding & saquinavir warnings to garlic DB avoid-list & safety FAQ'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'bilberry',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC (Myrtilli fructus — bilberry FRUIT): Culinary fruit amounts are safe, but concentrated bilberry supplements are NOT recommended during pregnancy, breastfeeding, or in children under 18 without medical advice (consult a doctor if diarrhea persists >3 days or involves fever/blood).',
    'BLEEDING & GLYCEMIC CAUTIONS: High-dose anthocyanoside extracts may have mild antiplatelet effects (caution with warfarin, DOACs, aspirin, clopidogrel; stop before surgery) and mild blood-glucose lowering (monitor with antidiabetics).',
    'Distinguish bilberry FRUIT (Vaccinium myrtillus fruit) from bilberry LEAF (which carries chronic tannin/hydroquinone toxicity concerns and should not be used long-term).'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC (Myrtilli fructus — FRUIT) : sûr en usage alimentaire, mais les extraits concentrés sont déconseillés pendant la grossesse, l''allaitement et avant 18 ans sans avis médical.',
    'PRUDENCE SAIGNEMENT / GLYCÉMIE : prudence avec anticoagulants/antiagrégants (arrêt avant chirurgie) et antidiabétiques.',
    'Distinguer la baie de myrtille de la FEUILLE (risque toxique en usage prolongé).'
  ],
  p_faq_safety_en := 'Culinary bilberry fruit is safe, but concentrated bilberry fruit extracts should be avoided during pregnancy, breastfeeding, and under 18 without medical advice. Use caution with anticoagulants/antiplatelets and diabetes medications, stay within Health Canada''s max 160 mg/dose (480 mg/day) standardized extract cap, and do not confuse fruit with bilberry leaf.',
  p_faq_safety_fr := 'Hors usage alimentaire, éviter les extraits concentrés de myrtille pendant la grossesse, l''allaitement et avant 18 ans sans avis médical ; prudence avec anticoagulants et antidiabétiques (max Santé Canada 160 mg/prise, 480 mg/jour).',
  p_review_note := 'Fixed truncated bilberry safety FAQ (''...or a kidney or.'') & added fruit-vs-leaf, pregnancy & bleeding/glycemic cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'calendula',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EXTERNAL / OROMUCOSAL USE ONLY (EMA HMPC — Calendulae flos): EMA authorizes cutaneous application for minor skin inflammation/wounds and oromucosal gargle/rinse for minor mouth/throat inflammation (''none is swallowed'')—do NOT drink medicinal calendula tea internally during pregnancy or use unsterile infusions as eye drops for eye infections (risk of ocular infection).',
    'CONTRAINDICATED IN ASTERACEAE ALLERGY (ragweed, chrysanthemum, daisy, marigold).',
    'EMA AGE & PREGNANCY LIMITS: Not recommended during pregnancy or breastfeeding (internal use has traditional emmenagogue cautions), nor in children under 6 years (cutaneous) or under 12 years (oromucosal).'
  ],
  p_contraindications_fr := ARRAY[
    'USAGE CUTANÉ / OROMUQUEUX UNIQUEMENT (EMA HMPC) : bains de bouche sans avaler et application cutanée sur petites plaies ; ne pas ingérer en tisane médicinale pendant la grossesse et NE JAMAIS utiliser d''infusion non stérile dans les yeux.',
    'CONTRE-INDIQUÉ EN CAS D''ALLERGIE AUX ASTÉRACÉES.',
    'EMA : déconseillé pendant la grossesse, l''allaitement, avant 6 ans (cutané) et avant 12 ans (oromuqueux).'
  ],
  p_faq_safety_en := 'Calendula (Calendula officinalis) is covered by EMA strictly for topical skin and oromucosal rinse use (none swallowed)—do NOT use non-sterile calendula tea in the eyes or take internal medicinal doses during pregnancy or breastfeeding. Contraindicated in Asteraceae/ragweed allergy and not recommended under age 6 (skin) or under age 12 (mouth/throat).',
  p_faq_safety_fr := 'Le souci (Calendula officinalis) est réservé selon l''EMA à l''usage cutané et en bain de bouche (sans avaler). Contre-indiqué en cas d''allergie aux Astéracées, jamais dans les yeux, et déconseillé pendant la grossesse, l''allaitement, avant 6 ans (peau) et 12 ans (bouche).',
  p_review_note := 'Added EMA calendula safety FAQ, Asteraceae/pregnancy/age limits & removed internal-tea / eye-infection misuse'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'hieracium-pilosella',
  p_dosage_en := 'EMA HMPC (Hieracii pilosellae herba cum radice, adults >=18 yrs ONLY): 2–4 g dried herb as infusion 2–3 times daily (or 250–380 mg powdered herb 2–3×/day) for 2–4 weeks with abundant fluid intake.',
  p_dosage_fr := 'EMA HMPC (Hieracii pilosellae herba cum radice, adultes >=18 ans UNIQUEMENT) : 2 à 4 g en infusion 2 à 3 fois/jour pendant 2 à 4 semaines avec hydratation abondante.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC CONTRAINDICATIONS: Hypersensitivity to Asteraceae (ragweed, daisy, marigold) plants, and conditions requiring reduced fluid intake (severe cardiac or renal disease / edema).',
    'EMA HMPC: Not recommended during pregnancy, breastfeeding, or in children and adolescents under 18 years.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDICATIONS EMA HMPC : allergie aux Astéracées et pathologies nécessitant une restriction hydrique (insuffisance cardiaque ou rénale sévère).',
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et chez les moins de 18 ans.'
  ],
  p_faq_safety_en := 'Mouse-ear hawkweed (Hieracium pilosella) is contraindicated by EMA in Asteraceae allergy and severe heart or kidney disease requiring fluid restriction, and is not recommended during pregnancy, breastfeeding, or under 18 years.',
  p_faq_safety_fr := 'La piloselle est contre-indiquée par l''EMA en cas d''allergie aux Astéracées ou de restriction hydrique cardiaque/rénale, et déconseillée pendant la grossesse, l''allaitement et avant 18 ans.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs): 2–4 g dried herb as infusion 2–3 times daily for 2–4 weeks with plenty of water.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : 2 à 4 g en infusion 2 à 3 fois/jour pendant 2 à 4 semaines avec hydratation abondante.',
  p_review_note := 'Replaced false ''no contraindication'' on hieracium-pilosella with EMA Asteraceae, fluid-restriction & pregnancy/<18 bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'abies-balsamea',
  p_dosage_en := 'Topical / aromatic dilution only (adults >=18 yrs); no authoritative EMA or Health Canada oral therapeutic dose is established for balsam fir resin or essential oil—NEVER ingest balsam fir essential oil.',
  p_dosage_fr := 'Usage externe / aromatique dilué uniquement ; aucune posologie orale thérapeutique EMA/Santé Canada établie — NE JAMAIS ingérer d''huile essentielle de sapin baumier.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'DO NOT INGEST ESSENTIAL OIL OR RESIN INTERNALLY (GI/renal irritation and CNS toxicity risk).',
    'Contraindicated in bronchial asthma, whooping cough, or epilepsy (terpene-rich conifer oils can trigger bronchospasm or seizures), and in infants/young children (<2–6 yrs; never apply near face/nostrils).',
    'Not recommended during pregnancy, breastfeeding, or in conifer/terpene hypersensitivity.'
  ],
  p_contraindications_fr := ARRAY[
    'NE PAS INGÉRER L''HUILE ESSENTIELLE OU LA RÉSINE (irritation digestive/rénale et neurotoxicité).',
    'Contre-indiqué en cas d''asthme, coqueluche, épilepsie et chez les jeunes enfants (ne jamais appliquer près du visage).',
    'Déconseillé pendant la grossesse, l''allaitement et en cas d''allergie aux conifères/terpènes.'
  ],
  p_faq_safety_en := 'Do not ingest balsam fir (Abies balsamea) essential oil or resin. Avoid conifer essential oil in asthma/bronchospasm, epilepsy, pregnancy, breastfeeding, and infants/young children.',
  p_faq_safety_fr := 'Ne pas ingérer l''huile essentielle ou la résine de sapin baumier ; éviter en cas d''asthme, d''épilepsie, de grossesse, d''allaitement et chez les jeunes enfants.',
  p_faq_dosage_en := 'No safe oral therapeutic dose is established; use only properly diluted externally/aromatically in adults and keep away from young children.',
  p_faq_dosage_fr := 'Aucune posologie orale établie ; usage externe/aromatique dilué uniquement chez l''adulte.',
  p_review_note := 'Replaced ''no contraindication'' on abies-balsamea with asthma/epilepsy/pregnancy/non-oral warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'sweet-fern',
  p_dosage_en := 'No authoritative EMA or Health Canada oral therapeutic dose is established for sweet fern (Comptonia peregrina, Myricaceae); avoid internal medicinal use.',
  p_dosage_fr := 'Aucune posologie orale EMA ou Santé Canada n''est établie pour la comptonie voyageuse (Comptonia peregrina) ; éviter l''usage interne médicinal.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid oral sweet fern during pregnancy, breastfeeding, and in children due to high tannins, volatile terpenes, and lack of human clinical safety data.',
    'Avoid in liver, kidney, or heart disorders and in GI ulceration; tannins can bind oral medications (separate by >=2 hours if ever used).'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter l''usage oral pendant la grossesse, l''allaitement et chez l''enfant (tanins élevés, terpènes volatils et absence de données cliniques).',
    'Éviter en cas de trouble hépatique, rénal, cardiaque ou d''ulcère digestif.'
  ],
  p_faq_safety_en := 'Sweet fern (Comptonia peregrina) lacks human clinical safety data and is rich in tannins and volatile terpenes—avoid oral medicinal use during pregnancy, breastfeeding, in children, and in liver, kidney, or heart disease.',
  p_faq_safety_fr := 'Éviter la comptonie voyageuse par voie orale pendant la grossesse, l''allaitement, chez l''enfant et en cas de maladie hépatique, rénale ou cardiaque.',
  p_faq_dosage_en := 'No established safe oral therapeutic dose exists for sweet fern (Comptonia peregrina).',
  p_faq_dosage_fr := 'Aucune dose orale thérapeutique sûre n''est établie pour Comptonia peregrina.',
  p_review_note := 'Replaced ''No known significant contraindications'' on sweet-fern with pregnancy/organ/tannin cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'prunus-spinosa-herb',
  p_dosage_en := 'No authoritative EMA monograph exists for blackthorn (Prunus spinosa, Rosaceae); culinary ripe sloe fruit/flower infusion is distinct from cyanogenic seeds/pits/bark—NEVER crush or ingest pits/kernels.',
  p_dosage_fr := 'Aucune monographie EMA pour le prunellier (Prunus spinosa) ; la pulpe mûre culinaire est distincte des noyaux/amandes/écorce cyanogènes — NE JAMAIS écraser ni ingérer les noyaux.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CYANOGENIC GLYCOSIDE HAZARD: Blackthorn seeds/kernels, leaves, and bark contain amygdalin/prunasin, which release toxic hydrogen cyanide upon ingestion—NEVER crush, chew, or consume pits/kernels or unstandardized bark/leaf extracts.',
    'Avoid medicinal preparations during pregnancy, breastfeeding, and in children due to cyanogenic risk and lack of safety data.',
    'Avoid in Rosaceae stone-fruit allergy.'
  ],
  p_contraindications_fr := ARRAY[
    'DANGER CYANOGÈNE : les noyaux, amandes, feuilles et écorces contiennent de l''amygdaline/prunasine libérant du cyanure — NE JAMAIS écraser ni ingérer les noyaux ou extraits d''écorce/feuilles.',
    'Éviter l''usage médicinal pendant la grossesse, l''allaitement et chez l''enfant.',
    'Éviter en cas d''allergie aux Rosacées.'
  ],
  p_faq_safety_en := 'Blackthorn (Prunus spinosa) pits/kernels, leaves, and bark contain cyanogenic glycosides (amygdalin/prunasin) that release toxic cyanide—NEVER crush or eat pits/kernels. Avoid medicinal preparations during pregnancy, breastfeeding, in children, and in Rosaceae fruit allergy.',
  p_faq_safety_fr := 'Les noyaux, feuilles et écorces de prunellier contiennent des glycosides cyanogènes libérant du cyanure : ne jamais ingérer les noyaux et éviter l''usage médicinal pendant la grossesse, l''allaitement et chez l''enfant.',
  p_faq_dosage_en := 'No official therapeutic dose exists; culinary ripe sloe fruit (pits discarded intact) is food only—never ingest crushed kernels or concentrated cyanogenic parts.',
  p_faq_dosage_fr := 'Aucune dose thérapeutique officielle ; seuls les fruits mûrs dénoyautés ont un usage alimentaire.',
  p_review_note := 'Replaced ''None established'' on prunus-spinosa-herb with amygdalin/prunasin cyanide & pregnancy bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'prunus-persica-herb',
  p_dosage_en := 'Culinary ripe peach fruit flesh is food; medicinal peach kernel (Tao Ren, Persicae semen) contains toxic cyanogenic amygdalin and potent antiplatelet/uterotonic constituents—NO safe self-administered OTC dose exists for kernels, leaves, or bark.',
  p_dosage_fr := 'La chair du fruit mûr est alimentaire ; le noyau/amande de pêche (Tao Ren) contient de l''amygdaline cyanogène toxique et des composés antiagrégants/utérotoniques — AUCUNE posologie d''automédication sûre pour les noyaux, feuilles ou écorces.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CYANIDE POISONING HAZARD: Peach kernels/seeds (Tao Ren), leaves, and bark contain amygdalin/prunasin that release toxic hydrogen cyanide—NEVER crush or eat peach pits/kernels or use unstandardized leaf/bark extracts (fatal poisoning possible, especially in children).',
    'STRICTLY CONTRAINDICATED IN PREGNANCY & BLEEDING DISORDERS: Peach kernel (Tao Ren) has strong blood-moving/antiplatelet and uterotonic properties—contraindicated in pregnancy, breastfeeding, hemorrhagic conditions, and with warfarin, DOACs, aspirin, or clopidogrel.',
    'Avoid in Rosaceae/peach allergy (anaphylaxis risk).'
  ],
  p_contraindications_fr := ARRAY[
    'DANGER D''INTOXICATION AU CYANURE : les amandes de noyaux de pêche (Tao Ren), feuilles et écorces contiennent de l''amygdaline/prunasine libérant du cyanure — NE JAMAIS consommer les noyaux (risque mortel, surtout chez l''enfant).',
    'STRICTEMENT CONTRE-INDIQUÉ PENDANT LA GROSSESSE, L''ALLAITEMENT ET EN CAS DE TROUBLE HÉMORRAGIQUE ou sous anticoagulants/antiagrégants.',
    'Allergie possible aux Rosacées/pêche.'
  ],
  p_faq_safety_en := 'Peach fruit flesh is a safe food, but peach pits/kernels (Tao Ren), leaves, and bark contain cyanogenic glycosides (amygdalin/prunasin) that release lethal cyanide—never eat kernels. Medicinal Tao Ren is also strictly contraindicated in pregnancy, breastfeeding, children, bleeding disorders, and alongside anticoagulants/antiplatelets.',
  p_faq_safety_fr := 'La chair de pêche est alimentaire, mais les noyaux/amandes (Tao Ren), feuilles et écorces libèrent du cyanure toxique et sont strictement contre-indiqués pendant la grossesse, l''allaitement, chez l''enfant et sous anticoagulants/antiagrégants.',
  p_faq_dosage_en := 'No safe self-administered herbal dose exists for peach kernels, leaves, or bark (cyanogenic amygdalin risk); consume only ripe peach flesh as food.',
  p_faq_dosage_fr := 'Aucune posologie sûre d''automédication pour les noyaux, feuilles ou écorces de pêcher (risque cyanure).',
  p_review_note := 'Separated peach flesh from cyanogenic Tao Ren kernel/leaf/bark; added cyanide, bleeding & pregnancy bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'plum-bark',
  p_dosage_en := 'No authoritative EMA or Health Canada oral therapeutic dose is established for plum bark (Prunus domestica, Rosaceae); bark, leaves, and pits contain cyanogenic glycosides—do NOT self-administer internally (distinct from edible plum/prune fruit).',
  p_dosage_fr := 'Aucune posologie orale EMA/Santé Canada n''est établie pour l''écorce de prunier (Prunus domestica) ; l''écorce, les feuilles et les noyaux contiennent des glycosides cyanogènes — ne pas ingérer en automédication (distinct du fruit/pruneau).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CYANOGENIC GLYCOSIDE HAZARD: Prunus domestica bark, leaves, and pits contain prunasin/amygdalin capable of releasing hydrogen cyanide—avoid internal self-use and NEVER crush/eat plum pits.',
    'Contraindicated during pregnancy, breastfeeding, in children, and in Rosaceae stone-fruit allergy.'
  ],
  p_contraindications_fr := ARRAY[
    'DANGER CYANOGÈNE : l''écorce, les feuilles et les noyaux de Prunus domestica contiennent prunasine/amygdaline (cyanure) — éviter l''usage interne et ne jamais ingérer les noyaux.',
    'Contre-indiqué pendant la grossesse, l''allaitement, chez l''enfant et en cas d''allergie aux Rosacées.'
  ],
  p_faq_safety_en := 'Plum bark, leaves, and pits (Prunus domestica) contain cyanogenic glycosides (prunasin/amygdalin) that release cyanide—avoid internal medicinal use and never eat crushed pits. Contraindicated in pregnancy, breastfeeding, and children (edible plum/prune fruit is distinct).',
  p_faq_safety_fr := 'L''écorce, les feuilles et les noyaux de prunier renferment des glycosides cyanogènes : éviter l''usage interne médicinal, la grossesse, l''allaitement et chez l''enfant.',
  p_faq_dosage_en := 'No established safe oral therapeutic dose exists for Prunus domestica bark (edible plum/prune fruit is distinct).',
  p_faq_dosage_fr := 'Aucune dose orale sûre n''est établie pour l''écorce de Prunus domestica (distincte du pruneau alimentaire).',
  p_review_note := 'Added cyanogenic prunasin/amygdalin warning & separated plum bark from edible prunes'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'cypripedium-pubescens',
  p_dosage_en := 'No authoritative EMA or Health Canada safe oral therapeutic dose is established for yellow lady''s slipper (Cypripedium parviflorum var. pubescens, Orchidaceae); AVOID harvesting or purchasing wild material (CITES Appendix II protected endangered orchid) and NEVER give to infants or children.',
  p_dosage_fr := 'Aucune posologie orale sûre EMA/Santé Canada n''est établie pour le sabot de Vénus jaune (Cypripedium pubescens) ; espèce protégée menacée (CITES Annexe II) et JAMAIS pour les nourrissons ou enfants.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONSERVATION / CITES APPENDIX II PROTECTED ORCHID: Wild populations are threatened/endangered across North America—do NOT wild-harvest; commercial products are frequently misidentified or adulterated.',
    'NEVER USE IN INFANTS OR CHILDREN (obsolete 19th-century infant teething/sedation folklore is unsafe); avoid during pregnancy and breastfeeding.',
    'Contains quinones (cypripedin) that cause allergic contact dermatitis; high oral doses have been associated with hallucinations, restlessness, headache, and GI upset.'
  ],
  p_contraindications_fr := ARRAY[
    'ORCHIDÉE PROTÉGÉE (CITES ANNEXE II) : espèce menacée — ne jamais cueillir à l''état sauvage.',
    'NE JAMAIS DONNER AUX NOURRISSONS OU ENFANTS (le folklore ancien sur les poussées dentaires est dangereux) ; éviter pendant la grossesse et l''allaitement.',
    'Contient de la cypripédine allergisante (dermatite de contact) et peut provoquer agitation ou hallucinations à forte dose.'
  ],
  p_faq_safety_en := 'Yellow lady''s slipper (Cypripedium pubescens) is a CITES Appendix II protected orchid with NO verified modern clinical dosing. Never give it to infants or children (obsolete teething folklore is unsafe), avoid in pregnancy and breastfeeding, and note contact-dermatitis (cypripedin) and CNS/hallucination risks.',
  p_faq_safety_fr := 'Orchidée protégée (CITES Annexe II) sans posologie clinique validée : ne jamais donner aux nourrissons/enfants, éviter pendant la grossesse et l''allaitement (risque de dermatite à la cypripédine et d''effets neurologiques).',
  p_faq_dosage_en := 'No verified safe therapeutic adult dose exists; avoid wild-harvested CITES Appendix II material and never use in children.',
  p_faq_dosage_fr := 'Aucune dose thérapeutique sûre validée ; espèce protégée CITES Annexe II, interdite chez l''enfant.',
  p_review_note := 'Removed infant teething promotion; added CITES Appendix II conservation, cypripedin & pregnancy/child bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'catalpa-bignonioides',
  p_dosage_en := 'No authoritative EMA or Health Canada oral therapeutic dose is established for southern catalpa (Catalpa bignonioides, Bignoniaceae); roots and unprocessed parts are considered toxic—do NOT self-administer internally or give to children.',
  p_dosage_fr := 'Aucune posologie orale EMA/Santé Canada n''est établie pour le catalpa commun (Catalpa bignonioides) ; les racines sont considérées toxiques — ne pas utiliser en automédication ni chez l''enfant.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'TOXICITY & LACK OF CLINICAL SAFETY DATA: Catalpa roots are poisonous and bark/pods lack modern human clinical safety or efficacy studies—NEVER use to self-treat asthma, bronchitis, or pediatric conditions.',
    'Contraindicated during pregnancy, breastfeeding, and in infants/children (remove obsolete 19th-century pediatric claims).'
  ],
  p_contraindications_fr := ARRAY[
    'TOXICITÉ ET ABSENCE DE DONNÉES CLINIQUES : les racines sont toxiques et aucune étude clinique humaine ne valide son usage — ne jamais automédiquer asthme ou bronchite.',
    'Contre-indiqué pendant la grossesse, l''allaitement et chez les enfants.'
  ],
  p_faq_safety_en := 'Southern catalpa (Catalpa bignonioides) roots are toxic and no modern clinical data support internal use of any part. Never use in children, pregnancy, or breastfeeding, and never substitute for prescribed asthma medications.',
  p_faq_safety_fr := 'Les racines de catalpa sont toxiques et aucune donnée clinique ne soutient l''usage interne ; contre-indiqué chez l''enfant, pendant la grossesse et l''allaitement.',
  p_faq_dosage_en := 'No safe therapeutic adult dose is established for Catalpa bignonioides; avoid internal self-use.',
  p_faq_dosage_fr := 'Aucune dose thérapeutique sûre établie pour Catalpa bignonioides.',
  p_review_note := 'Removed pediatric promotion & added root toxicity / pregnancy / asthma-substitution warnings on catalpa-bignonioides'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'penthorum-sedoides',
  p_desc_en := 'Ditch stonecrop (Penthorum sedoides L., Penthoraceae) is a wetland perennial with obsolete 19th-century eclectic uses (historical references to ''cholera infantum'' are dangerous and must NEVER be applied to infants or children). No modern human clinical trials, authoritative monographs, or verified safe oral dosages exist.',
  p_desc_fr := 'La penthore faux-orpin (Penthorum sedoides) est une plante des zones humides aux usages éclectiques obsolètes du XIXe siècle (les mentions historiques pour le « choléra infantile » sont dangereuses et ne doivent JAMAIS être appliquées aux nourrissons ou enfants). Aucun essai clinique humain ni monographie n''existe.',
  p_dosage_en := 'No authoritative EMA or Health Canada safe oral therapeutic dose is established for Penthorum sedoides; NEVER give to infants or children.',
  p_dosage_fr := 'Aucune posologie orale sûre EMA/Santé Canada n''est établie pour Penthorum sedoides ; NE JAMAIS donner aux nourrissons ou enfants.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'NEVER USE IN INFANTS OR CHILDREN: Obsolete 19th-century references to infant diarrhea (''cholera infantum'') are unsafe—acute infant diarrhea requires urgent medical hydration/pediatric care.',
    'Avoid during pregnancy, breastfeeding, and in anyone taking prescription medications due to complete absence of modern human safety data.'
  ],
  p_contraindications_fr := ARRAY[
    'NE JAMAIS UTILISER CHEZ LE NOURRISSON OU L''ENFANT : toute diarrhée aiguë du nourrisson impose une prise en charge pédiatrique immédiate.',
    'Éviter pendant la grossesse et l''allaitement faute de données cliniques modernes.'
  ],
  p_faq_safety_en := 'Penthorum sedoides has NO modern human clinical safety data or established dose. Never use in infants or children (historical ''cholera infantum'' mentions are obsolete and dangerous), pregnancy, or breastfeeding.',
  p_faq_safety_fr := 'Penthorum sedoides ne dispose d''aucune donnée clinique moderne de sécurité : interdit chez les nourrissons/enfants, pendant la grossesse et l''allaitement.',
  p_faq_dosage_en := 'No verified therapeutic adult dose exists for Penthorum sedoides; never give to children.',
  p_faq_dosage_fr := 'Aucune dose thérapeutique validée pour Penthorum sedoides.',
  p_review_note := 'Removed ''cholera infantum'' pediatric lead from penthorum-sedoides & added infant/pregnancy bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'lemon-catnip',
  p_dosage_en := 'No formal EMA HMPC monograph exists; traditional adult infusion uses 1–2 tsp (~2–4 g) dried Nepeta cataria aerial herb steeped in boiling water up to 3 times daily—NOT for pregnancy, breastfeeding, or infants/young children.',
  p_dosage_fr := 'Aucune monographie EMA HMPC ; infusion adulte traditionnelle : 2 à 4 g de parties aériennes séchées jusqu''à 3 fois/jour — déconseillé pendant la grossesse, l''allaitement et chez les nourrissons/jeunes enfants.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PREGNANCY AND BREASTFEEDING (traditional uterine-stimulant/emmenagogue cautions; do NOT soften to ''large doses only'').',
    'DO NOT GIVE MEDICINAL CATNIP TO INFANTS OR YOUNG CHILDREN (case reports of excessive CNS depression/drowsiness in infants); avoid combining with sedatives/CNS depressants or before surgery.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE ET L''ALLAITEMENT (précaution utérotonique/emménagogue).',
    'NE PAS DONNER AUX NOURRISSONS OU JEUNES ENFANTS (cas de sédation excessive rapportés) ; prudence avec les sédatifs et avant chirurgie.'
  ],
  p_faq_safety_en := 'Avoid medicinal lemon catnip (Nepeta cataria var. citriodora) during pregnancy (uterine-stimulant caution), breastfeeding, and in infants/young children (CNS sedation risk). Avoid combining with sedatives or before surgery.',
  p_faq_safety_fr := 'Éviter la cataire citronnée médicinale pendant la grossesse, l''allaitement et chez les nourrissons/jeunes enfants (risque de sédation) ; prudence avec les sédatifs.',
  p_faq_dosage_en := 'Traditional adult infusion: 2–4 g dried aerial herb up to 3 times daily; do not use in pregnancy or infants/children.',
  p_faq_dosage_fr := 'Infusion adulte traditionnelle : 2 à 4 g de plante séchée jusqu''à 3 fois/jour ; éviter chez la femme enceinte et l''enfant.',
  p_review_note := 'Removed pediatric promotion & enforced strict pregnancy/infant sedation warnings on lemon-catnip'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'kemangi-indo',
  p_dosage_en := 'Culinary herb use only (Ocimum × africanum / lemon basil); no authoritative EMA or Health Canada therapeutic supplement dose is established—avoid concentrated extracts and essential oils (potential estragole/methyleugenol content).',
  p_dosage_fr := 'Usage culinaire uniquement (Ocimum × africanum / basilic citronné) ; aucune posologie thérapeutique EMA/Santé Canada établie — éviter extraits concentrés et huiles essentielles (estragole/méthyleugénol).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'PREGNANCY & LACTATION CONTRADICTION RESOLVED: Culinary seasoning is distinct from medicinal extracts; avoid medicinal/concentrated Ocimum × africanum extracts and essential oil during pregnancy and breastfeeding (related Ocimum species carry estragole/uterotonic cautions, and ''lactation support'' is NOT clinically substantiated).',
    'Never ingest essential oil; avoid in Lamiaceae allergy and children.'
  ],
  p_contraindications_fr := ARRAY[
    'GROSSESSE ET ALLAITEMENT : hors cuisine, éviter les extraits concentrés et l''huile essentielle pendant la grossesse et l''allaitement (aucune preuve clinique pour le soutien à la lactation ; présence possible d''estragole).',
    'Ne jamais ingérer l''huile essentielle.'
  ],
  p_faq_safety_en := 'Culinary kemangi (Ocimum × africanum) is used as a food herb, but medicinal extracts and essential oil should be avoided during pregnancy and breastfeeding (potential estragole/uterotonic concerns; lactation claims are unverified).',
  p_faq_safety_fr := 'Sûr en usage culinaire, mais ses extraits concentrés et huiles essentielles sont à éviter pendant la grossesse et l''allaitement (les allégations sur la lactation ne sont pas validées).',
  p_faq_dosage_en := 'Culinary food amounts only; no established medicinal adult dose exists.',
  p_faq_dosage_fr := 'Usage culinaire uniquement ; aucune posologie médicinale établie.',
  p_review_note := 'Removed unsourced lactation claim & clarified culinary vs medicinal pregnancy/estragole cautions on kemangi-indo'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'amaranth',
  p_dosage_en := 'Edible grain/leaf vegetable (Amaranthus hybridus / A. cruentus) consumed as cooked food; no authoritative EMA or Health Canada medicinal supplement dose is established (always cook leaves to reduce oxalates and nitrates).',
  p_dosage_fr := 'Céréale et légume-feuille comestible (Amaranthus hybridus) consommé cuit ; aucune posologie médicinale EMA/Santé Canada établie (cuire les feuilles pour réduire oxalates et nitrates).',
  p_contraindications_en := ARRAY[
    'RAW LEAVES HIGH IN OXALATES & NITRATES: Always cook amaranth leaves thoroughly; limit high-oxalate leafy intake in patients with calcium-oxalate kidney stones or gout, and do not feed nitrate-rich leafy purees to young infants (<6 months).',
    'No clinical evidence supports concentrated amaranth extracts as a medical therapy; avoid unstandardized supplements during pregnancy/breastfeeding.'
  ],
  p_contraindications_fr := ARRAY[
    'FEUILLES CRUES RICHES EN OXALATES ET NITRATES : toujours bien cuire les feuilles ; limiter en cas de calculs rénaux d''oxalate et ne pas donner de purées riches en nitrates aux jeunes nourrissons (<6 mois).',
    'Éviter les compléments concentrés non standardisés pendant la grossesse et l''allaitement.'
  ],
  p_faq_safety_en := 'Cooked amaranth grain and leaves are safe dietary foods, but raw leaves are high in oxalates and nitrates (cook thoroughly, use caution in calcium-oxalate kidney stones, and avoid high-nitrate leaf purees in young infants). No medicinal supplement dose is established.',
  p_faq_safety_fr := 'Les graines et feuilles cuites d''amarante sont alimentaires, mais les feuilles crues sont riches en oxalates et nitrates (bien cuire ; prudence en cas de calculs rénaux et éviter chez les nourrissons <6 mois).',
  p_faq_dosage_en := 'Dietary food amounts only (cooked grain/leaves); no established medicinal supplement dose.',
  p_faq_dosage_fr := 'Usage alimentaire (graines et feuilles cuites) uniquement ; aucune dose médicinale établie.',
  p_review_note := 'Clarified food-only status of Amaranthus hybridus; added cooked-leaf oxalate/nitrate & infant notes'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'rou-gui',
  p_dosage_en := 'Chinese Pharmacopoeia / Traditional adult reference (Cinnamomum cassia inner bark — Rou Gui, adults >=18 yrs ONLY): 1–4.5 g/day dried bark (stay strictly below EFSA coumarin TDI of 0.1 mg/kg/day — Cassia bark is HIGH in hepatotoxic coumarin).',
  p_dosage_fr := 'Pharmacopée chinoise (écorce de Cinnamomum cassia — Rou Gui, adultes >=18 ans UNIQUEMENT) : 1 à 4,5 g/jour (rester sous la DJT EFSA de coumarine de 0,1 mg/kg/jour — la cannelle Cassia est riche en coumarine hépatotoxique).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'HIGH-COUMARIN HEPATOTOXICITY (EFSA TDI 0.1 mg/kg/day): Cinnamomum cassia bark (Rou Gui) contains far more coumarin than Ceylon cinnamon—avoid concentrated/prolonged use in liver disease or alongside hepatotoxic drugs.',
    'CONTRAINDICATED IN PREGNANCY AND BREASTFEEDING (TCM & modern regulatory contraindication—do NOT soften to ''large doses only'') and not for children under 18.',
    'Avoid in active bleeding disorders, peptic ulcers, or alongside warfarin/DOACs/antiplatelets and insulin/sulfonylureas without medical monitoring.'
  ],
  p_contraindications_fr := ARRAY[
    'HÉPATOTOXICITÉ DE LA COUMARINE (DJT EFSA 0,1 mg/kg/jour) : Cinnamomum cassia est très riche en coumarine — éviter en cas de maladie du foie ou de prise prolongée.',
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE, L''ALLAITEMENT ET AVANT 18 ANS.',
    'Prudence en cas d''ulcère, de trouble hémorragique ou sous anticoagulants/antiagrégants et antidiabétiques.'
  ],
  p_faq_safety_en := 'Rou Gui (Cinnamomum cassia bark) is high in hepatotoxic coumarin (stay under EFSA''s 0.1 mg/kg/day TDI) and is CONTRAINDICATED in pregnancy, breastfeeding, children under 18, liver disease, and active peptic ulcers. Use caution with anticoagulants/antiplatelets and antidiabetic medications.',
  p_faq_safety_fr := 'Rou Gui (Cinnamomum cassia) est riche en coumarine hépatotoxique et est contre-indiqué pendant la grossesse, l''allaitement, avant 18 ans, en cas de maladie hépatique ou d''ulcère ; prudence avec anticoagulants et antidiabétiques.',
  p_faq_dosage_en := 'Adult (18+) traditional range: 1–4.5 g/day dried Cassia bark short-term while keeping coumarin below EFSA''s 0.1 mg/kg/day TDI.',
  p_faq_dosage_fr := 'Adulte (18+) : 1 à 4,5 g/jour à court terme en respectant la DJT EFSA de coumarine (0,1 mg/kg/jour).',
  p_review_note := 'Enforced strict pregnancy ban & EFSA coumarin hepatotoxicity cap on rou-gui (Cinnamomum cassia)'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'angelica-dahurica',
  p_dosage_en := 'Chinese Pharmacopoeia traditional adult reference (Angelica dahurica root — Bai Zhi, adults >=18 yrs): 3–9 g/day dried root in decoction; avoid intense UV sun exposure during use.',
  p_dosage_fr := 'Pharmacopée chinoise (racine d''Angelica dahurica — Bai Zhi, adultes >=18 ans) : 3 à 9 g/jour en décoction ; éviter l''exposition intense aux UV.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'FURANOCOUMAINS & PHOTOTOXICITY: Rich in imperatorin, isoimperatorin, and bergapten—causes UV phytophotodermatitis and inhibits CYP enzymes (caution with photosensitizing drugs, warfarin, and CYP3A4/2C9 substrates).',
    'CONTRAINDICATED IN PREGNANCY, BREASTFEEDING, AND UNDER 18 YEARS (do NOT soften to ''large doses only'').',
    'Avoid in Apiaceae allergy and bleeding disorders.'
  ],
  p_contraindications_fr := ARRAY[
    'FURANOCOUMARINES ET PHOTOTOXICITÉ : riche en impératorine et bergaptène — éviter les UV intenses et prudence avec médicaments photosensibilisants, warfarine et substrats CYP.',
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE, L''ALLAITEMENT ET AVANT 18 ANS.',
    'Éviter en cas d''allergie aux Apiacées ou de trouble hémorragique.'
  ],
  p_faq_safety_en := 'Bai Zhi (Angelica dahurica) is rich in phototoxic furanocoumarins (avoid UV exposure and photosensitizing drugs), may interact with warfarin and CYP substrates, and is contraindicated in pregnancy, breastfeeding, children under 18, and Apiaceae allergy.',
  p_faq_safety_fr := 'Bai Zhi (Angelica dahurica) contient des furanocoumarines phototoxiques (éviter les UV), peut interagir avec la warfarine/CYP et est contre-indiqué pendant la grossesse, l''allaitement, avant 18 ans et en cas d''allergie aux Apiacées.',
  p_faq_dosage_en := 'Traditional adult (18+) decoction range: 3–9 g/day dried Angelica dahurica root; avoid prolonged UV sun exposure.',
  p_faq_dosage_fr := 'Décoction adulte (18+) traditionnelle : 3 à 9 g/jour de racine séchée ; éviter l''exposition UV.',
  p_review_note := 'Enforced strict pregnancy ban & furanocoumarin phototoxicity/CYP warnings on angelica-dahurica'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'new-jersey-tea',
  p_dosage_en := 'No authoritative EMA or Health Canada oral therapeutic dose is established for New Jersey tea (Ceanothus americanus, Rhamnaceae); avoid unstandardized root extracts.',
  p_dosage_fr := 'Aucune posologie orale EMA ou Santé Canada n''est établie pour le céanothe d''Amérique (Ceanothus americanus) ; éviter les extraits de racine non standardisés.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PREGNANCY, BREASTFEEDING, AND CHILDREN (insufficient human clinical safety data—do NOT soften to ''large doses only'').',
    'COAGULATION CAUTION: High tannins and ceanothine alkaloids have traditional astringent/pro-coagulant folk claims—avoid in thromboembolic/clotting disorders or alongside warfarin/DOACs/antiplatelets, and separate high-tannin infusions >=2 hours from oral medications.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE, L''ALLAITEMENT ET CHEZ L''ENFANT faute de données cliniques.',
    'PRUDENCE COAGULATION / TANINS : éviter en cas de trouble thromboembolique ou sous anticoagulants ; espacer >=2 h des médicaments oraux.'
  ],
  p_faq_safety_en := 'Avoid New Jersey tea (Ceanothus americanus) during pregnancy, breastfeeding, in children, and in blood-clotting disorders or anticoagulant therapy. Separate high-tannin preparations >=2 hours from oral drugs.',
  p_faq_safety_fr := 'Éviter le céanothe d''Amérique pendant la grossesse, l''allaitement, chez l''enfant et en cas de trouble de la coagulation ou sous anticoagulants.',
  p_faq_dosage_en := 'No verified therapeutic adult dose exists for Ceanothus americanus (ignore unlabelled homeopathic drop counts).',
  p_faq_dosage_fr := 'Aucune posologie thérapeutique validée pour Ceanothus americanus.',
  p_review_note := 'Enforced strict pregnancy/child/coagulation cautions on new-jersey-tea'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'plantago-lanceolata',
  p_dosage_en := 'EMA HMPC (Plantaginis lanceolatae folium, adults & adolescents >=12 yrs): 2 g dried ribwort plantain leaf in 150 mL boiling water 2–3 times daily (max 6 g/day) for oral/pharyngeal irritation and dry cough; consult a doctor if symptoms persist >1 week.',
  p_dosage_fr := 'EMA HMPC (Plantaginis lanceolatae folium, >=12 ans) : 2 g de feuilles de plantain lancéolé en infusion 2 à 3 fois/jour (max 6 g/jour) ; consulter au-delà d''une semaine.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Medicinal ribwort plantain preparations are NOT recommended during pregnancy, breastfeeding, or in children under 3 years (syrup/liquid) / under 12 years (herbal tea).',
    'Contraindicated in Plantago pollen/leaf hypersensitivity; consult a doctor if cough is accompanied by dyspnea, fever, or purulent sputum.'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : préparations médicinales déconseillées pendant la grossesse, l''allaitement, avant 3 ans (sirop) et avant 12 ans (tisane).',
    'Contre-indiqué en cas d''allergie au plantain ; consulter en cas de fièvre ou dyspnée.'
  ],
  p_faq_safety_en := 'EMA HMPC does not recommend medicinal ribwort plantain (Plantago lanceolata) during pregnancy, breastfeeding, or in children under 3 years (liquid) / under 12 years (tea). Avoid in Plantago allergy and seek medical care for fever or dyspnea.',
  p_faq_safety_fr := 'L''EMA déconseille le plantain lancéolé médicinal pendant la grossesse, l''allaitement, avant 3 ans (sirop) et avant 12 ans (tisane).',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs): 2 g dried Plantago lanceolata leaf steeped in 150 mL boiling water 2–3 times daily (max 6 g/day) for <=1 week.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : 2 g de feuilles séchées en infusion 2 à 3 fois/jour (max 6 g/jour, <=1 semaine).',
  p_review_note := 'Added EMA Plantago lanceolata pregnancy, lactation & <3y/<12y restrictions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'poria-cocos',
  p_dosage_en := 'Health Canada Traditional Monograph / Chinese Pharmacopoeia (Wolfiporia extensa / Poria cocos sclerotium — Fu Ling, adults >=18 yrs): 6–15 g/day dried sclerotium as decoction.',
  p_dosage_fr := 'Monographie Santé Canada / Pharmacopée chinoise (sclérotes de Poria cocos / Fu Ling, adultes >=18 ans) : 6 à 15 g/jour en décoction.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'PREGNANCY & LACTATION: Avoid medicinal Poria cocos during pregnancy, breastfeeding, and in children due to lack of established human safety data.',
    'Diuretic/fluid-balance caution: consult a physician in severe kidney or heart disease, dehydration, or when taking prescription diuretics or lithium.'
  ],
  p_contraindications_fr := ARRAY[
    'GROSSESSE ET ALLAITEMENT : éviter le Fu Ling médicinal pendant la grossesse, l''allaitement et chez l''enfant faute de données cliniques.',
    'Prudence en cas d''insuffisance rénale ou cardiaque sévère, de déshydratation ou sous diurétiques/lithium.'
  ],
  p_faq_safety_en := 'Avoid medicinal Poria cocos (Fu Ling) during pregnancy, breastfeeding, and in children due to insufficient safety data, and consult a clinician in kidney/heart disease or with diuretics/lithium.',
  p_faq_safety_fr := 'Éviter Poria cocos (Fu Ling) pendant la grossesse, l''allaitement et chez l''enfant ; prudence en cas d''atteinte rénale/cardiaque ou sous diurétiques.',
  p_faq_dosage_en := 'Traditional adult (18+) decoction range: 6–15 g/day dried Poria cocos sclerotium.',
  p_faq_dosage_fr := 'Décoction adulte (18+) traditionnelle : 6 à 15 g/jour de sclérotes séchés.',
  p_review_note := 'Added pregnancy, breastfeeding & diuretic/renal cautions to poria-cocos'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'pterocarpus-marsupium',
  p_dosage_en := 'No authoritative EMA or Health Canada monograph dose is established for Indian kino / Vijaysar (Pterocarpus marsupium heartwood); clinical trials remain small/preliminary—do NOT substitute for prescribed diabetes therapy.',
  p_dosage_fr := 'Aucune posologie EMA/Santé Canada établie pour le kino de l''Inde (Pterocarpus marsupium) ; ne jamais substituer à un traitement antidiabétique prescrit.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'HYPOGLYCEMIA & DIABETES CAUTION: May lower blood glucose—NEVER replace prescribed insulin or oral diabetes medications, and monitor blood glucose closely to prevent hypoglycemia.',
    'Avoid during pregnancy, breastfeeding, and in children due to lack of clinical safety data; stop >=2 weeks before surgery.'
  ],
  p_contraindications_fr := ARRAY[
    'HYPOGLYCÉMIE ET DIABÈTE : ne jamais remplacer l''insuline ni les antidiabétiques prescrits ; surveiller la glycémie.',
    'Éviter pendant la grossesse, l''allaitement, chez l''enfant et arrêter >=2 semaines avant chirurgie.'
  ],
  p_faq_safety_en := 'Avoid Pterocarpus marsupium (Vijaysar) during pregnancy, breastfeeding, and in children. Never substitute it for prescribed diabetes medications, monitor blood glucose closely with antidiabetics, and stop >=2 weeks before surgery.',
  p_faq_safety_fr := 'Éviter Pterocarpus marsupium pendant la grossesse, l''allaitement et chez l''enfant ; ne jamais remplacer les antidiabétiques prescrits et surveiller la glycémie.',
  p_faq_dosage_en := 'No verified EMA or Health Canada therapeutic adult dose exists for Pterocarpus marsupium; use only under clinician guidance if diabetic.',
  p_faq_dosage_fr := 'Aucune posologie thérapeutique EMA/Santé Canada établie pour Pterocarpus marsupium.',
  p_review_note := 'Added pregnancy, lactation & diabetes-substitution warnings on pterocarpus-marsupium'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'liatris-spicata',
  p_desc_en := 'Dense blazing star (Liatris spicata (L.) Willd., Asteraceae) is a North American prairie perennial whose roots contain coumarin and volatile terpenes. No modern human clinical trials support historical claims of treating kidney disease, and 19th-century texts noted uterine/emmenagogue activity.',
  p_desc_fr := 'Le liatris à épis (Liatris spicata, Astéracées) est une plante nord-américaine contenant de la coumarine. Aucun essai clinique moderne ne valide le traitement des maladies rénales (à ne jamais automédiquer), et les textes anciens mentionnent un effet utérin/emménagogue.',
  p_dosage_en := 'No authoritative EMA or Health Canada safe oral therapeutic dose is established for Liatris spicata; NEVER self-treat kidney disease.',
  p_dosage_fr := 'Aucune posologie orale EMA/Santé Canada établie pour Liatris spicata ; ne jamais automédiquer une maladie rénale.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'DO NOT SELF-TREAT KIDNEY DISEASE: Unverified historical diuretic/kidney claims lack clinical proof and can delay essential nephrology care.',
    'CONTRAINDICATED IN PREGNANCY (historical emmenagogue/uterine activity), breastfeeding, children, and Asteraceae (ragweed, daisy) allergy; contains coumarin (caution with liver disease and anticoagulants).'
  ],
  p_contraindications_fr := ARRAY[
    'NE JAMAIS AUTOMÉDIQUER UNE MALADIE RÉNALE.',
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE (activité utérine/emménagogue historique), l''allaitement, chez l''enfant et en cas d''allergie aux Astéracées ; contient de la coumarine.'
  ],
  p_faq_safety_en := 'Avoid Liatris spicata during pregnancy (historical emmenagogue/uterine signal), breastfeeding, in children, and in Asteraceae allergy. Never use it to treat kidney disease, and use caution with liver disease or anticoagulants (coumarin content).',
  p_faq_safety_fr := 'Éviter Liatris spicata pendant la grossesse, l''allaitement, chez l''enfant et en cas d''allergie aux Astéracées ; ne jamais l''utiliser pour traiter une maladie rénale.',
  p_faq_dosage_en := 'No verified therapeutic adult dose exists for Liatris spicata.',
  p_faq_dosage_fr := 'Aucune dose thérapeutique validée pour Liatris spicata.',
  p_review_note := 'Removed unsourced ''treat kidney disease'' claim & added emmenagogue/pregnancy/Asteraceae/coumarin warnings on liatris-spicata'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'matricaria-recutita',
  p_dosage_en := 'EMA HMPC (Matricariae flos — German chamomile flower, adults & adolescents >=12 yrs): 1.5–4 g dried flowers steeped in 150 mL boiling water 3–4 times daily for mild GI spasms/bloating (or topical/oromucosal compress/gargle).',
  p_dosage_fr := 'EMA HMPC (Matricariae flos — camomille allemande, >=12 ans) : 1,5 à 4 g de fleurs séchées dans 150 mL d''eau bouillante 3 à 4 fois/jour.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC CONTRAINDICATION: Hypersensitivity to chamomile or other Asteraceae (ragweed, chrysanthemum, marigold, daisy) plants (rare severe anaphylaxis reported).',
    'PREGNANCY & LACTATION NUANCE: Mild culinary tea is widely consumed, but EMA notes insufficient clinical safety data for concentrated medicinal chamomile extracts during pregnancy and breastfeeding—avoid concentrated extracts without obstetric advice.',
    'Use caution with warfarin/anticoagulants, sedatives, and CYP450-metabolized transplant drugs (cyclosporine).'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDICATION EMA HMPC : allergie à la camomille ou aux Astéracées (rares réactions anaphylactiques).',
    'GROSSESSE ET ALLAITEMENT : l''infusion légère est courante, mais l''EMA déconseille les extraits médicinaux concentrés faute de données suffisantes.',
    'Prudence avec warfarine/anticoagulants, sédatifs et ciclosporine.'
  ],
  p_faq_safety_en := 'German chamomile (Matricaria recutita) is contraindicated in Asteraceae/ragweed allergy (rare anaphylaxis). Avoid concentrated medicinal extracts during pregnancy and breastfeeding without obstetric advice, and use caution with warfarin, sedatives, or cyclosporine.',
  p_faq_safety_fr := 'La camomille allemande est contre-indiquée en cas d''allergie aux Astéracées ; éviter les extraits concentrés pendant la grossesse et l''allaitement et prudence avec warfarine, sédatifs ou ciclosporine.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs): 1.5–4 g dried Matricaria recutita flowers infused in 150 mL boiling water 3–4 times daily.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : 1,5 à 4 g de fleurs séchées en infusion 3 à 4 fois/jour.',
  p_review_note := 'Aligned matricaria-recutita EMA flower dosing, Asteraceae anaphylaxis & pregnancy extract vs tea nuance'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'vervain',
  p_dosage_en := 'No standalone EMA HMPC monograph exists; Health Canada traditional adult (>=18 yrs) blue/European vervain (Verbena officinalis, Verbenaceae) reference is 1–2 g dried aerial herb as infusion up to 3 times daily (ignore unlabelled infant/child homeopathic drop counts).',
  p_dosage_fr := 'Aucune monographie EMA HMPC ; référence traditionnelle adulte (>=18 ans) pour la verveine officinale (Verbena officinalis, Verbénacées) : 1 à 2 g de parties aériennes en infusion jusqu''à 3 fois/jour (ignorer les gouttes homéopathiques pédiatriques).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PREGNANCY AND BREASTFEEDING (traditional oxytocic/uterine-stimulating cautions and LactMed lack of galactagogue/safety evidence).',
    'Not for infants or children; may reduce dietary iron absorption (tannins/polyphenols) and theoretically interact with blood thinners (vitamin K) or antihypertensives; botanical family is Verbenaceae (NOT Apiaceae or Asteraceae).'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE ET L''ALLAITEMENT (précaution utérotonique traditionnelle et absence de données LactMed).',
    'Déconseillé chez l''enfant ; peut réduire l''absorption du fer ; famille Verbénacées (non Apiacées ni Astéracées).'
  ],
  p_faq_safety_en := 'Avoid medicinal vervain (Verbena officinalis) during pregnancy (uterine-stimulating caution), breastfeeding, and in infants/children. Separate from iron supplements and note Verbenaceae taxonomy (not Asteraceae/Apiaceae).',
  p_faq_safety_fr := 'Éviter la verveine officinale médicinale pendant la grossesse, l''allaitement et chez l''enfant ; famille Verbénacées.',
  p_faq_dosage_en := 'Traditional adult (18+) infusion: 1–2 g dried Verbena officinalis aerial herb up to 3 times daily (never use infant/child homeopathic drop counts as herbal doses).',
  p_faq_dosage_fr := 'Infusion adulte (18+) traditionnelle : 1 à 2 g de plante séchée jusqu''à 3 fois/jour.',
  p_review_note := 'Removed infant/child homeopathic drop confusion; enforced pregnancy/lactation ban & Verbenaceae taxonomy on vervain'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'mullein',
  p_dosage_en := 'EMA HMPC (Verbasci flos — Verbascum thapsus / V. densiflorum flower, adults & adolescents >=12 yrs): 1.5–2 g dried flowers steeped in 150–250 mL boiling water (STRAIN THROUGH FINE CLOTH/PAPER FILTER to remove irritating fine leaf/stamen hairs) 3–4 times daily for sore throat/dry cough (<=1 week). NEVER smoke mullein with stramonium (Datura) or put unsterile oil into a perforated eardrum.',
  p_dosage_fr := 'EMA HMPC (Verbasci flos, >=12 ans) : 1,5 à 2 g de fleurs séchées en infusion (FILTRER FINEMENT pour éliminer les poils irritants) 3 à 4 fois/jour (<=1 semaine). NE JAMAIS fumer avec du stramoine (Datura) ni instiller d''huile dans un tympan perforé.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Not recommended during pregnancy, breastfeeding, or in children under 12 years (insufficient safety data); seek medical care for fever, dyspnea, or purulent sputum.',
    'STRAIN TEA THOROUGHLY & NEVER PUT OIL IN PERFORATED EARDRUMS: Fine trichome hairs irritate throat/skin if unfiltered; NEVER instill herbal ear oil if ear pain, discharge, or a suspected perforated eardrum is present, and reject obsolete 1919 smoking recipes containing lethal stramonium (Datura).',
    'Do not consume mullein seeds (contain toxic rotenone/saponins).'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et chez les enfants de moins de 12 ans.',
    'FILTRER L''INFUSION ET PRÉCAUTION AURICULAIRE : les poils fins irritent la gorge si mal filtrés ; ne jamais mettre d''huile dans une oreille douloureuse ou au tympan perforé, et ne jamais fumer de mélange au stramoine (Datura).',
    'Ne pas ingérer les graines (roténone/saponines toxiques).'
  ],
  p_faq_safety_en := 'Mullein flower (Verbasci flos) is not recommended by EMA during pregnancy, breastfeeding, or under 12 years. Always strain mullein tea through a fine filter to remove irritating hairs, never eat mullein seeds, never instill ear oil into a perforated/discharging ear, and disregard dangerous 1919 text about smoking mullein with toxic stramonium.',
  p_faq_safety_fr := 'La fleur de molène est déconseillée par l''EMA pendant la grossesse, l''allaitement et avant 12 ans. Toujours filtrer finement la tisane, ne pas ingérer les graines et ne jamais mettre d''huile dans un tympan perforé.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs, <=1 week): 1.5–2 g dried mullein flowers infused and finely strained 3–4 times daily.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans, <=1 semaine) : 1,5 à 2 g de fleurs séchées en infusion finement filtrée 3 à 4 fois/jour.',
  p_review_note := 'Aligned mullein to EMA Verbasci flos, added hair-straining, perforated-eardrum & anti-stramonium warnings'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'dill',
  p_dosage_en := 'Culinary herb/seed is safe as food; medicinal dill fruit tea (Anethum graveolens, Commission E adults >=18 yrs): 1–2 g crushed fruit as infusion up to 3 times daily (max 3 g/day); NEVER ingest dill essential oil or give medicinal extracts/oil to infants.',
  p_dosage_fr := 'Usage culinaire sûr ; en infusion médicinale adulte (Commission E, >=18 ans) : 1 à 2 g de fruits écrasés jusqu''à 3 fois/jour (max 3 g/jour) ; ne jamais ingérer l''huile essentielle.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PREGNANCY (MEDICINAL SEED/OIL): Concentrated dill seed extracts and essential oil have traditional emmenagogue/uterotonic cautions (culinary food seasoning is safe); LactMed notes insufficient evidence for medicinal breastfeeding/galactagogue use.',
    'Avoid in Apiaceae (celery, carrot, fennel, anise) allergy and UV exposure with dill oil (furanocoumarin photosensitivity); monitor blood glucose with antidiabetic drugs and lithium clearance.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE (GRAINES MÉDICINALES / HUILE ESSENTIELLE ; usage culinaire sûr) ; données LactMed insuffisantes pour l''allaitement.',
    'Éviter en cas d''allergie aux Apiacées ; prudence avec antidiabétiques, lithium et exposition UV.'
  ],
  p_faq_safety_en := 'Culinary dill is safe, but medicinal dill seed extracts and essential oil should be avoided in pregnancy, breastfeeding, young infants, and Apiaceae allergy. Monitor with diabetes medications or lithium.',
  p_faq_safety_fr := 'L''aneth culinaire est sûr, mais les extraits médicinaux de graines et l''huile essentielle sont à éviter pendant la grossesse, l''allaitement, chez les nourrissons et en cas d''allergie aux Apiacées.',
  p_faq_dosage_en := 'Commission E adult (18+) medicinal infusion: up to 3 g/day crushed dill fruit (culinary herb amounts are food only; never swallow essential oil).',
  p_faq_dosage_fr := 'Commission E adulte (18+) : jusqu''à 3 g/jour de fruits écrasés en infusion (ne jamais avaler l''huile essentielle).',
  p_review_note := 'Clarified culinary vs medicinal dill seed/oil pregnancy, LactMed & Apiaceae cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'cuminum-cyminum',
  p_dosage_en := 'Culinary spice is safe as food; clinical adult metabolic/digestive trials used 1.5–3 g/day whole/ground cumin seed powder (or 75–300 mg/day standardized extract)—avoid medicinal/essential-oil doses in pregnancy.',
  p_dosage_fr := 'Épice culinaire sûre ; les essais cliniques adultes ont utilisé 1,5 à 3 g/jour de poudre de graines de cumin — éviter les doses médicinales et l''huile essentielle pendant la grossesse.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'PREGNANCY & LACTATION: Culinary food amounts are safe, but medicinal cumin extracts and essential oil should be avoided in pregnancy (traditional emmenagogue concerns) and lack LactMed safety validation in breastfeeding.',
    'BLEEDING, GLYCEMIA & ALLERGY: May slow clotting and lower blood glucose (caution with anticoagulants/antiplatelets, antidiabetics, and >=2 weeks before surgery); avoid in Apiaceae allergy and UV exposure with cumin oil (phototoxic).'
  ],
  p_contraindications_fr := ARRAY[
    'GROSSESSE ET ALLAITEMENT : sûr en cuisine, mais éviter les extraits médicinaux et l''huile essentielle pendant la grossesse et l''allaitement.',
    'Prudence avec anticoagulants/antiagrégants (arrêt >=2 semaines avant chirurgie), antidiabétiques, allergie aux Apiacées et phototoxicité de l''huile essentielle.'
  ],
  p_faq_safety_en := 'Culinary cumin is safe, but avoid medicinal cumin extracts and essential oil during pregnancy, breastfeeding, and Apiaceae allergy. Use caution with diabetes drugs, blood thinners, and before surgery.',
  p_faq_safety_fr := 'Le cumin culinaire est sûr ; éviter les extraits médicinaux et l''huile essentielle pendant la grossesse, l''allaitement et en cas d''allergie aux Apiacées ; prudence sous antidiabétiques ou anticoagulants.',
  p_faq_dosage_en := 'Culinary spice as food; adult clinical studies typically use 1.5–3 g/day ground cumin seed (never ingest undiluted essential oil).',
  p_faq_dosage_fr := 'Usage culinaire ; essais cliniques adultes : 1,5 à 3 g/jour de graines moulues (ne jamais ingérer l''huile essentielle pure).',
  p_review_note := 'Clarified culinary vs medicinal cumin pregnancy, LactMed, Apiaceae, bleeding & glycemic cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'summer-savory',
  p_dosage_en := 'Culinary herb is safe as food (Satureja hortensis, Lamiaceae); no authoritative EMA monograph exists—NEVER ingest summer savory essential oil (high carvacrol/thymol is caustic; ignore unlabelled ''0–30 mL'' LNHPD liquid counts).',
  p_dosage_fr := 'Herbe culinaire sûre (Satureja hortensis, Lamiacées) ; aucune monographie EMA — NE JAMAIS ingérer l''huile essentielle (carvacrol/thymol caustiques).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'NEVER INGEST ESSENTIAL OIL (30 mL of carvacrol-rich savory oil would be severely toxic/caustic); culinary herb seasoning is distinct.',
    'Avoid medicinal extracts during pregnancy, breastfeeding, and in children; use caution with anticoagulants/antiplatelets, antidiabetics, and Lamiaceae allergy (NOT Apiaceae).'
  ],
  p_contraindications_fr := ARRAY[
    'NE JAMAIS INGÉRER L''HUILE ESSENTIELLE (riche en carvacrol/thymol caustiques).',
    'Éviter les extraits médicinaux pendant la grossesse, l''allaitement et chez l''enfant ; prudence avec anticoagulants, antidiabétiques et allergie aux Lamiacées (non Apiacées).'
  ],
  p_faq_safety_en := 'Culinary summer savory is safe, but NEVER ingest summer savory essential oil (high carvacrol is toxic/caustic) and avoid medicinal extracts during pregnancy, breastfeeding, and in children. Botanical family is Lamiaceae, not Apiaceae.',
  p_faq_safety_fr := 'Sûre en cuisine, mais ne jamais ingérer l''huile essentielle de sarriette (carvacrol caustique) et éviter les extraits médicinaux pendant la grossesse, l''allaitement et chez l''enfant.',
  p_faq_dosage_en := 'Culinary food seasoning only; no established safe oral essential-oil or extract dose exists.',
  p_faq_dosage_fr := 'Usage culinaire uniquement ; aucune posologie médicinale établie.',
  p_review_note := 'Flagged caustic carvacrol essential oil vs culinary savory, Lamiaceae taxonomy & pregnancy cautions'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'marjoram',
  p_dosage_en := 'EMA HMPC (Origani majoranae herba, adults >=18 yrs): (1) Oral infusion for mild GI upset: 2–4 g dried herb in 150 mL boiling water 1–2 times daily (max 8 g/day, <=2 weeks); (2) Cutaneous ointment around nostrils for nasal irritation (adults >=18 yrs, <=1 week). Culinary spice amounts are safe.',
  p_dosage_fr := 'EMA HMPC (Origani majoranae herba, adultes >=18 ans) : infusion de 2 à 4 g dans 150 mL d''eau bouillante 1 à 2 fois/jour (max 8 g/jour, <=2 semaines) ; usage culinaire sûr.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Medicinal marjoram preparations are NOT recommended during pregnancy (traditional emmenagogue concerns), breastfeeding, or in children/adolescents under 18 years (culinary seasoning is safe).',
    'Avoid in Lamiaceae hypersensitivity; never ingest undiluted marjoram essential oil; use caution with anticoagulants/antiplatelets and antidiabetics.'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : préparations médicinales déconseillées pendant la grossesse, l''allaitement et avant 18 ans (usage culinaire sûr).',
    'Éviter en cas d''allergie aux Lamiacées ; ne pas ingérer l''huile essentielle pure.'
  ],
  p_faq_safety_en := 'Culinary marjoram is safe, but EMA HMPC advises against medicinal marjoram preparations during pregnancy, breastfeeding, and under 18 years. Avoid in Lamiaceae allergy and never swallow undiluted essential oil.',
  p_faq_safety_fr := 'Hors cuisine, l''EMA déconseille la marjolaine médicinale pendant la grossesse, l''allaitement et avant 18 ans ; ne jamais avaler l''huile essentielle pure.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs): 2–4 g dried marjoram herb as infusion 1–2 times daily (max 8 g/day) for <=2 weeks.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : 2 à 4 g en infusion 1 à 2 fois/jour (max 8 g/jour, <=2 semaines).',
  p_review_note := 'Aligned marjoram with EMA Origani majoranae herba monograph & pregnancy/<18 rules'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'chicory',
  p_dosage_en := 'EMA HMPC (Cichorii intybi radix — roasted/dried chicory root, adults & adolescents >=12 yrs): 2–4 g dried root as infusion/decoction up to 3 times daily (max 6–12 g/day) for mild dyspepsia and temporary loss of appetite (<=2 weeks).',
  p_dosage_fr := 'EMA HMPC (Cichorii intybi radix, >=12 ans) : 2 à 4 g de racine séchée en infusion/décoction jusqu''à 3 fois/jour (<=2 semaines).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC CONTRAINDICATIONS: Hypersensitivity to chicory or other Asteraceae (ragweed, chrysanthemum, daisy) plants, and bile-duct obstruction; consult a doctor in gallstones.',
    'EMA HMPC: Medicinal chicory root preparations are NOT recommended during pregnancy, breastfeeding, or in children under 12 years (roasted chicory coffee in dietary amounts is distinct).'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDICATIONS EMA HMPC : allergie aux Astéracées et obstruction des voies biliaires (avis médical en cas de calculs biliaires).',
    'EMA HMPC : préparations médicinales déconseillées pendant la grossesse, l''allaitement et avant 12 ans.'
  ],
  p_faq_safety_en := 'Medicinal chicory root (Cichorium intybus) is contraindicated by EMA in Asteraceae/ragweed allergy and bile-duct obstruction (caution in gallstones) and is not recommended during pregnancy, breastfeeding, or under 12 years.',
  p_faq_safety_fr := 'La racine médicinale de chicorée est contre-indiquée en cas d''allergie aux Astéracées ou d''obstruction biliaire et déconseillée pendant la grossesse, l''allaitement et avant 12 ans.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs, <=2 weeks): 2–4 g dried chicory root as infusion/decoction up to 3 times daily.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans, <=2 semaines) : 2 à 4 g de racine séchée en infusion/décoction jusqu''à 3 fois/jour.',
  p_review_note := 'Aligned chicory with EMA Cichorii intybi radix monograph (Asteraceae, biliary, pregnancy/<12y)'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'corn-silk',
  p_dosage_en := 'Health Canada Traditional Monograph (Zea mays stigmas/styles, adults >=18 yrs): 4–8 g dried corn silk as infusion up to 3 times daily with adequate fluid intake (consult a doctor if urinary symptoms persist or involve fever/hematuria).',
  p_dosage_fr := 'Monographie Santé Canada (stigmates de maïs / Zea mays, adultes >=18 ans) : 4 à 8 g de barbes de maïs séchées en infusion jusqu''à 3 fois/jour avec hydratation adéquate.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'Avoid medicinal corn silk during pregnancy (large doses may stimulate uterine contractions), breastfeeding, and in children under 18 without medical advice.',
    'Do NOT use diuretic herbs in severe cardiac or renal failure requiring fluid restriction; monitor potassium, blood pressure, and blood glucose when combining with diuretics, antihypertensives, antidiabetics, warfarin (contains vitamin K), or lithium; avoid in corn allergy.'
  ],
  p_contraindications_fr := ARRAY[
    'Éviter les doses médicinales pendant la grossesse (les fortes doses peuvent stimuler l''utérus), l''allaitement et avant 18 ans.',
    'Éviter en cas de restriction hydrique cardiaque/rénale ou d''allergie au maïs ; prudence avec diurétiques, antihypertenseurs, antidiabétiques, warfarine et lithium.'
  ],
  p_faq_safety_en := 'Avoid medicinal corn silk (Zea mays) during pregnancy, breastfeeding, corn allergy, and severe heart/kidney failure requiring fluid restriction. Monitor if taking diuretics, antihypertensives, diabetes medications, warfarin, or lithium.',
  p_faq_safety_fr := 'Éviter la barbe de maïs médicinale pendant la grossesse, l''allaitement, en cas d''allergie au maïs ou d''insuffisance cardiaque/rénale sévère ; prudence avec diurétiques, antidiabétiques, warfarine et lithium.',
  p_faq_dosage_en := 'Health Canada adult (18+) traditional infusion: 4–8 g dried corn silk up to 3 times daily with plenty of water.',
  p_faq_dosage_fr := 'Santé Canada (adultes 18+) : 4 à 8 g de barbes de maïs séchées en infusion jusqu''à 3 fois/jour.',
  p_review_note := 'Added pregnancy, fluid-restriction & diuretic/warfarin/corn-allergy cautions on corn-silk'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'butchers-broom',
  p_dosage_en := 'EMA HMPC (Rusci aculeati rhizoma, adults >=18 yrs ONLY): 350 mg powdered rhizome 3 times daily, OR standardized dry extract supplying 7–11 mg ruscogenins/day (typically 150 mg extract twice daily) for chronic venous insufficiency or hemorrhoid symptoms; consult a doctor if symptoms persist >2 weeks.',
  p_dosage_fr := 'EMA HMPC (Rusci aculeati rhizoma, adultes >=18 ans UNIQUEMENT) : 350 mg de poudre 3 fois/jour ou extrait sec standardisé apportant 7 à 11 mg de ruscogénines/jour ; consulter si persistance >2 semaines.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Not recommended during pregnancy, breastfeeding, or in children/adolescents under 18 years (insufficient safety data).',
    'Seek urgent medical care for sudden unilateral leg swelling, skin inflammation/ulceration, severe pain, or rectal bleeding; stop use if persistent watery diarrhea (rare lymphocytic colitis reported) occurs.',
    'Use caution with alpha-adrenergic agonists/antagonists (prazosin, tamsulosin), antihypertensives, and MAOIs.'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et chez les moins de 18 ans.',
    'Consulter en urgence en cas de gonflement brutal d''une jambe ou de saignement rectal ; arrêter en cas de diarrhée persistante (rares colites lymphocytaires rapportées).',
    'Prudence avec les alpha-bloquants, antihypertenseurs et IMAO.'
  ],
  p_faq_safety_en := 'Butcher''s broom (Ruscus aculeatus) is not recommended by EMA during pregnancy, breastfeeding, or under 18 years. Stop if persistent diarrhea develops, seek urgent care for sudden one-sided leg swelling or rectal bleeding, and use caution with alpha-blockers, blood-pressure drugs, or MAOIs.',
  p_faq_safety_fr := 'Le fragon (petit houx) est déconseillé par l''EMA pendant la grossesse, l''allaitement et avant 18 ans. Arrêter en cas de diarrhée persistante et consulter pour tout saignement rectal ou gonflement brutal d''une jambe.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs): 350 mg powdered rhizome 3×/day or standardized extract providing 7–11 mg ruscogenins/day.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : 350 mg de poudre 3×/jour ou extrait apportant 7 à 11 mg de ruscogénines/jour.',
  p_review_note := 'Aligned butchers-broom with EMA Rusci rhizoma monograph (ruscogenins 7-11 mg/d, pregnancy/<18, colitis)'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'agrimonia-eupatoria-herb',
  p_dosage_en := 'EMA HMPC (Agrimoniae herba, adults & adolescents >=12 yrs): (1) Mild acute diarrhea: 1.5–4 g dried aerial herb as infusion 2–3 times daily (max 6 g/day, <=3 days — consult a doctor if diarrhea lasts >3 days or involves fever/blood); (2) Oromucosal gargle / cutaneous compress: 3–5 g in 250 mL boiling water.',
  p_dosage_fr := 'EMA HMPC (Agrimoniae herba, >=12 ans) : (1) Diarrhée légère aiguë : 1,5 à 4 g en infusion 2–3 fois/jour (max 6 g/jour, <=3 jours) ; (2) Gargarisme/compresse : 3 à 5 g dans 250 mL d''eau.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Not recommended during pregnancy, breastfeeding, or in children under 12 years; limit oral diarrhea use strictly to <=3 days and seek urgent care for bloody or febrile diarrhea.',
    'High tannins may slow absorption of oral medications (separate by >=2 hours); use caution with anticoagulants/antiplatelets, antidiabetics, and antihypertensives.'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et avant 12 ans ; limiter l''usage oral antidiarrhéique à <=3 jours (consulter si fièvre ou sang).',
    'Tanins élevés : espacer d''au moins 2 heures des médicaments oraux ; prudence avec anticoagulants et antidiabétiques.'
  ],
  p_faq_safety_en := 'Agrimony (Agrimonia eupatoria) is not recommended by EMA in pregnancy, breastfeeding, or under 12 years. Limit oral diarrhea use to <=3 days, separate from other oral drugs by >=2 hours (tannins), and seek medical care for bloody or febrile diarrhea.',
  p_faq_safety_fr := 'L''aigremoine est déconseillée par l''EMA pendant la grossesse, l''allaitement et avant 12 ans ; limiter l''usage oral à <=3 jours et espacer >=2 h des médicaments.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs): 1.5–4 g dried herb as infusion 2–3×/day (max 6 g/day, <=3 days) for mild diarrhea; 3–5 g/250 mL as gargle/compress.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : 1,5 à 4 g en infusion 2–3×/jour (max 6 g/jour, <=3 jours) ; 3 à 5 g/250 mL en gargarisme.',
  p_review_note := 'Aligned agrimonia-eupatoria-herb to EMA <=3-day diarrhea cap, pregnancy/<12y & tannin drug separation'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'haritaki-digestive',
  p_dosage_en := 'Ayurvedic Pharmacopoeia / adult traditional reference (Terminalia chebula dried fruit pericarp, adults >=18 yrs): 1–6 g/day powdered fruit pericarp short-term; avoid prolonged laxative self-use.',
  p_dosage_fr := 'Pharmacopée ayurvédique (péricarpe séché de Terminalia chebula / haritaki, adultes >=18 ans) : 1 à 6 g/jour à court terme ; éviter l''usage laxatif prolongé.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'CONTRAINDICATED IN PREGNANCY (traditional Ayurvedic contraindication due to uterine/laxative effects), breastfeeding, and in children.',
    'Avoid in acute diarrhea, severe dehydration, bowel obstruction, or IBD; monitor blood glucose with antidiabetic drugs and separate high-tannin fruit powder >=2 hours from oral medications.'
  ],
  p_contraindications_fr := ARRAY[
    'CONTRE-INDIQUÉ PENDANT LA GROSSESSE, L''ALLAITEMENT ET CHEZ L''ENFANT.',
    'Éviter en cas de diarrhée aiguë, déshydratation ou occlusion ; surveiller la glycémie sous antidiabétiques et espacer >=2 h des médicaments oraux (tanins).'
  ],
  p_faq_safety_en := 'Avoid haritaki (Terminalia chebula) during pregnancy, breastfeeding, in children, and in acute diarrhea or dehydration. Monitor blood glucose if taking diabetes medications and separate from oral drugs by >=2 hours due to high tannins.',
  p_faq_safety_fr := 'Éviter le haritaki pendant la grossesse, l''allaitement, chez l''enfant et en cas de diarrhée ou déshydratation ; prudence sous antidiabétiques et espacer >=2 h des médicaments.',
  p_faq_dosage_en := 'Traditional adult (18+) range: 1–6 g/day dried Terminalia chebula fruit pericarp short-term (separated >=2 hours from oral drugs).',
  p_faq_dosage_fr := 'Adulte (18+) : 1 à 6 g/jour de poudre de fruit séché à court terme, à >=2 h des médicaments.',
  p_review_note := 'Added pregnancy, dehydration, antidiabetic & tannin separation cautions on haritaki-digestive'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'umckaloabo',
  p_dosage_en := 'EMA HMPC (Pelargonii radix — Pelargonium sidoides standardized root extract EPs 7630, adults & adolescents >=12 yrs): 20 mg dry extract (or 30 drops / 1.5 mL liquid extract 1:8–10 in 11% ethanol) 3 times daily for up to 7–10 days for common cold symptoms.',
  p_dosage_fr := 'EMA HMPC (Pelargonii radix — extrait standardisé EPs 7630, >=12 ans) : 20 mg d''extrait sec (ou 30 gouttes / 1,5 mL d''extrait liquide) 3 fois/jour pendant 7 à 10 jours maximum.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC HEPATOTOXICITY PRECAUTION: Rare cases of liver injury/hepatitis have been reported with Pelargonium sidoides—STOP immediately and seek medical care if jaundice, dark urine, or severe upper abdominal pain develop; avoid in severe liver or kidney disease.',
    'EMA HMPC: Not recommended during pregnancy, breastfeeding, or in children under 6 years (consult pediatrician under 12); use caution in bleeding tendencies or with anticoagulants/antiplatelets (coumarin derivatives—monitor INR with warfarin).'
  ],
  p_contraindications_fr := ARRAY[
    'PRÉCAUTION HÉPATIQUE EMA HMPC : de rares cas d''atteinte hépatique ont été rapportés — ARRÊTER immédiatement en cas d''ictère, urines foncées ou douleur abdominale ; éviter en cas de maladie hépatique ou rénale sévère.',
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et chez les enfants de moins de 6 ans ; prudence en cas de tendance hémorragique ou sous warfarine/anticoagulants.'
  ],
  p_faq_safety_en := 'Pelargonium sidoides (Umckaloabo / EPs 7630) has rare reports of hepatotoxicity—stop immediately if jaundice or dark urine occurs, and avoid in severe liver/kidney disease, pregnancy, breastfeeding, and under 6 years (EMA). Use caution with warfarin or bleeding disorders.',
  p_faq_safety_fr := 'Pelargonium sidoides comporte de rares signalements d''hépatotoxicité (arrêter en cas d''ictère ou d''urines foncées) ; éviter en cas de maladie hépatique/rénale sévère, grossesse, allaitement et avant 6 ans, et prudence sous anticoagulants.',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs, fixed dose—NOT weight-scaled): 20 mg dry extract or 30 drops (1.5 mL) EPs 7630 liquid extract 3 times daily for <=7–10 days.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans, dose fixe) : 20 mg d''extrait sec ou 30 gouttes (1,5 mL) 3 fois/jour pendant <=7–10 jours.',
  p_review_note := 'Aligned umckaloabo with EMA Pelargonii radix fixed posology, hepatotoxicity stop-signs, bleeding & pregnancy bans'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'sideritis',
  p_dosage_en := 'EMA HMPC (Sideritis herba — Greek mountain tea, Sideritis scardica, adults >=18 yrs): 2–4 g dried aerial herb in 150–200 mL boiling water 2–3 times daily (max 12 g/day) for cough associated with cold or mild GI discomfort (<=1–2 weeks).',
  p_dosage_fr := 'EMA HMPC (Sideritis herba — thé des montagnes grec, adultes >=18 ans) : 2 à 4 g de plante séchée en infusion 2 à 3 fois/jour (max 12 g/jour, <=1–2 semaines).',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Medicinal Sideritis preparations are NOT recommended during pregnancy, breastfeeding, or in children and adolescents under 18 years (insufficient safety data).',
    'Contraindicated in Lamiaceae hypersensitivity; consult a doctor if cough involves fever, dyspnea, or purulent sputum.'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : préparations médicinales déconseillées pendant la grossesse, l''allaitement et chez les moins de 18 ans.',
    'Contre-indiqué en cas d''allergie aux Lamiacées ; consulter en cas de fièvre ou dyspnée.'
  ],
  p_faq_safety_en := 'EMA HMPC does not recommend medicinal Sideritis scardica (Greek mountain tea) during pregnancy, breastfeeding, or under 18 years. Avoid in Lamiaceae allergy and seek medical evaluation for persistent fever or dyspnea.',
  p_faq_safety_fr := 'L''EMA déconseille Sideritis scardica en usage médicinal pendant la grossesse, l''allaitement et avant 18 ans.',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs): 2–4 g dried Sideritis herba infused in boiling water 2–3 times daily (max 12 g/day).',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : 2 à 4 g de plante séchée en infusion 2 à 3 fois/jour (max 12 g/jour).',
  p_review_note := 'Aligned sideritis with EMA Sideritis herba monograph (pregnancy/lactation/<18)'
);

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'bee-pollen',
  p_dosage_en := 'Health Canada Bee Pollen Monograph (adults >=18 yrs): 1–10 g/day (typically starting with a few granules and gradually increasing ONLY if no allergic reaction occurs); NOT a botanical herb—insect-collected flower pollen.',
  p_dosage_fr := 'Monographie Santé Canada (adultes >=18 ans) : 1 à 10 g/jour (débuter très progressivement uniquement en l''absence d''allergie) ; produit apicole et non plante médicinale.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'SEVERE ANAPHYLAXIS HAZARD: Strictly contraindicated in bee-product, honey, propolis, or airborne pollen (especially Asteraceae/ragweed/mugwort) allergy—fatal and life-threatening anaphylactic shock has been documented even in people without prior bee-sting allergy.',
    'MYCOTOXIN & PA CONTAMINATION RISK: Raw/untested bee pollen can be contaminated with fungal mycotoxins (aflatoxins/ochratoxins) and hepatotoxic pyrrolizidine alkaloids (from Echium/Senecio pollen); avoid in liver disease.',
    'Avoid during pregnancy (potential uterine-stimulant concerns), breastfeeding, and in young children; rare warfarin INR elevations have been reported.'
  ],
  p_contraindications_fr := ARRAY[
    'RISQUE D''ANAPHYLAXIE SÉVÈRE : strictement contre-indiqué en cas d''allergie aux produits de la ruche, au miel, à la propolis ou aux pollens (notamment Astéracées/ambroisie) — chocs anaphylactiques graves documentés.',
    'RISQUE DE MYCOTOXINES ET D''ALCALOÏDES PYRROLIZIDINIQUES : le pollen brut peut être contaminé ; éviter en cas de maladie hépatique.',
    'Éviter pendant la grossesse, l''allaitement et chez les jeunes enfants ; rares élévations de l''INR sous warfarine rapportées.'
  ],
  p_faq_safety_en := 'Bee pollen can trigger life-threatening ANAPHYLAXIS—strictly contraindicated in bee-product, honey, propolis, or pollen/Asteraceae allergy and asthma. Untested bee pollen may also contain mycotoxins or pyrrolizidine alkaloids; avoid in pregnancy, breastfeeding, children, liver disease, and monitor warfarin INR.',
  p_faq_safety_fr := 'Le pollen d''abeille peut provoquer un choc anaphylactique grave : strictement contre-indiqué en cas d''allergie aux produits de la ruche ou aux pollens, et à éviter pendant la grossesse, l''allaitement, chez l''enfant et en cas de maladie hépatique (risque de mycotoxines/alcaloïdes pyrrolizidiniques).',
  p_faq_dosage_en := 'Health Canada adult (18+) range: 1–10 g/day ONLY in non-allergic individuals from mycotoxin/PA-tested sources.',
  p_faq_dosage_fr := 'Santé Canada (adultes 18+) : 1 à 10 g/jour UNIQUEMENT chez les personnes non allergiques (sources testées sans mycotoxines).',
  p_review_note := 'Added bee-pollen anaphylaxis, mycotoxin/PA contamination, warfarin & pregnancy bans'
);


-- =====================================================================
-- SECTION 4: Internal Synonym FAQ Deduplication & Milk Thistle / Valerian /
--            Burdock Seed / American Ginseng Clinical Alignment
-- =====================================================================

-- 4.1 Remove duplicate/contradictory synonym persona FAQ rows where a Latin or
--     obsolete synonym was split into a fake blank sub-record alongside the main herb.
DELETE FROM public.herb_faqs f
USING public.herbs h
WHERE f.herb_id = h.id
  AND (
    (h.slug = 'burdock-seed' AND (f.question ~* 'Lappa\s+major' OR f.answer ~* 'No specific contraindication|No specific therapeutic indication'))
    OR (h.slug = 'valerian' AND (f.question ~* 'Valeriana\s+officinalis' OR f.answer ~* 'No specific therapeutic indication'))
    OR (h.slug = 'milk-thistle' AND f.question ~* 'Carduus\s+marianus')
    OR (h.slug = 'american-ginseng' AND (f.question ~* 'Aralia\s+quinquefolia' OR f.answer ~* 'No specific contraindication'))
    OR (h.slug = 'malpighia-emarginata' AND f.question ~* 'Malpighia\s+punicifolia')
    OR (h.slug = 'acacia-arabica' AND f.question ~* 'Acacia\s+nilotica')
    OR (h.slug = 'vetiver' AND (f.question ~* 'Anatherum\s+muricatum' OR f.answer ~* 'No specific contraindication'))
    OR (h.slug = 'wood-avens' AND f.question ~* 'Herb\s+Bennet')
    OR (h.slug = 'clove' AND f.question ~* 'Eugenia\s+caryophyllata')
  );

-- 4.2 Deduplicate repeated (herb_id, category) FAQ rows on couch-grass and spirulina,
--     keeping the lowest sort_order (canonical) row per category.
DELETE FROM public.herb_faqs f
USING (
  SELECT id
  FROM (
    SELECT
      f2.id,
      row_number() OVER (PARTITION BY f2.herb_id, f2.category ORDER BY COALESCE(f2.sort_order, 999), f2.id) AS rn
    FROM public.herb_faqs f2
    JOIN public.herbs h2 ON h2.id = f2.herb_id
    WHERE h2.slug IN ('couch-grass', 'spirulina')
      AND f2.category IN ('uses', 'safety', 'dosage', 'general')
  ) ranked
  WHERE ranked.rn > 1
) dup
WHERE f.id = dup.id;

-- 4.3 Burdock seed: backfill safety FAQ (atropine adulteration + Asteraceae + pregnancy)
SELECT pg_temp.remediate_herb_00116(
  p_slug := 'burdock-seed',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'BELLADONNA / ATROPINE ADULTERATION WARNING: Historical cases of anticholinergic poisoning have occurred from commercial burdock tea contaminated with Atropa belladonna (deadly nightshade) roots—use only verified, reputable suppliers.',
    'Contraindicated in Asteraceae (ragweed, chrysanthemum, daisy, marigold) allergy and NOT recommended during pregnancy, breastfeeding, or in children under 18.',
    'Distinguish burdock SEED (Arctii fructus) from burdock ROOT (Arctii radix — EMA root monograph does not directly transfer to seeds); monitor blood glucose with antidiabetics and bleeding risk with anticoagulants.'
  ],
  p_contraindications_fr := ARRAY[
    'ALERTE ADULTÉRATION (BELLADONE / ATROPINE) : des cas d''intoxication anticholinergique ont été liés à des tisanes de bardane contaminées par la belladone — privilégier des sources certifiées.',
    'Contre-indiqué en cas d''allergie aux Astéracées ; déconseillé pendant la grossesse, l''allaitement et avant 18 ans.',
    'Distinguer la GRAINE de la RACINE de bardane (la monographie EMA concerne la racine) ; prudence avec antidiabétiques et anticoagulants.'
  ],
  p_faq_safety_en := 'Avoid burdock seed in Asteraceae/ragweed allergy, pregnancy, breastfeeding, and under 18 years. Use only reputable verified products due to rare historical belladonna (atropine) root contamination of burdock teas, and monitor with diabetes or anticoagulant medications.',
  p_faq_safety_fr := 'Éviter la graine de bardane en cas d''allergie aux Astéracées, de grossesse, d''allaitement et avant 18 ans ; acheter auprès de sources vérifiées (rares contaminations historiques à la belladone) et prudence avec antidiabétiques/anticoagulants.',
  p_review_note := 'Removed duplicate Lappa major blank FAQ & added belladonna adulteration/Asteraceae/pregnancy warnings'
);

-- 4.4 Valerian: align EMA Valerianae radix dosing, <12y/pregnancy bans & driving caution
SELECT pg_temp.remediate_herb_00116(
  p_slug := 'valerian',
  p_dosage_en := 'EMA HMPC (Valerianae radix, adults & adolescents >=12 yrs): 400–600 mg hydroalcoholic dry root extract (DER 3–6:1) taken 30–60 minutes before bedtime for sleep (or up to 3 times daily for mild nervous tension); or 2–3 g dried root infusion. Note: AASM 2017 clinical guideline does not recommend valerian for chronic insomnia.',
  p_dosage_fr := 'EMA HMPC (Valerianae radix, >=12 ans) : 400 à 600 mg d''extrait sec hydro-alcoolique 30 à 60 min avant le coucher (ou jusqu''à 3 fois/jour pour tension nerveuse légère) ; la recommandation AASM 2017 ne préconise pas la valériane pour l''insomnie chronique.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'EMA HMPC: Not recommended during pregnancy, breastfeeding, or in children under 12 years (ignore unlabelled homeopathic infant/child drop counts).',
    'SEDATION & DRIVING IMPAIRMENT (EMA): May impair ability to drive or operate machinery for several hours—avoid combining with alcohol, benzodiazepines, barbiturates, opioids, or other CNS depressants, and taper/stop >=2 weeks before anesthesia/surgery.',
    'Rare idiosyncratic hepatotoxicity has been reported (mostly in multi-herb products); avoid in severe liver disease.'
  ],
  p_contraindications_fr := ARRAY[
    'EMA HMPC : déconseillé pendant la grossesse, l''allaitement et chez les enfants de moins de 12 ans.',
    'SOMNOLENCE / CONDUITE (EMA) : peut altérer la conduite ; éviter avec alcool, benzodiazépines, opioïdes ou sédatifs, et arrêter >=2 semaines avant anesthésie.',
    'Éviter en cas de maladie hépatique sévère.'
  ],
  p_faq_safety_en := 'Valerian root is not recommended by EMA during pregnancy, breastfeeding, or in children under 12 years. It can impair driving and add to CNS depression with alcohol, benzodiazepines, opioids, or sedatives; discontinue >=2 weeks before surgery.',
  p_faq_safety_fr := 'La valériane est déconseillée par l''EMA pendant la grossesse, l''allaitement et avant 12 ans. Prudence au volant et éviter avec alcool, benzodiazépines, opioïdes ou sédatifs (arrêt >=2 semaines avant chirurgie).',
  p_faq_dosage_en := 'EMA HMPC (>=12 yrs): 400–600 mg standardized hydroalcoholic dry root extract 30–60 minutes before bedtime for sleep (or up to 3×/day for mild stress), or 2–3 g dried root tea.',
  p_faq_dosage_fr := 'EMA HMPC (>=12 ans) : 400 à 600 mg d''extrait sec standardisé 30 à 60 min avant le coucher (ou 2–3 g de racine en infusion).',
  p_review_note := 'Removed contradictory Valeriana officinalis synonym FAQ & aligned EMA dosing/pregnancy/<12y/driving warnings'
);

-- 4.5 Milk thistle: remove oral mushroom-poisoning antidote & unproven lactation-enhancement claims,
--     align EMA Silybi mariani fructus safety/dosage & deduplicate Carduus marianus persona
UPDATE public.herbs
SET
  modern_uses = ARRAY[
    'Traditional digestive and liver-supportive herbal supplement (NCCIH notes clinical trial evidence for chronic liver diseases remains mixed/inconclusive)',
    'NOTE: Intravenous (IV) purified silibinin is used in hospitals for Amanita mushroom poisoning—ORAL milk thistle supplements are NOT an effective antidote for mushroom poisoning'
  ],
  traditional_uses = ARRAY[
    'Traditional European herbal remedy for mild digestive complaints and liver/biliary support (EMA HMPC Silybi mariani fructus)'
  ],
  translations = jsonb_set(
    COALESCE(translations, '{}'::jsonb),
    '{fr}',
    COALESCE(translations->'fr', '{}'::jsonb) || jsonb_build_object(
      'modern_uses', to_jsonb(ARRAY[
        'Complément traditionnel de soutien digestif et hépatique (preuves cliniques mitigées selon le NCCIH)',
        'NOTE : seule la silibinine purifiée par voie INTRAVEINEUSE est utilisée à l''hôpital contre l''intoxication aux amanites — les gélules orales ne sont PAS un antidote'
      ]),
      'traditional_uses', to_jsonb(ARRAY[
        'Usage traditionnel européen pour les troubles digestifs légers et le soutien hépatobiliaire (EMA HMPC)'
      ])
    ),
    true
  ),
  updated_at = now()
WHERE slug = 'milk-thistle';

SELECT pg_temp.remediate_herb_00116(
  p_slug := 'milk-thistle',
  p_dosage_en := 'EMA HMPC (Silybi mariani fructus, adults >=18 yrs): standardized dry extract supplying 200–420 mg/day silymarin (typically 140 mg silymarin 2–3 times daily) for symptomatic relief of digestive/liver complaints. Oral supplements are NOT a substitute for hospital IV silibinin in Amanita mushroom poisoning.',
  p_dosage_fr := 'EMA HMPC (Silybi mariani fructus, adultes >=18 ans) : extrait sec standardisé apportant 200 à 420 mg/jour de silymarine (140 mg 2–3 fois/jour). Les formes orales ne remplacent JAMAIS la silibinine intraveineuse hospitalière en cas d''intoxication aux champignons.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'NOT AN ORAL ANTIDOTE FOR MUSHROOM POISONING: Suspected wild mushroom (Amanita phalloides) ingestion is a medical emergency requiring immediate Poison Control / hospital care (only purified IV silibinin achieves effective hepatic concentrations—oral milk thistle has poor bioavailability and must never be relied upon).',
    'EMA HMPC: Contraindicated in Asteraceae (ragweed, daisy, marigold, chrysanthemum) allergy; NOT recommended during pregnancy, breastfeeding (LactMed notes poor-quality/insufficient clinical evidence for lactation enhancement), or under 18 years.',
    'Use caution in hormone-sensitive cancers (weak estrogenic activity in vitro), diabetes (may modestly lower blood glucose), and with drugs metabolized by CYP2C9/OATP (e.g., losartan, warfarin, simeprevir).'
  ],
  p_contraindications_fr := ARRAY[
    'N''EST PAS UN ANTIDOTE ORAL CONTRE LES CHAMPIGNONS TOXIQUES : toute intoxication suspectée aux amanites est une urgence vitale hospitalière (seule la silibinine IV hospitalière est utilisée).',
    'EMA HMPC : contre-indiqué en cas d''allergie aux Astéracées ; déconseillé pendant la grossesse, l''allaitement (données LactMed insuffisantes pour la lactation) et avant 18 ans.',
    'Prudence en cas de cancer hormonodépendant, de diabète ou avec les médicaments métabolisés par CYP2C9/OATP.'
  ],
  p_faq_safety_en := 'Milk thistle (Silybum marianum) is contraindicated in Asteraceae/ragweed allergy and not recommended by EMA during pregnancy, breastfeeding (LactMed finds no reliable proof for milk supply), or under 18 years. Oral milk thistle supplements CANNOT treat Amanita mushroom poisoning (call Poison Control / emergency services immediately—only hospital IV silibinin is used).',
  p_faq_safety_fr := 'Le chardon-Marie est contre-indiqué en cas d''allergie aux Astéracées et déconseillé pendant la grossesse, l''allaitement (LactMed : preuves insuffisantes pour la lactation) et avant 18 ans. Les gélules orales ne traitent PAS l''intoxication aux champignons (urgence hospitalière).',
  p_faq_dosage_en := 'EMA HMPC adult (>=18 yrs): standardized extract providing 200–420 mg/day silymarin (e.g., 140 mg 2–3×/day). Never rely on oral milk thistle for acute mushroom poisoning.',
  p_faq_dosage_fr := 'EMA HMPC adulte (>=18 ans) : extrait standardisé apportant 200 à 420 mg/jour de silymarine (140 mg 2–3×/jour).',
  p_review_note := 'Removed Carduus marianus duplicate FAQ, oral mushroom-antidote & unproven lactation claims; aligned EMA/LactMed'
);

-- 4.6 American ginseng: remove duplicate Aralia quinquefolia FAQ & add warfarin INR-reduction/diabetes/pregnancy cautions
SELECT pg_temp.remediate_herb_00116(
  p_slug := 'american-ginseng',
  p_dosage_en := 'Health Canada / Clinical Trials (Panax quinquefolius root, adults >=18 yrs): 1–3 g/day dried root (or 200–400 mg/day standardized extract) for up to 3–4 months; monitor INR if on warfarin.',
  p_dosage_fr := 'Santé Canada / Essais cliniques (racine de Panax quinquefolius, adultes >=18 ans) : 1 à 3 g/jour de racine séchée (ou 200–400 mg/jour d''extrait) jusqu''à 3–4 mois.',
  p_pregnancy_safe := false,
  p_nursing_safe := false,
  p_contraindications_en := ARRAY[
    'WARFARIN INR REDUCTION (Yuan et al. RCT): American ginseng significantly REDUCES warfarin blood levels and INR, increasing the risk of blood clots—avoid with warfarin or require strict physician INR monitoring.',
    'HYPOGLYCEMIA & HORMONAL CAUTIONS: May lower blood glucose (monitor closely with insulin/sulfonylureas/metformin) and avoid in hormone-sensitive cancers without oncology approval.',
    'Not recommended during pregnancy, breastfeeding, or under 18 years; may cause insomnia or headache.'
  ],
  p_contraindications_fr := ARRAY[
    'BAISSE DE L''INR SOUS WARFARINE (essai Yuan et al.) : le ginseng américain réduit significativement les taux de warfarine et l''INR (risque de caillot) — éviter avec la warfarine ou contrôle strict de l''INR.',
    'HYPOGLYCÉMIE ET HORMONES : surveiller la glycémie avec les antidiabétiques ; avis oncologique en cas de cancer hormonodépendant.',
    'Déconseillé pendant la grossesse, l''allaitement et avant 18 ans.'
  ],
  p_faq_safety_en := 'American ginseng (Panax quinquefolius) significantly REDUCES warfarin INR (increasing blood-clot risk—confirmed in RCT), can lower blood glucose with antidiabetic drugs, and is not recommended in pregnancy, breastfeeding, children under 18, or hormone-sensitive cancers.',
  p_faq_safety_fr := 'Le ginseng américain diminue significativement l''INR sous warfarine (risque thrombotique), peut abaisser la glycémie avec les antidiabétiques et est déconseillé pendant la grossesse, l''allaitement, avant 18 ans et en cas de cancer hormonodépendant.',
  p_faq_dosage_en := 'Adult (18+) clinical range: 1–3 g/day dried Panax quinquefolius root or 200–400 mg/day standardized extract for up to 3–4 months.',
  p_faq_dosage_fr := 'Adulte (18+) : 1 à 3 g/jour de racine séchée ou 200 à 400 mg/jour d''extrait standardisé jusqu''à 3–4 mois.',
  p_review_note := 'Removed duplicate Aralia quinquefolia blank FAQ & enforced warfarin INR-reduction/diabetes/pregnancy warnings'
);

-- Record all Section 4 deduplicated slugs in touched set
INSERT INTO pg_temp.touched_herbs_00116 (slug)
SELECT slug FROM public.herbs
WHERE slug IN (
  'burdock-seed', 'valerian', 'milk-thistle', 'american-ginseng',
  'malpighia-emarginata', 'acacia-arabica', 'vetiver', 'wood-avens',
  'clove', 'couch-grass', 'spirulina'
)
ON CONFLICT DO NOTHING;

-- =====================================================================
-- SECTION 5: Enqueue Touched Slugs & Refresh Precomputed Page Bundles
-- =====================================================================

DO $$
DECLARE
  v_count int;
BEGIN
  IF to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
    INSERT INTO public.herb_bundle_dirty (slug, queued_at)
    SELECT slug, now()
    FROM pg_temp.touched_herbs_00116
    ON CONFLICT (slug) DO UPDATE SET queued_at = excluded.queued_at;
  END IF;

  IF to_regprocedure('public.refresh_herb_page_bundles(integer)') IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM pg_temp.touched_herbs_00116;
    IF v_count > 0 THEN
      PERFORM public.refresh_herb_page_bundles(GREATEST(v_count + 10, 200));
    END IF;
  END IF;
END $$;

COMMIT;
