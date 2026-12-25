-- MentorLink (CSCA) — Day 2: Atomic invite code redemption RPC
-- Execute in Supabase SQL Editor after 001_initial_schema.sql.

create or replace function public.redeem_invite_code(p_code text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_invite public.group_invites%rowtype;
  v_group_name text;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED';
  end if;

  select *
    into v_invite
    from public.group_invites
   where upper(code) = upper(trim(p_code))
   for update;

  if not found then
    raise exception 'INVITE_NOT_FOUND';
  end if;

  if not v_invite.is_active then
    raise exception 'INVITE_REVOKED';
  end if;

  if v_invite.expires_at is not null and v_invite.expires_at <= now() then
    raise exception 'INVITE_EXPIRED';
  end if;

  if v_invite.max_uses is not null and v_invite.used_count >= v_invite.max_uses then
    raise exception 'INVITE_MAX_USES';
  end if;

  if exists (
    select 1 from public.group_members
     where group_id = v_invite.group_id
       and user_id = v_user_id
  ) then
    raise exception 'ALREADY_IN_GROUP';
  end if;

  insert into public.group_members (group_id, user_id, member_role)
  values (v_invite.group_id, v_user_id, 'student');

  update public.group_invites
     set used_count = used_count + 1
   where id = v_invite.id;

  select name into v_group_name from public.groups where id = v_invite.group_id;
  return v_group_name;
end;
$$;

grant execute on function public.redeem_invite_code(text) to authenticated;
