-- MentorLink (CSCA) — Day 4 Attempt & Review RPCs
-- Execute in Supabase SQL Editor after 001_initial_schema.sql and 002_invite_rpc.sql.

-- Internal helper: finalize an attempt atomically (not directly callable by clients)
create or replace function public.finalize_attempt(
  p_attempt_id uuid,
  p_status public.attempt_status
)
returns public.attempts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempt public.attempts;
  v_now timestamptz := now();
  v_correct int := 0;
  v_score int := 0;
  v_spent int := 0;
begin
  select *
  into v_attempt
  from public.attempts
  where id = p_attempt_id
  for update;

  if not found then
    raise exception 'ATTEMPT_NOT_FOUND';
  end if;

  if v_attempt.status in ('submitted', 'expired') then
    return v_attempt;
  end if;

  -- Snapshot every question in the mock (including unanswered ones)
  insert into public.attempt_answers (
    attempt_id,
    question_id,
    selected_option,
    is_correct,
    correct_option_snapshot,
    topic_snapshot,
    answered_at
  )
  select
    v_attempt.id,
    mq.question_id,
    aa.selected_option,
    (aa.selected_option is not null and aa.selected_option = qa.correct_option),
    qa.correct_option,
    q.topic,
    coalesce(aa.answered_at, v_now)
  from public.mock_questions mq
  join public.questions q on q.id = mq.question_id
  join public.question_answers qa on qa.question_id = mq.question_id
  left join public.attempt_answers aa
    on aa.attempt_id = v_attempt.id
   and aa.question_id = mq.question_id
  where mq.mock_id = v_attempt.mock_id
  on conflict (attempt_id, question_id) do update
    set is_correct = excluded.is_correct,
        correct_option_snapshot = excluded.correct_option_snapshot,
        topic_snapshot = excluded.topic_snapshot;

  select count(*)::int
  into v_correct
  from public.attempt_answers
  where attempt_id = v_attempt.id
    and is_correct = true;

  if v_attempt.total_questions > 0 then
    v_score := round((v_correct::numeric / v_attempt.total_questions::numeric) * 100)::int;
  end if;

  v_spent := least(
    greatest(extract(epoch from (v_now - v_attempt.started_at))::int, 0),
    greatest(extract(epoch from (v_attempt.expires_at - v_attempt.started_at))::int, 0)
  );

  update public.attempts
  set status = p_status,
      submitted_at = v_now,
      time_spent_sec = v_spent,
      correct_count = v_correct,
      score = v_score
  where id = v_attempt.id
  returning * into v_attempt;

  return v_attempt;
end;
$$;

revoke all on function public.finalize_attempt(uuid, public.attempt_status) from public, anon, authenticated;

-- 1. start_or_resume_attempt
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

  select *
  into v_mock
  from public.mocks
  where id = p_mock_id;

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

  if found then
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
  end if;

  select count(*)::int
  into v_total
  from public.mock_questions
  where mock_id = p_mock_id;

  if v_total <= 0 then
    raise exception 'MOCK_EMPTY';
  end if;

  insert into public.attempts (
    mock_id,
    user_id,
    status,
    started_at,
    expires_at,
    total_questions
  )
  values (
    p_mock_id,
    v_uid,
    'in_progress',
    v_now,
    v_now + (v_mock.duration_minutes * interval '1 minute'),
    v_total
  )
  returning * into v_attempt;

  return jsonb_build_object(
    'attempt', to_jsonb(v_attempt),
    'server_now', v_now,
    'answers', '{}'::jsonb,
    'auto_expired', false
  );
end;
$$;

-- 2. save_answer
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
  where id = p_attempt_id;

  if not found or v_attempt.user_id <> v_uid then
    raise exception 'FORBIDDEN';
  end if;

  if v_attempt.status <> 'in_progress' then
    raise exception 'ATTEMPT_CLOSED';
  end if;

  if v_now >= v_attempt.expires_at then
    perform public.finalize_attempt(v_attempt.id, 'expired');
    raise exception 'TIME_EXPIRED';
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
    attempt_id,
    question_id,
    selected_option,
    answered_at
  )
  values (
    p_attempt_id,
    p_question_id,
    p_option,
    v_now
  )
  on conflict (attempt_id, question_id) do update
    set selected_option = excluded.selected_option,
        answered_at = excluded.answered_at;

  return jsonb_build_object('ok', true, 'saved_at', v_now);
end;
$$;

-- 3. submit_attempt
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
  where id = p_attempt_id;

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

-- 4. get_attempt_review
create or replace function public.get_attempt_review(p_attempt_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_role public.user_role;
  v_attempt public.attempts;
  v_items jsonb;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  v_role := public.current_user_role();

  select *
  into v_attempt
  from public.attempts
  where id = p_attempt_id;

  if not found then
    raise exception 'ATTEMPT_NOT_FOUND';
  end if;

  if not (
    v_attempt.user_id = v_uid
    or v_role = 'owner'
    or (v_role = 'mentor' and public.is_mentor_of_student(v_attempt.user_id))
  ) then
    raise exception 'FORBIDDEN';
  end if;

  if v_attempt.status not in ('submitted', 'expired') then
    raise exception 'ATTEMPT_NOT_FINISHED';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'position', mq.position,
        'question_id', q.id,
        'subject', q.subject,
        'topic', coalesce(aa.topic_snapshot, q.topic),
        'difficulty', q.difficulty,
        'prompt_en', q.prompt_en,
        'image_url', q.image_url,
        'option_a', q.option_a,
        'option_b', q.option_b,
        'option_c', q.option_c,
        'option_d', q.option_d,
        'selected_option', aa.selected_option,
        'is_correct', coalesce(aa.is_correct, false),
        'correct_option_snapshot', aa.correct_option_snapshot,
        'explanation_en', coalesce(qa.explanation_en, '')
      )
      order by mq.position asc
    ),
    '[]'::jsonb
  )
  into v_items
  from public.mock_questions mq
  join public.questions q on q.id = mq.question_id
  left join public.attempt_answers aa
    on aa.attempt_id = v_attempt.id
   and aa.question_id = mq.question_id
  left join public.question_answers qa
    on qa.question_id = mq.question_id
  where mq.mock_id = v_attempt.mock_id;

  return jsonb_build_object(
    'attempt', to_jsonb(v_attempt),
    'items', v_items
  );
end;
$$;

grant execute on function public.start_or_resume_attempt(uuid) to authenticated;
grant execute on function public.save_answer(uuid, uuid, char) to authenticated;
grant execute on function public.submit_attempt(uuid) to authenticated;
grant execute on function public.get_attempt_review(uuid) to authenticated;
