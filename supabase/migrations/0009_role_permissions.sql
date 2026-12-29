-- Who can change company data.
-- Everyone in a company can read it. Owners, admins, finance and managers can add, edit and delete.
-- Employees can only ask for access to a tool. Activity history can only be edited by admins.

create or replace function public.can_edit(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.members
    where company_id = cid and user_id = auth.uid() and status = 'active'
      and role in ('owner', 'admin', 'finance', 'manager')
  );
$$;
revoke execute on function public.can_edit(uuid) from public, anon;
grant execute on function public.can_edit(uuid) to authenticated;

do $$
declare t text;
begin
  foreach t in array array['subscriptions', 'employees', 'assignments', 'invoices'] loop
    execute format('drop policy if exists "members insert" on public.%I', t);
    execute format('drop policy if exists "members update" on public.%I', t);
    execute format('drop policy if exists "members delete" on public.%I', t);
  end loop;
  foreach t in array array['subscriptions', 'employees', 'assignments', 'invoices', 'payment_methods', 'reports'] loop
    execute format('create policy "editors insert" on public.%I for insert with check (public.can_edit(company_id))', t);
    execute format('create policy "editors update" on public.%I for update using (public.can_edit(company_id)) with check (public.can_edit(company_id))', t);
    execute format('create policy "editors delete" on public.%I for delete using (public.can_edit(company_id))', t);
  end loop;
end $$;

drop policy if exists "members manage payment methods" on public.payment_methods;
drop policy if exists "members manage reports" on public.reports;

-- Access requests: anyone in the company can ask; editors approve, decline or delete.
drop policy if exists "members update" on public.access_requests;
drop policy if exists "members delete" on public.access_requests;
create policy "editors update" on public.access_requests for update using (public.can_edit(company_id)) with check (public.can_edit(company_id));
create policy "editors delete" on public.access_requests for delete using (public.can_edit(company_id));

-- Activity: anyone in the company can add an entry; only admins can change or remove history.
drop policy if exists "members update" on public.activity;
drop policy if exists "members delete" on public.activity;
create policy "admins update" on public.activity for update using (public.is_admin(company_id)) with check (public.is_admin(company_id));
create policy "admins delete" on public.activity for delete using (public.is_admin(company_id));

-- People can no longer give themselves an editing role. Finance, manager and admin
-- are saved as a request for an admin to approve in Settings > Members.
create or replace function public.set_my_role(p_company uuid, p_role public.member_role)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_role = 'employee' then
    update public.members set requested_role = null
      where company_id = p_company and user_id = auth.uid();
  else
    update public.members set requested_role = case when p_role = 'owner' then 'admin'::public.member_role else p_role end
      where company_id = p_company and user_id = auth.uid() and role not in ('owner', 'admin');
  end if;
end;
$$;
