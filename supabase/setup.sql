-- Recomp notifications — run once in Supabase → SQL Editor.
-- Replace the two <...> values in step 3 first (they're in the setup file Claude sent you).

-- 1) Tables -------------------------------------------------------------
create table if not exists public.push_subs (
  endpoint   text primary key,
  user_id    uuid not null references auth.users on delete cascade,
  sub        jsonb not null,
  tz         text not null default 'Asia/Riyadh',
  meta       jsonb not null default '{}',
  sent       jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "own push subs" on public.push_subs;
create policy "own push subs" on public.push_subs for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.rest_timers (
  user_id uuid primary key references auth.users on delete cascade,
  due_at  timestamptz not null,
  title   text not null,
  body    text not null
);
alter table public.rest_timers enable row level security;
drop policy if exists "own rest timers" on public.rest_timers;
create policy "own rest timers" on public.rest_timers for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2) Extensions ---------------------------------------------------------
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 3) Secrets the cron jobs use ------------------------------------------
select vault.create_secret('https://npfameipmnoibhhbvdtk.supabase.co', 'recomp_project_url');
select vault.create_secret('<CRON_KEY>', 'recomp_cron_key');

-- 4) Jobs ---------------------------------------------------------------
-- rest timers: checks every 5 s, only calls the function when a timer is due
select cron.schedule('recomp-rest', '5 seconds', $$
  select net.http_post(
    url     := (select decrypted_secret from vault.decrypted_secrets where name = 'recomp_project_url') || '/functions/v1/notify',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', (select decrypted_secret from vault.decrypted_secrets where name = 'recomp_cron_key')),
    body    := '{"mode":"rest"}'::jsonb)
  where exists (select 1 from public.rest_timers where due_at <= now());
$$);
-- daily / weekly reminders: every minute
select cron.schedule('recomp-reminders', '* * * * *', $$
  select net.http_post(
    url     := (select decrypted_secret from vault.decrypted_secrets where name = 'recomp_project_url') || '/functions/v1/notify',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', (select decrypted_secret from vault.decrypted_secrets where name = 'recomp_cron_key')),
    body    := '{"mode":"reminders"}'::jsonb);
$$);
-- keep the cron history small
select cron.schedule('recomp-cron-cleanup', '17 3 * * *', $$ delete from cron.job_run_details where end_time < now() - interval '2 days' $$);
