create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 2 and 80),
  color_mode text not null default 'dark' check (color_mode in ('dark', 'light')),
  demo_mode boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  model text not null check (char_length(trim(model)) between 2 and 80),
  year smallint not null check (year between 1886 and 2100),
  obd2_code text not null check (obd2_code ~ '^[A-Za-z0-9_-]{3,64}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, obd2_code)
);

create unique index vehicles_one_active_per_user_idx
  on public.vehicles (user_id)
  where is_active;
create index vehicles_user_created_idx on public.vehicles (user_id, created_at desc);

create table public.telemetry_readings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  rpm integer check (rpm between 0 and 20000),
  temperature numeric(5,2) check (temperature between -50 and 250),
  fuel_level numeric(5,2) check (fuel_level between 0 and 100),
  battery_voltage numeric(5,2) check (battery_voltage between 0 and 32),
  speed numeric(6,2) check (speed between 0 and 500),
  latitude numeric(9,6) check (latitude between -90 and 90),
  longitude numeric(9,6) check (longitude between -180 and 180),
  ignition boolean,
  captured_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index telemetry_vehicle_captured_idx
  on public.telemetry_readings (vehicle_id, captured_at desc);
create index telemetry_user_captured_idx
  on public.telemetry_readings (user_id, captured_at desc);

create table public.diagnostic_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  code text not null check (code ~ '^[PBCU][0-9A-F]{4}$'),
  description text not null check (char_length(description) between 3 and 500),
  severity text not null default 'informativo' check (severity in ('informativo', 'baixo', 'medio', 'alto', 'critico')),
  suggestion text check (suggestion is null or char_length(suggestion) <= 1000),
  detected_at timestamptz not null default now(),
  cleared_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (cleared_at is null or cleared_at >= detected_at)
);

create index diagnostic_active_vehicle_idx
  on public.diagnostic_events (vehicle_id, detected_at desc)
  where cleared_at is null;
create index diagnostic_user_detected_idx
  on public.diagnostic_events (user_id, detected_at desc);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();

create trigger vehicles_set_updated_at
before update on public.vehicles
for each row execute function private.set_updated_at();

create trigger diagnostic_events_set_updated_at
before update on public.diagnostic_events
for each row execute function private.set_updated_at();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  resolved_name text;
begin
  resolved_name := trim(coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  if char_length(resolved_name) not between 2 and 80 then
    resolved_name := left(coalesce(nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'Motorista'), 80);
  end if;
  if char_length(resolved_name) < 2 then
    resolved_name := 'Motorista';
  end if;
  insert into public.profiles (id, full_name)
  values (new.id, resolved_name);
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.telemetry_readings enable row level security;
alter table public.diagnostic_events enable row level security;

create policy profiles_select_own on public.profiles
for select to authenticated
using ((select auth.uid()) = id);

create policy profiles_update_own on public.profiles
for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy vehicles_select_own on public.vehicles
for select to authenticated
using ((select auth.uid()) = user_id);

create policy vehicles_insert_own on public.vehicles
for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy vehicles_update_own on public.vehicles
for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy vehicles_delete_own on public.vehicles
for delete to authenticated
using ((select auth.uid()) = user_id);

create policy telemetry_select_own on public.telemetry_readings
for select to authenticated
using ((select auth.uid()) = user_id);

create policy telemetry_insert_own on public.telemetry_readings
for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.user_id = (select auth.uid())
  )
);

create policy telemetry_update_own on public.telemetry_readings
for update to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.user_id = (select auth.uid())
  )
);

create policy telemetry_delete_own on public.telemetry_readings
for delete to authenticated
using ((select auth.uid()) = user_id);

create policy diagnostics_select_own on public.diagnostic_events
for select to authenticated
using ((select auth.uid()) = user_id);

create policy diagnostics_insert_own on public.diagnostic_events
for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.user_id = (select auth.uid())
  )
);

create policy diagnostics_update_own on public.diagnostic_events
for update to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.user_id = (select auth.uid())
  )
);

create policy diagnostics_delete_own on public.diagnostic_events
for delete to authenticated
using ((select auth.uid()) = user_id);

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.vehicles to authenticated;
grant select, insert, update, delete on public.telemetry_readings to authenticated;
grant select, insert, update, delete on public.diagnostic_events to authenticated;

revoke all on public.profiles, public.vehicles, public.telemetry_readings, public.diagnostic_events from anon;
