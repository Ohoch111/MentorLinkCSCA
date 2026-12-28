-- MentorLink (CSCA) — Fix mentor visibility of students & results
-- Execute in Supabase SQL Editor.

-- 1. Sync stale group_members.member_role with profiles.role
-- (fixes mentors who joined by invite code as 'student' and were promoted before updateUserRole synced both tables)
update public.group_members gm
set member_role = p.role
from public.profiles p
where p.id = gm.user_id
  and p.role in ('student', 'mentor')
  and gm.member_role is distinct from p.role;

-- 2. Fix recursive RLS policy on group_members (introduced in 004_day7_hardening.sql)
create or replace function public.is_mentor_of_group(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = p_group_id
      and gm.user_id = auth.uid()
      and gm.member_role = 'mentor'
  );
$$;

drop policy if exists group_members_select on public.group_members;
create policy group_members_select on public.group_members
  for select to authenticated
  using (
    public.current_user_role() = 'owner'
    or user_id = auth.uid()
    or (
      public.current_user_role() = 'mentor'
      and public.is_mentor_of_group(group_id)
    )
  );
