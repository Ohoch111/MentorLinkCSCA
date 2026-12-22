-- MentorLink (CSCA) — Initial Schema (Day 1 / MVP v1.1)
-- Execute in Supabase SQL Editor on a fresh project.

-- 1. Enums
create type public.user_role as enum ('student', 'mentor', 'owner');
create type public.subject_type as enum ('math', 'physics');
create type public.difficulty_type as enum ('easy', 'medium', 'hard');
create type public.attempt_status as enum ('in_progress', 'submitted', 'expired');

-- 2. Tables
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role public.user_role not null default 'student',
  created_at timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_role public.user_role not null check (member_role in ('student', 'mentor')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index idx_group_members_user on public.group_members(user_id);

create table public.group_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  code text not null unique,
  is_active boolean not null default true,
  max_uses int check (max_uses is null or max_uses > 0),
  used_count int not null default 0 check (used_count >= 0),
  expires_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Public question content (no correct answer or explanation)
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  subject public.subject_type not null,
  topic text not null,
  difficulty public.difficulty_type not null default 'medium',
  prompt_en text not null,
  image_url text,
  option_a text not null,
  option_b text not null,
  option_c text not null,
  option_d text not null,
  author_id uuid not null references public.profiles(id) on delete restrict,
  source_question_id uuid references public.questions(id) on delete set null,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_questions_subject_topic on public.questions(subject, topic);
create index idx_questions_author on public.questions(author_id);

-- Isolated secret answer & explanation table (blocked for students)
create table public.question_answers (
  question_id uuid primary key references public.questions(id) on delete cascade,
  correct_option char(1) not null check (correct_option in ('A', 'B', 'C', 'D')),
  explanation_en text not null default '',
  explanation_image_url text,
  updated_at timestamptz not null default now()
);

create table public.mocks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject public.subject_type not null,
  duration_minutes int not null default 60 check (duration_minutes > 0),
  question_count int not null default 48 check (question_count > 0),
  is_published boolean not null default false,
  author_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

-- Many-to-many so the same question can later be reused in topic practice
create table public.mock_questions (
  mock_id uuid not null references public.mocks(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict,
  position int not null check (position > 0),
  primary key (mock_id, question_id),
  unique (mock_id, position)
);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  mock_id uuid not null references public.mocks(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status public.attempt_status not null default 'in_progress',
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  time_spent_sec int check (time_spent_sec is null or time_spent_sec >= 0),
  total_questions int not null check (total_questions > 0),
  correct_count int check (correct_count is null or correct_count >= 0),
  score int check (score is null or (score >= 0 and score <= 100)),
  created_at timestamptz not null default now()
);
create index idx_attempts_user_mock on public.attempts(user_id, mock_id, started_at desc);
create index idx_attempts_status_expires on public.attempts(status, expires_at)
  where status = 'in_progress';

-- Immutable snapshot fields filled only upon submission/expiry
create table public.attempt_answers (
  attempt_id uuid not null references public.attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict,
  selected_option char(1) check (selected_option in ('A', 'B', 'C', 'D')),
  is_correct boolean,
  correct_option_snapshot char(1) check (correct_option_snapshot in ('A', 'B', 'C', 'D')),
  topic_snapshot text,
  answered_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);
create index idx_attempt_answers_correct on public.attempt_answers(attempt_id, is_correct);

-- Keepalive table to prevent Supabase Free Tier auto-pause
create table public.system_heartbeat (
  id int primary key default 1 check (id = 1),
  last_ping timestamptz not null default now()
);
insert into public.system_heartbeat (id) values (1) on conflict (id) do nothing;

-- 3. Helper functions (SECURITY DEFINER to avoid recursive RLS checks)
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_member_of_group(p_group_id uuid)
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
  );
$$;

create or replace function public.is_mentor_of_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members mentor_gm
    join public.group_members student_gm
      on student_gm.group_id = mentor_gm.group_id
    where mentor_gm.user_id = auth.uid()
      and mentor_gm.member_role = 'mentor'
      and student_gm.user_id = p_student_id
      and student_gm.member_role = 'student'
  );
$$;

-- 4. Triggers
-- Auto-create profile with role='student' on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'student'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Prevent anyone except owner (or direct SQL/service role with null auth.uid()) from changing role
create or replace function public.prevent_role_self_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and public.current_user_role() <> 'owner' then
    raise exception 'Only owner can change user roles';
  end if;
  return new;
end;
$$;

create trigger trg_prevent_role_self_change
  before update on public.profiles
  for each row execute procedure public.prevent_role_self_change();

-- 5. Row Level Security
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_invites enable row level security;
alter table public.questions enable row level security;
alter table public.question_answers enable row level security;
alter table public.mocks enable row level security;
alter table public.mock_questions enable row level security;
alter table public.attempts enable row level security;
alter table public.attempt_answers enable row level security;
alter table public.system_heartbeat enable row level security;

-- profiles
create policy profiles_select on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or public.current_user_role() = 'owner'
    or (public.current_user_role() = 'mentor' and public.is_mentor_of_student(id))
  );

create policy profiles_update on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.current_user_role() = 'owner')
  with check (id = auth.uid() or public.current_user_role() = 'owner');

-- groups
create policy groups_select on public.groups
  for select to authenticated
  using (
    public.current_user_role() = 'owner'
    or public.is_member_of_group(id)
  );

create policy groups_insert on public.groups
  for insert to authenticated
  with check (public.current_user_role() = 'owner');

create policy groups_update on public.groups
  for update to authenticated
  using (public.current_user_role() = 'owner')
  with check (public.current_user_role() = 'owner');

create policy groups_delete on public.groups
  for delete to authenticated
  using (public.current_user_role() = 'owner');

-- group_members
create policy group_members_select on public.group_members
  for select to authenticated
  using (
    public.current_user_role() = 'owner'
    or user_id = auth.uid()
    or (public.current_user_role() = 'mentor' and public.is_member_of_group(group_id))
  );

create policy group_members_insert on public.group_members
  for insert to authenticated
  with check (public.current_user_role() = 'owner');

create policy group_members_update on public.group_members
  for update to authenticated
  using (public.current_user_role() = 'owner')
  with check (public.current_user_role() = 'owner');

create policy group_members_delete on public.group_members
  for delete to authenticated
  using (public.current_user_role() = 'owner');

-- group_invites (owner only)
create policy group_invites_owner_all on public.group_invites
  for all to authenticated
  using (public.current_user_role() = 'owner')
  with check (public.current_user_role() = 'owner');

-- questions
create policy questions_select on public.questions
  for select to authenticated
  using (
    public.current_user_role() in ('mentor', 'owner')
    or (
      not is_archived
      and exists (
        select 1
        from public.mock_questions mq
        join public.mocks m on m.id = mq.mock_id
        where mq.question_id = questions.id
          and m.is_published = true
      )
    )
  );

create policy questions_insert on public.questions
  for insert to authenticated
  with check (
    public.current_user_role() in ('mentor', 'owner')
    and author_id = auth.uid()
  );

create policy questions_update on public.questions
  for update to authenticated
  using (
    public.current_user_role() = 'owner'
    or (public.current_user_role() = 'mentor' and author_id = auth.uid())
  )
  with check (
    public.current_user_role() = 'owner'
    or (public.current_user_role() = 'mentor' and author_id = auth.uid())
  );

create policy questions_delete on public.questions
  for delete to authenticated
  using (
    public.current_user_role() = 'owner'
    or (public.current_user_role() = 'mentor' and author_id = auth.uid())
  );

-- question_answers (STRICTLY NO SELECT/WRITE FOR STUDENTS)
create policy question_answers_select on public.question_answers
  for select to authenticated
  using (public.current_user_role() in ('mentor', 'owner'));

create policy question_answers_insert on public.question_answers
  for insert to authenticated
  with check (
    public.current_user_role() = 'owner'
    or (
      public.current_user_role() = 'mentor'
      and exists (
        select 1 from public.questions q
        where q.id = question_answers.question_id
          and q.author_id = auth.uid()
      )
    )
  );

create policy question_answers_update on public.question_answers
  for update to authenticated
  using (
    public.current_user_role() = 'owner'
    or (
      public.current_user_role() = 'mentor'
      and exists (
        select 1 from public.questions q
        where q.id = question_answers.question_id
          and q.author_id = auth.uid()
      )
    )
  )
  with check (
    public.current_user_role() = 'owner'
    or (
      public.current_user_role() = 'mentor'
      and exists (
        select 1 from public.questions q
        where q.id = question_answers.question_id
          and q.author_id = auth.uid()
      )
    )
  );

create policy question_answers_delete on public.question_answers
  for delete to authenticated
  using (
    public.current_user_role() = 'owner'
    or (
      public.current_user_role() = 'mentor'
      and exists (
        select 1 from public.questions q
        where q.id = question_answers.question_id
          and q.author_id = auth.uid()
      )
    )
  );

-- mocks
create policy mocks_select on public.mocks
  for select to authenticated
  using (is_published = true or public.current_user_role() in ('mentor', 'owner'));

create policy mocks_insert on public.mocks
  for insert to authenticated
  with check (
    public.current_user_role() in ('mentor', 'owner')
    and author_id = auth.uid()
  );

create policy mocks_update on public.mocks
  for update to authenticated
  using (
    public.current_user_role() = 'owner'
    or (public.current_user_role() = 'mentor' and author_id = auth.uid())
  )
  with check (
    public.current_user_role() = 'owner'
    or (public.current_user_role() = 'mentor' and author_id = auth.uid())
  );

create policy mocks_delete on public.mocks
  for delete to authenticated
  using (
    public.current_user_role() = 'owner'
    or (public.current_user_role() = 'mentor' and author_id = auth.uid())
  );

-- mock_questions
create policy mock_questions_select on public.mock_questions
  for select to authenticated
  using (
    public.current_user_role() in ('mentor', 'owner')
    or exists (
      select 1 from public.mocks m
      where m.id = mock_questions.mock_id
        and m.is_published = true
    )
  );

create policy mock_questions_write on public.mock_questions
  for all to authenticated
  using (
    public.current_user_role() = 'owner'
    or (
      public.current_user_role() = 'mentor'
      and exists (
        select 1 from public.mocks m
        where m.id = mock_questions.mock_id
          and m.author_id = auth.uid()
      )
    )
  )
  with check (
    public.current_user_role() = 'owner'
    or (
      public.current_user_role() = 'mentor'
      and exists (
        select 1 from public.mocks m
        where m.id = mock_questions.mock_id
          and m.author_id = auth.uid()
      )
    )
  );

-- attempts (created/updated exclusively via SECURITY DEFINER RPCs added in Day 4)
create policy attempts_select on public.attempts
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.current_user_role() = 'owner'
    or (public.current_user_role() = 'mentor' and public.is_mentor_of_student(user_id))
  );

create policy attempts_delete on public.attempts
  for delete to authenticated
  using (public.current_user_role() = 'owner');

-- attempt_answers (created/updated exclusively via SECURITY DEFINER RPCs added in Day 4)
create policy attempt_answers_select on public.attempt_answers
  for select to authenticated
  using (
    exists (
      select 1 from public.attempts a
      where a.id = attempt_answers.attempt_id
        and (
          a.user_id = auth.uid()
          or public.current_user_role() = 'owner'
          or (public.current_user_role() = 'mentor' and public.is_mentor_of_student(a.user_id))
        )
    )
  );

create policy attempt_answers_delete on public.attempt_answers
  for delete to authenticated
  using (public.current_user_role() = 'owner');

-- system_heartbeat: RLS enabled with zero policies (service role only).

-- 6. Supabase Storage bucket: question-images
insert into storage.buckets (id, name, public)
values ('question-images', 'question-images', true)
on conflict (id) do nothing;

create policy question_images_read on storage.objects
  for select
  using (bucket_id = 'question-images');

create policy question_images_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'question-images'
    and public.current_user_role() in ('mentor', 'owner')
  );

create policy question_images_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'question-images'
    and (
      public.current_user_role() = 'owner'
      or (public.current_user_role() = 'mentor' and owner = auth.uid())
    )
  )
  with check (
    bucket_id = 'question-images'
    and (
      public.current_user_role() = 'owner'
      or (public.current_user_role() = 'mentor' and owner = auth.uid())
    )
  );

create policy question_images_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'question-images'
    and (
      public.current_user_role() = 'owner'
      or (public.current_user_role() = 'mentor' and owner = auth.uid())
    )
  );

-- =====================================================================
-- MANUAL STEP: Grant yourself the 'owner' role after your first login.
-- Replace 'you@example.com' with your account email and run in SQL Editor:
--
-- update public.profiles
-- set role = 'owner'
-- where email = 'you@example.com';
-- =====================================================================
