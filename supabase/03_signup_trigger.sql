-- =============================================================================
-- DevTrack · Phase 4 · Increment 1
-- 03_signup_trigger.sql — create a profile + the 5 default categories for every new user
--
-- RUN ORDER:  01_schema.sql  ->  02_rls_policies.sql  ->  03_signup_trigger.sql
-- Run this AFTER 01 and 02. Safe to re-run.
--
-- What happens on signup
--   1. Supabase Auth inserts a row into auth.users.
--   2. The trigger below calls seed_user_defaults(), which creates:
--        * one profiles row (name = the "name" given at signup, else the email prefix)
--        * five categories with the SAME ids, names and colours the app already uses:
--            python, web-dev, java, dsa, ml
--      No topics, tasks or goals are created.
--
-- Security
--   * Both functions are SECURITY DEFINER (they must write rows on the user's behalf
--     before any user session exists), with an empty search_path.
--   * EXECUTE is revoked from PUBLIC, anon and authenticated, so neither function can be
--     called from the browser through the REST/RPC API. Only the auth trigger (and you,
--     in the SQL Editor) can run them.
--
-- Failure behaviour
--   If this trigger ever raised an error, the signup itself would fail with
--   "Database error saving new user". That is deliberate: it is better than silently
--   creating accounts that have no profile or categories.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- Helper: create profile + default categories for one user (idempotent)
-- -----------------------------------------------------------------------------
create or replace function public.seed_user_defaults(p_user_id uuid, p_name text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, name)
  values (
    p_user_id,
    coalesce(nullif(left(btrim(coalesce(p_name, '')), 80), ''), 'Developer')
  )
  on conflict (user_id) do nothing;

  insert into public.categories (user_id, id, name, color, short_label, sort_order)
  values
    (p_user_id, 'python',  'Python',                        '#F5B718', 'Py',  0),
    (p_user_id, 'web-dev', 'Web Development',               '#1D63F0', 'Web', 1),
    (p_user_id, 'java',    'Java',                          '#F06438', 'Jv',  2),
    (p_user_id, 'dsa',     'Data Structures & Algorithms',  '#19C893', 'DSA', 3),
    (p_user_id, 'ml',      'Machine Learning',              '#7C3AED', 'ML',  4)
  on conflict do nothing;
end;
$$;

revoke all on function public.seed_user_defaults(uuid, text) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Trigger function: runs after every new auth user
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.seed_user_defaults(
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), '')
    )
  );
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- One-time backfill: give defaults to any user that already exists but has no profile
-- (for example an account created before this trigger was installed).
-- On a brand-new, empty project this simply does nothing.
-- -----------------------------------------------------------------------------
select public.seed_user_defaults(
  u.id,
  coalesce(
    nullif(btrim(u.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), '')
  )
)
from auth.users u
where not exists (select 1 from public.profiles p where p.user_id = u.id);

commit;
