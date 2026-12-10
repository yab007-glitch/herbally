-- 00125_interactions_pairs_composite_index.sql
-- Composite index supporting per-herb interaction pair lookups ordered by (drug_name, id)
-- so single-herb and pair queries avoid sorting or heap-probing all drug_interactions rows.

BEGIN;

CREATE INDEX IF NOT EXISTS idx_drug_interactions_herb_drug_id
  ON public.drug_interactions (herb_id, drug_name, id);

COMMIT;
