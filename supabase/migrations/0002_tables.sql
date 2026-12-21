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
