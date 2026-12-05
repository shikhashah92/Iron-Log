-- Uplift online backup. Paste into Supabase → SQL Editor → Run. Safe to run again.
-- Each user only ever reaches their own rows: reads via RLS, writes only via the two functions below (auth.uid()).

create table if not exists public.backups (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  size       integer not null check (size <= 2000000),
  updated_at timestamptz not null default now()
);

create table if not exists public.backup_log (
  id      bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  at      timestamptz not null default now(),
  size    integer not null
);
create index if not exists backup_log_user_at on public.backup_log (user_id, at desc);

alter table public.backups    enable row level security;
alter table public.backup_log enable row level security;

drop policy if exists "read own backup" on public.backups;
create policy "read own backup" on public.backups for select to authenticated using (user_id = auth.uid());
drop policy if exists "read own log" on public.backup_log;
create policy "read own log" on public.backup_log for select to authenticated using (user_id = auth.uid());
-- No insert/update/delete policies: direct writes are refused. Writes go through the functions.

revoke all on public.backups, public.backup_log from anon, authenticated;
-- Explicit, so reads work even when "Grant API access to new tables automatically" is off.
grant select on public.backups, public.backup_log to authenticated;

-- Replace this user's backup, log it, keep the last 60 log rows. One transaction.
create or replace function public.save_backup(data jsonb)
returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  sz  integer := octet_length(data::text);
  now_ timestamptz := now();
begin
  if uid is null then raise exception 'not signed in'; end if;
  if sz > 2000000 then raise exception 'backup too large'; end if;
  insert into public.backups (user_id, data, size, updated_at) values (uid, data, sz, now_)
    on conflict (user_id) do update set data = excluded.data, size = excluded.size, updated_at = excluded.updated_at;
  insert into public.backup_log (user_id, at, size) values (uid, now_, sz);
  delete from public.backup_log where user_id = uid and id not in (
    select id from public.backup_log where user_id = uid order by at desc limit 60);
  return now_;
end $$;

-- Remove everything stored for this user.
create or replace function public.delete_my_backup()
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from public.backups    where user_id = auth.uid();
  delete from public.backup_log where user_id = auth.uid();
end $$;

revoke all on function public.save_backup(jsonb), public.delete_my_backup() from public, anon;
grant execute on function public.save_backup(jsonb), public.delete_my_backup() to authenticated;
