-- Subnex core schema: companies, members, invites, employees, subscriptions,
-- assignments, invoices, activity, access requests. Every company-owned row is
-- protected by row level security through public.is_member().

create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  current_company_id uuid,
  created_at timestamptz not null default now()
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  domain text,
  industry text,
  auto_join boolean not null default true,
  join_code text not null unique,
  invite_token text not null unique default encode(gen_random_bytes(6), 'hex'),
  setup jsonb not null default '{}'::jsonb,
  monthly_budget numeric not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index companies_domain_idx on public.companies (lower(domain));

alter table public.profiles
  add constraint profiles_company_fk foreign key (current_company_id)
  references public.companies(id) on delete set null;

create type public.member_role as enum ('owner', 'admin', 'finance', 'manager', 'employee');
create type public.member_status as enum ('active', 'pending');

create table public.members (
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null default 'employee',
  status public.member_status not null default 'active',
  requested_role public.member_role,
  full_name text,
  email text,
  joined_via text,
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);
create index members_user_idx on public.members (user_id);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  email text not null,
  full_name text,
  role public.member_role not null default 'employee',
  token text not null unique default encode(gen_random_bytes(12), 'hex'),
  invited_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now()
);
create index invites_company_idx on public.invites (company_id);

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  full_name text not null,
  email text,
  department text,
  title text,
  status text not null default 'active' check (status in ('active', 'joining', 'leaving', 'left')),
  start_date date,
  end_date date,
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index employees_company_idx on public.employees (company_id);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  vendor text,
  category text,
  plan text,
  billing_cycle text not null default 'monthly' check (billing_cycle in ('monthly', 'yearly')),
  cost numeric not null default 0,
  currency text not null default 'INR',
  seats_total integer not null default 1,
  renewal_date date,
  status text not null default 'active' check (status in ('active', 'cancelled', 'trial')),
  auto_renew boolean not null default true,
  department text,
  owner_name text,
  payment_method text,
  notes text,
  created_at timestamptz not null default now()
);
create index subscriptions_company_idx on public.subscriptions (company_id);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  employee_id uuid not null references public.employees(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  last_used_at timestamptz,
  unique (subscription_id, employee_id)
);
create index assignments_company_idx on public.assignments (company_id);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  number text,
  amount numeric not null default 0,
  issued_on date not null default current_date,
  due_on date,
  paid_on date,
  status text not null default 'upcoming' check (status in ('paid', 'upcoming', 'failed')),
  payment_method text,
  created_at timestamptz not null default now()
);
create index invoices_company_idx on public.invoices (company_id);

create table public.activity (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  kind text not null default 'info',
  title text not null,
  detail text,
  actor uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index activity_company_idx on public.activity (company_id, created_at desc);

create table public.access_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  employee_id uuid references public.employees(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete cascade,
  tool_name text,
  reason text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  requested_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index access_requests_company_idx on public.access_requests (company_id);

-- ---------- helpers ----------

create or replace function public.is_member(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.members
    where company_id = cid and user_id = auth.uid() and status = 'active'
  );
$$;

create or replace function public.is_admin(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.members
    where company_id = cid and user_id = auth.uid() and status = 'active'
      and role in ('owner', 'admin')
  );
$$;

-- ---------- row level security ----------

alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.members enable row level security;
alter table public.invites enable row level security;
alter table public.employees enable row level security;
alter table public.subscriptions enable row level security;
alter table public.assignments enable row level security;
alter table public.invoices enable row level security;
alter table public.activity enable row level security;
alter table public.access_requests enable row level security;

create policy "own profile" on public.profiles for all
  using (id = auth.uid()) with check (id = auth.uid());

create policy "members read company" on public.companies for select
  using (public.is_member(id));
create policy "admins update company" on public.companies for update
  using (public.is_admin(id)) with check (public.is_admin(id));

create policy "read own and company members" on public.members for select
  using (user_id = auth.uid() or public.is_member(company_id));
create policy "admins manage members" on public.members for update
  using (public.is_admin(company_id)) with check (public.is_admin(company_id));
create policy "admins remove members" on public.members for delete
  using (public.is_admin(company_id) or user_id = auth.uid());

create policy "admins manage invites" on public.invites for all
  using (public.is_admin(company_id)) with check (public.is_admin(company_id));

do $$
declare t text;
begin
  foreach t in array array['employees','subscriptions','assignments','invoices','activity','access_requests'] loop
    execute format('create policy "members read" on public.%I for select using (public.is_member(company_id))', t);
    execute format('create policy "members insert" on public.%I for insert with check (public.is_member(company_id))', t);
    execute format('create policy "members update" on public.%I for update using (public.is_member(company_id)) with check (public.is_member(company_id))', t);
    execute format('create policy "members delete" on public.%I for delete using (public.is_member(company_id))', t);
  end loop;
end $$;

-- ---------- profile on sign up ----------

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'), new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
