-- ============================================================================
-- STUDEALS — one-shot database setup
-- Paste this entire file into the Supabase Dashboard -> SQL Editor -> Run.
-- It applies all migrations (idempotent) + seed data in the correct order.
-- Safe to re-run.
-- ============================================================================


-- >>> migrations/0001_extensions_enums.sql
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


-- >>> migrations/0002_tables.sql
-- ============================================================================
-- 0002_tables.sql
-- Core tables: UUID PKs, timestamps, soft delete, foreign keys, indexes.
-- ============================================================================

-- profiles -------------------------------------------------------------------
-- 1:1 with auth.users. Row is created automatically by a trigger on signup
-- (see 0003). `verification_status` is a denormalised cache of the user's
-- latest verification outcome for fast badge rendering.
create table if not exists public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  full_name           text,
  avatar_url          text,
  role                public.user_role not null default 'student',
  verification_status public.verification_status not null default 'pending',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  deleted_at          timestamptz
);

-- categories -----------------------------------------------------------------
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  icon        text,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

-- offers ---------------------------------------------------------------------
create table if not exists public.offers (
  id               uuid primary key default gen_random_uuid(),
  category_id      uuid references public.categories (id) on delete set null,
  title            text not null,
  subtitle         text,
  merchant         text not null,
  description      text not null default '',
  image_url        text,
  terms            text,
  status           public.offer_status not null default 'draft',
  expires_at       timestamptz,
  -- Per-user redemption cap. NULL = unlimited.
  redemption_limit integer default 1 check (redemption_limit is null or redemption_limit > 0),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  deleted_at       timestamptz
);

create index if not exists offers_status_idx on public.offers (status) where deleted_at is null;
create index if not exists offers_category_idx on public.offers (category_id) where deleted_at is null;
create index if not exists offers_expires_at_idx on public.offers (expires_at);
create index if not exists offers_created_at_idx on public.offers (created_at desc);

-- student_verifications ------------------------------------------------------
create table if not exists public.student_verifications (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  provider      public.verification_provider not null default 'document',
  external_id   text,
  document_url  text,
  status        public.verification_status not null default 'pending',
  review_notes  text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz
);

create index if not exists verifications_user_idx on public.student_verifications (user_id) where deleted_at is null;
create index if not exists verifications_status_idx on public.student_verifications (status);

-- saved_offers ---------------------------------------------------------------
-- Bookmarks. Unsaving deletes the row, so a plain unique constraint is used
-- instead of soft delete to keep re-saving simple.
create table if not exists public.saved_offers (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  offer_id    uuid not null references public.offers (id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (user_id, offer_id)
);

create index if not exists saved_offers_user_idx on public.saved_offers (user_id);

-- redemptions ----------------------------------------------------------------
create table if not exists public.redemptions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  offer_id     uuid not null references public.offers (id) on delete cascade,
  code         text not null unique,
  status       public.redemption_status not null default 'active',
  redeemed_at  timestamptz not null default now(),
  expires_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz
);

create index if not exists redemptions_user_idx on public.redemptions (user_id) where deleted_at is null;
create index if not exists redemptions_offer_idx on public.redemptions (offer_id);

-- Prevent more than one ACTIVE redemption per user/offer (double-redeem guard).
create unique index if not exists redemptions_active_unique
  on public.redemptions (user_id, offer_id)
  where status = 'active' and deleted_at is null;

-- notifications --------------------------------------------------------------
create table if not exists public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  type        public.notification_type not null default 'system',
  title       text not null,
  body        text not null default '',
  data        jsonb not null default '{}'::jsonb,
  read_at     timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, read_at)
  where deleted_at is null;
create index if not exists notifications_created_idx on public.notifications (created_at desc);

-- push_tokens ----------------------------------------------------------------
create table if not exists public.push_tokens (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  token       text not null unique,
  platform    text not null check (platform in ('ios', 'android', 'web')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists push_tokens_user_idx on public.push_tokens (user_id);


-- >>> migrations/0003_functions_triggers.sql
-- ============================================================================
-- 0003_functions_triggers.sql
-- Triggers and RPC functions. All SECURITY DEFINER functions pin search_path.
-- ============================================================================

-- updated_at maintenance -----------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'categories', 'offers', 'student_verifications',
    'redemptions', 'notifications', 'push_tokens'
  ]
  loop
    execute format('drop trigger if exists set_updated_at on public.%I;', t);
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function public.set_updated_at();', t);
  end loop;
end
$$;

-- Admin helper ---------------------------------------------------------------
-- SECURITY DEFINER so it can read profiles inside RLS policies without
-- triggering recursive policy evaluation.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.deleted_at is null
  );
$$;

-- New user provisioning ------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Notification helper --------------------------------------------------------
-- Invoked by triggers and by Edge Functions (service role). Not exposed to
-- client roles to prevent users notifying each other.
create or replace function public.create_notification(
  p_user_id uuid,
  p_type    public.notification_type,
  p_title   text,
  p_body    text default '',
  p_data    jsonb default '{}'::jsonb
)
returns public.notifications
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_row public.notifications;
begin
  insert into public.notifications (user_id, type, title, body, data)
  values (p_user_id, p_type, p_title, coalesce(p_body, ''), coalesce(p_data, '{}'::jsonb))
  returning * into v_row;
  return v_row;
end;
$$;

-- Keep profiles.verification_status in sync + notify on outcome --------------
create or replace function public.sync_verification_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.profiles
     set verification_status = new.status
   where id = new.user_id;

  if tg_op = 'UPDATE' and new.status is distinct from old.status
     and new.status in ('approved', 'rejected') then
    perform public.create_notification(
      new.user_id,
      'verification',
      case when new.status = 'approved'
           then 'You''re verified'
           else 'Verification update' end,
      case when new.status = 'approved'
           then 'Your student status has been verified. Enjoy your offers!'
           else coalesce(new.review_notes, 'Your verification could not be approved.') end,
      jsonb_build_object('verificationId', new.id, 'status', new.status)
    );
  end if;

  return new;
end;
$$;

drop trigger if exists sync_verification_status on public.student_verifications;
create trigger sync_verification_status
  after insert or update of status on public.student_verifications
  for each row execute function public.sync_verification_status();

-- Aggregated current-user profile -------------------------------------------
create or replace function public.get_user_profile()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  select jsonb_build_object(
    'id', p.id,
    'fullName', p.full_name,
    'avatarUrl', p.avatar_url,
    'role', p.role,
    'verificationStatus', p.verification_status,
    'createdAt', p.created_at,
    'savedCount', (select count(*) from public.saved_offers s where s.user_id = v_uid),
    'redemptionCount', (
      select count(*) from public.redemptions r
      where r.user_id = v_uid and r.deleted_at is null
    ),
    'unreadNotifications', (
      select count(*) from public.notifications n
      where n.user_id = v_uid and n.read_at is null and n.deleted_at is null
    )
  )
  into v_result
  from public.profiles p
  where p.id = v_uid and p.deleted_at is null;

  return v_result;
end;
$$;

-- Atomic, race-safe offer redemption -----------------------------------------
create or replace function public.redeem_offer(p_offer_id uuid)
returns public.redemptions
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid     uuid := auth.uid();
  v_offer   public.offers;
  v_count   integer;
  v_code    text;
  v_expires timestamptz;
  v_attempt integer := 0;
  v_row     public.redemptions;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  -- Lock the offer row to serialise concurrent redemptions.
  select * into v_offer
  from public.offers
  where id = p_offer_id and deleted_at is null
  for share;

  if not found then
    raise exception 'Offer not found' using errcode = 'P0002';
  end if;

  if v_offer.status <> 'active' then
    raise exception 'This offer is not currently active' using errcode = 'P0001';
  end if;

  if v_offer.expires_at is not null and v_offer.expires_at <= now() then
    raise exception 'This offer has expired' using errcode = 'P0001';
  end if;

  -- Enforce per-user redemption limit (NULL = unlimited).
  if v_offer.redemption_limit is not null then
    select count(*) into v_count
    from public.redemptions r
    where r.user_id = v_uid and r.offer_id = p_offer_id and r.deleted_at is null;

    if v_count >= v_offer.redemption_limit then
      raise exception 'You have already redeemed this offer' using errcode = 'P0001';
    end if;
  end if;

  -- Redemption code valid for 24h, never beyond the offer's own expiry.
  v_expires := now() + interval '24 hours';
  if v_offer.expires_at is not null and v_offer.expires_at < v_expires then
    v_expires := v_offer.expires_at;
  end if;

  -- Generate a unique, human-friendly code.
  loop
    v_attempt := v_attempt + 1;
    v_code := 'SH-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    begin
      insert into public.redemptions (user_id, offer_id, code, status, expires_at)
      values (v_uid, p_offer_id, v_code, 'active', v_expires)
      returning * into v_row;
      exit;
    exception
      when unique_violation then
        if v_attempt >= 5 then
          raise; -- propagate after exhausting code-collision retries
        end if;
    end;
  end loop;

  perform public.create_notification(
    v_uid,
    'redemption',
    'Offer redeemed 🎉',
    format('Your code for %s is ready: %s', v_offer.title, v_code),
    jsonb_build_object('redemptionId', v_row.id, 'offerId', p_offer_id, 'code', v_code)
  );

  return v_row;
end;
$$;

-- Function-level grants -------------------------------------------------------
revoke all on function public.create_notification(uuid, public.notification_type, text, text, jsonb) from public;
grant execute on function public.create_notification(uuid, public.notification_type, text, text, jsonb) to service_role;

grant execute on function public.is_admin() to authenticated, anon;
grant execute on function public.get_user_profile() to authenticated;
grant execute on function public.redeem_offer(uuid) to authenticated;


-- >>> migrations/0004_rls_policies.sql
-- ============================================================================
-- 0004_rls_policies.sql
-- Row Level Security. Every table is locked down; access is owner-scoped with
-- an admin override via public.is_admin(). Offers/categories are read-only to
-- authenticated users (active, non-deleted rows only).
-- ============================================================================

alter table public.profiles              enable row level security;
alter table public.categories            enable row level security;
alter table public.offers                enable row level security;
alter table public.student_verifications enable row level security;
alter table public.saved_offers          enable row level security;
alter table public.redemptions           enable row level security;
alter table public.notifications         enable row level security;
alter table public.push_tokens           enable row level security;

-- profiles -------------------------------------------------------------------
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self" on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- categories (public read of active rows; admin writes) ----------------------
drop policy if exists "categories_select_all" on public.categories;
create policy "categories_select_all" on public.categories
  for select to authenticated
  using (deleted_at is null or public.is_admin());

drop policy if exists "categories_admin_write" on public.categories;
create policy "categories_admin_write" on public.categories
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- offers (read active/non-deleted; admin full control) -----------------------
drop policy if exists "offers_select_active" on public.offers;
create policy "offers_select_active" on public.offers
  for select to authenticated
  using ((status <> 'draft' and deleted_at is null) or public.is_admin());

drop policy if exists "offers_admin_write" on public.offers;
create policy "offers_admin_write" on public.offers
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- student_verifications (owner CRUD-ish; admin full) -------------------------
drop policy if exists "verifications_select_own_or_admin" on public.student_verifications;
create policy "verifications_select_own_or_admin" on public.student_verifications
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "verifications_insert_own" on public.student_verifications;
create policy "verifications_insert_own" on public.student_verifications
  for insert to authenticated
  with check (user_id = auth.uid());

-- Owners may update only their own pending submissions (e.g. re-upload).
-- Admins may update any row (to set approved/rejected + review notes).
drop policy if exists "verifications_update_own_pending_or_admin" on public.student_verifications;
create policy "verifications_update_own_pending_or_admin" on public.student_verifications
  for update to authenticated
  using ((user_id = auth.uid() and status = 'pending') or public.is_admin())
  with check ((user_id = auth.uid() and status = 'pending') or public.is_admin());

-- saved_offers ---------------------------------------------------------------
drop policy if exists "saved_offers_select_own" on public.saved_offers;
create policy "saved_offers_select_own" on public.saved_offers
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "saved_offers_insert_own" on public.saved_offers;
create policy "saved_offers_insert_own" on public.saved_offers
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "saved_offers_delete_own" on public.saved_offers;
create policy "saved_offers_delete_own" on public.saved_offers
  for delete to authenticated
  using (user_id = auth.uid());

-- redemptions (read own; mutations only via redeem_offer RPC) ----------------
drop policy if exists "redemptions_select_own_or_admin" on public.redemptions;
create policy "redemptions_select_own_or_admin" on public.redemptions
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- notifications (read/update/soft-delete own; inserts via function) ----------
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- push_tokens (full owner control) -------------------------------------------
drop policy if exists "push_tokens_select_own" on public.push_tokens;
create policy "push_tokens_select_own" on public.push_tokens
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "push_tokens_insert_own" on public.push_tokens;
create policy "push_tokens_insert_own" on public.push_tokens
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "push_tokens_update_own" on public.push_tokens;
create policy "push_tokens_update_own" on public.push_tokens
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "push_tokens_delete_own" on public.push_tokens;
create policy "push_tokens_delete_own" on public.push_tokens
  for delete to authenticated
  using (user_id = auth.uid());


-- >>> migrations/0005_storage_buckets.sql
-- ============================================================================
-- 0005_storage_buckets.sql
-- Storage buckets + object policies.
--   avatars            : public read, owner-scoped writes
--   verification-docs  : fully private, owner-scoped read/write, admin read-all
-- Object path convention: "<user_id>/<filename>" so the first path segment
-- identifies the owner.
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = excluded.public;

insert into storage.buckets (id, name, public)
values ('verification-docs', 'verification-docs', false)
on conflict (id) do update set public = excluded.public;

-- avatars --------------------------------------------------------------------
drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects
  for select
  using (bucket_id = 'avatars');

drop policy if exists "avatars_owner_insert" on storage.objects;
create policy "avatars_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_owner_update" on storage.objects;
create policy "avatars_owner_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_owner_delete" on storage.objects;
create policy "avatars_owner_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- verification-docs ----------------------------------------------------------
drop policy if exists "verification_docs_owner_read" on storage.objects;
create policy "verification_docs_owner_read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'verification-docs'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

drop policy if exists "verification_docs_owner_insert" on storage.objects;
create policy "verification_docs_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "verification_docs_owner_update" on storage.objects;
create policy "verification_docs_owner_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "verification_docs_owner_delete" on storage.objects;
create policy "verification_docs_owner_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = auth.uid()::text);


-- >>> migrations/0006_realtime_search.sql
-- ============================================================================
-- 0006_realtime_search.sql
-- 1. Enable Supabase Realtime for the notifications table so
--    postgres_changes subscriptions receive live events.
-- 2. Add pg_trgm GIN index on offers for faster ilike text search.
-- Idempotent: safe to re-run.
-- ============================================================================

-- Realtime ---------------------------------------------------------------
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
create extension if not exists "pg_trgm";

create index if not exists offers_search_trgm_idx
  on public.offers
  using gin ((title || ' ' || merchant) gin_trgm_ops)
  where deleted_at is null;


-- >>> migrations/0007_universities_verification_upgrade.sql
-- ============================================================================
-- 0007_universities_verification_upgrade.sql
-- Phase 1+2: Universities table, email domain verification, verification
-- events audit log, profile extensions, provider enum extension.
-- Idempotent: safe to re-run.
-- ============================================================================

-- 1. Add 'domain_check' to verification_provider enum ---------------------
do $$
begin
  if not exists (
    select 1 from pg_enum
    where enumtypid = 'public.verification_provider'::regtype
    and enumlabel = 'domain_check'
  ) then
    alter type public.verification_provider add value 'domain_check';
  end if;
end
$$;

-- 2. Universities table ---------------------------------------------------
create table if not exists public.universities (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  email_domain  text not null unique,
  country       text not null default 'Lebanon',
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists universities_domain_idx
  on public.universities (email_domain) where active = true;

drop trigger if exists set_updated_at on public.universities;
create trigger set_updated_at before update on public.universities
  for each row execute function public.set_updated_at();

-- 3. Extend profiles with email + university_id --------------------------
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'email'
  ) then
    alter table public.profiles add column email text;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'university_id'
  ) then
    alter table public.profiles
      add column university_id uuid references public.universities (id) on delete set null;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'university_name'
  ) then
    alter table public.profiles add column university_name text;
  end if;
end
$$;

-- 4. Extend student_verifications with verified_until + OCR fields --------
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'student_verifications'
    and column_name = 'verified_until'
  ) then
    alter table public.student_verifications add column verified_until timestamptz;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'student_verifications'
    and column_name = 'extracted_university_name'
  ) then
    alter table public.student_verifications
      add column extracted_university_name text,
      add column extracted_student_id text,
      add column confidence_score numeric(4,2);
  end if;
end
$$;

-- 5. Verification events audit log ----------------------------------------
create table if not exists public.verification_events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  event_type  text not null check (event_type in (
    'email_check', 'upload', 'admin_review', 'auto_verify', 'status_change', 'expiry'
  )),
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists verification_events_user_idx
  on public.verification_events (user_id);
create index if not exists verification_events_created_idx
  on public.verification_events (created_at desc);

-- 6. RLS for new tables ---------------------------------------------------
alter table public.universities enable row level security;
alter table public.verification_events enable row level security;

drop policy if exists "universities_select_active" on public.universities;
create policy "universities_select_active" on public.universities
  for select to authenticated
  using (active = true or public.is_admin());

drop policy if exists "universities_admin_write" on public.universities;
create policy "universities_admin_write" on public.universities
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "verification_events_select_own_or_admin" on public.verification_events;
create policy "verification_events_select_own_or_admin" on public.verification_events
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "verification_events_insert_service" on public.verification_events;
create policy "verification_events_insert_service" on public.verification_events
  for insert to service_role
  with check (true);

-- 7. Auto-populate profile email from auth.users on signup ----------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name, email, university_name)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    new.email,
    nullif(new.raw_user_meta_data ->> 'university', '')
  )
  on conflict (id) do update
    set email = coalesce(public.profiles.email, excluded.email),
        full_name = coalesce(public.profiles.full_name, excluded.full_name),
        university_name = coalesce(public.profiles.university_name, excluded.university_name);
  return new;
end;
$$;

-- 8. Email domain check function ------------------------------------------
create or replace function public.check_email_domain()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid      uuid := auth.uid();
  v_email    text;
  v_domain   text;
  v_uni      public.universities;
  v_existing public.student_verifications;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  select email into v_email from auth.users where id = v_uid;
  if v_email is null then
    return jsonb_build_object('matched', false, 'reason', 'no_email');
  end if;

  v_domain := lower(split_part(v_email, '@', 2));

  select * into v_uni
  from public.universities
  where email_domain = v_domain and active = true
  limit 1;

  if not found then
    return jsonb_build_object('matched', false, 'domain', v_domain);
  end if;

  select * into v_existing
  from public.student_verifications
  where user_id = v_uid and status = 'approved' and deleted_at is null
  limit 1;

  if found then
    return jsonb_build_object('matched', true, 'university', v_uni.name, 'already_verified', true);
  end if;

  update public.profiles
  set university_id = v_uni.id, email = v_email
  where id = v_uid;

  insert into public.student_verifications (user_id, provider, status, verified_until)
  values (v_uid, 'domain_check', 'approved', now() + interval '1 year');

  insert into public.verification_events (user_id, event_type, metadata)
  values (v_uid, 'auto_verify', jsonb_build_object(
    'university', v_uni.name,
    'domain', v_domain,
    'method', 'email_domain_match'
  ));

  return jsonb_build_object('matched', true, 'university', v_uni.name, 'auto_verified', true);
end;
$$;

grant execute on function public.check_email_domain() to authenticated;

-- 9. Admin review function ------------------------------------------------
create or replace function public.admin_review_verification(
  p_verification_id uuid,
  p_status          public.verification_status,
  p_notes           text default null
)
returns public.student_verifications
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_row public.student_verifications;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  if p_status not in ('approved', 'rejected') then
    raise exception 'Status must be approved or rejected' using errcode = 'P0001';
  end if;

  update public.student_verifications
  set status = p_status,
      review_notes = p_notes,
      verified_until = case when p_status = 'approved' then now() + interval '1 year' else null end
  where id = p_verification_id and deleted_at is null
  returning * into v_row;

  if not found then
    raise exception 'Verification not found' using errcode = 'P0002';
  end if;

  insert into public.verification_events (user_id, event_type, metadata)
  values (v_row.user_id, 'admin_review', jsonb_build_object(
    'verificationId', p_verification_id,
    'newStatus', p_status,
    'reviewNotes', coalesce(p_notes, ''),
    'reviewedBy', auth.uid()
  ));

  return v_row;
end;
$$;

grant execute on function public.admin_review_verification(uuid, public.verification_status, text) to authenticated;

-- 10. Admin: list pending verifications with profile info -----------------
create or replace function public.admin_list_pending_verifications()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(row_to_json(t) order by t.created_at desc)
    from (
      select
        sv.id,
        sv.user_id,
        sv.provider,
        sv.document_url,
        sv.status,
        sv.review_notes,
        sv.created_at,
        p.full_name,
        coalesce(p.email, au.email) as email,
        p.avatar_url,
        coalesce(p.university_name, u.name, au.raw_user_meta_data ->> 'university') as university_name
      from public.student_verifications sv
      left join public.profiles p on p.id = sv.user_id
      left join auth.users au on au.id = sv.user_id
      left join public.universities u on u.id = p.university_id
      where sv.status = 'pending' and sv.deleted_at is null
    ) t
  ), '[]'::jsonb);
end;
$$;

grant execute on function public.admin_list_pending_verifications() to authenticated;

-- 12. Update get_user_profile to include university name ------------------
create or replace function public.get_user_profile()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
  v_meta_uni text;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  select raw_user_meta_data ->> 'university'
  into v_meta_uni
  from auth.users
  where id = v_uid;

  select jsonb_build_object(
    'id', p.id,
    'fullName', p.full_name,
    'avatarUrl', p.avatar_url,
    'role', p.role,
    'verificationStatus', p.verification_status,
    'university', coalesce(p.university_name, u.name, v_meta_uni),
    'createdAt', p.created_at,
    'savedCount', (select count(*) from public.saved_offers s where s.user_id = v_uid),
    'redemptionCount', (
      select count(*) from public.redemptions r
      where r.user_id = v_uid and r.deleted_at is null
    ),
    'unreadNotifications', (
      select count(*) from public.notifications n
      where n.user_id = v_uid and n.read_at is null and n.deleted_at is null
    )
  )
  into v_result
  from public.profiles p
  left join public.universities u on u.id = p.university_id
  where p.id = v_uid and p.deleted_at is null;

  return v_result;
end;
$$;

-- 13. Seed Lebanese universities ------------------------------------------
insert into public.universities (name, email_domain, country) values
  ('American University of Beirut',          'mail.aub.edu',     'Lebanon'),
  ('American University of Beirut (student)','aub.edu.lb',       'Lebanon'),
  ('Lebanese American University',           'lau.edu',          'Lebanon'),
  ('Lebanese American University (student)', 'lau.edu.lb',       'Lebanon'),
  ('Universite Saint-Joseph',                'usj.edu.lb',       'Lebanon'),
  ('Holy Spirit University of Kaslik',       'usek.edu.lb',      'Lebanon'),
  ('Balamand University',                    'balamand.edu.lb',  'Lebanon'),
  ('Notre Dame University',                  'ndu.edu.lb',       'Lebanon'),
  ('Lebanese University',                    'ul.edu.lb',        'Lebanon'),
  ('Beirut Arab University',                 'bau.edu.lb',       'Lebanon'),
  ('Haigazian University',                   'haigazian.edu.lb', 'Lebanon'),
  ('Lebanese International University',      'liu.edu.lb',       'Lebanon'),
  ('Antonine University',                    'ua.edu.lb',        'Lebanon'),
  ('Rafik Hariri University',                'rhu.edu.lb',       'Lebanon'),
  ('Arts Sciences and Technology University','aust.edu.lb',      'Lebanon'),
  ('Islamic University of Lebanon',          'iul.edu.lb',       'Lebanon'),
  ('Middle East University',                 'meu.edu.lb',       'Lebanon'),
  ('Global University',                      'gu.edu.lb',        'Lebanon'),
  ('City University',                        'city.edu.lb',      'Lebanon'),
  ('Jinan University',                       'jinan.edu.lb',     'Lebanon')
on conflict (email_domain) do update
  set name = excluded.name, country = excluded.country;


-- >>> seed.sql
-- ============================================================================
-- seed.sql
-- Reference categories and sample offers. Idempotent via fixed UUIDs.
-- Run after migrations:  supabase db reset  (local)  or paste in SQL editor.
-- ============================================================================

insert into public.categories (id, name, slug, icon, sort_order) values
  ('11111111-1111-1111-1111-111111111111', 'Technology',    'technology',    'laptop',        1),
  ('22222222-2222-2222-2222-222222222222', 'Fashion',       'fashion',       'shirt',         2),
  ('33333333-3333-3333-3333-333333333333', 'Food & Drink',  'food-drink',    'utensils',      3),
  ('44444444-4444-4444-4444-444444444444', 'Entertainment', 'entertainment', 'film',          4),
  ('55555555-5555-5555-5555-555555555555', 'Travel',        'travel',        'plane',         5),
  ('66666666-6666-6666-6666-666666666666', 'Health',        'health',        'heart-pulse',   6)
on conflict (id) do update
  set name = excluded.name, slug = excluded.slug, icon = excluded.icon, sort_order = excluded.sort_order;

insert into public.offers
  (id, category_id, title, subtitle, merchant, description, image_url, terms, status, expires_at, redemption_limit)
values
  ('a0000001-0000-4000-8000-000000000001', '11111111-1111-1111-1111-111111111111',
    '20% off any laptop', 'Student exclusive', 'TechWorld',
    'Save 20% on the latest laptops and accessories. Perfect for your studies.',
    'https://picsum.photos/seed/techworld-laptop/800/450',
    'Valid on full-price items only. Cannot be combined with other offers.',
    'active', now() + interval '60 days', 1),

  ('a0000002-0000-4000-8000-000000000002', '11111111-1111-1111-1111-111111111111',
    'Free 3 months of cloud storage', 'For new accounts', 'CloudDrive',
    'Get 100GB of cloud storage free for three months when you verify as a student.',
    'https://picsum.photos/seed/clouddrive/800/450',
    'New customers only. Auto-renews unless cancelled.',
    'active', now() + interval '90 days', 1),

  ('a0000003-0000-4000-8000-000000000003', '22222222-2222-2222-2222-222222222222',
    '15% off everything', 'No minimum spend', 'UrbanThreads',
    'Refresh your wardrobe with 15% off the entire UrbanThreads collection.',
    'https://picsum.photos/seed/urbanthreads/800/450',
    'Online only. Excludes gift cards.',
    'active', now() + interval '45 days', 1),

  ('a0000004-0000-4000-8000-000000000004', '22222222-2222-2222-2222-222222222222',
    'Buy one get one 50% off', 'Footwear', 'StrideShoes',
    'Step into the new season — buy any pair and get a second pair half price.',
    'https://picsum.photos/seed/stride/800/450',
    'Discount applies to the lower-priced item.',
    'active', now() + interval '30 days', 2),

  ('a0000005-0000-4000-8000-000000000005', '33333333-3333-3333-3333-333333333333',
    'Free coffee with any meal', 'Weekdays only', 'CampusCafe',
    'Grab a free regular coffee when you buy any main meal, Monday to Friday.',
    'https://picsum.photos/seed/campuscafe/800/450',
    'One per visit. Dine-in only.',
    'active', now() + interval '120 days', null),

  ('a0000006-0000-4000-8000-000000000006', '33333333-3333-3333-3333-333333333333',
    '£5 off your first order', 'Delivery', 'QuickBite',
    'Hungry between lectures? Get £5 off your first food delivery order.',
    'https://picsum.photos/seed/quickbite/800/450',
    'Minimum order £15. First-time customers only.',
    'active', now() + interval '20 days', 1),

  ('a0000007-0000-4000-8000-000000000007', '44444444-4444-4444-4444-444444444444',
    '50% off annual streaming', 'Movies & series', 'StreamBox',
    'Unlimited movies and series at half the standard annual price for students.',
    'https://picsum.photos/seed/streambox/800/450',
    'Valid student verification required at sign-up.',
    'active', now() + interval '75 days', 1),

  ('a0000008-0000-4000-8000-000000000008', '44444444-4444-4444-4444-444444444444',
    '2-for-1 cinema tickets', 'Any screening', 'CinePlex',
    'Bring a friend — two tickets for the price of one, any day of the week.',
    'https://picsum.photos/seed/cineplex/800/450',
    'Booking fee may apply.',
    'active', now() + interval '40 days', 4),

  ('a0000009-0000-4000-8000-000000000009', '55555555-5555-5555-5555-555555555555',
    '25% off rail travel', 'Off-peak', 'RailGo',
    'Explore more for less with 25% off off-peak rail fares nationwide.',
    'https://picsum.photos/seed/railgo/800/450',
    'Off-peak times only. Photo ID required.',
    'active', now() + interval '180 days', 1),

  ('a0000010-0000-4000-8000-000000000010', '55555555-5555-5555-5555-555555555555',
    '10% off hostel stays', 'Worldwide', 'NomadStay',
    'Travel on a budget with 10% off hostel bookings across 80+ countries.',
    'https://picsum.photos/seed/nomadstay/800/450',
    'Subject to availability.',
    'active', now() + interval '100 days', 1),

  ('a0000011-0000-4000-8000-000000000011', '66666666-6666-6666-6666-666666666666',
    'Free gym day pass', 'First visit', 'FitZone',
    'Try before you commit — a free full-day gym pass for verified students.',
    'https://picsum.photos/seed/fitzone/800/450',
    'One pass per person.',
    'active', now() + interval '50 days', 1),

  -- An already-expired offer to exercise the "expired" UI state.
  ('a0000012-0000-4000-8000-000000000012', '66666666-6666-6666-6666-666666666666',
    '30% off vitamins', 'Limited time', 'WellnessLab',
    'Stay healthy through exam season with 30% off all supplements.',
    'https://picsum.photos/seed/wellnesslab/800/450',
    'While stocks last.',
    'expired', now() - interval '3 days', 1)
on conflict (id) do update
  set title = excluded.title, subtitle = excluded.subtitle, merchant = excluded.merchant,
      description = excluded.description, image_url = excluded.image_url, terms = excluded.terms,
      status = excluded.status, expires_at = excluded.expires_at,
      redemption_limit = excluded.redemption_limit, category_id = excluded.category_id;



-- >>> migrations/0008_businesses_admin_ops.sql
-- ============================================================================
-- 0008_businesses_admin_ops.sql
-- Pre-launch MVP: businesses as first-class records, offer→business link,
-- redemption hardening (verification gate + business + used tracking),
-- analytics-ready offer_views, media storage bucket, admin dashboard stats.
-- Idempotent: safe to re-run. Preserves all existing data (business_id is
-- nullable and `merchant` remains as a denormalised fallback).
-- ============================================================================

-- 1. businesses table -----------------------------------------------------
create table if not exists public.businesses (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  description   text,
  category_id   uuid references public.categories (id) on delete set null,
  logo_url      text,
  cover_url     text,
  address       text,
  latitude      double precision,
  longitude     double precision,
  phone         text,
  instagram     text,
  website       text,
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz
);

create index if not exists businesses_category_idx
  on public.businesses (category_id) where deleted_at is null;
create index if not exists businesses_active_idx
  on public.businesses (active) where deleted_at is null;

drop trigger if exists set_updated_at on public.businesses;
create trigger set_updated_at before update on public.businesses
  for each row execute function public.set_updated_at();

-- 2. Link offers to businesses + a start date ----------------------------
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'offers' and column_name = 'business_id'
  ) then
    alter table public.offers
      add column business_id uuid references public.businesses (id) on delete set null;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'offers' and column_name = 'starts_at'
  ) then
    alter table public.offers add column starts_at timestamptz;
  end if;
end
$$;

create index if not exists offers_business_idx
  on public.offers (business_id) where deleted_at is null;

-- 3. Redemption hardening columns ----------------------------------------
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'redemptions' and column_name = 'business_id'
  ) then
    alter table public.redemptions
      add column business_id uuid references public.businesses (id) on delete set null;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'redemptions' and column_name = 'used_at'
  ) then
    alter table public.redemptions add column used_at timestamptz;
  end if;
end
$$;

-- 4. offer_views — analytics-ready view log ------------------------------
create table if not exists public.offer_views (
  id          uuid primary key default gen_random_uuid(),
  offer_id    uuid not null references public.offers (id) on delete cascade,
  user_id     uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);

create index if not exists offer_views_offer_idx on public.offer_views (offer_id);
create index if not exists offer_views_created_idx on public.offer_views (created_at desc);

-- 5. RLS ------------------------------------------------------------------
alter table public.businesses  enable row level security;
alter table public.offer_views enable row level security;

-- businesses: students read active/non-deleted; admin full control
drop policy if exists "businesses_select_active" on public.businesses;
create policy "businesses_select_active" on public.businesses
  for select to authenticated
  using ((active = true and deleted_at is null) or public.is_admin());

drop policy if exists "businesses_admin_write" on public.businesses;
create policy "businesses_admin_write" on public.businesses
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- offer_views: users log their own views; admin reads all
drop policy if exists "offer_views_insert_own" on public.offer_views;
create policy "offer_views_insert_own" on public.offer_views
  for insert to authenticated
  with check (user_id = auth.uid() or user_id is null);

drop policy if exists "offer_views_select_admin" on public.offer_views;
create policy "offer_views_select_admin" on public.offer_views
  for select to authenticated
  using (public.is_admin());

-- 6. Tighten offer visibility: hide offers of disabled/deleted businesses -
-- Students still see legacy offers with no business_id (merchant-only).
drop policy if exists "offers_select_active" on public.offers;
create policy "offers_select_active" on public.offers
  for select to authenticated
  using (
    public.is_admin()
    or (
      status <> 'draft'
      and deleted_at is null
      and (
        business_id is null
        or exists (
          select 1 from public.businesses b
          where b.id = offers.business_id and b.active = true and b.deleted_at is null
        )
      )
    )
  );

-- 7. Harden redeem_offer: enforce verification + stamp business_id -------
create or replace function public.redeem_offer(p_offer_id uuid)
returns public.redemptions
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid       uuid := auth.uid();
  v_offer     public.offers;
  v_verified  boolean;
  v_count     integer;
  v_code      text;
  v_expires   timestamptz;
  v_attempt   integer := 0;
  v_row       public.redemptions;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  -- Verification gate: only approved students may redeem (server-enforced).
  select (verification_status = 'approved') into v_verified
  from public.profiles where id = v_uid and deleted_at is null;

  if not coalesce(v_verified, false) then
    raise exception 'Verify your student status to redeem offers' using errcode = 'P0001';
  end if;

  -- Lock the offer row to serialise concurrent redemptions.
  select * into v_offer
  from public.offers
  where id = p_offer_id and deleted_at is null
  for share;

  if not found then
    raise exception 'Offer not found' using errcode = 'P0002';
  end if;

  if v_offer.status <> 'active' then
    raise exception 'This offer is not currently active' using errcode = 'P0001';
  end if;

  if v_offer.expires_at is not null and v_offer.expires_at <= now() then
    raise exception 'This offer has expired' using errcode = 'P0001';
  end if;

  if v_offer.starts_at is not null and v_offer.starts_at > now() then
    raise exception 'This offer has not started yet' using errcode = 'P0001';
  end if;

  -- Enforce per-user redemption limit (NULL = unlimited).
  if v_offer.redemption_limit is not null then
    select count(*) into v_count
    from public.redemptions r
    where r.user_id = v_uid and r.offer_id = p_offer_id and r.deleted_at is null;

    if v_count >= v_offer.redemption_limit then
      raise exception 'You have already redeemed this offer' using errcode = 'P0001';
    end if;
  end if;

  -- Code valid for 1 hour, never beyond the offer's own expiry.
  v_expires := now() + interval '1 hour';
  if v_offer.expires_at is not null and v_offer.expires_at < v_expires then
    v_expires := v_offer.expires_at;
  end if;

  loop
    v_attempt := v_attempt + 1;
    v_code := 'SD-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    begin
      insert into public.redemptions
        (user_id, offer_id, business_id, code, status, expires_at)
      values
        (v_uid, p_offer_id, v_offer.business_id, v_code, 'active', v_expires)
      returning * into v_row;
      exit;
    exception
      when unique_violation then
        if v_attempt >= 5 then
          raise;
        end if;
    end;
  end loop;

  perform public.create_notification(
    v_uid,
    'redemption',
    'Offer redeemed 🎉',
    format('Your code for %s is ready: %s', v_offer.title, v_code),
    jsonb_build_object('redemptionId', v_row.id, 'offerId', p_offer_id, 'code', v_code)
  );

  return v_row;
end;
$$;

grant execute on function public.redeem_offer(uuid) to authenticated;

-- 8. Admin: mark a redemption as used (cashier confirmed) -----------------
create or replace function public.admin_mark_redemption_used(p_redemption_id uuid)
returns public.redemptions
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_row public.redemptions;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  update public.redemptions
  set status = 'used', used_at = now()
  where id = p_redemption_id and deleted_at is null and status = 'active'
  returning * into v_row;

  if not found then
    raise exception 'Redemption not found or already used/expired' using errcode = 'P0002';
  end if;

  return v_row;
end;
$$;

grant execute on function public.admin_mark_redemption_used(uuid) to authenticated;

-- 9. Admin: redemption history with student/offer/business joins ----------
create or replace function public.admin_list_redemptions(p_limit integer default 200)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(row_to_json(t) order by t.redeemed_at desc)
    from (
      select
        r.id,
        r.code,
        r.status,
        r.redeemed_at,
        r.expires_at,
        r.used_at,
        p.full_name  as student_name,
        p.email      as student_email,
        p.university_name as student_university,
        o.title      as offer_title,
        coalesce(b.name, o.merchant) as business_name
      from public.redemptions r
      left join public.profiles p on p.id = r.user_id
      left join public.offers o on o.id = r.offer_id
      left join public.businesses b on b.id = r.business_id
      where r.deleted_at is null
      order by r.redeemed_at desc
      limit greatest(p_limit, 1)
    ) t
  ), '[]'::jsonb);
end;
$$;

grant execute on function public.admin_list_redemptions(integer) to authenticated;

-- 10. Admin: dashboard stats (optional overview) --------------------------
create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'studentsTotal',    (select count(*) from public.profiles where role = 'student' and deleted_at is null),
    'studentsVerified', (select count(*) from public.profiles where role = 'student' and verification_status = 'approved' and deleted_at is null),
    'studentsPending',  (select count(*) from public.profiles where role = 'student' and verification_status = 'pending' and deleted_at is null),
    'businessesTotal',  (select count(*) from public.businesses where deleted_at is null),
    'businessesActive', (select count(*) from public.businesses where active = true and deleted_at is null),
    'offersActive',     (select count(*) from public.offers where status = 'active' and deleted_at is null and (expires_at is null or expires_at > now())),
    'offersExpired',    (select count(*) from public.offers where deleted_at is null and expires_at is not null and expires_at <= now()),
    'redemptionsToday', (select count(*) from public.redemptions where deleted_at is null and redeemed_at >= date_trunc('day', now())),
    'redemptionsWeek',  (select count(*) from public.redemptions where deleted_at is null and redeemed_at >= date_trunc('week', now())),
    'redemptionsTotal', (select count(*) from public.redemptions where deleted_at is null)
  );
end;
$$;

grant execute on function public.admin_dashboard_stats() to authenticated;

-- 11. Record an offer view (analytics; best-effort, never blocks the app) -
create or replace function public.record_offer_view(p_offer_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.offer_views (offer_id, user_id)
  values (p_offer_id, auth.uid());
end;
$$;

grant execute on function public.record_offer_view(uuid) to authenticated;

-- 12. Media bucket for business logos/covers + offer images --------------
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = excluded.public;

-- Public read; only admins may write. Paths are admin-managed.
drop policy if exists "media_public_read" on storage.objects;
create policy "media_public_read" on storage.objects
  for select
  using (bucket_id = 'media');

drop policy if exists "media_admin_insert" on storage.objects;
create policy "media_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media_admin_update" on storage.objects;
create policy "media_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media_admin_delete" on storage.objects;
create policy "media_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());


-- >>> migrations/0009_preferences_legal_ratings.sql
-- ============================================================================
-- 0009_preferences_legal_ratings.sql
--
-- Adds three capabilities, all idempotent so this can be re-run safely:
--   1. Onboarding taste preferences  -> user_category_preferences
--   2. Legal acceptance tracking     -> profiles.terms_accepted_at
--   3. Business star ratings         -> business_ratings + cached aggregates
--
-- Reuses the existing categories/businesses/redemptions tables rather than
-- introducing parallel ones.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Profile flags: onboarding + legal acceptance
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles'
      and column_name = 'onboarding_completed_at'
  ) then
    alter table public.profiles add column onboarding_completed_at timestamptz;
  end if;

  -- Recording WHEN a user accepted, and which version, is what makes the
  -- terms enforceable later. A boolean would not survive a dispute.
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles'
      and column_name = 'terms_accepted_at'
  ) then
    alter table public.profiles add column terms_accepted_at timestamptz;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles'
      and column_name = 'terms_version'
  ) then
    alter table public.profiles add column terms_version text;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 2. Category preferences captured during onboarding
-- ---------------------------------------------------------------------------
create table if not exists public.user_category_preferences (
  user_id     uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, category_id)
);

create index if not exists user_category_preferences_user_idx
  on public.user_category_preferences (user_id);

alter table public.user_category_preferences enable row level security;

drop policy if exists "prefs_select_own" on public.user_category_preferences;
create policy "prefs_select_own" on public.user_category_preferences
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "prefs_insert_own" on public.user_category_preferences;
create policy "prefs_insert_own" on public.user_category_preferences
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "prefs_delete_own" on public.user_category_preferences;
create policy "prefs_delete_own" on public.user_category_preferences
  for delete to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 3. Business ratings
-- ---------------------------------------------------------------------------
create table if not exists public.business_ratings (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  business_id uuid not null references public.businesses (id) on delete cascade,
  -- The redemption that earned the right to rate. Kept for auditability; the
  -- uniqueness rule below is per business, not per redemption, so a user
  -- cannot inflate a score by redeeming repeatedly.
  redemption_id uuid references public.redemptions (id) on delete set null,
  stars       smallint not null check (stars between 1 and 5),
  comment     text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, business_id)
);

create index if not exists business_ratings_business_idx
  on public.business_ratings (business_id);

-- Cached aggregates on businesses so listing screens never need a join or a
-- per-row count. Maintained by trigger below, never written by the client.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'businesses' and column_name = 'rating_avg'
  ) then
    alter table public.businesses add column rating_avg numeric(3,2);
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'businesses' and column_name = 'rating_count'
  ) then
    alter table public.businesses add column rating_count integer not null default 0;
  end if;
end
$$;

create or replace function public.refresh_business_rating()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_business uuid := coalesce(new.business_id, old.business_id);
begin
  update public.businesses b
  set rating_avg = sub.avg_stars,
      rating_count = sub.total,
      updated_at = now()
  from (
    select round(avg(stars)::numeric, 2) as avg_stars,
           count(*)::integer            as total
    from public.business_ratings
    where business_id = v_business
  ) as sub
  where b.id = v_business;

  return null;
end;
$$;

drop trigger if exists business_ratings_refresh on public.business_ratings;
create trigger business_ratings_refresh
  after insert or update or delete on public.business_ratings
  for each row execute function public.refresh_business_rating();

alter table public.business_ratings enable row level security;

-- Ratings are public to signed-in users: that is the whole point of showing a
-- score. Writes stay owner-scoped and go through rate_business().
drop policy if exists "ratings_select_all" on public.business_ratings;
create policy "ratings_select_all" on public.business_ratings
  for select to authenticated
  using (true);

drop policy if exists "ratings_modify_own" on public.business_ratings;
create policy "ratings_modify_own" on public.business_ratings
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "ratings_delete_own" on public.business_ratings;
create policy "ratings_delete_own" on public.business_ratings
  for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. rate_business() — the only sanctioned write path
--
-- Enforces that the rater actually redeemed something from this business.
-- Without this check anyone could script ratings for a competitor.
-- ---------------------------------------------------------------------------
create or replace function public.rate_business(
  p_business_id uuid,
  p_stars smallint,
  p_comment text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_redemption uuid;
  v_row public.business_ratings;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  if p_stars is null or p_stars < 1 or p_stars > 5 then
    raise exception 'Rating must be between 1 and 5' using errcode = '22023';
  end if;

  -- Most recent redemption by this user against an offer from this business.
  select r.id
  into v_redemption
  from public.redemptions r
  join public.offers o on o.id = r.offer_id
  where r.user_id = v_uid
    and r.deleted_at is null
    and coalesce(r.business_id, o.business_id) = p_business_id
  order by r.created_at desc
  limit 1;

  if v_redemption is null then
    raise exception 'You can only rate a business you have redeemed an offer from'
      using errcode = '42501';
  end if;

  insert into public.business_ratings (user_id, business_id, redemption_id, stars, comment)
  values (v_uid, p_business_id, v_redemption, p_stars, nullif(btrim(coalesce(p_comment, '')), ''))
  on conflict (user_id, business_id) do update
    set stars = excluded.stars,
        comment = excluded.comment,
        redemption_id = excluded.redemption_id,
        updated_at = now()
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'businessId', v_row.business_id,
    'stars', v_row.stars,
    'comment', v_row.comment,
    'createdAt', v_row.created_at
  );
end;
$$;

grant execute on function public.rate_business(uuid, smallint, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. save_onboarding_preferences() — replace the user's chosen categories
-- ---------------------------------------------------------------------------
create or replace function public.save_onboarding_preferences(p_category_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  delete from public.user_category_preferences where user_id = v_uid;

  if p_category_ids is not null and array_length(p_category_ids, 1) > 0 then
    insert into public.user_category_preferences (user_id, category_id)
    select v_uid, c.id
    from public.categories c
    where c.id = any (p_category_ids) and c.deleted_at is null
    on conflict do nothing;
  end if;

  update public.profiles
  set onboarding_completed_at = now(), updated_at = now()
  where id = v_uid;
end;
$$;

grant execute on function public.save_onboarding_preferences(uuid[]) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. accept_terms() — records consent with the version accepted
-- ---------------------------------------------------------------------------
create or replace function public.accept_terms(p_version text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  update public.profiles
  set terms_accepted_at = now(), terms_version = p_version, updated_at = now()
  where id = v_uid;
end;
$$;

grant execute on function public.accept_terms(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Extend get_user_profile() with the new flags + preferred categories
--    (redefinition of the 0007 version, keeping every existing field)
-- ---------------------------------------------------------------------------
create or replace function public.get_user_profile()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
  v_meta_uni text;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  select raw_user_meta_data ->> 'university'
  into v_meta_uni
  from auth.users
  where id = v_uid;

  select jsonb_build_object(
    'id', p.id,
    'fullName', p.full_name,
    'avatarUrl', p.avatar_url,
    'role', p.role,
    'verificationStatus', p.verification_status,
    'university', coalesce(p.university_name, u.name, v_meta_uni),
    'createdAt', p.created_at,
    'savedCount', (select count(*) from public.saved_offers s where s.user_id = v_uid),
    'redemptionCount', (
      select count(*) from public.redemptions r
      where r.user_id = v_uid and r.deleted_at is null
    ),
    'unreadNotifications', (
      select count(*) from public.notifications n
      where n.user_id = v_uid and n.read_at is null and n.deleted_at is null
    ),
    'onboardingCompletedAt', p.onboarding_completed_at,
    'termsAcceptedAt', p.terms_accepted_at,
    'termsVersion', p.terms_version,
    'preferredCategoryIds', coalesce((
      select jsonb_agg(pref.category_id)
      from public.user_category_preferences pref
      where pref.user_id = v_uid
    ), '[]'::jsonb)
  )
  into v_result
  from public.profiles p
  left join public.universities u on u.id = p.university_id
  where p.id = v_uid and p.deleted_at is null;

  return v_result;
end;
$$;

grant execute on function public.get_user_profile() to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Backfill aggregates for any ratings that already exist
-- ---------------------------------------------------------------------------
update public.businesses b
set rating_avg = sub.avg_stars, rating_count = sub.total
from (
  select business_id,
         round(avg(stars)::numeric, 2) as avg_stars,
         count(*)::integer as total
  from public.business_ratings
  group by business_id
) as sub
where b.id = sub.business_id;
