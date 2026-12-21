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
