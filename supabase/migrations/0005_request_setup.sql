-- Access requests go pending -> approved -> done (seat set up), or rejected.
alter table public.access_requests drop constraint if exists access_requests_status_check;
alter table public.access_requests add constraint access_requests_status_check
  check (status in ('pending', 'approved', 'rejected', 'done'));
alter table public.access_requests add column if not exists decided_at timestamptz;
