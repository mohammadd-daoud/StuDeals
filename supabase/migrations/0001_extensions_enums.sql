-- ============================================================================
-- 0001_extensions_enums.sql
-- Extensions and enum types for StudentHub.
-- Idempotent: safe to re-run.
-- ============================================================================

-- pgcrypto provides gen_random_uuid().
create extension if not exists "pgcrypto";

-- Enum types -----------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('student', 'admin');
  end if;

  if not exists (select 1 from pg_type where typname = 'verification_status') then
    create type public.verification_status as enum ('pending', 'approved', 'rejected');
  end if;

  if not exists (select 1 from pg_type where typname = 'verification_provider') then
    create type public.verification_provider as enum ('sheerid', 'document');
  end if;

  if not exists (select 1 from pg_type where typname = 'offer_status') then
    create type public.offer_status as enum ('active', 'expired', 'draft');
  end if;

  if not exists (select 1 from pg_type where typname = 'redemption_status') then
    create type public.redemption_status as enum ('active', 'used', 'expired');
  end if;

  if not exists (select 1 from pg_type where typname = 'notification_type') then
    create type public.notification_type as enum ('verification', 'offer', 'redemption', 'system');
  end if;
end
$$;
