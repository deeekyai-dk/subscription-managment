-- Money saved through Subnex is logged in activity with kind 'saved' and a yearly amount.
alter table public.activity add column if not exists amount numeric;

-- Sample data also gets a few past savings so the tracker has history.
alter function public.load_sample_data(uuid) rename to load_sample_core;
revoke execute on function public.load_sample_core(uuid) from public, anon, authenticated;

create or replace function public.load_sample_data(p_company uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.load_sample_core(p_company);
  insert into public.activity (company_id, kind, title, detail, amount, created_at) values
    (p_company, 'saved', 'Reclaimed 12 Zoom seats', 'IT team', 43200, now() - interval '9 days'),
    (p_company, 'saved', 'Cancelled duplicate Asana', 'Finance', 36000, now() - interval '18 days'),
    (p_company, 'saved', 'Downgraded Notion to Plus', 'Ops', 18600, now() - interval '26 days'),
    (p_company, 'saved', 'Removed seats of 4 leavers', 'HR', 14800, now() - interval '62 days'),
    (p_company, 'saved', 'Moved Canva to yearly billing', 'Marketing', 12000, now() - interval '95 days'),
    (p_company, 'saved', 'Cancelled unused Vimeo', 'Marketing', 9600, now() - interval '140 days');
end;
$$;
revoke execute on function public.load_sample_data(uuid) from public, anon;
grant execute on function public.load_sample_data(uuid) to authenticated;
