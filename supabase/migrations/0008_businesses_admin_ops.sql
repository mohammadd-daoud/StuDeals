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
