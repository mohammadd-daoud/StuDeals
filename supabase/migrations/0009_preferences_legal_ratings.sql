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
