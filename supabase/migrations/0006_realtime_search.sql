-- ============================================================================
-- 0006_realtime_search.sql
-- 1. Enable Supabase Realtime for the notifications table so
--    postgres_changes subscriptions receive live events.
-- 2. Add pg_trgm GIN index on offers for faster ilike text search.
-- Idempotent: safe to re-run.
-- ============================================================================

-- Realtime ---------------------------------------------------------------
-- Supabase Realtime listens on the `supabase_realtime` publication.
-- Adding a table here means any INSERT/UPDATE/DELETE on that table is
-- broadcast to authenticated channel subscribers (subject to RLS).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end
$$;

-- Text search optimization -----------------------------------------------
-- pg_trgm enables GIN indexes on text columns so `ilike '%term%'` queries
-- use an index scan instead of a sequential scan.
create extension if not exists "pg_trgm";

-- Combined trigram index on the two columns users search against.
create index if not exists offers_search_trgm_idx
  on public.offers
  using gin ((title || ' ' || merchant) gin_trgm_ops)
  where deleted_at is null;
