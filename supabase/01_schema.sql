-- =============================================================================
-- DevTrack · Phase 4 · Increment 1
-- 01_schema.sql — tables, relationships, constraints, indexes, updated_at triggers
--
-- RUN ORDER:  01_schema.sql  ->  02_rls_policies.sql  ->  03_signup_trigger.sql
--             (04_verify.sql is optional and read-only)
--
-- Paste this whole file into: Supabase Dashboard -> SQL Editor -> New query -> Run.
-- The script is safe to re-run (IF NOT EXISTS / CREATE OR REPLACE / DROP IF EXISTS).
--
-- Design notes
--   * Identity is the Supabase Auth user UUID (auth.users.id), stored as user_id.
--   * Entity ids stay TEXT, exactly as the app generates them
--     (e.g. 'python', 'topic-1718000000000-ab12c', 'goal-1'). They are NOT converted to UUIDs.
--   * Composite primary keys (user_id, id) let every user own their own 'python' category.
--   * snake_case columns map to the app's camelCase fields:
--       short_label -> shortLabel     category_id -> categoryId
--       completed_at -> completedAt   created_at  -> createdAt
--       due_date -> dueDate           due_time    -> dueTime
--   * completed_at / created_at are kept because streaks, analytics and
--     "today's tasks" are all derived from them.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- Shared trigger function: keeps updated_at current on every UPDATE
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- profiles  (one row per user)
--   app: profile.name, profile.role, preferences.theme
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  name        text not null default 'Developer',
  role        text not null default 'Developer',
  theme       text not null default 'light',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint profiles_name_valid  check (char_length(btrim(name)) between 1 and 80),
  constraint profiles_role_valid  check (char_length(btrim(role)) between 1 and 120),
  constraint profiles_theme_valid check (theme in ('light', 'dark'))
);

-- -----------------------------------------------------------------------------
-- categories
--   app: { id, name, color, shortLabel }.  sort_order preserves the array order
--   the UI relies on (new categories are appended).
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  user_id      uuid not null references auth.users (id) on delete cascade,
  id           text not null,
  name         text not null,
  color        text not null,
  short_label  text not null default '',
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  primary key (user_id, id),

  constraint categories_id_valid    check (char_length(btrim(id)) between 1 and 200),
  constraint categories_name_valid  check (char_length(btrim(name)) between 1 and 200),
  constraint categories_color_valid check (color ~ '^#([0-9A-Fa-f]{3,4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$'),
  constraint categories_short_label_valid check (char_length(short_label) <= 12)
);

-- The app rejects duplicate category names case-insensitively; enforce it in the database too.
create unique index if not exists categories_user_name_unique
  on public.categories (user_id, lower(name));

-- -----------------------------------------------------------------------------
-- topics
--   app: { id, categoryId, title, completed, hours, completedAt, createdAt }
--   categoryId is the user's own category id, enforced by a composite foreign key.
--   ON DELETE CASCADE: removing a category removes its topics (the app has no
--   delete-category feature today; any future one must confirm with the user).
-- -----------------------------------------------------------------------------
create table if not exists public.topics (
  user_id       uuid not null references auth.users (id) on delete cascade,
  id            text not null,
  category_id   text not null,
  title         text not null,
  completed     boolean not null default false,
  hours         numeric(7, 2) not null default 1,
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  primary key (user_id, id),

  constraint topics_category_fkey
    foreign key (user_id, category_id)
    references public.categories (user_id, id)
    on delete cascade,

  constraint topics_id_valid    check (char_length(btrim(id)) between 1 and 200),
  constraint topics_title_valid check (char_length(btrim(title)) between 1 and 500),
  constraint topics_hours_valid check (hours >= 0.5),
  -- An unfinished topic never has a completion time. (A finished topic MAY lack one,
  -- because very old saved data pre-dates completedAt.)
  constraint topics_completed_at_valid check (completed or completed_at is null)
);

create index if not exists topics_user_category_idx
  on public.topics (user_id, category_id);

create index if not exists topics_user_completed_at_idx
  on public.topics (user_id, completed_at)
  where completed_at is not null;

-- -----------------------------------------------------------------------------
-- tasks
--   app: { id, title, category, priority, completed, completedAt, createdAt }
--   category is FREE TEXT in the app (default 'General'), so it is NOT a foreign key.
-- -----------------------------------------------------------------------------
create table if not exists public.tasks (
  user_id       uuid not null references auth.users (id) on delete cascade,
  id            text not null,
  title         text not null,
  category      text not null default 'General',
  priority      text not null default 'medium',
  completed     boolean not null default false,
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  primary key (user_id, id),

  constraint tasks_id_valid       check (char_length(btrim(id)) between 1 and 200),
  constraint tasks_title_valid    check (char_length(btrim(title)) between 1 and 500),
  constraint tasks_category_valid check (char_length(btrim(category)) between 1 and 200),
  constraint tasks_priority_valid check (priority in ('high', 'medium', 'low')),
  constraint tasks_completed_at_valid check (completed or completed_at is null)
);

create index if not exists tasks_user_created_at_idx
  on public.tasks (user_id, created_at desc);

create index if not exists tasks_user_completed_at_idx
  on public.tasks (user_id, completed_at)
  where completed_at is not null;

-- -----------------------------------------------------------------------------
-- goals
--   app: { id, title, timeframe, target, current, unit, dueDate, dueTime, createdAt }
--   due_date is a timestamptz (the app stores a full ISO string); due_time is the
--   display string the app keeps (e.g. '08:00 pm'). "Completed" is derived in the
--   app (current >= target), so it is intentionally not a column.
--   ("current" is quoted because CURRENT is an SQL keyword; the quotes are always valid.)
--   The app clamps current to 0..target before saving; no cross-column CHECK is added
--   so that a two-step edit (target, then current) can never be rejected mid-way.
-- -----------------------------------------------------------------------------
create table if not exists public.goals (
  user_id     uuid not null references auth.users (id) on delete cascade,
  id          text not null,
  title       text not null,
  timeframe   text not null default 'Weekly',
  target      integer not null default 1,
  "current"   integer not null default 0,
  unit        text not null default 'items',
  due_date    timestamptz,
  due_time    text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  primary key (user_id, id),

  constraint goals_id_valid        check (char_length(btrim(id)) between 1 and 200),
  constraint goals_title_valid     check (char_length(btrim(title)) between 1 and 500),
  constraint goals_timeframe_valid check (timeframe in ('Weekly', 'Monthly')),
  constraint goals_target_valid    check (target >= 1),
  constraint goals_current_valid   check ("current" >= 0),
  constraint goals_unit_valid      check (char_length(btrim(unit)) between 1 and 100),
  constraint goals_due_time_valid  check (char_length(due_time) <= 32)
);

create index if not exists goals_user_due_date_idx
  on public.goals (user_id, due_date);

-- -----------------------------------------------------------------------------
-- updated_at triggers (one per table)
-- -----------------------------------------------------------------------------
drop trigger if exists set_updated_at on public.profiles;
create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.categories;
create trigger set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.topics;
create trigger set_updated_at before update on public.topics
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.tasks;
create trigger set_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.goals;
create trigger set_updated_at before update on public.goals
  for each row execute function public.set_updated_at();

commit;
