-- =============================================================================
-- DevTrack · Phase 4 · Increment 1
-- 04_verify.sql — OPTIONAL, READ-ONLY checks. Changes nothing.
--
-- The Supabase SQL Editor only displays the result of the LAST statement in a run.
-- So run these one at a time: select a single query (from "select" to ";") and click
-- "Run selected" — or paste one query per tab.
-- =============================================================================

-- CHECK 1 — all five tables exist and Row Level Security is ON.
-- Expect 5 rows: categories, goals, profiles, tasks, topics — each with rls_enabled = true
select tablename, rowsecurity as rls_enabled
from pg_tables
where schemaname = 'public'
  and tablename in ('profiles', 'categories', 'topics', 'tasks', 'goals')
order by tablename;

-- CHECK 2 — policies per table.
-- Expect: categories 4, goals 4, profiles 3, tasks 4, topics 4
select tablename, count(*) as policy_count
from pg_policies
where schemaname = 'public'
group by tablename
order by tablename;

-- CHECK 3 — every policy is restricted to the 'authenticated' role (none for anon/public).
-- Expect 0 rows.
select tablename, policyname, roles
from pg_policies
where schemaname = 'public'
  and not (roles = '{authenticated}');

-- CHECK 4 — the signup trigger is installed on auth.users and enabled.
-- Expect 1 row: on_auth_user_created, tgenabled = 'O' (origin = enabled)
select tgname, tgenabled
from pg_trigger
where tgrelid = 'auth.users'::regclass
  and tgname = 'on_auth_user_created'
  and not tgisinternal;

-- CHECK 5 — updated_at triggers. Expect 5 rows (one per table).
select event_object_table as table_name, trigger_name
from information_schema.triggers
where trigger_schema = 'public'
  and trigger_name = 'set_updated_at'
group by event_object_table, trigger_name
order by event_object_table;

-- CHECK 6 — the signup functions are SECURITY DEFINER with a locked search_path,
-- and are NOT executable by the browser roles.
-- Expect 2 rows (handle_new_user, seed_user_defaults), is_security_definer = true,
-- anon_can_execute = false, authenticated_can_execute = false
select
  p.proname as function_name,
  p.prosecdef as is_security_definer,
  p.proconfig as config,
  has_function_privilege('anon', p.oid, 'execute') as anon_can_execute,
  has_function_privilege('authenticated', p.oid, 'execute') as authenticated_can_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('handle_new_user', 'seed_user_defaults')
order by p.proname;

-- CHECK 7 — the anonymous role has NO privileges on DevTrack tables.
-- Expect 0 rows.
select grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('profiles', 'categories', 'topics', 'tasks', 'goals')
  and grantee = 'anon';

-- CHECK 8 — the topics -> categories relationship uses the user's own category id.
-- Expect 1 row whose definition mentions (user_id, category_id) REFERENCES categories(user_id, id)
select conname, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.topics'::regclass
  and contype = 'f'
  and conname = 'topics_category_fkey';

-- CHECK 9 — AFTER you have signed up at least one user in the app:
-- every user should have a profile and exactly 5 default categories, and 0 topics/tasks/goals.
select
  u.email,
  p.name as profile_name,
  (select count(*) from public.categories c where c.user_id = u.id) as categories,
  (select count(*) from public.topics t where t.user_id = u.id) as topics,
  (select count(*) from public.tasks  k where k.user_id = u.id) as tasks,
  (select count(*) from public.goals  g where g.user_id = u.id) as goals
from auth.users u
left join public.profiles p on p.user_id = u.id
order by u.created_at desc;

-- CHECK 10 — the default categories for the newest user, in display order.
-- Expect python, web-dev, java, dsa, ml with the app's colours.
select c.sort_order, c.id, c.name, c.color, c.short_label
from public.categories c
where c.user_id = (select id from auth.users order by created_at desc limit 1)
order by c.sort_order;
