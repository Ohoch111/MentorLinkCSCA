-- MentorLink (CSCA) — Day 7 Security & Concurrency Hardening
-- Execute in Supabase SQL Editor after 001_initial_schema.sql, 002_invite_rpc.sql, 003_attempt_rpcs.sql.

-- 1. Prevent duplicate in_progress attempts per (user_id, mock_id)
create unique index if not exists idx_attempts_one_active
  on public.attempts (user_id, mock_id)
  where status = 'in_progress';

-- 2. Null-safe role self-change guard
create or replace function public.prevent_role_self_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and public.current_user_role() is distinct from 'owner' then
    raise exception 'Only owner can change user roles';
  end if;
  return new;
end;
$$;

-- 3. Restrict mentor group_members visibility strictly to groups where they are a mentor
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

-- 4. Lock down question-images storage bucket MIME types, size limit, and upload folder prefix
update storage.buckets
set file_size_limit = 512000,
    allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp']
where id = 'question-images';

drop policy if exists question_images_insert on storage.objects;
create policy question_images_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'question-images'
    and public.current_user_role() in ('mentor', 'owner')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 5. Restrict redeem_invite_code strictly to student role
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

  if public.current_user_role() is distinct from 'student' then
    raise exception 'FORBIDDEN';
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

-- 6. Handle concurrent start_or_resume_attempt via unique_violation fallback
create or replace function public.start_or_resume_attempt(p_mock_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_role public.user_role;
  v_mock public.mocks;
  v_attempt public.attempts;
  v_now timestamptz := now();
  v_total int;
  v_answers jsonb;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  v_role := public.current_user_role();

  select * into v_mock from public.mocks where id = p_mock_id;
  if not found then
    raise exception 'MOCK_NOT_FOUND';
  end if;

  if not v_mock.is_published and v_role not in ('mentor', 'owner') then
    raise exception 'FORBIDDEN';
  end if;

  select *
    into v_attempt
    from public.attempts
   where mock_id = p_mock_id
     and user_id = v_uid
     and status = 'in_progress'
   order by started_at desc
   limit 1;

  if not found then
    select count(*)::int into v_total
      from public.mock_questions
     where mock_id = p_mock_id;

    if v_total <= 0 then
      raise exception 'MOCK_EMPTY';
    end if;

    begin
      insert into public.attempts (
        mock_id, user_id, status, started_at, expires_at, total_questions
      )
      values (
        p_mock_id, v_uid, 'in_progress', v_now,
        v_now + (v_mock.duration_minutes * interval '1 minute'), v_total
      )
      returning * into v_attempt;

      return jsonb_build_object(
        'attempt', to_jsonb(v_attempt),
        'server_now', v_now,
        'answers', '{}'::jsonb,
        'auto_expired', false
      );
    exception when unique_violation then
      select *
        into v_attempt
        from public.attempts
       where mock_id = p_mock_id
         and user_id = v_uid
         and status = 'in_progress'
       order by started_at desc
       limit 1;
    end;
  end if;

  if v_now >= v_attempt.expires_at then
    v_attempt := public.finalize_attempt(v_attempt.id, 'expired');
    return jsonb_build_object(
      'attempt', to_jsonb(v_attempt),
      'server_now', v_now,
      'answers', '{}'::jsonb,
      'auto_expired', true
    );
  end if;

  select coalesce(jsonb_object_agg(question_id::text, selected_option), '{}'::jsonb)
    into v_answers
    from public.attempt_answers
   where attempt_id = v_attempt.id
     and selected_option is not null;

  return jsonb_build_object(
    'attempt', to_jsonb(v_attempt),
    'server_now', v_now,
    'answers', v_answers,
    'auto_expired', false
  );
end;
$$;

-- 7. Lock attempt row in save_answer and return error JSON on expiry so finalization commits
create or replace function public.save_answer(
  p_attempt_id uuid,
  p_question_id uuid,
  p_option char(1)
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_attempt public.attempts;
  v_now timestamptz := now();
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  if p_option not in ('A', 'B', 'C', 'D') then
    raise exception 'INVALID_OPTION';
  end if;

  select *
    into v_attempt
    from public.attempts
   where id = p_attempt_id
   for update;

  if not found or v_attempt.user_id <> v_uid then
    raise exception 'FORBIDDEN';
  end if;

  if v_attempt.status <> 'in_progress' then
    return jsonb_build_object('ok', false, 'error', 'ATTEMPT_CLOSED');
  end if;

  if v_now >= v_attempt.expires_at then
    perform public.finalize_attempt(v_attempt.id, 'expired');
    return jsonb_build_object('ok', false, 'error', 'TIME_EXPIRED');
  end if;

  if not exists (
    select 1
      from public.mock_questions mq
     where mq.mock_id = v_attempt.mock_id
       and mq.question_id = p_question_id
  ) then
    raise exception 'QUESTION_NOT_IN_MOCK';
  end if;

  insert into public.attempt_answers (
    attempt_id, question_id, selected_option, answered_at
  )
  values (
    p_attempt_id, p_question_id, p_option, v_now
  )
  on conflict (attempt_id, question_id) do update
    set selected_option = excluded.selected_option,
        answered_at = excluded.answered_at;

  return jsonb_build_object('ok', true, 'saved_at', v_now);
end;
$$;

-- 8. Lock attempt row in submit_attempt to prevent race with save_answer
create or replace function public.submit_attempt(p_attempt_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_attempt public.attempts;
  v_target_status public.attempt_status;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  select *
    into v_attempt
    from public.attempts
   where id = p_attempt_id
   for update;

  if not found or v_attempt.user_id <> v_uid then
    raise exception 'FORBIDDEN';
  end if;

  if v_attempt.status in ('submitted', 'expired') then
    return to_jsonb(v_attempt);
  end if;

  v_target_status := case
    when now() >= v_attempt.expires_at then 'expired'::public.attempt_status
    else 'submitted'::public.attempt_status
  end;

  v_attempt := public.finalize_attempt(p_attempt_id, v_target_status);
  return to_jsonb(v_attempt);
end;
$$;

-- 9. Explicit revoke from public/anon before granting to authenticated
revoke all on function public.redeem_invite_code(text) from public, anon;
revoke all on function public.start_or_resume_attempt(uuid) from public, anon;
revoke all on function public.save_answer(uuid, uuid, char) from public, anon;
revoke all on function public.submit_attempt(uuid) from public, anon;
revoke all on function public.get_attempt_review(uuid) from public, anon;

grant execute on function public.redeem_invite_code(text) to authenticated;
grant execute on function public.start_or_resume_attempt(uuid) to authenticated;
grant execute on function public.save_answer(uuid, uuid, char) to authenticated;
grant execute on function public.submit_attempt(uuid) to authenticated;
grant execute on function public.get_attempt_review(uuid) to authenticated;
