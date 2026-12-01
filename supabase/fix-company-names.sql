-- Run once in Supabase -> SQL Editor (safe to run again).
-- A company login should show the COMPANY's name (for example "Anvesana TBI") in the website header.
-- The header reads the name saved with the login account, so this copies the company name there,
-- and keeps it in sync whenever the company's name changes.

create or replace function public.sync_company_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update auth.users
     set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('full_name', new.name)
   where id = new.user_id;
  update public.profiles set full_name = new.name where id = new.user_id;
  return new;
end;
$$;

drop trigger if exists companies_sync_name on public.companies;
create trigger companies_sync_name
  after insert or update of name on public.companies
  for each row execute function public.sync_company_name();

-- Fix the companies that already exist
update auth.users u
   set raw_user_meta_data = coalesce(u.raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('full_name', c.name)
  from public.companies c
 where c.user_id = u.id;
update public.profiles p set full_name = c.name from public.companies c where c.user_id = p.id;

-- Check: all three names should now match for every company
select c.name as company_name, p.full_name as profile_name, u.raw_user_meta_data ->> 'full_name' as login_name, c.email
  from public.companies c
  join public.profiles p on p.id = c.user_id
  join auth.users u on u.id = c.user_id;
