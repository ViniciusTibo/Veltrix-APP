-- Additive migration: preserves the existing tables, policies and records.
-- Backfill profiles for accounts created before the original auth trigger.
insert into public.profiles (id, full_name)
select u.id,
  case when char_length(trim(coalesce(u.raw_user_meta_data->>'full_name', ''))) between 2 and 80
    then trim(u.raw_user_meta_data->>'full_name')
    else 'Motorista' end
from auth.users u
on conflict (id) do nothing;

-- Serialize garage changes per user and roll back everything on failure.
create or replace function public.add_active_vehicle(p_model text, p_year integer, p_obd2_code text)
returns public.vehicles
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  created public.vehicles;
begin
  if owner_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  perform 1 from public.profiles where id = owner_id for update;
  update public.vehicles set is_active = false where user_id = owner_id and is_active;
  insert into public.vehicles (user_id, model, year, obd2_code, is_active)
  values (owner_id, trim(p_model), p_year, trim(p_obd2_code), true)
  returning * into created;
  return created;
end;
$$;
revoke all on function public.add_active_vehicle(text, integer, text) from public, anon;
grant execute on function public.add_active_vehicle(text, integer, text) to authenticated;

-- Full index also covers the vehicle FK for resolved diagnostic events.
create index if not exists diagnostic_vehicle_idx on public.diagnostic_events (vehicle_id);
