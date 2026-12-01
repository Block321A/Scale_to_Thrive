-- Run once in Supabase -> SQL Editor (safe to run again).
-- Job Match Maker: a company can shortlist a suggested student (this creates the application for them),
-- and schedule an interview date and time that is included in the email.

-- Shortlisted from the Job Match Maker (shown in the "Hiring shortlist" section of the company's Applicants page)
alter table public.job_applications add column if not exists hiring_shortlist boolean not null default false;

-- Interview date and time (stored with its time zone) and where to join
alter table public.job_applications add column if not exists interview_at timestamptz;
alter table public.job_applications add column if not exists interview_note text;

-- Check: the new columns should appear
select column_name, data_type from information_schema.columns
 where table_schema = 'public' and table_name = 'job_applications'
   and column_name in ('hiring_shortlist', 'interview_at', 'interview_note') order by column_name;
