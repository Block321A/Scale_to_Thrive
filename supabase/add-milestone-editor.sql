-- Run once in Supabase -> SQL Editor (safe to run again).
-- Lets admins add, remove, rename and reorder the weekly milestones of each category.
-- Students' progress follows every change automatically.

-- 1. Any number of weeks (was fixed at 1 to 12)
alter table public.track_milestones drop constraint if exists track_milestones_week_check;
alter table public.track_milestones add constraint track_milestones_week_check check (week >= 1);

-- 2. Student progress rows follow a milestone when it is renumbered or deleted
do $$
declare c text;
begin
  for c in
    select con.conname
      from pg_constraint con
     where con.conrelid = 'public.enrollee_milestones'::regclass
       and con.contype = 'f'
       and con.confrelid = 'public.track_milestones'::regclass
  loop
    execute format('alter table public.enrollee_milestones drop constraint %I', c);
  end loop;
end $$;
alter table public.enrollee_milestones
  add constraint enrollee_milestones_milestone_fkey
  foreign key (track_id, week) references public.track_milestones (track_id, week)
  on update cascade on delete cascade;

-- 3. Add a milestone at the end. Every student already in that category gets a "not started" row for it.
create or replace function public.milestone_add(p_track text, p_title text, p_details text)
returns int
language plpgsql
as $$
declare n int;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'Admins only'; end if;
  select coalesce(max(week), 0) + 1 into n from public.track_milestones where track_id = p_track;
  if n > 52 then raise exception 'A category can have at most 52 weeks'; end if;
  insert into public.track_milestones (track_id, week, title, details) values (p_track, n, p_title, nullif(p_details, ''));
  insert into public.enrollee_milestones (enrollee_id, track_id, week)
    select e.id, p_track, n from public.enrollees e where e.track_id = p_track
  on conflict do nothing;
  return n;
end $$;

-- 4. Remove a milestone. Later weeks move up by one; students' progress for it is deleted.
create or replace function public.milestone_delete(p_track text, p_week int)
returns void
language plpgsql
as $$
begin
  if not coalesce(public.is_admin(), false) then raise exception 'Admins only'; end if;
  if (select count(*) from public.track_milestones where track_id = p_track) <= 1 then
    raise exception 'A category needs at least one milestone';
  end if;
  delete from public.track_milestones where track_id = p_track and week = p_week;
  update public.track_milestones set week = week + 100000 where track_id = p_track and week > p_week;
  update public.track_milestones set week = week - 100001 where track_id = p_track and week > 100000;
end $$;

-- 5. Move a milestone one place up or down (swaps with its neighbour; progress goes with it)
create or replace function public.milestone_move(p_track text, p_week int, p_dir text)
returns void
language plpgsql
as $$
declare other int;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'Admins only'; end if;
  other := case when p_dir = 'up' then p_week - 1 else p_week + 1 end;
  if other < 1 or not exists (select 1 from public.track_milestones where track_id = p_track and week = other) then return; end if;
  update public.track_milestones set week = 100000 where track_id = p_track and week = p_week;
  update public.track_milestones set week = p_week where track_id = p_track and week = other;
  update public.track_milestones set week = other where track_id = p_track and week = 100000;
end $$;

revoke execute on function public.milestone_add(text, text, text) from public, anon;
revoke execute on function public.milestone_delete(text, int) from public, anon;
revoke execute on function public.milestone_move(text, int, text) from public, anon;
grant execute on function public.milestone_add(text, text, text) to authenticated;
grant execute on function public.milestone_delete(text, int) to authenticated;
grant execute on function public.milestone_move(text, int, text) to authenticated;

-- Check: both categories should list their milestones in order
select track_id, week, title from public.track_milestones order by track_id, week;
