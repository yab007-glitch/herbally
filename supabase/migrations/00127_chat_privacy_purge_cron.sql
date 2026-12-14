-- 00127_chat_privacy_purge_cron.sql
-- Automated retention purge for expired guest chat_sessions (30-day retention)
-- and expired public ai_response_cache entries (7-day TTL), closing the gap
-- between published Law 25 / PIPEDA retention notices and actual DB cleanup.
--
-- Guardrails:
--   - pg_cron is installed in production PG17, but NOT in CI PG16 fixtures.
--     Guard cron.unschedule / cron.schedule behind pg_extension check.
--   - Function privileges restricted to service_role only (zero anon/auth access).
--   - Balanced top-level BEGIN/COMMIT; zero PG16 regex lookbehinds; idempotent.

BEGIN;

CREATE INDEX IF NOT EXISTS idx_chat_sessions_retention_expires_at
  ON public.chat_sessions (retention_expires_at)
  WHERE retention_expires_at IS NOT NULL;

CREATE OR REPLACE FUNCTION public.purge_expired_chat_privacy_data()
RETURNS TABLE (
  deleted_chat_sessions INTEGER,
  deleted_ai_cache INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_deleted_sessions INTEGER := 0;
  v_deleted_cache INTEGER := 0;
BEGIN
  -- Delete expired chat sessions (cascades to chat_messages), plus legacy
  -- unowned guest sessions older than 30 days whose retention_expires_at
  -- pre-dated migration 00103.
  WITH deleted_sessions AS (
    DELETE FROM public.chat_sessions
    WHERE (retention_expires_at IS NOT NULL AND retention_expires_at < now())
       OR (
         user_id IS NULL
         AND retention_expires_at IS NULL
         AND updated_at < now() - interval '30 days'
       )
    RETURNING id
  )
  SELECT count(*)::INTEGER INTO v_deleted_sessions FROM deleted_sessions;

  -- Delete expired stateless single-turn public cache rows.
  WITH deleted_cache AS (
    DELETE FROM public.ai_response_cache
    WHERE expires_at IS NOT NULL
      AND expires_at < now()
    RETURNING id
  )
  SELECT count(*)::INTEGER INTO v_deleted_cache FROM deleted_cache;

  deleted_chat_sessions := v_deleted_sessions;
  deleted_ai_cache := v_deleted_cache;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.purge_expired_chat_privacy_data()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_expired_chat_privacy_data()
  TO service_role;

COMMENT ON FUNCTION public.purge_expired_chat_privacy_data() IS
  'Deletes expired chat_sessions (30-day guest retention) and expired ai_response_cache rows (7-day public TTL). Executed daily by pg_cron when installed.';

DO $do$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    IF EXISTS (
      SELECT 1 FROM cron.job WHERE jobname = 'purge_expired_chat_privacy_data'
    ) THEN
      PERFORM cron.unschedule('purge_expired_chat_privacy_data');
    END IF;
    PERFORM cron.schedule(
      'purge_expired_chat_privacy_data',
      '15 3 * * *',
      $cron$SELECT public.purge_expired_chat_privacy_data();$cron$
    );
    RAISE NOTICE 'Scheduled purge_expired_chat_privacy_data cron job (daily 03:15 UTC)';
  ELSE
    RAISE NOTICE 'pg_cron not installed; purge_expired_chat_privacy_data() created without cron schedule';
  END IF;
END $do$;

COMMIT;
