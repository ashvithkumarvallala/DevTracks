-- =============================================================================
-- DevTrack · Phase 5
-- 07_phase5_features.sql — scheduling columns, notifications, user preferences
--
-- RUN ORDER:  01_schema.sql -> 02_rls_policies.sql -> 03_signup_trigger.sql
--             -> 05_data_migration.sql -> 07_phase5_features.sql
--             (08_verify_phase5.sql is optional and read-only)
--
-- Paste this whole file into: Supabase Dashboard -> SQL Editor -> New query -> Run.
-- Safe to re-run (IF NOT EXISTS / DROP IF EXISTS). Existing rows are preserved.
--
-- Design notes
--   * Calendar reuses existing public.tasks and public.goals rows directly.
--     No duplicate calendar_events table is created.
--   * New scheduling columns are nullable (or default '') so existing records and
--     import_devtrack_data() keep working unchanged.
--   * notifications enforces UNIQUE (user_id, dedupe_key) to prevent duplicate
--     in-app reminders across page refreshes, tabs, and devices.
--   * user_preferences stores dashboard layout/stat personalization and
--     notification preferences per authenticated user.
--   * Every new table has RLS enabled, strict auth.uid() policies, revoked anon
--     privileges, and no service-role keys anywhere in the frontend.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. Scheduling fields on existing public.tasks
-- -----------------------------------------------------------------------------
alter table public.tasks
  add column if not exists due_date timestamptz,
  add column if not exists due_time text not null default '',
  add column if not exists scheduled_date timestamptz;

alter table public.tasks drop constraint if exists tasks_due_time_valid;
alter table public.tasks
  add constraint tasks_due_time_valid check (char_length(due_time) <= 32);

create index if not exists tasks_user_due_date_idx
  on public.tasks (user_id, due_date)
  where due_date is not null;

create index if not exists tasks_user_scheduled_date_idx
  on public.tasks (user_id, scheduled_date)
  where scheduled_date is not null;

-- -----------------------------------------------------------------------------
-- 2. Scheduling field on existing public.goals (due_date & due_time already exist)
-- -----------------------------------------------------------------------------
alter table public.goals
  add column if not exists scheduled_date timestamptz;

create index if not exists goals_user_scheduled_date_idx
  on public.goals (user_id, scheduled_date)
  where scheduled_date is not null;

-- -----------------------------------------------------------------------------
-- 3. In-app notifications table
--    One row per (user_id, dedupe_key) prevents duplicates on refresh/re-login.
-- -----------------------------------------------------------------------------
create table if not exists public.notifications (
  user_id      uuid not null references auth.users (id) on delete cascade,
  id           text not null,
  dedupe_key   text not null,
  type         text not null,
  title        text not null,
  message      text not null default '',
  entity_type  text,
  entity_id    text,
  link         text not null default '/',
  is_read      boolean not null default false,
  read_at      timestamptz,
  due_date     timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  primary key (user_id, id),

  constraint notifications_user_dedupe_unique unique (user_id, dedupe_key),
  constraint notifications_id_valid         check (char_length(btrim(id)) between 1 and 200),
  constraint notifications_dedupe_valid     check (char_length(btrim(dedupe_key)) between 1 and 300),
  constraint notifications_type_valid       check (type in ('task_upcoming', 'task_overdue', 'goal_upcoming', 'goal_overdue')),
  constraint notifications_title_valid      check (char_length(btrim(title)) between 1 and 200),
  constraint notifications_message_valid    check (char_length(message) <= 600),
  constraint notifications_entity_type_chk  check (entity_type is null or entity_type in ('task', 'goal')),
  constraint notifications_link_valid       check (char_length(link) <= 200),
  constraint notifications_read_at_valid    check (is_read or read_at is null)
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, is_read)
  where not is_read;

drop trigger if exists set_updated_at on public.notifications;
create trigger set_updated_at before update on public.notifications
  for each row execute function public.set_updated_at();

alter table public.notifications enable row level security;

revoke all on table public.notifications from anon, authenticated;
grant select, insert, update, delete on table public.notifications to authenticated;

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "notifications_insert_own" on public.notifications;
create policy "notifications_insert_own" on public.notifications
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "notifications_delete_own" on public.notifications;
create policy "notifications_delete_own" on public.notifications
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- -----------------------------------------------------------------------------
-- 4. User preferences table (dashboard personalization + notification settings)
--    One row per authenticated user. No DELETE policy (cascade handles cleanup).
-- -----------------------------------------------------------------------------
create table if not exists public.user_preferences (
  user_id            uuid primary key references auth.users (id) on delete cascade,
  dashboard_config   jsonb not null default '{}'::jsonb,
  notification_prefs jsonb not null default '{}'::jsonb,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),

  constraint user_preferences_dashboard_obj check (jsonb_typeof(dashboard_config) = 'object'),
  constraint user_preferences_notif_obj     check (jsonb_typeof(notification_prefs) = 'object')
);

drop trigger if exists set_updated_at on public.user_preferences;
create trigger set_updated_at before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;

revoke all on table public.user_preferences from anon, authenticated;
grant select, insert, update on table public.user_preferences to authenticated;

drop policy if exists "user_preferences_select_own" on public.user_preferences;
create policy "user_preferences_select_own" on public.user_preferences
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_insert_own" on public.user_preferences;
create policy "user_preferences_insert_own" on public.user_preferences
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_update_own" on public.user_preferences;
create policy "user_preferences_update_own" on public.user_preferences
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

notify pgrst, 'reload schema';

commit;
