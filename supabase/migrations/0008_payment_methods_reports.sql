-- Cards and accounts used to pay for software. Labels only: brand, last 4 digits and expiry.
-- Full card numbers and CVVs are never stored.
create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  label text not null,
  kind text not null default 'card' check (kind in ('card', 'upi', 'bank')),
  brand text,
  last4 text check (last4 is null or last4 ~ '^[0-9]{4}$'),
  holder text,
  exp_month int check (exp_month between 1 and 12),
  exp_year int,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index payment_methods_company_idx on public.payment_methods (company_id);
alter table public.payment_methods enable row level security;
create policy "members read payment methods" on public.payment_methods for select using (public.is_member(company_id));
create policy "members manage payment methods" on public.payment_methods for all
  using (public.is_member(company_id)) with check (public.is_member(company_id));

create or replace function public.load_sample_data(p_company uuid)
returns void language plpgsql security definer set search_path = public as $$
declare cname text;
begin
  perform public.load_sample_core(p_company);
  select name into cname from public.companies where id = p_company;
  insert into public.activity (company_id, kind, title, detail, amount, created_at) values
    (p_company, 'saved', 'Reclaimed 12 Zoom seats', 'IT team', 43200, now() - interval '9 days'),
    (p_company, 'saved', 'Cancelled duplicate Asana', 'Finance', 36000, now() - interval '18 days'),
    (p_company, 'saved', 'Downgraded Notion to Plus', 'Ops', 18600, now() - interval '26 days'),
    (p_company, 'saved', 'Removed seats of 4 leavers', 'HR', 14800, now() - interval '62 days'),
    (p_company, 'saved', 'Moved Canva to yearly billing', 'Marketing', 12000, now() - interval '95 days'),
    (p_company, 'saved', 'Cancelled unused Vimeo', 'Marketing', 9600, now() - interval '140 days');
  insert into public.payment_methods (company_id, label, kind, brand, last4, holder, exp_month, exp_year, is_default) values
    (p_company, 'HDFC Visa •• 1190', 'card', 'visa', '1190', cname, 8, extract(year from now())::int + 2, true),
    (p_company, 'Corporate Amex •• 4821', 'card', 'amex', '4821', cname, 3, extract(year from now())::int + 1, false),
    (p_company, 'ICICI Mastercard •• 7731', 'card', 'mastercard', '7731', cname, 11, extract(year from now())::int + 3, false);
  insert into public.reports (company_id, name, template, format, owner_name, last_run_at, schedule, recipients, enabled) values
    (p_company, 'Q3 spend review', 'spend', 'pdf', 'Adil Rahman', now() - interval '5 days', null, null, false),
    (p_company, 'Unused seats by team', 'usage', 'csv', 'Riya Menon', now() - interval '7 days', null, null, false),
    (p_company, 'Renewals next quarter', 'renewals', 'csv', 'Sara Thomas', now() - interval '23 days', null, null, false),
    (p_company, 'Monthly spend summary', 'spend', 'pdf', 'Adil Rahman', now() - interval '16 days', 'monthly', 'Finance team', true),
    (p_company, 'Weekly renewals digest', 'renewals', 'csv', 'Adil Rahman', now() - interval '3 days', 'weekly', 'Adil, Sara', true),
    (p_company, 'Idle seats alert', 'leakage', 'csv', 'Riya Menon', null, 'weekly', 'Team leads', false);
end;
$$;
revoke execute on function public.load_sample_data(uuid) from public, anon;
grant execute on function public.load_sample_data(uuid) to authenticated;

create or replace function public.clear_company_data(p_company uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin(p_company) then raise exception 'Only admins can clear data'; end if;
  delete from public.payment_methods where company_id = p_company;
  delete from public.reports where company_id = p_company;
  delete from public.access_requests where company_id = p_company;
  delete from public.assignments where company_id = p_company;
  delete from public.invoices where company_id = p_company;
  delete from public.subscriptions where company_id = p_company;
  delete from public.employees where company_id = p_company and user_id is null;
  delete from public.activity where company_id = p_company;
end;
$$;
revoke execute on function public.clear_company_data(uuid) from public, anon;
grant execute on function public.clear_company_data(uuid) to authenticated;

-- Saved and scheduled reports.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  template text not null check (template in ('spend', 'usage', 'renewals', 'leakage', 'employees', 'invoices')),
  format text not null default 'csv' check (format in ('csv', 'pdf')),
  owner_name text,
  last_run_at timestamptz,
  schedule text check (schedule in ('daily', 'weekly', 'monthly')),
  recipients text,
  enabled boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index reports_company_idx on public.reports (company_id);
alter table public.reports enable row level security;
create policy "members read reports" on public.reports for select using (public.is_member(company_id));
create policy "members manage reports" on public.reports for all
  using (public.is_member(company_id)) with check (public.is_member(company_id));
