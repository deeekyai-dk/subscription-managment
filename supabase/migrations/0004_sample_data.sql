-- Fills a company with realistic sample data (Acme-style, matching the Figma
-- mock numbers in spirit) so a new workspace can be explored right away.
create or replace function public.load_sample_data(p_company uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  firsts text[] := array['Arjun','Meera','Rahul','Priya','Ananya','Vikram','Sneha','Karthik','Divya','Rohan','Aisha','Nikhil','Pooja','Siddharth','Kavya','Aditya','Neha','Varun','Isha','Manish','Riya','Amith','Farhan','Lakshmi','Tanvi','Harish','Sana','Gautam','Nisha','Yash','Zoya','Kiran','Deepak','Shreya','Arnav','Fatima','Rajesh','Swati','Omkar','Bhavna'];
  lasts text[] := array['Kumar','Shah','Joseph','Nair','Iyer','Menon','Reddy','Gupta','Sharma','Das','Khan','Pillai','Rao','Verma','Bose'];
  depts text[] := array['Engineering','Design','Marketing','Sales','Finance','HR','Operations','Support'];
  titles text[] := array['Engineer','Designer','Marketer','Account Executive','Accountant','HR Partner','Ops Lead','Support Agent'];
  dom text;
  i int;
  d int;
  emp_ids uuid[] := '{}';
  eid uuid;
  sid uuid;
  s record;
  m int;
  n int;
begin
  if not public.is_admin(p_company) then raise exception 'Only admins can load sample data'; end if;
  select coalesce(domain, 'example.com') into dom from public.companies where id = p_company;

  -- People
  for i in 1..40 loop
    d := 1 + (i % 8);
    insert into public.employees (company_id, full_name, email, department, title, status, start_date, end_date)
    values (
      p_company,
      firsts[i] || ' ' || lasts[1 + (i % 15)],
      lower(firsts[i]) || '@' || dom,
      depts[d],
      titles[d],
      case when i in (37, 38) then 'leaving' when i in (39, 40) then 'joining' else 'active' end,
      current_date - ((i * 23) % 900),
      case when i in (37, 38) then current_date + (i - 30) else null end
    )
    returning id into eid;
    emp_ids := emp_ids || eid;
  end loop;

  -- Subscriptions: name, vendor, category, plan, cycle, cost, seats, renewal offset (days), department
  for s in
    select * from (values
      ('Microsoft 365 Business', 'microsoft', 'Productivity & office', 'Business Standard', 'yearly', 1440000, 40, 14, 'Operations'),
      ('Adobe Creative Cloud', 'adobe', 'Design & creative', 'All Apps for teams', 'yearly', 1140000, 12, 6, 'Design'),
      ('Google Workspace', 'google', 'Productivity & office', 'Business Starter', 'yearly', 876000, 40, 49, 'Operations'),
      ('Slack Pro', 'slack', 'Communication', 'Pro', 'monthly', 36000, 40, 21, 'Operations'),
      ('Figma Professional', 'figma', 'Design & creative', 'Professional', 'monthly', 36000, 10, 21, 'Design'),
      ('Zoom Pro', 'zoom', 'Communication', 'Pro', 'monthly', 18400, 15, 38, 'Sales'),
      ('Notion Plus', 'notion', 'Productivity & office', 'Plus', 'monthly', 12800, 20, 60, 'Engineering'),
      ('Jira Software', 'jira', 'Developer & cloud', 'Standard', 'monthly', 9600, 18, 72, 'Engineering'),
      ('GitHub Team', 'github', 'Developer & cloud', 'Team', 'monthly', 14500, 18, 26, 'Engineering'),
      ('Canva Teams', 'canva', 'Design & creative', 'Teams', 'yearly', 96000, 8, 120, 'Marketing'),
      ('HubSpot Starter', 'hubspot', 'Marketing & analytics', 'Starter', 'monthly', 16500, 6, 18, 'Marketing'),
      ('Dropbox Business', 'dropbox', 'Productivity & office', 'Standard', 'monthly', 11200, 10, -5, 'Operations'),
      ('Miro Business', 'miro', 'Design & creative', 'Business', 'monthly', 8800, 12, 95, 'Design'),
      ('Zendesk Suite', 'zendesk', 'Communication', 'Team', 'monthly', 22400, 6, 11, 'Support'),
      ('1Password Teams', '1password', 'Security & IT', 'Teams', 'yearly', 54000, 40, 150, 'Operations'),
      ('Loom Business', 'loom', 'Communication', 'Business', 'monthly', 6400, 10, -12, 'Marketing')
    ) as t(name, vendor, category, plan, cycle, cost, seats, ren, dept)
  loop
    insert into public.subscriptions (company_id, name, vendor, category, plan, billing_cycle, cost, seats_total, renewal_date, department, owner_name, payment_method, created_at)
    values (p_company, s.name, s.vendor, s.category, s.plan, s.cycle, s.cost, s.seats, current_date + s.ren, s.dept,
            firsts[1 + (length(s.name) % 10)] || ' ' || lasts[1 + (length(s.name) % 15)],
            case when length(s.name) % 3 = 0 then 'Corporate Amex •• 4821' when length(s.name) % 3 = 1 then 'HDFC Visa •• 1190' else 'ICICI Mastercard •• 7731' end,
            now() - make_interval(days => 40 + (length(s.name) * 17) % 400))
    returning id into sid;

    -- Seats: give most licences out, leave some idle; usage dates make some look unused.
    n := least(s.seats - (s.seats / 5), 40);
    for i in 1..n loop
      insert into public.assignments (company_id, subscription_id, employee_id, assigned_at, last_used_at)
      values (p_company, sid, emp_ids[1 + ((i * 7 + length(s.name)) % 40)],
              now() - make_interval(days => 30 + i * 3),
              case when i % 6 = 0 then now() - make_interval(days => 45 + i) else now() - make_interval(days => i % 9) end)
      on conflict do nothing;
    end loop;

    -- Six months of invoices (monthly ones every month, yearly ones once).
    for m in 0..5 loop
      if s.cycle = 'monthly' or m = 3 then
        insert into public.invoices (company_id, subscription_id, number, amount, issued_on, due_on, paid_on, status, payment_method)
        values (p_company, sid,
                'INV-' || to_char(current_date - make_interval(months => m), 'YYMM') || '-' || lpad((abs(hashtext(s.name)) % 1000)::text, 3, '0'),
                case when s.cycle = 'monthly' then round(s.cost * (1 - m * 0.015)) else s.cost end,
                (date_trunc('month', current_date) - make_interval(months => m))::date + 2,
                (date_trunc('month', current_date) - make_interval(months => m))::date + 12,
                case when m = 0 and s.name in ('Zendesk Suite') then null when m = 0 and s.ren between 0 and 25 then null else (date_trunc('month', current_date) - make_interval(months => m))::date + 9 end,
                case when m = 0 and s.name in ('Zendesk Suite', 'Adobe Creative Cloud') then 'failed' when m = 0 and s.ren between 0 and 25 then 'upcoming' else 'paid' end,
                'Card');
      end if;
    end loop;
  end loop;

  insert into public.activity (company_id, kind, title, detail, created_at) values
    (p_company, 'add', 'Subscription assigned', 'Figma Professional → 3 employees', now() - interval '1 hour'),
    (p_company, 'done', 'Renewal complete', 'Google Workspace · ₹73,000', now() - interval '3 hours'),
    (p_company, 'remove', 'Employee removed', 'Riya · Slack Pro', now() - interval '7 hours'),
    (p_company, 'fail', 'Payment failed', 'Adobe Creative Cloud · ₹95,000', now() - interval '1 day'),
    (p_company, 'add', 'New employee added', 'Amith · Microsoft 365', now() - interval '26 hours');

  insert into public.access_requests (company_id, employee_id, tool_name, reason, status, created_at)
  values
    (p_company, emp_ids[3], 'Figma Professional', 'Need to review design files for the new onboarding', 'pending', now() - interval '2 hours'),
    (p_company, emp_ids[12], 'Notion Plus', 'Team wiki access', 'pending', now() - interval '5 hours'),
    (p_company, emp_ids[25], 'Zoom Pro', 'Client demos longer than 40 minutes', 'pending', now() - interval '1 day');

  update public.companies set monthly_budget = 450000 where id = p_company and monthly_budget = 0;
end;
$$;
revoke execute on function public.load_sample_data(uuid) from public, anon;
grant execute on function public.load_sample_data(uuid) to authenticated;

-- Removes everything except the people who are members of the workspace.
create or replace function public.clear_company_data(p_company uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin(p_company) then raise exception 'Only admins can clear data'; end if;
  delete from public.access_requests where company_id = p_company;
  delete from public.invoices where company_id = p_company;
  delete from public.assignments where company_id = p_company;
  delete from public.subscriptions where company_id = p_company;
  delete from public.employees where company_id = p_company and user_id is null;
  delete from public.activity where company_id = p_company;
end;
$$;
revoke execute on function public.clear_company_data(uuid) from public, anon;
grant execute on function public.clear_company_data(uuid) to authenticated;
