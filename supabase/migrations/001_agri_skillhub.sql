-- AgriSkillHub Phase 2 schema
-- Apply with: pnpm supabase:migrate
-- No sample records are inserted here.

create extension if not exists pgcrypto;

do $$ begin
  create type public.app_role as enum ('student','farmer','company','college','trainer','admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.enrollment_status as enum ('active','completed','cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.application_status as enum ('submitted','shortlisted','rejected','accepted','withdrawn');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  role public.app_role not null default 'student',
  organization_name text,
  avatar_path text,
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  description text not null default '',
  level text not null default 'Beginner',
  duration_weeks integer not null default 1 check (duration_weeks > 0),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status public.enrollment_status not null default 'active',
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  unique(course_id, student_id)
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  instructions text not null default '',
  due_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  file_path text,
  report_text text not null default '',
  score numeric(5,2) check (score between 0 and 100),
  feedback text,
  evaluated_by uuid references public.profiles(id) on delete set null,
  submitted_at timestamptz not null default now(),
  evaluated_at timestamptz,
  unique(assignment_id, student_id)
);

create table if not exists public.internships (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null default '',
  location text,
  skills text[] not null default '{}',
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.internship_applications (
  id uuid primary key default gen_random_uuid(),
  internship_id uuid not null references public.internships(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  cover_note text not null default '',
  status public.application_status not null default 'submitted',
  applied_at timestamptz not null default now(),
  unique(internship_id, student_id)
);

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  verification_id text not null unique default ('ASH-' || upper(substr(encode(gen_random_bytes(8),'hex'),1,12))),
  course_id uuid not null references public.courses(id) on delete restrict,
  student_id uuid not null references public.profiles(id) on delete cascade,
  issued_by uuid not null references public.profiles(id) on delete restrict,
  issued_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create table if not exists public.crop_analyses (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  image_path text not null,
  mime_type text not null,
  question text,
  ai_result jsonb,
  disclaimer text not null default 'AI-assisted guidance is a starting point, not verified agricultural advice.',
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  event_type text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.file_uploads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  bucket text not null,
  path text not null unique,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  created_at timestamptz not null default now()
);

create index if not exists courses_published_idx on public.courses(published, created_at desc);
create index if not exists enrollments_student_idx on public.enrollments(student_id, enrolled_at desc);
create index if not exists submissions_student_idx on public.submissions(student_id, submitted_at desc);
create index if not exists internships_open_idx on public.internships(is_open, created_at desc);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);
create index if not exists activity_user_idx on public.activity_events(user_id, created_at desc);

create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists courses_set_updated_at on public.courses;
create trigger courses_set_updated_at before update on public.courses for each row execute function public.set_updated_at();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$ begin insert into public.profiles (id, full_name, email, role) values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), coalesce(new.email,''), coalesce((new.raw_user_meta_data->>'role')::public.app_role,'student')) on conflict (id) do nothing; return new; end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.current_role() returns public.app_role language sql stable security definer set search_path = public as $$ select role from public.profiles where id = auth.uid(); $$;
create or replace function public.is_staff() returns boolean language sql stable security definer set search_path = public as $$ select coalesce(public.current_role() in ('trainer','admin'), false); $$;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.enrollments enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;
alter table public.internships enable row level security;
alter table public.internship_applications enable row level security;
alter table public.certificates enable row level security;
alter table public.crop_analyses enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_events enable row level security;
alter table public.file_uploads enable row level security;

create policy profiles_select_self_or_staff on public.profiles for select using (id = auth.uid() or public.is_staff());
create policy profiles_update_self on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy courses_select_published_or_owner on public.courses for select using (published or created_by = auth.uid() or public.is_staff());
create policy courses_insert_staff_or_company on public.courses for insert with check (created_by = auth.uid() and public.current_role() in ('company','college','trainer','admin'));
create policy courses_update_owner_or_staff on public.courses for update using (created_by = auth.uid() or public.is_staff()) with check (created_by = auth.uid() or public.is_staff());
create policy enrollments_select_owner_or_staff on public.enrollments for select using (student_id = auth.uid() or public.is_staff());
create policy enrollments_insert_student on public.enrollments for insert with check (student_id = auth.uid() and public.current_role() in ('student','farmer'));
create policy enrollments_update_owner_or_staff on public.enrollments for update using (student_id = auth.uid() or public.is_staff()) with check (student_id = auth.uid() or public.is_staff());
create policy assignments_select_related on public.assignments for select using (public.is_staff() or exists (select 1 from public.enrollments e where e.course_id = assignments.course_id and e.student_id = auth.uid()));
create policy assignments_insert_staff on public.assignments for insert with check (created_by = auth.uid() and public.is_staff());
create policy submissions_select_owner_or_staff on public.submissions for select using (student_id = auth.uid() or public.is_staff());
create policy submissions_insert_student on public.submissions for insert with check (student_id = auth.uid());
create policy submissions_update_staff on public.submissions for update using (public.is_staff()) with check (public.is_staff());
create policy internships_select_open_or_owner on public.internships for select using (is_open or company_id = auth.uid() or public.is_staff());
create policy internships_insert_company on public.internships for insert with check (company_id = auth.uid() and public.current_role() = 'company');
create policy internships_update_company on public.internships for update using (company_id = auth.uid() or public.is_staff()) with check (company_id = auth.uid() or public.is_staff());
create policy applications_select_owner_or_company on public.internship_applications for select using (student_id = auth.uid() or exists (select 1 from public.internships i where i.id = internship_id and i.company_id = auth.uid()) or public.is_staff());
create policy applications_insert_student on public.internship_applications for insert with check (student_id = auth.uid());
create policy applications_update_company_or_student on public.internship_applications for update using (student_id = auth.uid() or exists (select 1 from public.internships i where i.id = internship_id and i.company_id = auth.uid()) or public.is_staff());
create policy certificates_select_public on public.certificates for select using (true);
create policy certificates_insert_staff on public.certificates for insert with check (issued_by = auth.uid() and public.is_staff());
create policy crop_select_owner_or_staff on public.crop_analyses for select using (farmer_id = auth.uid() or public.is_staff());
create policy crop_insert_farmer on public.crop_analyses for insert with check (farmer_id = auth.uid() and public.current_role() = 'farmer');
create policy notifications_owner on public.notifications for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy activity_owner_or_staff on public.activity_events for select using (user_id = auth.uid() or public.is_staff());
create policy activity_insert_authenticated on public.activity_events for insert with check (user_id = auth.uid());
create policy file_owner_or_staff on public.file_uploads for all using (owner_id = auth.uid() or public.is_staff()) with check (owner_id = auth.uid() or public.is_staff());

insert into storage.buckets (id, name, public) values ('crop-images','crop-images',false) on conflict (id) do nothing;
create policy crop_storage_insert_own on storage.objects for insert to authenticated with check (bucket_id = 'crop-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy crop_storage_select_own on storage.objects for select to authenticated using (bucket_id = 'crop-images' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()));
