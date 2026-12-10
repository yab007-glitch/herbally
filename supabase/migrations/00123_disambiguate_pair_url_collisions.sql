-- 00123_disambiguate_pair_url_collisions.sql
-- Wave 2 Workstream C (PR 1): Disambiguate & consolidate all 6 pre-existing
-- KNOWN_UNRESOLVED_PAIR_COLLISIONS in public.drug_interactions into single
-- canonical bilingual (EN + FR) drug-class interaction rows:
--   1. sage             / anticonvulsants    -> severe   (NCCIH / EMA HMPC)
--   2. rhodiola         / antidepressants    -> moderate (PubMed — Neuropsychiatr 2015 / NCCIH, PMID 25413939)
--   3. astragalus       / immunosuppressants -> severe   (NCCIH / MSK About Herbs)
--   4. cats-claw        / immunosuppressants -> severe   (NCCIH / MSK About Herbs; leaves separate Cyclosporine row untouched)
--   5. cordyceps        / immunosuppressants -> moderate (MSK About Herbs)
--   6. evening-primrose / phenothiazines     -> severe   (NCCIH / MedlinePlus; clears legacy single-drug rxcui '104728')
--
-- Two-step zero-deadlock deploy plan:
--   - PR 1 (this migration) resolves all 6 DB collisions while keeping
--     KNOWN_UNRESOLVED_PAIR_COLLISIONS intact in src/lib/db/verify-rules.ts
--     so CI/verify-db passes against pre-00123 production DB before deploy.
--   - PR 2 (right after 00123 deploys) prunes KNOWN_UNRESOLVED_PAIR_COLLISIONS = [].
--
-- Guardrails:
--   - Matches strictly by (h.slug, pg_temp.drug_slug_00123(di.drug_name)); NEVER hardcodes prod UUIDs.
--   - Re-points any non-duplicate drug_interaction_citations before deleting colliding duplicates.
--   - Deletes non-surviving rows BEFORE updating the surviving row to avoid UNIQUE (herb_id, drug_name) 23505 conflicts.
--   - NEVER touches publication_status (stays legacy_unreviewed), clinical_reviewer_id, verified_at, or next_review_due_at.
--   - NEVER relabels any herb 'human_reviewed' (sets provenance.review_status = 'needs_re_review').
--   - Clears rxcui and single_ingredient_rxcui and marks is_drug_class = true on all 6 consolidated class rows.
--   - Zero PG16 regex lookbehinds; balanced top-level BEGIN/COMMIT; 100% idempotent on re-run.

BEGIN;

CREATE TEMP TABLE IF NOT EXISTS pg_temp.touched_herbs_00123 (
  slug text PRIMARY KEY
) ON COMMIT DROP;

-- Exact SQL mirror of drugSlug() in src/lib/interactions/pair-url.ts
CREATE OR REPLACE FUNCTION pg_temp.drug_slug_00123(p_name text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT regexp_replace(
    regexp_replace(
      regexp_replace(
        lower(split_part(COALESCE(p_name, ''), ' (', 1)),
        '[''’]', '', 'g'
      ),
      '[^a-z0-9]+', '-', 'g'
    ),
    '^-+|-+$', '', 'g'
  );
$$;

-- =====================================================================
-- SECTION 1: Consolidate the 6 Colliding (herb_slug, drug_slug) Pairs
-- =====================================================================

DO $$
DECLARE
  v_spec RECORD;
  v_herb_id UUID;
  v_keep_id UUID;
  v_deleted INTEGER := 0;
  v_updated INTEGER := 0;
  v_fr_payload JSONB;
BEGIN
  FOR v_spec IN
    SELECT *
    FROM (
      VALUES
        (
          'sage',
          'anticonvulsants',
          'Anticonvulsants (Phenytoin, Valproate, Carbamazepine)',
          'severe',
          'Concentrated sage (Salvia officinalis) extracts, high-dose supplements, and especially sage essential oil contain neurotoxic monoterpene ketones (alpha/beta-thujone and camphor) that can lower the seizure threshold and directly antagonize anticonvulsant therapy (phenytoin, valproate, carbamazepine); contraindicated in seizure disorders. Ordinary culinary amounts of sage leaf in food are distinct from concentrated medicinal extracts or essential oil.',
          'Alpha/beta-thujone and camphor antagonism of central GABA-A receptor chloride channels lowers the seizure threshold and opposes anticonvulsant activity.',
          'moderate-evidence',
          'NCCIH / EMA HMPC',
          'https://www.nccih.nih.gov/health/sage',
          'Consolidated conservative severity (severe): NCCIH notes thujone-rich sage oil has been linked to human seizures, and EMA HMPC Salviae officinalis folium warns of epileptiform convulsions with overdose or high-thujone preparations; risk applies to concentrated extracts and essential oil rather than culinary leaf amounts.',
          'Anticonvulsivants (Phénytoïne, Valproate, Carbamazépine)',
          'Les extraits concentrés de sauge officinale (Salvia officinalis), les compléments à forte dose et surtout l''huile essentielle de sauge renferment des cétones monoterpéniques neurotoxiques (alpha/bêta-thuyone et camphre) susceptibles d''abaisser le seuil épileptogène et de s''opposer directement aux antiépileptiques (phénytoïne, valproate, carbamazépine) ; contre-indiqués en cas de troubles convulsifs. L''usage culinaire courant de feuilles de sauge reste distinct des extraits concentrés et de l''huile essentielle.',
          'Antagonisme des canaux chlorure des récepteurs centraux GABA-A par l''alpha/bêta-thuyone et le camphre, abaissant le seuil épileptogène et contrant l''action anticonvulsivante.',
          'Gravité prudente consolidée (sévère) : le NCCIH et la monographie EMA HMPC (Salviae officinalis folium) signalent des convulsions épileptiformes liées à la thuyone dans l''huile essentielle et les surdosages ; le risque concerne les préparations concentrées plutôt que l''usage culinaire.'
        ),
        (
          'rhodiola',
          'antidepressants',
          'Antidepressants (MAOIs, SSRIs, SNRIs)',
          'moderate',
          'Rhodiola rosea exhibits mild in vitro MAO-A/MAO-B inhibition and serotonergic/monoaminergic activity, and clinical case reports document adverse CNS activation—including hypomania, agitation, restlessness, vegetative symptoms, and palpitations—when added to SSRIs such as escitalopram or paroxetine (Maniscalco et al., Neuropsychiatr 2015, PMID 25413939). Exercise clinical caution and avoid unsupervised co-administration with MAOIs, SSRIs, or SNRIs.',
          'In vitro inhibition of monoamine oxidase (MAO-A and MAO-B) and modulation of serotonin transport produce additive serotonergic and monoaminergic central nervous system effects.',
          'limited-evidence',
          'PubMed — Neuropsychiatr 2015 / NCCIH',
          'https://pubmed.ncbi.nlm.nih.gov/25413939/',
          'Based on human case reports (paroxetine + Rhodiola rosea, Maniscalco et al., Neuropsychiatr 2015, PMID 25413939; escitalopram reports) and in vitro MAO/serotonin transport studies; controlled clinical interaction trials are lacking.',
          'Antidépresseurs (IMAO, ISRS, IRSN)',
          'La rhodiole (Rhodiola rosea) exerce in vitro une faible inhibition des MAO-A/MAO-B ainsi qu''une modulation sérotoninergique et monoaminergique ; des cas cliniques rapportent des symptômes d''activation du SNC — hypomanie, agitation, symptômes végétatifs ou palpitations — lors de son ajout à des ISRS comme l''escitalopram ou la paroxétine (Maniscalco et al., Neuropsychiatr 2015, PMID 25413939). Éviter l''association sans suivi médical avec les IMAO, ISRS ou IRSN.',
          'Inhibition in vitro de la monoamine-oxydase (MAO-A et MAO-B) et modulation du transport de la sérotonine entraînant des effets sérotoninergiques et monoaminergiques additifs sur le SNC.',
          'Appuyé par des cas cliniques humains (paroxétine/escitalopram, PMID 25413939) et des données enzymatiques in vitro ; aucun essai clinique contrôlé d''interaction n''est disponible.'
        ),
        (
          'astragalus',
          'immunosuppressants',
          'Immunosuppressants (Cyclosporine, Tacrolimus, Prednisone, Cyclophosphamide)',
          'severe',
          'Astragalus (Astragalus membranaceus) stimulates immune cell proliferation and cytokine signaling and may counteract therapeutic immunosuppression—including cyclosporine, tacrolimus, corticosteroids (prednisone), and cyclophosphamide—raising the risk of organ rejection in transplant recipients or disease flare in autoimmune conditions (NCCIH / MSK About Herbs). Avoid unsupervised astragalus use during prescribed immunosuppressive therapy.',
          'Astragalus polysaccharides stimulate T-cell, macrophage, and dendritic-cell activity and cytokine release, pharmacologically antagonizing prescribed immunosuppressive agents.',
          'moderate-evidence',
          'NCCIH / MSK About Herbs',
          'https://www.nccih.nih.gov/health/astragalus',
          'Consolidated conservative severity (severe) for organ-transplant and autoimmune safety; combines immunostimulatory antagonism across calcineurin inhibitors (cyclosporine, tacrolimus), corticosteroids, and cyclophosphamide (NCCIH / MSK About Herbs, including a clinical observation of reduced tacrolimus blood levels with astragalus-containing granules).',
          'Immunosuppresseurs (Ciclosporine, Tacrolimus, Corticoïdes, Cyclophosphamide)',
          'L''astragale (Astragalus membranaceus) stimule la prolifération des cellules immunitaires et la production de cytokines, ce qui peut contrer un traitement immunosuppresseur (ciclosporine, tacrolimus, corticoïdes tels que la prednisone, cyclophosphamide) et augmenter le risque de rejet de greffe ou de poussée auto-immune (NCCIH / MSK About Herbs). Éviter toute prise non encadrée sous immunosuppresseurs.',
          'Les polysaccharides de l''astragale stimulent l''activité des lymphocytes T, des macrophages et des cellules dendritiques ainsi que les cytokines, s''opposant pharmacologiquement aux immunosuppresseurs.',
          'Gravité prudente consolidée (sévère) pour la sécurité des patients greffés ou atteints de maladies auto-immunes (NCCIH / MSK About Herbs, incluant une observation clinique de baisse des concentrations sanguines de tacrolimus).'
        ),
        (
          'cats-claw',
          'immunosuppressants',
          'Immunosuppressants (Cyclosporine, Tacrolimus)',
          'severe',
          'Uncaria tomentosa (cat''s claw) stimulates immune cell function and cytokine signaling and may counteract immunosuppressive medications such as cyclosporine and tacrolimus in organ transplant recipients or patients with autoimmune disorders (NCCIH / MSK About Herbs). Avoid unsupervised cat''s claw supplements during prescribed immunosuppressive therapy.',
          'Oxindole alkaloids in Uncaria tomentosa enhance phagocytosis and stimulate T-cell, B-cell, and cytokine signaling, producing immunostimulatory pharmacodynamic antagonism against immunosuppressants.',
          'limited-evidence',
          'NCCIH / MSK About Herbs',
          'https://www.nccih.nih.gov/health/cats-claw',
          'Consolidated conservative severity (severe) for transplant and autoimmune safety; grounded in NCCIH immunostimulation warnings and preclinical oxindole-alkaloid immune activation studies, with limited controlled human interaction trials.',
          'Immunosuppresseurs (Ciclosporine, Tacrolimus)',
          'La griffe du chat (Uncaria tomentosa) stimule l''activité des cellules immunitaires et des cytokines et peut contrer l''efficacité des médicaments immunosuppresseurs tels que la ciclosporine et le tacrolimus chez les patients greffés ou atteints de maladies auto-immunes (NCCIH / MSK About Herbs). Éviter toute supplémentation sans avis médical.',
          'Les alcaloïdes oxindoles d''Uncaria tomentosa augmentent la phagocytose et stimulent la prolifération des lymphocytes T et B ainsi que la signalisation cytokinique, antagonisant l''immunosuppression.',
          'Gravité prudente consolidée (sévère) fondée sur les mises en garde d''immunostimulation du NCCIH et les données précliniques sur les alcaloïdes oxindoles ; données cliniques humaines limitées.'
        ),
        (
          'cordyceps',
          'immunosuppressants',
          'Immunosuppressants (Cyclosporine, Prednisone)',
          'moderate',
          'Cordyceps exhibits immunomodulatory properties that may theoretically interfere with immunosuppressive regimens—such as cyclosporine or prednisone—in organ transplant recipients or patients with autoimmune conditions (MSK About Herbs). Consult a transplant specialist or prescriber before using cordyceps supplements alongside immunosuppressants.',
          'Cordyceps polysaccharides modulate natural killer (NK) cell, macrophage, and cytokine immune activity, creating theoretical pharmacodynamic opposition to immunosuppressive therapy.',
          'theoretical',
          'MSK About Herbs',
          'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/cordyceps',
          'Theoretical/mechanistic interaction based on MSK About Herbs immunomodulation guidance and preclinical polysaccharide studies; controlled human clinical interaction trials are lacking.',
          'Immunosuppresseurs (Ciclosporine, Prednisone)',
          'Le cordyceps possède des propriétés immunomodulatrices pouvant théoriquement interférer avec les protocoles immunosuppresseurs (ciclosporine, prednisone) chez les patients greffés ou atteints de maladies auto-immunes (MSK About Herbs). Consulter un médecin spécialiste avant toute association.',
          'Les polysaccharides du cordyceps modulent l''activité des cellules NK, des macrophages et des cytokines, pouvant théoriquement s''opposer à l''immunosuppression.',
          'Interaction théorique et mécaniste fondée sur la fiche MSK About Herbs et des études précliniques sur les polysaccharides ; absence d''essais cliniques contrôlés chez l''humain.'
        ),
        (
          'evening-primrose',
          'phenothiazines',
          'Phenothiazines (Chlorpromazine, Fluphenazine)',
          'severe',
          'Clinical case reports cited in toxicology and clinical references warn that combining evening primrose oil with phenothiazine antipsychotics (such as chlorpromazine or fluphenazine) may lower the seizure threshold and trigger seizures or unmask temporal-lobe epilepsy. Avoid concurrent use in patients taking phenothiazines or with a seizure history without specialist supervision.',
          'Gamma-linolenic acid (GLA) and prostaglandin E1 (PGE1) sensitization of epileptogenic foci alongside dopamine D2-blocking phenothiazines may additively lower the seizure threshold.',
          'moderate-evidence',
          'NCCIH / MedlinePlus',
          'https://www.nccih.nih.gov/health/evening-primrose-oil',
          'Grounded in historical clinical case reports of seizures in patients receiving phenothiazines with evening primrose oil (e.g., Vaddadi, 1981); although later reviews debate absolute causality, conservative avoidance remains standard clinical guidance.',
          'Phénothiazines (Chlorpromazine, Fluphénazine)',
          'Des cas cliniques rapportés dans la littérature toxicologique et clinique signalent que l''association de l''huile d''onagre aux neuroleptiques phénothiaziniques (tels que la chlorpromazine ou la fluphénazine) peut abaisser le seuil épileptogène et provoquer des convulsions ou révéler une épilepsie du lobe temporal. Éviter l''association sans suivi spécialisé, en particulier en cas d''antécédents convulsifs.',
          'Sensibilisation de foyers épileptogènes par l''acide gamma-linolénique (GLA) et la prostaglandine E1 (PGE1) s''ajoutant à l''abaissement du seuil épileptogène induit par les phénothiazines antagonistes D2.',
          'Fondé sur des cas cliniques historiques de convulsions chez des patients sous phénothiazines et huile d''onagre ; bien que la causalité absolue reste débattue, la prudence clinique recommande d''éviter l''association.'
        )
    ) AS specs(
      herb_slug,
      target_drug_slug,
      canonical_drug_name,
      severity,
      description,
      mechanism,
      evidence_level,
      source,
      source_url,
      evidence_note,
      fr_drug_name,
      fr_description,
      fr_mechanism,
      fr_evidence_note
    )
  LOOP
    v_herb_id := NULL;
    v_keep_id := NULL;
    v_deleted := 0;
    v_updated := 0;

    SELECT h.id
    INTO v_herb_id
    FROM public.herbs h
    WHERE h.slug = v_spec.herb_slug;

    IF v_herb_id IS NULL THEN
      CONTINUE;
    END IF;

    SELECT di.id
    INTO v_keep_id
    FROM public.drug_interactions di
    WHERE di.herb_id = v_herb_id
      AND pg_temp.drug_slug_00123(di.drug_name) = v_spec.target_drug_slug
    ORDER BY (di.drug_name = v_spec.canonical_drug_name) DESC, di.id ASC
    LIMIT 1;

    IF v_keep_id IS NULL THEN
      CONTINUE;
    END IF;

    -- Safely re-point any non-duplicate citations from non-surviving colliding rows
    -- to v_keep_id before deleting the duplicate interaction rows.
    IF to_regclass('public.drug_interaction_citations') IS NOT NULL THEN
      UPDATE public.drug_interaction_citations c
      SET interaction_id = v_keep_id
      WHERE c.interaction_id IN (
        SELECT di.id
        FROM public.drug_interactions di
        WHERE di.herb_id = v_herb_id
          AND pg_temp.drug_slug_00123(di.drug_name) = v_spec.target_drug_slug
          AND di.id <> v_keep_id
      )
      AND NOT EXISTS (
        SELECT 1
        FROM public.drug_interaction_citations existing
        WHERE existing.interaction_id = v_keep_id
          AND existing.source_type = c.source_type
          AND existing.source_name = c.source_name
          AND COALESCE(existing.identifier, '') = COALESCE(c.identifier, '')
          AND COALESCE(existing.url, '') = COALESCE(c.url, '')
          AND existing.claim_support_anchor = c.claim_support_anchor
      );
    END IF;

    -- Delete non-surviving colliding rows FIRST so updating v_keep_id to
    -- canonical_drug_name can never violate UNIQUE (herb_id, drug_name).
    DELETE FROM public.drug_interactions
    WHERE herb_id = v_herb_id
      AND pg_temp.drug_slug_00123(drug_name) = v_spec.target_drug_slug
      AND id <> v_keep_id;
    GET DIAGNOSTICS v_deleted = ROW_COUNT;

    v_fr_payload := jsonb_build_object(
      'drug_name', v_spec.fr_drug_name,
      'description', v_spec.fr_description,
      'mechanism', v_spec.fr_mechanism,
      'evidence_note', v_spec.fr_evidence_note
    );

    -- Idempotently update the surviving canonical row (never touches publication_status,
    -- clinical_reviewer_id, verified_at, or next_review_due_at).
    UPDATE public.drug_interactions di
    SET
      drug_name = v_spec.canonical_drug_name,
      rxcui = NULL,
      single_ingredient_rxcui = NULL,
      is_drug_class = true,
      severity = v_spec.severity::public.interaction_severity,
      description = v_spec.description,
      mechanism = v_spec.mechanism,
      evidence_level = v_spec.evidence_level,
      source = v_spec.source,
      source_url = v_spec.source_url,
      evidence_note = v_spec.evidence_note,
      translations = jsonb_set(
        CASE WHEN jsonb_typeof(di.translations) = 'object' THEN di.translations ELSE '{}'::jsonb END,
        '{fr}',
        (CASE WHEN jsonb_typeof(di.translations->'fr') = 'object' THEN di.translations->'fr' ELSE '{}'::jsonb END) || v_fr_payload,
        true
      ),
      updated_at = now()
    WHERE di.id = v_keep_id
      AND (
        di.drug_name IS DISTINCT FROM v_spec.canonical_drug_name
        OR di.rxcui IS NOT NULL
        OR di.single_ingredient_rxcui IS NOT NULL
        OR di.is_drug_class IS DISTINCT FROM true
        OR di.severity IS DISTINCT FROM v_spec.severity::public.interaction_severity
        OR di.description IS DISTINCT FROM v_spec.description
        OR di.mechanism IS DISTINCT FROM v_spec.mechanism
        OR di.evidence_level IS DISTINCT FROM v_spec.evidence_level
        OR di.source IS DISTINCT FROM v_spec.source
        OR di.source_url IS DISTINCT FROM v_spec.source_url
        OR di.evidence_note IS DISTINCT FROM v_spec.evidence_note
        OR (CASE WHEN jsonb_typeof(di.translations->'fr') = 'object' THEN di.translations->'fr' ELSE NULL END)
           IS DISTINCT FROM
           ((CASE WHEN jsonb_typeof(di.translations->'fr') = 'object' THEN di.translations->'fr' ELSE '{}'::jsonb END) || v_fr_payload)
      );
    GET DIAGNOSTICS v_updated = ROW_COUNT;

    IF v_deleted > 0 OR v_updated > 0 THEN
      INSERT INTO pg_temp.touched_herbs_00123 (slug)
      VALUES (v_spec.herb_slug)
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
END $$;

-- =====================================================================
-- SECTION 2: Flag Touched Herbs needs_re_review & Refresh Page Bundles
-- =====================================================================

WITH flagged AS (
  UPDATE public.herbs h
  SET
    provenance = jsonb_set(
      (CASE WHEN jsonb_typeof(h.provenance) = 'object' THEN h.provenance ELSE '{}'::jsonb END) - 'last_verified_at',
      '{review_status}',
      '"needs_re_review"'::jsonb,
      true
    ),
    updated_at = now()
  WHERE h.slug IN (
    'sage',
    'rhodiola',
    'astragalus',
    'cats-claw',
    'cordyceps',
    'evening-primrose'
  )
    AND (
      EXISTS (SELECT 1 FROM pg_temp.touched_herbs_00123 t WHERE t.slug = h.slug)
      OR (h.provenance->>'review_status') IS DISTINCT FROM 'needs_re_review'
    )
    AND (
      (h.provenance->>'review_status') IS DISTINCT FROM 'needs_re_review'
      OR (COALESCE(h.provenance, '{}'::jsonb) ? 'last_verified_at')
    )
  RETURNING h.slug
)
INSERT INTO pg_temp.touched_herbs_00123 (slug)
SELECT slug FROM flagged
ON CONFLICT DO NOTHING;

DO $$
DECLARE
  v_count INTEGER := 0;
  v_refreshed INTEGER := 0;
  v_loops INTEGER := 0;
BEGIN
  SELECT count(*) INTO v_count FROM pg_temp.touched_herbs_00123;

  IF v_count > 0 AND to_regclass('public.herb_bundle_dirty') IS NOT NULL THEN
    INSERT INTO public.herb_bundle_dirty (slug, queued_at)
    SELECT slug, now()
    FROM pg_temp.touched_herbs_00123
    ON CONFLICT (slug) DO UPDATE SET queued_at = excluded.queued_at;
  END IF;

  IF v_count > 0 AND to_regprocedure('public.refresh_herb_page_bundles(integer)') IS NOT NULL THEN
    LOOP
      v_refreshed := public.refresh_herb_page_bundles(100);
      v_loops := v_loops + 1;
      EXIT WHEN v_refreshed = 0 OR v_loops >= 50;
    END LOOP;
  END IF;
END $$;

COMMIT;
