const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {PGlite}=require('@electric-sql/pglite');

test('Migrations: perfis, CRUD, isolamento RLS e troca atômica de veículo',async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  const first='11111111-1111-4111-8111-111111111111';
  const second='22222222-2222-4222-8222-222222222222';
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated, anon;
    grant execute on function auth.uid() to authenticated, anon;
    insert into auth.users(id,email) values ('${first}','before@example.test');
  `);
  const dir=path.resolve(__dirname,'../supabase/migrations');
  for(const name of fs.readdirSync(dir).filter(f=>f.endsWith('.sql')).sort()){
    await db.exec(fs.readFileSync(path.join(dir,name),'utf8'));
  }
  await db.query('insert into auth.users(id,email,raw_user_meta_data) values ($1,$2,$3)',[second,'after@example.test',JSON.stringify({full_name:'Outro motorista'})]);
  assert.equal((await db.query('select * from public.profiles')).rows.length,2,'backfill e trigger criam perfis');
  async function asUser(id){
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
    await db.exec('set role authenticated');
  }
  async function add(model,code){
    return (await db.query('select * from public.add_active_vehicle($1,2025,$2)',[model,code])).rows[0];
  }
  await asUser(first);
  assert.equal((await db.query('select * from public.profiles')).rows.length,1);
  const car1=await add('Primeiro carro','OBD_A');
  await assert.rejects(add('Inválido','?'));
  assert.equal((await db.query('select id from public.vehicles where is_active')).rows[0].id,car1.id,'falha não desativa veículo anterior');
  const car2=await add('Segundo carro','OBD_B');
  assert.equal((await db.query('select id from public.vehicles where is_active')).rows[0].id,car2.id);
  assert.equal((await db.query('select * from public.vehicles')).rows.length,2,'troca preserva veículo anterior');
  await assert.rejects(add('Duplicado','OBD_A'));
  assert.equal((await db.query('select id from public.vehicles where is_active')).rows[0].id,car2.id);
  await db.query("update public.profiles set color_mode='light',demo_mode=false where id=$1",[first]);
  assert.equal((await db.query('select color_mode from public.profiles')).rows[0].color_mode,'light');

  await asUser(second);
  assert.equal((await db.query('select * from public.vehicles')).rows.length,0);
  const otherCar=await add('Carro de outro usuário','OBD_C');
  await assert.rejects(db.query("insert into public.telemetry_readings(user_id,vehicle_id,rpm) values ($1,$2,1200)",[second,car2.id]));
  await assert.rejects(db.query("insert into public.diagnostic_events(user_id,vehicle_id,code,description) values ($1,$2,'P0300','Falha de ignição')",[second,car2.id]));
  assert.equal((await db.query('update public.vehicles set model=$1 where id=$2 returning id',['Invasão',car2.id])).rows.length,0);

  await asUser(first);
  await db.query('insert into public.telemetry_readings(user_id,vehicle_id,rpm,temperature) values ($1,$2,1800,85)',[first,car2.id]);
  await db.query("insert into public.diagnostic_events(user_id,vehicle_id,code,description,severity) values ($1,$2,'P0300','Falha de ignição','alto')",[first,car2.id]);
  await db.exec('update public.diagnostic_events set cleared_at=now()');
  assert.equal((await db.query('select * from public.diagnostic_events where cleared_at is null')).rows.length,0);
  await asUser(second);
  assert.equal((await db.query('select * from public.telemetry_readings')).rows.length,0);
  assert.equal((await db.query('select * from public.diagnostic_events')).rows.length,0);
  await asUser(first);
  await db.query('delete from public.vehicles where id=$1',[car2.id]);
  assert.equal((await db.query('select * from public.telemetry_readings')).rows.length,0,'cascade remove leituras do veículo excluído');
  await asUser(second);
  assert.equal((await db.query('select id from public.vehicles')).rows[0].id,otherCar.id,'exclusão não afeta outro usuário');
  await db.exec('reset role; set role anon');
  await assert.rejects(db.query('select * from public.profiles'));
  await assert.rejects(add('Anônimo','OBD_D'));
});
