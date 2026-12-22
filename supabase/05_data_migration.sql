-- =============================================================================
-- DevTrack · Phase 4 · Increment 2
-- 05_data_migration.sql — one-time, atomic import of browser (LocalStorage) data
--
-- Run AFTER 01, 02 and 03. Safe to re-run. It does not modify existing rows.
-- =============================================================================

begin;

-- Old saved records may have no creation time. Store that honestly as NULL instead of
-- inventing one. Normal inserts still receive now() from the column default.
alter table public.topics alter column created_at drop not null;
alter table public.tasks  alter column created_at drop not null;
alter table public.goals  alter column created_at drop not null;

-- Original position of an imported record (keeps the person's ordering).
alter table public.topics add column if not exists import_order integer;
alter table public.tasks  add column if not exists import_order integer;
alter table public.goals  add column if not exists import_order integer;

-- One row per user who has imported. Its primary key blocks a second import.
create table if not exists public.data_migrations (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  counts       jsonb not null default '{}'::jsonb,
  imported_at  timestamptz not null default now()
);

alter table public.data_migrations enable row level security;
revoke all on table public.data_migrations from anon, authenticated;
grant select, insert on table public.data_migrations to authenticated;

drop policy if exists "data_migrations_select_own" on public.data_migrations;
create policy "data_migrations_select_own" on public.data_migrations
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "data_migrations_insert_own" on public.data_migrations;
create policy "data_migrations_insert_own" on public.data_migrations
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- SECURITY INVOKER: runs as the signed-in user, so every RLS policy still applies.
-- A function body is one transaction: any error rolls back the whole import.
create or replace function public.import_devtrack_data(p_data jsonb, p_expected_user_id uuid default null)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_item jsonb;
  v_key text;
  v_id text;
  v_target_id text;
  v_map jsonb := '{}'::jsonb;
  v_next integer;
  v_categories integer := 0;
  v_topics integer;
  v_tasks integer;
  v_goals integer;
  v_counts jsonb;
begin
  if v_uid is null then
    raise exception 'You must be signed in to import data.' using errcode = '28000';
  end if;
  -- Guard only, never used as identity: refuse if the account changed after consent.
  if p_expected_user_id is not null and p_expected_user_id <> v_uid then
    raise exception 'The signed-in account changed. Nothing was imported.' using errcode = '28000';
  end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'Import data is not valid.' using errcode = '22023';
  end if;
  foreach v_key in array array['categories', 'topics', 'tasks', 'goals'] loop
    if jsonb_typeof(coalesce(p_data -> v_key, '[]'::jsonb)) <> 'array'
       or jsonb_array_length(coalesce(p_data -> v_key, '[]'::jsonb)) > 10000 then
      raise exception 'Import data is not valid: %.', v_key using errcode = '22023';
    end if;
  end loop;

  -- Serialise imports for this user (double clicks, two tabs, retries).
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text, 0));

  if exists (select 1 from public.data_migrations m where m.user_id = v_uid) then
    return jsonb_build_object('ok', false, 'status', 'already_imported',
      'message', 'Data has already been imported into this account.');
  end if;

  if exists (select 1 from public.topics t where t.user_id = v_uid)
     or exists (select 1 from public.tasks k where k.user_id = v_uid)
     or exists (select 1 from public.goals g where g.user_id = v_uid)
     or exists (select 1 from public.categories c where c.user_id = v_uid
                and c.id not in ('python', 'web-dev', 'java', 'dsa', 'ml')) then
    return jsonb_build_object('ok', false, 'status', 'account_not_empty',
      'message', 'This account already has data, so nothing was imported.');
  end if;

  -- Categories: reuse an existing one with the same ID or name (never overwrite it).
  select coalesce(max(c.sort_order), -1) + 1 into v_next
  from public.categories c where c.user_id = v_uid;

  for v_item in select value from jsonb_array_elements(coalesce(p_data -> 'categories', '[]'::jsonb)) loop
    v_id := v_item ->> 'id';
    select c.id into v_target_id from public.categories c
    where c.user_id = v_uid and (c.id = v_id or lower(c.name) = lower(v_item ->> 'name'))
    order by (c.id = v_id) desc limit 1;

    if v_target_id is null then
      insert into public.categories (user_id, id, name, color, short_label, sort_order)
      values (v_uid, v_id, v_item ->> 'name', v_item ->> 'color',
              coalesce(v_item ->> 'shortLabel', ''), v_next);
      v_target_id := v_id;
      v_next := v_next + 1;
      v_categories := v_categories + 1;
    end if;
    v_map := v_map || jsonb_build_object(v_id, v_target_id);
  end loop;

  insert into public.topics
    (user_id, id, category_id, title, completed, hours, completed_at, created_at, import_order)
  select v_uid, e ->> 'id', v_map ->> (e ->> 'categoryId'), e ->> 'title',
         coalesce((e ->> 'completed')::boolean, false), (e ->> 'hours')::numeric,
         (e ->> 'completedAt')::timestamptz, (e ->> 'createdAt')::timestamptz, (o - 1)::integer
  from jsonb_array_elements(coalesce(p_data -> 'topics', '[]'::jsonb)) with ordinality as x(e, o);
  get diagnostics v_topics = row_count;

  insert into public.tasks
    (user_id, id, title, category, priority, completed, completed_at, created_at, import_order)
  select v_uid, e ->> 'id', e ->> 'title', e ->> 'category', e ->> 'priority',
         coalesce((e ->> 'completed')::boolean, false),
         (e ->> 'completedAt')::timestamptz, (e ->> 'createdAt')::timestamptz, (o - 1)::integer
  from jsonb_array_elements(coalesce(p_data -> 'tasks', '[]'::jsonb)) with ordinality as x(e, o);
  get diagnostics v_tasks = row_count;

  insert into public.goals
    (user_id, id, title, timeframe, target, "current", unit, due_date, due_time, created_at, import_order)
  select v_uid, e ->> 'id', e ->> 'title', e ->> 'timeframe', (e ->> 'target')::integer,
         (e ->> 'current')::integer, e ->> 'unit', (e ->> 'dueDate')::timestamptz,
         coalesce(e ->> 'dueTime', ''), (e ->> 'createdAt')::timestamptz, (o - 1)::integer
  from jsonb_array_elements(coalesce(p_data -> 'goals', '[]'::jsonb)) with ordinality as x(e, o);
  get diagnostics v_goals = row_count;

  -- Only when the person ticked the option in the preview.
  if jsonb_typeof(p_data -> 'profile') = 'object' then
    update public.profiles set
      name = coalesce(nullif(btrim(p_data -> 'profile' ->> 'name'), ''), name),
      theme = coalesce(p_data -> 'profile' ->> 'theme', theme)
    where user_id = v_uid;
  end if;

  v_counts := jsonb_build_object('categoriesAdded', v_categories, 'topics', v_topics,
                                 'tasks', v_tasks, 'goals', v_goals);
  insert into public.data_migrations (user_id, counts) values (v_uid, v_counts);

  return jsonb_build_object('ok', true, 'status', 'imported', 'counts', v_counts);
end;
$$;

revoke all on function public.import_devtrack_data(jsonb, uuid) from public, anon;
grant execute on function public.import_devtrack_data(jsonb, uuid) to authenticated;

notify pgrst, 'reload schema';

commit;
