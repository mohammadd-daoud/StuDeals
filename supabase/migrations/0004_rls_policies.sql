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
