-- Adds an optional PDF resource URL to each course.
-- Apply this migration to the Supabase database before using PDF links in Admin.
alter table public.courses
  add column if not exists pdf_url text;
