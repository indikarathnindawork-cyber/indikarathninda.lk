-- LMS 2027/2028 cohorts, durable student profiles, and mixed learning resources.
alter table public.students add column if not exists exam_year text not null default '2028';
alter table public.students drop constraint if exists students_exam_year_check;
alter table public.students add constraint students_exam_year_check check (exam_year in ('2027','2028'));

alter table public.courses add column if not exists resource_type text not null default 'video';
alter table public.courses add column if not exists resource_url text;
alter table public.courses add column if not exists thumbnail_url text;
alter table public.courses drop constraint if exists courses_resource_type_check;
alter table public.courses add constraint courses_resource_type_check
  check (resource_type in ('video','pdf','image','link'));

-- Keep student records in the existing students table when a learner registers.
-- The auth metadata is captured even when email confirmation is enabled.
create or replace function public.sync_lms_student_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.students (id, full_name, email, whatsapp_number, exam_year)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    coalesce(new.raw_user_meta_data->>'whatsapp_number', ''),
    case when new.raw_user_meta_data->>'exam_year' in ('2027','2028')
      then new.raw_user_meta_data->>'exam_year' else '2028' end
  )
  on conflict (id) do update set
    full_name = coalesce(nullif(excluded.full_name, ''), public.students.full_name),
    email = coalesce(excluded.email, public.students.email),
    whatsapp_number = coalesce(nullif(excluded.whatsapp_number, ''), public.students.whatsapp_number),
    exam_year = coalesce(excluded.exam_year, public.students.exam_year);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_lms_profile on auth.users;
create trigger on_auth_user_created_lms_profile
  after insert on auth.users
  for each row execute procedure public.sync_lms_student_profile();

-- Existing student profiles keep their details; only missing/invalid cohort values are normalized.
update public.students set exam_year = '2028'
where exam_year is null or exam_year not in ('2027','2028');
