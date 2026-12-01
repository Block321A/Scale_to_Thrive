-- Run once in Supabase -> SQL Editor (safe to run again).
-- Adds a star rating (1 to 5) to each completed milestone of a student.
-- The admin sets it while marking a milestone completed. Students see their stars, and a company can see
-- the stars of students who applied to its jobs.

alter table public.enrollee_milestones add column if not exists rating smallint check (rating between 1 and 5);

-- A rating only exists on a completed milestone
alter table public.enrollee_milestones drop constraint if exists rating_only_when_completed;
alter table public.enrollee_milestones add constraint rating_only_when_completed check (rating is null or status = 'completed');

-- Companies can read the milestones (and stars) of students who applied to their jobs
drop policy if exists "company reads applicant milestones" on public.enrollee_milestones;
create policy "company reads applicant milestones" on public.enrollee_milestones for select to authenticated
  using (public.company_can_view_enrollee(enrollee_id));

-- Check: completed milestones and their ratings
select p.email, m.week, m.status, m.rating
  from public.enrollee_milestones m join public.profiles p on p.id = m.enrollee_id
 where m.status = 'completed' order by p.email, m.week;
