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

-- updated_at trigger for universities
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

-- universities: public read for active rows, admin full control
drop policy if exists "universities_select_active" on public.universities;
create policy "universities_select_active" on public.universities
  for select to authenticated
  using (active = true or public.is_admin());

drop policy if exists "universities_admin_write" on public.universities;
create policy "universities_admin_write" on public.universities
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- verification_events: user reads own, admin reads all, system inserts
drop policy if exists "verification_events_select_own_or_admin" on public.verification_events;
create policy "verification_events_select_own_or_admin" on public.verification_events
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Only service_role / triggers insert events (no direct client inserts)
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
-- Called from the app after signup/email update. Checks if the user's email
-- domain matches a known university. If so, creates an auto-verification
-- record and links the university. Returns the matched university name or null.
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

  -- Get user email from auth.users
  select email into v_email from auth.users where id = v_uid;
  if v_email is null then
    return jsonb_build_object('matched', false, 'reason', 'no_email');
  end if;

  -- Extract domain
  v_domain := lower(split_part(v_email, '@', 2));

  -- Check against universities
  select * into v_uni
  from public.universities
  where email_domain = v_domain and active = true
  limit 1;

  if not found then
    return jsonb_build_object('matched', false, 'domain', v_domain);
  end if;

  -- Check if already verified
  select * into v_existing
  from public.student_verifications
  where user_id = v_uid and status = 'approved' and deleted_at is null
  limit 1;

  if found then
    return jsonb_build_object('matched', true, 'university', v_uni.name, 'already_verified', true);
  end if;

  -- Link university to profile
  update public.profiles
  set university_id = v_uni.id, email = v_email
  where id = v_uid;

  -- Create auto-verification record
  insert into public.student_verifications (user_id, provider, status, verified_until)
  values (v_uid, 'domain_check', 'approved', now() + interval '1 year');

  -- Log the event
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
-- Admins call this to approve/reject a verification. It updates the status,
-- sets review notes, logs the event, and the existing trigger handles
-- syncing profiles + sending notifications.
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

  -- Log the admin review event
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

  -- Fallback: read university from auth metadata if not linked via FK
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
