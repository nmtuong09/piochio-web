-- Piochio, tai khoan va quyen database. Chay bang tai khoan quan tri, mot lan truoc migration dau tien.
-- Chay lai nhieu lan khong sao. Da chay thu 28/12/2026.
-- Mat khau dat rieng bang: alter role ... password '...'. Khong ghi mat khau vao git.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'piochio_migrate')  then create role piochio_migrate  login; end if;
  if not exists (select 1 from pg_roles where rolname = 'piochio_app')      then create role piochio_app      login; end if;
  if not exists (select 1 from pg_roles where rolname = 'piochio_app_host') then create role piochio_app_host login; end if;
end $$;
revoke create on schema public from public;
grant usage, create on schema public to piochio_migrate;
grant usage on schema public to piochio_app, piochio_app_host;

grant select, insert, update, delete on all tables in schema public to piochio_app;
alter default privileges for role piochio_migrate in schema public grant select, insert, update, delete on tables to piochio_app;

do $$ begin                                               -- chi view nay, khong them gi. Viet lai cau grant nay trong migration tao view
  if to_regclass('public.app_host_files') is not null then grant select on app_host_files to piochio_app_host; end if;
end $$;

-- pg-boss tu tao bang trong schema rieng, nen web va worker lam chu schema do.
create schema if not exists pgboss authorization piochio_app;
