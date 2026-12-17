-- RPCs for the sign-up / company-join flow. They run as definer so a user who
-- is not yet a member can create, find or join a company without broad access.

create or replace function public.email_domain(e text)
returns text language sql immutable as $$
  select lower(split_part(coalesce(e, ''), '@', 2));
$$;

create or replace function public.is_public_domain(d text)
returns boolean language sql immutable as $$
  select lower(d) = any (array['gmail.com','googlemail.com','yahoo.com','outlook.com','hotmail.com',
    'live.com','icloud.com','me.com','proton.me','protonmail.com','aol.com','yandex.com','zoho.com','gmx.com','rediffmail.com']);
$$;

create or replace function public.new_join_code(company_name text)
returns text language plpgsql volatile as $$
declare
  prefix text := upper(left(regexp_replace(coalesce(company_name, 'TEAM'), '[^A-Za-z]', '', 'g') || 'TEAM', 4));
  code text;
begin
  loop
    code := prefix || '-' || lpad((floor(random() * 10000))::int::text, 4, '0');
    exit when not exists (select 1 from public.companies where join_code = code);
  end loop;
  return code;
end;
$$;

create or replace function public.create_company(p_name text, p_domain text, p_industry text, p_auto_join boolean)
returns public.companies language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  u record;
  c public.companies;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select email, coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name') as full_name
    into u from auth.users where id = uid;

  insert into public.companies (name, domain, industry, auto_join, join_code, created_by)
  values (trim(p_name), nullif(lower(trim(p_domain)), ''), p_industry, coalesce(p_auto_join, true),
          public.new_join_code(p_name), uid)
  returning * into c;

  insert into public.members (company_id, user_id, role, status, full_name, email, joined_via)
  values (c.id, uid, 'owner', 'active', u.full_name, u.email, 'created');

  insert into public.employees (company_id, full_name, email, status, start_date, user_id, title)
  values (c.id, coalesce(u.full_name, split_part(u.email, '@', 1)), u.email, 'active', current_date, uid, 'Workspace admin');

  update public.profiles set current_company_id = c.id where id = uid;

  insert into public.activity (company_id, kind, title, detail, actor)
  values (c.id, 'add', 'Workspace created', c.name, uid);
  return c;
end;
$$;

-- Company that matches the signed-in user's email domain (only the safe fields).
create or replace function public.find_company_for_me()
returns table (id uuid, name text, domain text, member_count bigint, admin_names text[], auto_join boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.name, c.domain,
    (select count(*) from public.members m where m.company_id = c.id and m.status = 'active'),
    array(select coalesce(m.full_name, m.email) from public.members m
          where m.company_id = c.id and m.status = 'active' and m.role in ('owner','admin') limit 3),
    c.auto_join
  from public.companies c, auth.users u
  where u.id = auth.uid()
    and not public.is_public_domain(public.email_domain(u.email))
    and lower(c.domain) = public.email_domain(u.email)
    and c.auto_join
  order by c.created_at
  limit 1;
$$;

create or replace function public.lookup_join_code(p_code text)
returns table (id uuid, name text, domain text, member_count bigint)
language sql stable security definer set search_path = public as $$
  select c.id, c.name, c.domain,
    (select count(*) from public.members m where m.company_id = c.id and m.status = 'active')
  from public.companies c
  where upper(replace(c.join_code, '-', '')) = upper(replace(trim(p_code), '-', ''))
  limit 1;
$$;

create or replace function public._join(cid uuid, p_status public.member_status, p_via text, p_role public.member_role)
returns void language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  u record;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select email, coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name') as full_name
    into u from auth.users where id = uid;
  insert into public.members (company_id, user_id, role, status, full_name, email, joined_via)
  values (cid, uid, p_role, p_status, u.full_name, u.email, p_via)
  on conflict (company_id, user_id) do update
    set status = case when public.members.status = 'active' then 'active'::public.member_status else excluded.status end,
        joined_via = excluded.joined_via;
  update public.profiles set current_company_id = cid where id = uid;
  if p_status = 'active' then
    if not exists (select 1 from public.employees where company_id = cid and user_id = uid) then
      insert into public.employees (company_id, full_name, email, status, start_date, user_id)
      values (cid, coalesce(u.full_name, split_part(u.email, '@', 1)), u.email, 'joining', current_date, uid);
    end if;
    insert into public.activity (company_id, kind, title, detail, actor)
    values (cid, 'add', 'New member joined', coalesce(u.full_name, u.email), uid);
  else
    insert into public.activity (company_id, kind, title, detail, actor)
    values (cid, 'info', 'Request to join', coalesce(u.full_name, u.email), uid);
  end if;
end;
$$;
revoke execute on function public._join(uuid, public.member_status, text, public.member_role) from public, anon, authenticated;

create or replace function public.join_with_code(p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  select id into cid from public.lookup_join_code(p_code);
  if cid is null then raise exception 'That code does not match any company'; end if;
  perform public._join(cid, 'active', 'code', 'employee');
  return cid;
end;
$$;

create or replace function public.request_to_join(p_company uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.find_company_for_me() f where f.id = p_company) then
    raise exception 'Your email domain does not match this company';
  end if;
  perform public._join(p_company, 'pending', 'domain', 'employee');
end;
$$;

create or replace function public.get_invite(p_token text)
returns table (company_id uuid, company_name text, domain text, member_count bigint, email text, full_name text,
               role public.member_role, inviter text, expired boolean, accepted boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.name, c.domain,
    (select count(*) from public.members m where m.company_id = c.id and m.status = 'active'),
    i.email, i.full_name, i.role,
    (select coalesce(m.full_name, m.email) from public.members m where m.user_id = i.invited_by and m.company_id = c.id),
    i.expires_at < now(), i.accepted_at is not null
  from public.invites i join public.companies c on c.id = i.company_id
  where i.token = p_token;
$$;

create or replace function public.get_invite_link(p_token text)
returns table (company_id uuid, company_name text, domain text, member_count bigint)
language sql stable security definer set search_path = public as $$
  select c.id, c.name, c.domain,
    (select count(*) from public.members m where m.company_id = c.id and m.status = 'active')
  from public.companies c where c.invite_token = p_token;
$$;

create or replace function public.accept_invite(p_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  i public.invites;
  cid uuid;
begin
  select * into i from public.invites where token = p_token;
  if found then
    if i.expires_at < now() then raise exception 'This invite has expired. Ask your admin for a new one.'; end if;
    perform public._join(i.company_id, 'active', 'invite', i.role);
    update public.members set role = i.role where company_id = i.company_id and user_id = auth.uid() and role = 'employee';
    update public.invites set accepted_at = now() where id = i.id;
    return i.company_id;
  end if;
  select id into cid from public.companies where invite_token = p_token;
  if cid is null then raise exception 'This invite link is not valid'; end if;
  perform public._join(cid, 'active', 'link', 'employee');
  return cid;
end;
$$;

create or replace function public.set_my_role(p_company uuid, p_role public.member_role)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_role in ('owner', 'admin') then
    update public.members set requested_role = 'admin'
      where company_id = p_company and user_id = auth.uid();
  else
    update public.members set role = p_role
      where company_id = p_company and user_id = auth.uid() and role not in ('owner', 'admin');
  end if;
end;
$$;

create or replace function public.cancel_join_request(p_company uuid)
returns void language sql security definer set search_path = public as $$
  delete from public.members where company_id = p_company and user_id = auth.uid() and status = 'pending';
$$;

create or replace function public.approve_member(p_company uuid, p_user uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare m public.members;
begin
  if not public.is_admin(p_company) then raise exception 'Only admins can approve members'; end if;
  select * into m from public.members where company_id = p_company and user_id = p_user;
  if not found then return; end if;
  if p_approve then
    update public.members set status = 'active' where company_id = p_company and user_id = p_user;
    if not exists (select 1 from public.employees where company_id = p_company and user_id = p_user) then
      insert into public.employees (company_id, full_name, email, status, start_date, user_id)
      values (p_company, coalesce(m.full_name, split_part(m.email, '@', 1)), m.email, 'joining', current_date, p_user);
    end if;
    insert into public.activity (company_id, kind, title, detail, actor)
    values (p_company, 'add', 'Member approved', coalesce(m.full_name, m.email), auth.uid());
  else
    delete from public.members where company_id = p_company and user_id = p_user and status = 'pending';
  end if;
end;
$$;

create or replace function public.my_memberships()
returns table (company_id uuid, company_name text, domain text, role public.member_role, status public.member_status,
               requested_role public.member_role, member_count bigint, setup jsonb, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id, c.name, c.domain, m.role, m.status, m.requested_role,
    (select count(*) from public.members x where x.company_id = c.id and x.status = 'active'),
    case when m.status = 'active' then c.setup else '{}'::jsonb end, m.created_at
  from public.members m join public.companies c on c.id = m.company_id
  where m.user_id = auth.uid()
  order by m.created_at;
$$;

grant execute on function public.create_company(text, text, text, boolean) to authenticated;
grant execute on function public.find_company_for_me() to authenticated;
grant execute on function public.lookup_join_code(text) to authenticated;
grant execute on function public.join_with_code(text) to authenticated;
grant execute on function public.request_to_join(uuid) to authenticated;
grant execute on function public.get_invite(text) to anon, authenticated;
grant execute on function public.get_invite_link(text) to anon, authenticated;
grant execute on function public.accept_invite(text) to authenticated;
grant execute on function public.set_my_role(uuid, public.member_role) to authenticated;
grant execute on function public.cancel_join_request(uuid) to authenticated;
grant execute on function public.approve_member(uuid, uuid, boolean) to authenticated;
grant execute on function public.my_memberships() to authenticated;
