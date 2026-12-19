#!/usr/bin/env bash
# Apply, verify, or roll back HerbAlly SQL migrations in expand / contract phases
# fail-closed with backup, ON_ERROR_STOP=1, transaction-boundary/lookbehind lint,
# and mandatory postcondition checks.
#
# Phases / Modes:
#   --phase expand      Apply 00097–00103, 00105, and 00106 (additive tables/reconciliations
#                       safe for reads & writes while the previous app image is serving)
#   --phase contract    Apply 00104_pediatric_boundary_contract.sql (ONLY after new
#                       app image is healthy & verified using *_public views)
#   --phase all         Apply expand + contract sequentially (default / CI fixture)
#   --verify-only       Run ONLY the idempotent postcondition verifier for --phase
#   --rollback-contract Apply scripts/rollback-00104-contract.sql and verify old-image
#                       base-table SELECT* + calculator write compatibility; fails loudly.

set -euo pipefail

REPO_DIR="${REPO_DIR:-/srv/herbally}"
DB_CONTAINER="${DB_CONTAINER:-herbally-db}"
BACKUP_SCRIPT="${BACKUP_SCRIPT:-${REPO_DIR}/deploy/backup-local.sh}"
TEST_MODE="false"
PSQL_URL=""
PHASE="all"
VERIFY_ONLY="false"
ROLLBACK_CONTRACT="false"
FORCE_REAPPLY="false"

while [ "$#" -gt 0 ]; do
  case "$1" in
    --test-mode)
      TEST_MODE="true"
      shift
      ;;
    --psql-url)
      PSQL_URL="${2:-}"
      shift 2
      ;;
    --repo-dir)
      REPO_DIR="${2:-}"
      shift 2
      ;;
    --phase)
      PHASE="${2:-}"
      shift 2
      ;;
    --verify-only)
      VERIFY_ONLY="true"
      shift
      ;;
    --rollback-contract)
      ROLLBACK_CONTRACT="true"
      shift
      ;;
    --force-reapply)
      FORCE_REAPPLY="true"
      shift
      ;;
    *)
      echo "Unknown argument: $1" >&2
      exit 2
      ;;
  esac
done

case "$PHASE" in
  expand|contract|all) ;;
  *)
    echo "Invalid --phase '$PHASE' (expected expand|contract|all)" >&2
    exit 2
    ;;
esac

if [ "$TEST_MODE" = "true" ] && [ "$REPO_DIR" = "/srv/herbally" ]; then
  REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
fi

EXPAND_MIGRATIONS=(
  "supabase/migrations/00097_admin_aal2_rls.sql"
  "supabase/migrations/00098_newsletter_confirmation_sent_at.sql"
  "supabase/migrations/00099_newsletter_send_lease.sql"
  "supabase/migrations/00099b_formula_type_adult_reference_enum.sql"
  "supabase/migrations/00100_pediatric_containment_dosage_calculations.sql"
  "supabase/migrations/00101_interaction_publication_contract.sql"
  "supabase/migrations/00102_scientific_governance_and_incidents.sql"
  "supabase/migrations/00103_privacy_minimization_controls.sql"
  "supabase/migrations/00105_clinical_edit_requests.sql"
  "supabase/migrations/00106_interaction_evidence_note_reconciliation.sql"
  "supabase/migrations/00107_open_herb_edit_suggestions.sql"
  "supabase/migrations/00108_perioperative_and_toxic_safety_reconciliation.sql"
  "supabase/migrations/00109_interaction_source_url_reconciliation.sql"
  "supabase/migrations/00110_ema_sennae_fructus_url_fix.sql"
  "supabase/migrations/00111_doac_and_antiplatelet_interactions.sql"
  "supabase/migrations/00112_ema_hmpc_monograph_sources_and_backfill.sql"
  "supabase/migrations/00113_clinicaltrials_nhpid_and_source_sync.sql"
  "supabase/migrations/00114_pubchem_citations_and_taxonomy_backfill.sql"
  "supabase/migrations/00115_crosscheck_lethal_high_risk_remediation.sql"
  "supabase/migrations/00116_crosscheck_identity_dose_pregnancy.sql"
  "supabase/migrations/00117_crosscheck_drug_interactions.sql"
  "supabase/migrations/00118_crosscheck_citations_archives_lnhpd_copy.sql"
  "supabase/migrations/00118b_sync_00116_pregnancy_nursing_flags.sql"
  "supabase/migrations/00119_dedupe_berberine_shilajit_california_poppy_acai.sql"
  "supabase/migrations/00120_blockbuster_herb_drug_interactions.sql"
  "supabase/migrations/00121_fix_wrong_botanical_photos.sql"
  "supabase/migrations/00122_native_fr_regulatory_and_monograph_translations.sql"
  "supabase/migrations/00123_disambiguate_pair_url_collisions.sql"
  "supabase/migrations/00124_backfill_missing_citation_sources.sql"
  "supabase/migrations/00125_interactions_pairs_composite_index.sql"
  "supabase/migrations/00126_p0_clinical_interaction_grading_and_citations.sql"
  "supabase/migrations/00127_chat_privacy_purge_cron.sql"
  "supabase/migrations/00128_p2a_lnhpd_leakage_dedupe_and_related_safety.sql"
  "supabase/migrations/00129_p3_top100_interaction_evidence_and_citations.sql"
  "supabase/migrations/00130_p2_top100_citations_grading_and_fr_safety.sql"
  "supabase/migrations/00130b_cleanup_sibling_broken_citations.sql"
  "supabase/migrations/00131_fr_bundle_related_names.sql"
  "supabase/migrations/00132_complete_evidence_grading_and_notes.sql"
)

CONTRACT_MIGRATIONS=(
  "supabase/migrations/00104_pediatric_boundary_contract.sql"
)

SELECTED_MIGRATIONS=()
if [ "$PHASE" = "expand" ] || [ "$PHASE" = "all" ]; then
  SELECTED_MIGRATIONS+=("${EXPAND_MIGRATIONS[@]}")
fi
if [ "$PHASE" = "contract" ] || [ "$PHASE" = "all" ]; then
  SELECTED_MIGRATIONS+=("${CONTRACT_MIGRATIONS[@]}")
fi

run_psql() {
  if [ "$TEST_MODE" = "true" ]; then
    if [ -z "$PSQL_URL" ]; then
      echo "--psql-url is required with --test-mode" >&2
      exit 2
    fi
    psql "$PSQL_URL" -v ON_ERROR_STOP=1 "$@"
  else
    docker exec -i "$DB_CONTAINER" psql -U postgres -d postgres -v ON_ERROR_STOP=1 "$@"
  fi
}

file_sha256() {
  local path="$1"
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$path" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$path" | awk '{print $1}'
  else
    python3 -c 'import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())' "$path"
  fi
}

is_expand_migration() {
  local target="$1"
  local item
  for item in "${EXPAND_MIGRATIONS[@]}"; do
    if [ "$item" = "$target" ]; then
      return 0
    fi
  done
  return 1
}

ensure_migrations_ledger_table() {
  run_psql -X -q <<'SQL'
CREATE TABLE IF NOT EXISTS public.herbally_applied_migrations (
  migration_name TEXT PRIMARY KEY,
  sha256 TEXT NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.herbally_applied_migrations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.herbally_applied_migrations FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.herbally_applied_migrations TO service_role;
SQL
}

# PostgREST caches the exposed schema. DDL applied by psql does not refresh it
# here, so new views/columns otherwise 404 until the container restarts.
# NOTIFY is asynchronous but normally lands within a second; the deploy builds
# the image for minutes before switching traffic.
notify_postgrest_schema_reload() {
  if [ "$TEST_MODE" = "true" ]; then
    return 0
  fi
  echo "==> Reloading PostgREST schema cache"
  if ! run_psql -c "NOTIFY pgrst, 'reload schema';" >/dev/null; then
    echo "WARN: PostgREST schema reload notification failed; API may serve a stale schema" >&2
  else
    # NOTIFY is delivered asynchronously; give PostgREST a moment to finish the
    # reload before the next smoke request depends on the new schema.
    sleep 2
  fi
}

verify_expand_postconditions() {
  echo "==> Verifying expand-phase schema, constraints, triggers, views, RPCs, and RLS postconditions"
  run_psql <<'SQL'
DO $$
DECLARE
  v_view TEXT;
  v_fn TEXT;
  v_pair RECORD;
  v_pair_count INTEGER;
  v_canonical_matches INTEGER;
  v_sourceless_citations INTEGER;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'is_admin_aal2'
  ) THEN
    RAISE EXCEPTION 'Missing function public.is_admin_aal2()';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'newsletter_subscribers' AND column_name = 'last_confirmation_sent_at'
  ) THEN
    RAISE EXCEPTION 'Missing public.newsletter_subscribers.last_confirmation_sent_at';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'newsletter_subscribers' AND column_name = 'confirmation_send_lease_until'
  ) THEN
    RAISE EXCEPTION 'Missing public.newsletter_subscribers.confirmation_send_lease_until';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'formula_type' AND e.enumlabel = 'adult_reference'
  ) THEN
    RAISE EXCEPTION 'Missing enum value adult_reference on public.formula_type';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'dosage_calculations' AND column_name = 'is_legacy_pediatric_quarantined'
  ) THEN
    RAISE EXCEPTION 'Missing column public.dosage_calculations.is_legacy_pediatric_quarantined';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'patient_profiles' AND column_name = 'adult_dosing_eligible'
  ) THEN
    RAISE EXCEPTION 'Missing column public.patient_profiles.adult_dosing_eligible';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'herbs' AND column_name = 'name_fr'
  ) THEN
    RAISE EXCEPTION 'Missing column public.herbs.name_fr';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'herbs_pediatric_quarantine'
  ) THEN
    RAISE EXCEPTION 'Missing table public.herbs_pediatric_quarantine';
  END IF;

  FOR v_view IN
    SELECT unnest(ARRAY[
      'herbs_public',
      'herb_faqs_public',
      'herb_monographs_public',
      'herb_regulatory_evidence_public',
      'herb_monograph_sources_public',
      'herb_pubmed_monographs_public'
    ])
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.views
      WHERE table_schema = 'public' AND table_name = v_view
    ) THEN
      RAISE EXCEPTION 'Missing sanitized public view public.%', v_view;
    END IF;
    IF NOT has_table_privilege('anon', 'public.' || v_view, 'SELECT')
       OR NOT has_table_privilege('authenticated', 'public.' || v_view, 'SELECT') THEN
      RAISE EXCEPTION 'Missing anon/authenticated SELECT grant on public.%', v_view;
    END IF;
  END LOOP;

  FOR v_fn IN
    SELECT unnest(ARRAY[
      'strip_pediatric_dosage_text',
      'redact_text_array',
      'redact_text_array_jsonb',
      'redact_regulatory_translations_jsonb',
      'redact_monograph_source_translations_jsonb',
      'filter_public_doses_jsonb',
      'redact_herb_page_bundle',
      'herb_page_bundle',
      'search_herbs_by_symptom',
      'build_herb_page_bundle'
    ])
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.proname = v_fn
    ) THEN
      RAISE EXCEPTION 'Missing function public.%', v_fn;
    END IF;
  END LOOP;

  IF NOT has_function_privilege('anon', 'public.herb_page_bundle(text)', 'EXECUTE')
     OR NOT has_function_privilege('anon', 'public.search_herbs_by_symptom(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'anon must have EXECUTE privilege on herb_page_bundle and search_herbs_by_symptom';
  END IF;
  IF has_function_privilege('anon', 'public.build_herb_page_bundle(text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.build_herb_page_bundle(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'build_herb_page_bundle(text) must be revoked from anon/authenticated';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'drug_interactions' AND column_name = 'evidence_note'
  ) THEN
    RAISE EXCEPTION 'Missing column public.drug_interactions.evidence_note';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'drug_interactions' AND column_name = 'publication_status'
  ) THEN
    RAISE EXCEPTION 'Missing column public.drug_interactions.publication_status';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'reviewer_registry' AND column_name = 'licence_expires_at'
  ) THEN
    RAISE EXCEPTION 'Missing public.reviewer_registry.licence_expires_at';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'drug_interactions_clinical_reviewer_id_fkey'
  ) THEN
    RAISE EXCEPTION 'Missing FK constraint drug_interactions_clinical_reviewer_id_fkey';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_drug_interaction_publication_gate'
  ) THEN
    RAISE EXCEPTION 'Missing trigger trg_drug_interaction_publication_gate';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND indexname = 'idx_drug_interactions_published_canonical'
  ) THEN
    RAISE EXCEPTION 'Missing unique index idx_drug_interactions_published_canonical';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'drug_interaction_citations'
  ) THEN
    RAISE EXCEPTION 'Missing table public.drug_interaction_citations';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'drug_interaction_revisions'
      AND column_name = 'interaction_record_id'
      AND is_nullable = 'NO'
  ) THEN
    RAISE EXCEPTION 'drug_interaction_revisions.interaction_record_id must be NOT NULL';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_reset_clinical_review_on_edit'
  ) THEN
    RAISE EXCEPTION 'Missing trigger trg_reset_clinical_review_on_edit';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_audit_herb_clinical_revisions'
  ) THEN
    RAISE EXCEPTION 'Missing trigger trg_audit_herb_clinical_revisions';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'create_safety_incident_with_audit'
  ) THEN
    RAISE EXCEPTION 'Missing function public.create_safety_incident_with_audit';
  END IF;
  IF has_column_privilege('anon', 'public.claim_citations', 'reviewer_id', 'SELECT') THEN
    RAISE EXCEPTION 'anon must NOT have SELECT privilege on public.claim_citations.reviewer_id';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'user_privacy_consents'
  ) THEN
    RAISE EXCEPTION 'Missing table public.user_privacy_consents';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'chat_sessions' AND column_name = 'retention_expires_at'
  ) THEN
    RAISE EXCEPTION 'Missing column public.chat_sessions.retention_expires_at';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'clinical_edit_requests'
  ) THEN
    RAISE EXCEPTION 'Missing table public.clinical_edit_requests';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'clinical_edit_requests' AND column_name = 'linkedin_sub'
  ) THEN
    RAISE EXCEPTION 'Missing column public.clinical_edit_requests.linkedin_sub';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'clinical_edit_request_events'
  ) THEN
    RAISE EXCEPTION 'Missing table public.clinical_edit_request_events';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'clinical_edit_requests' AND c.relrowsecurity = true
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'clinical_edit_request_events' AND c.relrowsecurity = true
  ) THEN
    RAISE EXCEPTION 'RLS must be enabled on clinical_edit_requests and clinical_edit_request_events';
  END IF;
  IF has_table_privilege('anon', 'public.clinical_edit_requests', 'SELECT')
     OR has_table_privilege('anon', 'public.clinical_edit_requests', 'INSERT')
     OR has_table_privilege('authenticated', 'public.clinical_edit_requests', 'SELECT')
     OR has_table_privilege('authenticated', 'public.clinical_edit_requests', 'INSERT')
     OR has_table_privilege('anon', 'public.clinical_edit_request_events', 'SELECT')
     OR has_table_privilege('anon', 'public.clinical_edit_request_events', 'INSERT')
     OR has_table_privilege('authenticated', 'public.clinical_edit_request_events', 'SELECT')
     OR has_table_privilege('authenticated', 'public.clinical_edit_request_events', 'INSERT') THEN
    RAISE EXCEPTION 'anon/authenticated must NOT have direct privileges on clinical_edit_requests or clinical_edit_request_events';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.drug_interactions
    WHERE severity IN ('contraindicated', 'severe', 'moderate')
      AND evidence_note ~* 'grade\s+lowered\s+from'
  ) THEN
    RAISE EXCEPTION 'Contradictory "Grade lowered from" evidence_note still present on non-mild interaction';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'clinical_edit_requests'
      AND column_name = 'credentials'
      AND is_nullable = 'YES'
  ) THEN
    RAISE EXCEPTION 'clinical_edit_requests.credentials must be nullable post-00107';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.clinical_edit_requests'::regclass
      AND conname = 'clinical_edit_requests_professional_role_check'
  ) THEN
    RAISE EXCEPTION 'Missing constraint clinical_edit_requests_professional_role_check post-00107';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'abrus-precatorius') AND NOT EXISTS (
    SELECT 1 FROM public.herbs
    WHERE slug = 'abrus-precatorius'
      AND contraindications[1] = 'Poisonous botanical (contains lethal abrin) — do not ingest or use in any population'
  ) THEN
    RAISE EXCEPTION 'abrus-precatorius missing lethal abrin leading contraindication post-00108';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.drug_interactions
    WHERE source_url IN (
      'https://medlineplus.gov/druginfo/natural/607.html',
      'https://medlineplus.gov/druginfo/natural/1101.html',
      'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/bacopa',
      'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/barley-grass',
      'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/cats-claw',
      'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/devils-claw',
      'https://www.mskcc.org/cancer-care/integrative-medicine/herbs/holy-basil',
      'https://www.ema.europa.eu/en/medicines/herbal/sennae-fructus-acutifoliae'
    )
  ) THEN
    RAISE EXCEPTION 'Dead 404 citation URL still present in public.drug_interactions post-00110';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'st-johns-wort' AND is_published = true)
     AND (
       SELECT count(DISTINCT lower(di.drug_name))
       FROM public.drug_interactions di
       JOIN public.herbs h ON h.id = di.herb_id
       WHERE h.slug = 'st-johns-wort'
         AND lower(di.drug_name) IN (
           'rivaroxaban (xarelto)',
           'dabigatran (pradaxa)',
           'apixaban (eliquis)',
           'edoxaban (savaysa)',
           'clopidogrel (plavix)'
         )
     ) < 5 THEN
    RAISE EXCEPTION 'Missing DOAC/antiplatelet interaction rows for st-johns-wort post-00111';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'milk-thistle' AND is_published = true)
     AND NOT EXISTS (
       SELECT 1 FROM public.herb_monograph_sources
       WHERE herb_slug = 'milk-thistle'
         AND source = 'European Medicines Agency (HMPC)'
     ) THEN
    RAISE EXCEPTION 'Missing EMA HMPC monograph source row for milk-thistle post-00112';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'ginger' AND is_published = true)
     AND NOT EXISTS (
       SELECT 1 FROM public.herb_monograph_sources
       WHERE herb_slug = 'ginger'
         AND source = 'European Medicines Agency (HMPC)'
     ) THEN
    RAISE EXCEPTION 'Missing EMA HMPC monograph source row for ginger post-00112';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'turmeric' AND is_published = true)
     AND NOT EXISTS (
       SELECT 1 FROM public.herb_monograph_sources
       WHERE herb_slug = 'turmeric'
         AND source = 'ClinicalTrials.gov'
     ) THEN
    RAISE EXCEPTION 'Missing ClinicalTrials.gov monograph source row for turmeric post-00113';
  END IF;

  IF to_regclass('public.herb_page_bundles') IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.herb_page_bundles WHERE slug = 'milk-thistle')
     AND NOT EXISTS (
       SELECT 1
       FROM public.herb_page_bundles b,
            jsonb_array_elements(COALESCE(b.payload->'sources', '[]'::jsonb)) elem
       WHERE b.slug = 'milk-thistle'
         AND elem->>'source' = 'European Medicines Agency (HMPC)'
     ) THEN
    RAISE EXCEPTION 'milk-thistle herb_page_bundles.payload->sources missing EMA HMPC post-00113';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'turmeric' AND is_published = true)
     AND NOT EXISTS (
       SELECT 1 FROM public.herbs
       WHERE slug = 'turmeric'
         AND pubchem_cid ~ '^[0-9]{1,10}$'
     ) THEN
    RAISE EXCEPTION 'Missing numeric pubchem_cid on turmeric post-00114';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'neem' AND is_published = true)
     AND NOT EXISTS (
       SELECT 1 FROM public.herbs
       WHERE slug = 'neem'
         AND contraindications[1] LIKE 'NEVER administer neem (margosa) oil%'
     ) THEN
    RAISE EXCEPTION 'Missing pediatric Reye-like syndrome contraindication on neem post-00115';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'betel-leaf' AND is_published = true)
     AND NOT EXISTS (
       SELECT 1 FROM public.herbs
       WHERE slug = 'betel-leaf'
         AND contraindications[1] LIKE 'Chewing betel quid%IARC%Group 1%'
     ) THEN
    RAISE EXCEPTION 'Missing IARC Group 1 carcinogen contraindication on betel-leaf post-00115';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'milk-thistle' AND is_published = true)
     AND NOT EXISTS (
       SELECT 1 FROM public.herbs
       WHERE slug = 'milk-thistle'
         AND contraindications[1] LIKE 'NOT AN ORAL ANTIDOTE FOR MUSHROOM POISONING:%'
     ) THEN
    RAISE EXCEPTION 'Missing mushroom-antidote safety warning on milk-thistle post-00116';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'green-tea' AND is_published = true)
     AND NOT EXISTS (
       SELECT 1
       FROM public.drug_interactions di
       JOIN public.herbs h ON h.id = di.herb_id
       WHERE h.slug = 'green-tea'
         AND lower(di.drug_name) = 'tamoxifen'
     ) THEN
    RAISE EXCEPTION 'Missing green-tea + Tamoxifen interaction row post-00117';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'ginkgo-biloba' AND is_published = true)
     AND EXISTS (
       SELECT 1
       FROM public.drug_interactions di
       JOIN public.herbs h ON h.id = di.herb_id
       WHERE h.slug = 'ginkgo-biloba'
         AND lower(di.drug_name) LIKE '%warfarin%'
         AND di.severity = 'mild'
     ) THEN
    RAISE EXCEPTION 'Under-graded mild ginkgo-biloba + warfarin interaction still present post-00117';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'guaiacum-sanctum' AND is_published = true)
     AND NOT EXISTS (
       SELECT 1 FROM public.herbs
       WHERE slug = 'guaiacum-sanctum'
         AND contraindications[1] LIKE 'CONSERVATION / CITES APPENDIX II ENDANGERED TREE:%'
     ) THEN
    RAISE EXCEPTION 'Missing CITES Appendix II conservation warning on guaiacum-sanctum post-00118';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.herb_regulatory_evidence
    WHERE herb_slug = 'maca'
      AND risks::text LIKE '%blood thinners or dioxin%'
  ) THEN
    RAISE EXCEPTION 'Clinical typo "blood thinners or dioxin" still present on maca post-00118';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.herb_monograph_sources
    WHERE herb_slug = 'burdock-seed'
      AND url ~* 'arctii-radix'
  ) THEN
    RAISE EXCEPTION 'Wrong-part Arctii radix monograph still attached to burdock-seed post-00118';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.herbs
    WHERE slug IN ('acai-berry-antioxidant', 'amaranth', 'garlic', 'ginger')
      AND is_published = true
      AND (pregnancy_safe = true OR nursing_safe = true)
  ) THEN
    RAISE EXCEPTION 'Unreconciled pregnancy_safe/nursing_safe true flags on acai/amaranth/garlic/ginger post-00118b';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.herbs
    WHERE slug = 'cranberry'
      AND is_published = true
      AND pregnancy_safe = true
  ) THEN
    RAISE EXCEPTION 'Unreconciled pregnancy_safe true flag on cranberry post-00118b';
  END IF;

  -- Post-00119 duplicate slug consolidation postconditions (no-op when canonical herbs are absent in targeted fixture)
  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'berberine' AND is_published = true)
     AND EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'berberine-metabolic' AND is_published = true) THEN
    RAISE EXCEPTION 'Duplicate slug berberine-metabolic must be unpublished post-00119';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'shilajit-mineral' AND is_published = true)
     AND EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'shilajit-tibetan' AND is_published = true) THEN
    RAISE EXCEPTION 'Duplicate slug shilajit-tibetan must be unpublished post-00119';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'eschscholzia-californica-herb' AND is_published = true) THEN
    IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'california-poppy-tea' AND is_published = true) THEN
      RAISE EXCEPTION 'Duplicate slug california-poppy-tea must be unpublished post-00119';
    END IF;
    IF EXISTS (
      SELECT 1
      FROM public.herbs h,
           jsonb_array_elements(COALESCE(h.citations, '[]'::jsonb)) x
      WHERE h.slug = 'eschscholzia-californica-herb'
        AND jsonb_typeof(COALESCE(h.citations, '[]'::jsonb)) = 'array'
        AND COALESCE(x->>'pmid', '') = '27671811'
    ) THEN
      RAISE EXCEPTION 'Accidental Berberine citation PMID 27671811 still present on eschscholzia-californica-herb post-00119';
    END IF;
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'acai-berry-antioxidant' AND is_published = true)
     AND EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'euterpe-oleracea-mart-arecaceae' AND is_published = true) THEN
    RAISE EXCEPTION 'Duplicate slug euterpe-oleracea-mart-arecaceae must be unpublished post-00119';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'citrus-paradisi' AND is_published = true)
     AND NOT EXISTS (
       SELECT 1 FROM public.herbs
       WHERE slug = 'citrus-paradisi'
         AND name = 'Grapefruit'
         AND name_fr = 'Pamplemousse'
     ) THEN
    RAISE EXCEPTION 'citrus-paradisi missing Grapefruit/Pamplemousse name alignment post-00120';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'citrus-paradisi' AND is_published = true)
     AND (
       SELECT count(DISTINCT lower(di.drug_name))
       FROM public.drug_interactions di
       JOIN public.herbs h ON h.id = di.herb_id
       WHERE h.slug = 'citrus-paradisi'
     ) < 9 THEN
    RAISE EXCEPTION 'Missing grapefruit drug_interactions rows post-00120';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'cbd-analgesic' AND is_published = true)
     AND (
       SELECT count(DISTINCT lower(di.drug_name))
       FROM public.drug_interactions di
       JOIN public.herbs h ON h.id = di.herb_id
       WHERE h.slug = 'cbd-analgesic'
     ) < 7 THEN
    RAISE EXCEPTION 'Missing cbd-analgesic drug_interactions rows post-00120';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'velvet-bean' AND is_published = true)
     AND NOT EXISTS (
       SELECT 1
       FROM public.drug_interactions di
       JOIN public.herbs h ON h.id = di.herb_id
       WHERE h.slug = 'velvet-bean'
         AND di.severity = 'contraindicated'
         AND lower(di.drug_name) LIKE 'mao inhibitors%'
     ) THEN
    RAISE EXCEPTION 'Missing contraindicated MAO Inhibitors interaction on velvet-bean post-00120';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = 'irish-moss' AND is_published = true)
     AND NOT EXISTS (
       SELECT 1 FROM public.herbs
       WHERE slug = 'irish-moss'
         AND name = 'Irish Moss (Sea Moss)'
     ) THEN
    RAISE EXCEPTION 'irish-moss missing Sea Moss display-name alignment post-00120';
  END IF;

  -- Post-00121 botanical photo remediation postconditions (no-op when target herbs are absent in targeted fixture)
  IF EXISTS (
    SELECT 1 FROM public.herbs
    WHERE slug = 'citrus-limonum'
      AND is_published = true
      AND image_url LIKE '%Lime_Blossom.jpg%'
  ) THEN
    RAISE EXCEPTION 'Misidentified Lime_Blossom.jpg still present on citrus-limonum post-00121';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.herbs
    WHERE slug = 'yellow-dock-root'
      AND is_published = true
      AND image_url LIKE '%Micrococcus_luteus%'
  ) THEN
    RAISE EXCEPTION 'Bacterial micrograph Micrococcus_luteus still present on yellow-dock-root post-00121';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.herbs
    WHERE slug = 'pareira-brava'
      AND is_published = true
      AND image_url LIKE '%False_Pareira_Brava%'
  ) THEN
    RAISE EXCEPTION 'Wrong-species False_Pareira_Brava photo still present on pareira-brava post-00121';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.herbs
    WHERE slug = 'castanea-vesca'
      AND is_published = true
      AND image_url LIKE '%Castanea_sativa_001.jpg%'
  ) THEN
    RAISE EXCEPTION 'Wrong-species Castanea_sativa_001.jpg still present on castanea-vesca post-00121';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.herbs
    WHERE slug = 'codonopsis-tangshen'
      AND is_published = true
      AND image_url LIKE '%Codonopsis_pilosula_flowers.jpg%'
  ) THEN
    RAISE EXCEPTION 'Wrong-species Codonopsis_pilosula_flowers.jpg still present on codonopsis-tangshen post-00121';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.herbs
    WHERE slug IN (
      'citrus-limonum',
      'yellow-dock-root',
      'pareira-brava',
      'castanea-vesca',
      'codonopsis-tangshen'
    )
      AND is_published = true
      AND image_url IS NOT NULL
      AND (
        COALESCE(btrim(provenance->'image'->>'licence'), '') = ''
        OR COALESCE(btrim(provenance->'image'->>'credit'), '') = ''
      )
  ) THEN
    RAISE EXCEPTION 'Missing provenance.image licence or credit on 00121 remediated herb';
  END IF;

  -- Post-00122 native French regulatory & monograph translations column/view/backfill postconditions
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'herb_regulatory_evidence' AND column_name = 'translations'
  ) THEN
    RAISE EXCEPTION 'Missing column public.herb_regulatory_evidence.translations post-00122';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'herb_monograph_sources' AND column_name = 'translations'
  ) THEN
    RAISE EXCEPTION 'Missing column public.herb_monograph_sources.translations post-00122';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'herb_regulatory_evidence_public' AND column_name = 'translations'
  ) THEN
    RAISE EXCEPTION 'Missing view column public.herb_regulatory_evidence_public.translations post-00122';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'herb_monograph_sources_public' AND column_name = 'translations'
  ) THEN
    RAISE EXCEPTION 'Missing view column public.herb_monograph_sources_public.translations post-00122';
  END IF;

  IF EXISTS (SELECT 1 FROM public.herb_regulatory_evidence WHERE herb_slug = 'turmeric')
     AND NOT EXISTS (
       SELECT 1 FROM public.herb_regulatory_evidence
       WHERE herb_slug = 'turmeric'
         AND translations->'fr'->>'source_kind' = 'verified_translation'
         AND jsonb_array_length(COALESCE(translations->'fr'->'purposes', '[]'::jsonb)) > 0
     ) THEN
    RAISE EXCEPTION 'turmeric missing native French LNHPD translations post-00122';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.herb_monograph_sources
    WHERE herb_slug = 'turmeric' AND source = 'European Medicines Agency (HMPC)'
  ) AND NOT EXISTS (
    SELECT 1 FROM public.herb_monograph_sources
    WHERE herb_slug = 'turmeric'
      AND source = 'European Medicines Agency (HMPC)'
      AND translations->'fr'->>'source_kind' = 'verified_translation'
      AND jsonb_array_length(COALESCE(translations->'fr'->'claims', '[]'::jsonb)) > 0
  ) THEN
    RAISE EXCEPTION 'turmeric missing native French EMA HMPC translations post-00122';
  END IF;

  -- Post-00123 pair-URL collision disambiguation postconditions across all 6 canonical pairs
  FOR v_pair IN
    SELECT *
    FROM (
      VALUES
        ('sage',             'anticonvulsants',    'Anticonvulsants (Phenytoin, Valproate, Carbamazepine)',                        'severe'),
        ('rhodiola',         'antidepressants',    'Antidepressants (MAOIs, SSRIs, SNRIs)',                                        'moderate'),
        ('astragalus',       'immunosuppressants', 'Immunosuppressants (Cyclosporine, Tacrolimus, Prednisone, Cyclophosphamide)',  'severe'),
        ('cats-claw',        'immunosuppressants', 'Immunosuppressants (Cyclosporine, Tacrolimus)',                                'severe'),
        ('cordyceps',        'immunosuppressants', 'Immunosuppressants (Cyclosporine, Prednisone)',                                'moderate'),
        ('evening-primrose', 'phenothiazines',     'Phenothiazines (Chlorpromazine, Fluphenazine)',                                'severe')
    ) AS expected_pairs(herb_slug, target_drug_slug, canonical_drug_name, expected_severity)
  LOOP
    SELECT count(*)
    INTO v_pair_count
    FROM public.drug_interactions di
    JOIN public.herbs h ON h.id = di.herb_id
    WHERE h.slug = v_pair.herb_slug
      AND regexp_replace(
            regexp_replace(
              regexp_replace(
                lower(split_part(COALESCE(di.drug_name, ''), ' (', 1)),
                '[''’]', '', 'g'
              ),
              '[^a-z0-9]+', '-', 'g'
            ),
            '^-+|-+$', '', 'g'
          ) = v_pair.target_drug_slug;

    IF v_pair_count > 1 THEN
      RAISE EXCEPTION 'Unresolved drug_interactions pair URL collision for %/% post-00123 (found % rows)',
        v_pair.herb_slug, v_pair.target_drug_slug, v_pair_count;
    END IF;

    IF EXISTS (SELECT 1 FROM public.herbs WHERE slug = v_pair.herb_slug AND is_published = true)
       AND v_pair_count > 0 THEN
      SELECT count(*)
      INTO v_canonical_matches
      FROM public.drug_interactions di
      JOIN public.herbs h ON h.id = di.herb_id
      WHERE h.slug = v_pair.herb_slug
        AND regexp_replace(
              regexp_replace(
                regexp_replace(
                  lower(split_part(COALESCE(di.drug_name, ''), ' (', 1)),
                  '[''’]', '', 'g'
                ),
                '[^a-z0-9]+', '-', 'g'
              ),
              '^-+|-+$', '', 'g'
            ) = v_pair.target_drug_slug
        AND di.drug_name = v_pair.canonical_drug_name
        AND di.severity = v_pair.expected_severity::public.interaction_severity
        AND di.rxcui IS NULL
        AND di.single_ingredient_rxcui IS NULL
        AND di.is_drug_class = true
        AND length(trim(COALESCE(di.translations->'fr'->>'drug_name', ''))) > 0
        AND length(trim(COALESCE(di.translations->'fr'->>'description', ''))) > 0
        AND length(trim(COALESCE(di.translations->'fr'->>'mechanism', ''))) > 0;

      IF v_pair_count <> 1 OR v_canonical_matches <> 1 THEN
        RAISE EXCEPTION 'Disambiguated pair %/% failed canonical severity/FR/class assertion post-00123 (rows=%, canonical=%)',
          v_pair.herb_slug, v_pair.target_drug_slug, v_pair_count, v_canonical_matches;
      END IF;
    END IF;
  END LOOP;

  -- Post-00124 citation source integrity postcondition (prevents HERBALLY-1S crash)
  SELECT count(*)
  INTO v_sourceless_citations
  FROM public.herbs h
  CROSS JOIN LATERAL jsonb_array_elements(
    CASE
      WHEN jsonb_typeof(h.citations) = 'array' THEN h.citations
      ELSE '[]'::jsonb
    END
  ) AS elem
  WHERE h.is_published = true
    AND jsonb_typeof(elem) = 'object'
    AND (
      jsonb_typeof(elem->'source') IS DISTINCT FROM 'string'
      OR length(trim(COALESCE(elem->>'source', ''))) = 0
    );

  IF v_sourceless_citations > 0 THEN
    RAISE EXCEPTION 'Found % published herb citation entries with missing or empty source post-00124', v_sourceless_citations;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'drug_interactions'
      AND indexname = 'idx_drug_interactions_herb_drug_id'
  ) THEN
    RAISE EXCEPTION 'Missing composite index public.idx_drug_interactions_herb_drug_id post-00125';
  END IF;

  -- Post-00126 clinical grading, verified citation, and preclinical honesty assertions
  IF EXISTS (
    SELECT 1
    FROM public.drug_interactions di
    JOIN public.herbs h ON h.id = di.herb_id
    WHERE h.slug = 'st-johns-wort'
      AND lower(di.drug_name) = 'warfarin (coumadin)'
      AND (
        di.severity <> 'contraindicated'
        OR di.evidence_level <> 'well-documented'
        OR di.evidence_tier <> 'clinical_trial'
        OR di.extrapolation_scope <> 'human_clinical'
        OR COALESCE(di.source_url, '') NOT LIKE '%/15089812%'
      )
  ) THEN
    RAISE EXCEPTION 'st-johns-wort + Warfarin (Coumadin) failed P0 grading/citation assertion post-00126';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.drug_interactions di
    JOIN public.herbs h ON h.id = di.herb_id
    WHERE h.slug = 'st-johns-wort'
      AND lower(di.drug_name) = 'alprazolam (xanax)'
      AND COALESCE(di.source_url, '') NOT LIKE '%/13129991%'
  ) THEN
    RAISE EXCEPTION 'st-johns-wort + Alprazolam (Xanax) still lacks JAMA 2003 PMID 13129991 post-00126';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.drug_interactions
    WHERE rtrim(COALESCE(source_url, ''), '/') = 'https://dailymed.nlm.nih.gov/dailymed'
       OR COALESCE(source_url, '') ~ '/(22091645|41686841|34062109|34513965|32768638|27327872|15807986)/?$'
  ) THEN
    RAISE EXCEPTION 'Bare DailyMed root URL or superseded vet/animal/wrong-species PMID still present post-00126';
  END IF;

  -- Post-00127 automated chat privacy purge function & pg_cron schedule assertions
  IF to_regprocedure('public.purge_expired_chat_privacy_data()') IS NULL THEN
    RAISE EXCEPTION 'Missing function public.purge_expired_chat_privacy_data() post-00127';
  END IF;

  IF has_function_privilege('anon', 'public.purge_expired_chat_privacy_data()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.purge_expired_chat_privacy_data()', 'EXECUTE') THEN
    RAISE EXCEPTION 'anon/authenticated must NOT hold EXECUTE on purge_expired_chat_privacy_data() post-00127';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    IF NOT EXISTS (
      SELECT 1 FROM cron.job WHERE jobname = 'purge_expired_chat_privacy_data'
    ) THEN
      RAISE EXCEPTION 'Missing pg_cron job purge_expired_chat_privacy_data post-00127';
    END IF;
  END IF;

  -- Post-00128 LNHPD leakage cleanup, duplicate consolidation & toxic related_slugs removal
  IF EXISTS (
    SELECT 1 FROM public.herbs
    WHERE slug = 'dulse' AND is_published = true
      AND COALESCE(description, '') ~* '\y(benign prostatic|enlarged prostate|prostate cancer|bph)\y'
  ) THEN
    RAISE EXCEPTION 'dulse still contains BPH/prostate description leak post-00128';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.herbs
    WHERE slug = 'brassica-oleracea-var-viridis' AND is_published = true
      AND array_to_string(COALESCE(contraindications, ARRAY[]::text[]), ' ') ~* '\ylupus\y'
  ) THEN
    RAISE EXCEPTION 'brassica-oleracea-var-viridis still contains systemic lupus leak post-00128';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.herbs
    WHERE slug = 'blainvillea-acmella' AND is_published = true
      AND (
        array_to_string(COALESCE(contraindications, ARRAY[]::text[]), ' ') ~* '\y(apiaceae|carrot|anethole)\y'
        OR 'abrus-precatorius' = ANY(COALESCE(related_slugs, ARRAY[]::text[]))
      )
  ) THEN
    RAISE EXCEPTION 'blainvillea-acmella still contains Apiaceae leak or abrus-precatorius link post-00128';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM (
      VALUES
        ('aloe-vera-l-burm-f', 'aloe-vera'),
        ('arthrospira-platensis-gomont', 'spirulina'),
        ('camellia-sinensis-l-kuntze', 'green-tea'),
        ('crataegus-laevigata-poir-dc', 'hawthorn'),
        ('linum-usitatissimum-l-subsp-sativa', 'flaxseed-oil-herb'),
        ('nardostachys-grandiflora-dc', 'jatamansi-root'),
        ('rosmarinus-officinalis-l', 'rosemary'),
        ('silybum-marianum-l-gaertn', 'milk-thistle'),
        ('tanacetum-parthenium-l-sch-bip', 'feverfew'),
        ('vaccinium-macrocarpon-aiton', 'cranberry'),
        ('poria-cocos-herb', 'poria-cocos'),
        ('prunus-amygdalus-herb', 'prunus-amygdalus'),
        ('thai-basil-herb', 'thai-basil'),
        ('sinapis-nigra', 'brassica-nigra-herb'),
        ('rhodymenia-palmata', 'dulse')
    ) AS p(src, dst)
    JOIN public.herbs src_h ON src_h.slug = p.src AND src_h.is_published = true
    JOIN public.herbs dst_h ON dst_h.slug = p.dst
  ) THEN
    RAISE EXCEPTION 'Consolidated duplicate herb slug still published post-00128';
  END IF;

  -- Post-00129 Top-100 primary-source interaction & empty LNHPD URL cleanup assertions
  IF EXISTS (
    SELECT 1
    FROM public.drug_interactions
    WHERE COALESCE(source_url, '') ~ '/(15933262|22160257|10479761|20632299|25652595|27487816|17338474|16198664|30194790|22530457)/?$'
       OR COALESCE(source_url, '') ~ 'health-products\.canada\.ca/api/natural-licences/productlicence/\?id=(7665372|5954637|24002316|25381668)'
  ) THEN
    RAISE EXCEPTION 'Superseded PMID or empty Health Canada LNHPD API URL still present post-00129';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.drug_interactions di
    JOIN public.herbs h ON h.id = di.herb_id
    WHERE h.slug = 'berberis-vulgaris'
      AND lower(di.drug_name) = 'cyclosporine'
      AND (
        COALESCE(di.source_url, '') NOT LIKE '%/16133554%'
        OR di.evidence_tier <> 'clinical_trial'
        OR di.extrapolation_scope <> 'human_clinical'
      )
  ) THEN
    RAISE EXCEPTION 'berberis-vulgaris + Cyclosporine failed post-00129 citation/tier assertion';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.drug_interactions di
    JOIN public.herbs h ON h.id = di.herb_id
    WHERE h.slug = 'berberis-vulgaris'
      AND lower(di.drug_name) = 'cyp3a4 and cyp2d6 substrates'
      AND (
        COALESCE(di.source_url, '') NOT LIKE '%/21870106%'
        OR di.evidence_tier <> 'clinical_trial'
        OR di.extrapolation_scope <> 'human_clinical'
      )
  ) THEN
    RAISE EXCEPTION 'berberis-vulgaris + CYP3A4 and CYP2D6 Substrates failed post-00129 citation/tier assertion';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.drug_interactions di
    JOIN public.herbs h ON h.id = di.herb_id
    WHERE h.slug = 'garlic'
      AND lower(di.drug_name) = 'saquinavir (protease inhibitors)'
      AND (
        COALESCE(di.source_url, '') NOT LIKE '%/11740713%'
        OR di.evidence_tier <> 'clinical_trial'
      )
  ) THEN
    RAISE EXCEPTION 'garlic + Saquinavir failed post-00129 citation/tier assertion';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.drug_interactions di
    JOIN public.herbs h ON h.id = di.herb_id
    WHERE h.slug = 'st-johns-wort'
      AND lower(di.drug_name) = 'omeprazole (prilosec)'
      AND (
        COALESCE(di.source_url, '') NOT LIKE '%/15001970%'
        OR di.evidence_level <> 'well-documented'
        OR di.evidence_tier <> 'clinical_trial'
      )
  ) THEN
    RAISE EXCEPTION 'st-johns-wort + Omeprazole failed post-00129 citation/tier assertion';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.drug_interactions di
    JOIN public.herbs h ON h.id = di.herb_id
    WHERE h.slug = 'bacopa'
      AND lower(di.drug_name) = 'thyroid medications (levothyroxine)'
      AND (
        di.severity <> 'moderate'
        OR di.evidence_level <> 'limited-evidence'
        OR di.evidence_tier <> 'in_vivo_animal'
        OR di.extrapolation_scope <> 'nonclinical_extrapolated'
      )
  ) THEN
    RAISE EXCEPTION 'bacopa + Thyroid medications failed post-00129 preclinical downgrade assertion';
  END IF;

  -- Post-00130 Top-100 / Top-205 high-risk citation, grading & DOAC parity assertions
  IF EXISTS (
    SELECT 1
    FROM public.drug_interactions di
    JOIN public.herbs h ON h.id = di.herb_id
    WHERE (
      COALESCE(di.source_url, '') LIKE '%ods.od.nih.gov/factsheets/WeightLoss-HealthProfessional%'
      OR COALESCE(di.source_url, '') ~ '/(30725648|32560514)/?$'
      OR (
        h.slug IN ('black-garlic', 'dong-quai', 'echinacea-angustifolia', 'echinacea-pallida')
        AND COALESCE(di.source_url, '') LIKE '%webprod.hc-sc.gc.ca%'
      )
    )
  ) THEN
    RAISE EXCEPTION 'Archived, HTTP 403, off-topic, or unreachable citation URL still present post-00130';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.drug_interactions di
    JOIN public.herbs h ON h.id = di.herb_id
    WHERE di.id <> '44444444-4444-4444-4444-444444444444'::uuid
      AND (
        (h.slug = 'aconite-processed' AND lower(di.drug_name) = 'beta-blockers (metoprolol)')
        OR (h.slug = 'andrographis' AND lower(di.drug_name) = 'immunosuppressants (cyclosporine, tacrolimus)')
        OR (h.slug = 'atropa-belladonna-herb' AND lower(di.drug_name) = 'antihistamines (diphenhydramine)')
        OR (h.slug = 'bitter-melon-metabolic' AND lower(di.drug_name) = 'insulin and sulfonylureas (antidiabetic medications)')
        OR (h.slug = 'bitter-orange' AND lower(di.drug_name) = 'caffeine (cyp1a2 substrates)')
        OR (h.slug = 'carthamus-tinctorius' AND lower(di.drug_name) = 'warfarin and antiplatelets (anticoagulants)')
        OR (h.slug = 'club-moss' AND lower(di.drug_name) = 'cholinesterase inhibitors (donepezil, rivastigmine, galantamine)')
        OR (h.slug = 'goldenseal' AND lower(di.drug_name) = 'bosutinib')
        OR (h.slug = 'nutmeg' AND lower(di.drug_name) = 'mao inhibitors (phenelzine, tranylcypromine)')
        OR (h.slug = 'red-clover' AND lower(di.drug_name) = 'methotrexate')
        OR (h.slug = 'schisandra' AND lower(di.drug_name) = 'cyclosporine')
        OR (h.slug = 'velvet-bean' AND lower(di.drug_name) = 'antipsychotics (dopamine antagonists)')
        OR (h.slug = 'wolfberry' AND lower(di.drug_name) = 'warfarin')
      )
      AND (di.evidence_tier = 'unknown' OR di.extrapolation_scope = 'unverified')
  ) THEN
    RAISE EXCEPTION 'Target high-risk interaction row still has unknown tier or unverified scope post-00130';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.drug_interactions di
    JOIN public.herbs h ON h.id = di.herb_id
    WHERE h.slug = 'st-johns-wort'
      AND lower(di.drug_name) = 'rivaroxaban (xarelto)'
      AND (
        di.severity <> 'contraindicated'::public.interaction_severity
        OR COALESCE(di.source_url, '') NOT LIKE '%/32959922%'
      )
  ) THEN
    RAISE EXCEPTION 'st-johns-wort + Rivaroxaban (Xarelto) failed post-00130 contraindicated DOAC parity assertion';
  END IF;

  -- Post-00131 build_herb_page_bundle French related-herb name projection
  IF pg_get_functiondef('public.build_herb_page_bundle(text)'::regprocedure) NOT LIKE '%name_fr%' THEN
    RAISE EXCEPTION 'build_herb_page_bundle(text) missing name_fr projection post-00131';
  END IF;

  -- Post-00132 grading & note backfill check on real corpus rows (when present)
  IF EXISTS (
    SELECT 1
    FROM public.drug_interactions di
    WHERE di.id IN (
      'ec101527-d7a2-4296-9eec-9b4fbe34f830'::uuid,
      'bda440ce-6828-4e4c-94c6-7fbe55e2468a'::uuid,
      'f4c585b4-1823-407f-9077-6b783dbdd630'::uuid,
      '84b3cb46-fd22-4fbf-a6b4-0d5dff91dd19'::uuid
    )
      AND (
        di.evidence_tier = 'unknown'
        OR di.extrapolation_scope = 'unverified'
        OR COALESCE(trim(di.evidence_note), '') = ''
        OR length(trim(COALESCE(di.mechanism, ''))) < 25
        OR length(trim(COALESCE(di.description, ''))) < 60
      )
  ) THEN
    RAISE EXCEPTION 'Target drug_interactions rows failed post-00132 grading, note, or text length assertion';
  END IF;
END
$$;
SQL
}

verify_contract_postconditions() {
  echo "==> Verifying 00104 post-switch contract lockdown and column revocations"
  run_psql <<'SQL'
DO $$
DECLARE
  v_view TEXT;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'dosage_calculations_adult_only_check' AND convalidated = true
  ) THEN
    RAISE EXCEPTION 'Missing or unvalidated constraint dosage_calculations_adult_only_check post-00104';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_dosage_calculations_adult_only'
  ) THEN
    RAISE EXCEPTION 'Missing trigger trg_dosage_calculations_adult_only post-00104';
  END IF;
  IF has_table_privilege('anon', 'public.dosage_calculations', 'INSERT') THEN
    RAISE EXCEPTION 'anon must NOT have INSERT privilege on public.dosage_calculations post-00104';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'dosage_calculations'
      AND policyname = 'Anonymous can insert calculations'
  ) THEN
    RAISE EXCEPTION 'Anonymous can insert calculations policy must NOT exist post-00104';
  END IF;

  IF has_column_privilege('anon', 'public.herbs', 'dosage_child', 'SELECT')
     OR has_column_privilege('anon', 'public.herbs', 'dosage_adult', 'SELECT')
     OR has_column_privilege('anon', 'public.herbs', 'translations', 'SELECT')
     OR has_column_privilege('anon', 'public.herbs', 'description', 'SELECT')
     OR has_column_privilege('anon', 'public.herbs', 'preparation_notes', 'SELECT')
     OR has_column_privilege('anon', 'public.herbs', 'traditional_uses', 'SELECT')
     OR has_column_privilege('anon', 'public.herbs', 'modern_uses', 'SELECT')
     OR has_column_privilege('anon', 'public.herbs', 'contraindications', 'SELECT')
     OR has_column_privilege('anon', 'public.herbs', 'side_effects', 'SELECT') THEN
    RAISE EXCEPTION 'anon must NOT retain SELECT on raw herbs dose/prose/array columns post-00104';
  END IF;
  IF has_column_privilege('authenticated', 'public.herbs', 'dosage_child', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herbs', 'dosage_adult', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herbs', 'translations', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herbs', 'description', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herbs', 'preparation_notes', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herbs', 'traditional_uses', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herbs', 'modern_uses', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herbs', 'contraindications', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herbs', 'side_effects', 'SELECT') THEN
    RAISE EXCEPTION 'authenticated must NOT retain SELECT on raw herbs dose/prose/array columns post-00104';
  END IF;

  IF NOT has_column_privilege('anon', 'public.herbs', 'id', 'SELECT')
     OR NOT has_column_privilege('anon', 'public.herbs', 'slug', 'SELECT')
     OR NOT has_column_privilege('anon', 'public.herbs', 'name', 'SELECT')
     OR NOT has_column_privilege('anon', 'public.herbs', 'name_fr', 'SELECT')
     OR NOT has_column_privilege('anon', 'public.herbs', 'is_published', 'SELECT') THEN
    RAISE EXCEPTION 'anon must retain SELECT on non-prose metadata columns of public.herbs';
  END IF;

  IF has_column_privilege('anon', 'public.herb_faqs', 'answer', 'SELECT')
     OR has_column_privilege('anon', 'public.herb_faqs', 'question', 'SELECT')
     OR has_column_privilege('anon', 'public.herb_faqs', 'translations', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herb_faqs', 'answer', 'SELECT') THEN
    RAISE EXCEPTION 'anon/authenticated must NOT retain SELECT on raw herb_faqs prose columns post-00104';
  END IF;

  IF has_column_privilege('anon', 'public.herb_monographs', 'summary', 'SELECT')
     OR has_column_privilege('anon', 'public.herb_monographs', 'mechanism', 'SELECT')
     OR has_column_privilege('anon', 'public.herb_monographs', 'claims', 'SELECT')
     OR has_column_privilege('anon', 'public.herb_monographs', 'safety_notes', 'SELECT')
     OR has_column_privilege('anon', 'public.herb_monographs', 'drug_interactions', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herb_monographs', 'summary', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herb_monographs', 'drug_interactions', 'SELECT') THEN
    RAISE EXCEPTION 'anon/authenticated must NOT retain SELECT on raw herb_monographs prose columns post-00104';
  END IF;

  IF has_column_privilege('anon', 'public.herb_regulatory_evidence', 'doses', 'SELECT')
     OR has_column_privilege('anon', 'public.herb_regulatory_evidence', 'purposes', 'SELECT')
     OR has_column_privilege('anon', 'public.herb_regulatory_evidence', 'risks', 'SELECT')
     OR has_column_privilege('anon', 'public.herb_regulatory_evidence', 'translations', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herb_regulatory_evidence', 'doses', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herb_regulatory_evidence', 'purposes', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herb_regulatory_evidence', 'risks', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herb_regulatory_evidence', 'translations', 'SELECT') THEN
    RAISE EXCEPTION 'anon/authenticated must NOT retain SELECT on raw herb_regulatory_evidence arrays or translations post-00104';
  END IF;

  IF has_column_privilege('anon', 'public.herb_monograph_sources', 'doses', 'SELECT')
     OR has_column_privilege('anon', 'public.herb_monograph_sources', 'claims', 'SELECT')
     OR has_column_privilege('anon', 'public.herb_monograph_sources', 'safety', 'SELECT')
     OR has_column_privilege('anon', 'public.herb_monograph_sources', 'translations', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herb_monograph_sources', 'doses', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herb_monograph_sources', 'claims', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herb_monograph_sources', 'safety', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herb_monograph_sources', 'translations', 'SELECT') THEN
    RAISE EXCEPTION 'anon/authenticated must NOT retain SELECT on raw herb_monograph_sources arrays or translations post-00104';
  END IF;

  IF has_column_privilege('anon', 'public.herb_pubmed_monographs', 'content', 'SELECT')
     OR has_column_privilege('authenticated', 'public.herb_pubmed_monographs', 'content', 'SELECT') THEN
    RAISE EXCEPTION 'anon/authenticated must NOT retain SELECT on raw herb_pubmed_monographs.content post-00104';
  END IF;

  FOR v_view IN
    SELECT unnest(ARRAY[
      'herbs_public',
      'herb_faqs_public',
      'herb_monographs_public',
      'herb_regulatory_evidence_public',
      'herb_monograph_sources_public',
      'herb_pubmed_monographs_public'
    ])
  LOOP
    IF NOT has_table_privilege('anon', 'public.' || v_view, 'SELECT')
       OR NOT has_table_privilege('authenticated', 'public.' || v_view, 'SELECT') THEN
      RAISE EXCEPTION 'Sanitized view public.% must remain readable post-00104', v_view;
    END IF;
  END LOOP;
END
$$;
SQL
}

verify_rollback_postconditions() {
  echo "==> Verifying 00104 rollback restored raw SELECT* and dosage_calculations write compatibility"
  run_psql <<'SQL'
DO $$
DECLARE
  v_tbl TEXT;
BEGIN
  FOR v_tbl IN
    SELECT unnest(ARRAY[
      'herbs',
      'herb_faqs',
      'herb_monographs',
      'herb_regulatory_evidence',
      'herb_monograph_sources',
      'herb_pubmed_monographs'
    ])
  LOOP
    IF NOT has_table_privilege('anon', 'public.' || v_tbl, 'SELECT')
       OR NOT has_table_privilege('authenticated', 'public.' || v_tbl, 'SELECT') THEN
      RAISE EXCEPTION 'Rollback failed: anon/authenticated missing SELECT on public.%', v_tbl;
    END IF;
  END LOOP;

  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'dosage_calculations_adult_only_check'
  ) THEN
    RAISE EXCEPTION 'Rollback failed: dosage_calculations_adult_only_check still present';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_dosage_calculations_adult_only'
  ) THEN
    RAISE EXCEPTION 'Rollback failed: trg_dosage_calculations_adult_only still present';
  END IF;
  IF NOT has_table_privilege('anon', 'public.dosage_calculations', 'INSERT') THEN
    RAISE EXCEPTION 'Rollback failed: anon missing INSERT on public.dosage_calculations';
  END IF;

  -- Direct SELECT * probe as anon on all 6 base tables (rolled back cleanly if empty)
  EXECUTE 'SET LOCAL ROLE anon';
  PERFORM * FROM public.herbs LIMIT 1;
  PERFORM * FROM public.herb_faqs LIMIT 1;
  PERFORM * FROM public.herb_monographs LIMIT 1;
  PERFORM * FROM public.herb_regulatory_evidence LIMIT 1;
  PERFORM * FROM public.herb_monograph_sources LIMIT 1;
  PERFORM * FROM public.herb_pubmed_monographs LIMIT 1;
  RESET ROLE;
END
$$;
SQL
}

if [ "$ROLLBACK_CONTRACT" = "true" ]; then
  ROLLBACK_SQL="${REPO_DIR}/scripts/rollback-00104-contract.sql"
  if [ ! -f "$ROLLBACK_SQL" ]; then
    echo "Missing rollback SQL file: ${ROLLBACK_SQL}" >&2
    exit 1
  fi
  echo "==> Executing 00104 contract rollback via ${ROLLBACK_SQL}"
  run_psql < "$ROLLBACK_SQL"
  verify_rollback_postconditions
  notify_postgrest_schema_reload
  echo "✓ 00104 contract rollback applied and verified cleanly."
  exit 0
fi

if [ "$VERIFY_ONLY" = "true" ]; then
  if [ "$PHASE" = "expand" ] || [ "$PHASE" = "all" ]; then
    verify_expand_postconditions
  fi
  if [ "$PHASE" = "contract" ] || [ "$PHASE" = "all" ]; then
    verify_contract_postconditions
  fi
  notify_postgrest_schema_reload
  echo "✓ Verification for phase '${PHASE}' passed cleanly."
  exit 0
fi

echo "==> Preflight (phase=${PHASE}): checking migration files, transactions, and PG16 regex compatibility"
for rel in "${SELECTED_MIGRATIONS[@]}"; do
  full="${REPO_DIR}/${rel}"
  if [ ! -f "$full" ]; then
    echo "Missing migration file: ${full}" >&2
    exit 1
  fi
  python3 - "$full" <<'PY'
import re, sys
path = sys.argv[1]
txt = open(path, encoding="utf-8").read()
no_comments = re.sub(r"--[^\n]*", "", txt)
no_comments = re.sub(r"/\*.*?\*/", "", no_comments, flags=re.S)
if re.search(r"\(\?<[=!]", no_comments):
    print(f"PostgreSQL 16 invalid regex lookbehind detected in {path}", file=sys.stderr)
    sys.exit(1)
out = []
i, n = 0, len(no_comments)
while i < n:
    m = re.match(r"\$([a-zA-Z_0-9]*)\$", no_comments[i:])
    if m:
        tag = m.group(0)
        end = no_comments.find(tag, i + len(tag))
        if end == -1:
            print(f"Unclosed dollar-quoted block in {path}", file=sys.stderr)
            sys.exit(1)
        i = end + len(tag)
    else:
        out.append(no_comments[i])
        i += 1
sql = "".join(out)
begins = len(re.findall(r"(?im)^\s*(?:BEGIN|START\s+TRANSACTION)\s*;", sql))
commits = len(re.findall(r"(?im)^\s*(?:COMMIT|END\s+TRANSACTION)\s*;", sql))
if begins != commits:
    print(f"Unbalanced top-level BEGIN/COMMIT in {path}: BEGIN={begins}, COMMIT={commits}", file=sys.stderr)
    sys.exit(1)
PY
done

if [ "$TEST_MODE" != "true" ] && { [ "$PHASE" = "expand" ] || [ "$PHASE" = "all" ]; }; then
  if [ ! -f "$BACKUP_SCRIPT" ]; then
    echo "Backup script missing: ${BACKUP_SCRIPT}" >&2
    exit 1
  fi
  echo "==> Running pre-migration encrypted backup via ${BACKUP_SCRIPT}"
  if [ "$(id -u)" -eq 0 ] || [ -r "$BACKUP_SCRIPT" ]; then
    bash "$BACKUP_SCRIPT"
  else
    # The production backup script and its passphrase are intentionally
    # root-only. The self-hosted runner executes this one fixed script through
    # a narrowly scoped NOPASSWD sudoers rule instead of widening file modes.
    sudo -n "$BACKUP_SCRIPT"
  fi
fi

ensure_migrations_ledger_table

for rel in "${SELECTED_MIGRATIONS[@]}"; do
  hash="$(file_sha256 "${REPO_DIR}/${rel}")"
  if [ "$FORCE_REAPPLY" != "true" ] && is_expand_migration "$rel"; then
    already_applied="$(run_psql -X -q -t -A -v migration_name="$rel" -v migration_sha="$hash" <<'SQL'
SELECT CASE
  WHEN EXISTS (
    SELECT 1
    FROM public.herbally_applied_migrations
    WHERE migration_name = :'migration_name'
      AND sha256 = :'migration_sha'
  ) THEN '1'
  ELSE '0'
END;
SQL
)"
    if [ "$already_applied" = "1" ]; then
      echo "==> Skipping already-applied ${rel} (sha256=${hash:0:12})"
      continue
    fi
  fi

  echo "==> Applying ${rel}"
  run_psql < "${REPO_DIR}/${rel}"
  run_psql -X -q -v migration_name="$rel" -v migration_sha="$hash" <<'SQL' >/dev/null
INSERT INTO public.herbally_applied_migrations (migration_name, sha256, applied_at)
VALUES (:'migration_name', :'migration_sha', now())
ON CONFLICT (migration_name) DO UPDATE
SET sha256 = EXCLUDED.sha256,
    applied_at = now();
SQL
done

if [ "$PHASE" = "expand" ] || [ "$PHASE" = "all" ]; then
  verify_expand_postconditions
fi

if [ "$PHASE" = "contract" ] || [ "$PHASE" = "all" ]; then
  verify_contract_postconditions
fi

notify_postgrest_schema_reload

echo "✓ Migration phase '${PHASE}' applied and verified cleanly."
