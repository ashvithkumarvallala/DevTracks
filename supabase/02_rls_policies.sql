-- =============================================================================
-- DevTrack · Phase 4 · Increment 1
-- 02_rls_policies.sql — Row Level Security + table privileges
--
-- RUN ORDER:  01_schema.sql  ->  02_rls_policies.sql  ->  03_signup_trigger.sql
-- Run this AFTER 01_schema.sql. Safe to re-run.
--
-- What this guarantees
--   * Every table has RLS enabled.
--   * A signed-in user can read/write ONLY rows where user_id = their own auth uid.
--   * The anonymous (not signed in) role has NO access to any DevTrack table.
--   * WITH CHECK clauses stop a user from inserting or moving a row into someone
--     else's user_id.
--   * Nothing here uses the service-role key. Never put that key in frontend code.
--
-- Notes
--   * "(select auth.uid())" (instead of bare auth.uid()) lets Postgres evaluate the
--     uid once per query rather than once per row — Supabase's recommended pattern.
--   * Profiles have no DELETE policy on purpose: a profile is removed only when the
--     auth user is deleted (ON DELETE CASCADE).
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. Enable RLS
-- -----------------------------------------------------------------------------
alter table public.profiles   enable row level security;
alter table public.categories enable row level security;
alter table public.topics     enable row level security;
alter table public.tasks      enable row level security;
alter table public.goals      enable row level security;

-- -----------------------------------------------------------------------------
-- 2. Table privileges (defence in depth on top of RLS)
--    Start from nothing for anon/authenticated, then grant only what the app needs.
-- -----------------------------------------------------------------------------
revoke all on table public.profiles, public.categories, public.topics, public.tasks, public.goals
  from anon, authenticated;

grant select, insert, update
  on table public.profiles to authenticated;

grant select, insert, update, delete
  on table public.categories, public.topics, public.tasks, public.goals to authenticated;

-- -----------------------------------------------------------------------------
-- 3. Policies — profiles (select / insert / update own row)
-- -----------------------------------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- -----------------------------------------------------------------------------
-- 4. Policies — categories
-- -----------------------------------------------------------------------------
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own" on public.categories
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own" on public.categories
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own" on public.categories
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own" on public.categories
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- -----------------------------------------------------------------------------
-- 5. Policies — topics
-- -----------------------------------------------------------------------------
drop policy if exists "topics_select_own" on public.topics;
create policy "topics_select_own" on public.topics
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "topics_insert_own" on public.topics;
create policy "topics_insert_own" on public.topics
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "topics_update_own" on public.topics;
create policy "topics_update_own" on public.topics
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "topics_delete_own" on public.topics;
create policy "topics_delete_own" on public.topics
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- -----------------------------------------------------------------------------
-- 6. Policies — tasks
-- -----------------------------------------------------------------------------
drop policy if exists "tasks_select_own" on public.tasks;
create policy "tasks_select_own" on public.tasks
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "tasks_insert_own" on public.tasks;
create policy "tasks_insert_own" on public.tasks
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "tasks_update_own" on public.tasks;
create policy "tasks_update_own" on public.tasks
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "tasks_delete_own" on public.tasks;
create policy "tasks_delete_own" on public.tasks
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- -----------------------------------------------------------------------------
-- 7. Policies — goals
-- -----------------------------------------------------------------------------
drop policy if exists "goals_select_own" on public.goals;
create policy "goals_select_own" on public.goals
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "goals_insert_own" on public.goals;
create policy "goals_insert_own" on public.goals
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "goals_update_own" on public.goals;
create policy "goals_update_own" on public.goals
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "goals_delete_own" on public.goals;
create policy "goals_delete_own" on public.goals
  for delete to authenticated
  using ((select auth.uid()) = user_id);

commit;
