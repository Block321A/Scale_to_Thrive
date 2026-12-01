-- Run once in Supabase -> SQL Editor (safe to run again).
-- Lets a job list the skills it needs. The skills offered when posting a job come from the
-- milestones of the chosen category (track_milestones), so they follow whatever you edit there.
alter table public.jobs add column if not exists skills text[] not null default '{}';

-- Check: the new column should appear
select column_name, data_type from information_schema.columns
 where table_schema = 'public' and table_name = 'jobs' and column_name = 'skills';
