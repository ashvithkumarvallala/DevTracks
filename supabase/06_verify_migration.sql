-- OPTIONAL, READ-ONLY. Expect ONE row: every column true.
select
  (select rowsecurity from pg_tables where schemaname = 'public' and tablename = 'data_migrations') as rls_on,
  (select count(*) = 2 from pg_policies where schemaname = 'public' and tablename = 'data_migrations') as two_policies,
  (select not prosecdef from pg_proc where oid = 'public.import_devtrack_data(jsonb,uuid)'::regprocedure) as runs_as_caller,
  not has_function_privilege('anon', 'public.import_devtrack_data(jsonb,uuid)', 'execute') as anon_blocked,
  has_function_privilege('authenticated', 'public.import_devtrack_data(jsonb,uuid)', 'execute') as signed_in_allowed,
  (select count(*) = 3 from information_schema.columns
    where table_schema = 'public' and column_name = 'import_order') as columns_added;
