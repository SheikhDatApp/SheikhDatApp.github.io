-- Recomp: Supabase optimizations — run once in SQL Editor (+ → Create a new snippet → paste → Run).

-- 1) Reminders job: only wake the function in the two reminder windows
--    (wake +15 min … +3 h, and bed −1 h). ~85% fewer function calls.
select cron.schedule('recomp-reminders', '* * * * *', $$
  select net.http_post(
    url     := (select decrypted_secret from vault.decrypted_secrets where name = 'recomp_project_url') || '/functions/v1/swift-processor',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', (select decrypted_secret from vault.decrypted_secrets where name = 'recomp_cron_key')),
    body    := '{"mode":"reminders"}'::jsonb)
  where exists (
    select 1
    from public.push_subs s,
    lateral (select ((extract(hour from now() at time zone s.tz) * 60 + extract(minute from now() at time zone s.tz))::int
                     - (split_part(coalesce(s.meta->>'wake', '07:00'), ':', 1)::int * 60 + split_part(coalesce(s.meta->>'wake', '07:00'), ':', 2)::int)
                     + 1440) % 1440 as m) w
    where w.m between 15 and 179 or w.m between 900 and 959);
$$);

-- 2) Keep the cron history tiny: clean every hour, keep 6 hours
select cron.schedule('recomp-cron-cleanup', '7 * * * *', $$ delete from cron.job_run_details where end_time < now() - interval '6 hours' $$);

-- 3) Weekly backup of your log (the free plan has no automatic backups). Keeps the last 4 weeks.
create table if not exists public.logs_backup (
  id       bigserial primary key,
  user_id  uuid not null,
  payload  jsonb,
  taken_at timestamptz not null default now()
);
alter table public.logs_backup enable row level security; -- no policies: only visible in your dashboard
insert into public.logs_backup (user_id, payload) select user_id, payload from public.logs; -- first backup now
select cron.schedule('recomp-weekly-backup', '23 1 * * 5', $$
  insert into public.logs_backup (user_id, payload) select user_id, payload from public.logs;
  delete from public.logs_backup where taken_at < now() - interval '29 days';
$$);
