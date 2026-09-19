-- Execute no SQL Editor como postgres. Toda alteração é desfeita no final.

begin;
select set_config('veltrix.verify_owner',gen_random_uuid()::text,true),
       set_config('veltrix.verify_other',gen_random_uuid()::text,true);
insert into auth.users(id,email,raw_user_meta_data)
select current_setting('veltrix.verify_owner')::uuid,
       'veltrix-test-'||current_setting('veltrix.verify_owner')||'@example.invalid',
       '{"full_name":"Verificação temporária A"}'::jsonb
union all
select current_setting('veltrix.verify_other')::uuid,
       'veltrix-test-'||current_setting('veltrix.verify_other')||'@example.invalid',
       '{"full_name":"Verificação temporária B"}'::jsonb;
select set_config('request.jwt.claim.sub',current_setting('veltrix.verify_owner'),true);
set local role authenticated;
do $verify$
declare v public.vehicles; total integer;
begin
  select count(*) into total from public.profiles;
  if total <> 1 then raise exception 'Perfil/RLS falhou'; end if;
  select * into v from public.add_active_vehicle('Teste transacional',2026,'VERIFY_A');
  perform set_config('veltrix.verify_vehicle',v.id::text,true);
  begin
    perform public.add_active_vehicle('Falha esperada',2026,'?');
    raise exception 'Cadastro inválido deveria falhar';
  exception when check_violation then null;
  end;
  if not exists(select 1 from public.vehicles where id=v.id and is_active) then
    raise exception 'Rollback do veículo falhou';
  end if;
  insert into public.telemetry_readings(user_id,vehicle_id,rpm,temperature)
    values (auth.uid(),v.id,1800,85);
  insert into public.diagnostic_events(user_id,vehicle_id,code,description,severity)
    values (auth.uid(),v.id,'P0300','Teste temporário de diagnóstico','alto');
  update public.profiles set color_mode='light' where id=auth.uid();
  update public.diagnostic_events set cleared_at=now() where vehicle_id=v.id;
end;
$verify$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('veltrix.verify_other'),true);
set local role authenticated;
do $verify$
begin
  if exists(select 1 from public.vehicles)
    or exists(select 1 from public.telemetry_readings)
    or exists(select 1 from public.diagnostic_events) then
    raise exception 'Isolamento entre contas falhou';
  end if;
  begin
    insert into public.telemetry_readings(user_id,vehicle_id,rpm)
      values(auth.uid(),current_setting('veltrix.verify_vehicle')::uuid,900);
    raise exception 'Gravação cruzada deveria falhar';
  exception when insufficient_privilege then null;
  end;
end;
$verify$;
reset role;
set local role anon;
do $verify$
begin
  begin
    perform 1 from public.profiles;
    raise exception 'Acesso anônimo deveria falhar';
  exception when insufficient_privilege then null;
  end;
end;
$verify$;
reset role;
select 'OK: trigger de perfil, RPC, rollback, telemetria, DTC, preferências, RLS e bloqueio anônimo' as verification;
rollback;
