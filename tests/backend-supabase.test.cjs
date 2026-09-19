const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {createApp}=require('../apps/backend/app');

const A='11111111-1111-4111-8111-111111111111';
const B='22222222-2222-4222-8222-222222222222';
const VA='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const VB='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function fakeSupabase(){
  const users={a:{id:A,email:'a@example.test'},b:{id:B,email:'b@example.test'}};
  const records={
    profiles:[{id:A,full_name:'Motorista A'},{id:B,full_name:'Motorista B'}],
    vehicles:[{id:VA,user_id:A,model:'Carro A',year:2026,obd2_code:'OBD_A',is_active:true},{id:VB,user_id:B,model:'Carro B',year:2025,obd2_code:'OBD_B',is_active:true}],
    telemetry_readings:[{id:'r-a',user_id:A,vehicle_id:VA,rpm:1000,captured_at:'2026-09-17T00:00:00Z'},{id:'r-b',user_id:B,vehicle_id:VB,rpm:2000,captured_at:'2026-09-17T00:00:00Z'}],
  };
  const calls=[];
  const createClient=token=>{
    const owner=users[token];
    calls.push({type:'client',token});
    return {
      auth:{
        async getUser(received){calls.push({type:'verify',token:received});return owner?{data:{user:owner},error:null}:{data:{user:null},error:{status:401}}},
        async signUp(values){calls.push({type:'signup',values});return {data:{user:users.a,session:null}}},
        async signInWithPassword(values){calls.push({type:'login',values});return values.password==='valid-password'?{data:{user:users.a,session:{access_token:'a',refresh_token:'refresh-a'}}}:{error:{status:400,code:'invalid_credentials'}}},
      },
      async rpc(name,values){calls.push({type:'rpc',token,name,values});return {data:records.vehicles.find(v=>v.user_id===owner?.id)}},
      from(table){
        const filters=[];let payload;
        const builder={
          select(){return builder},eq(key,value){filters.push([key,value]);return builder},
          order(){return builder},limit(){return builder},insert(value){payload=value;return builder},
          single(){return result(true)},maybeSingle(){return result(true)},
          then(resolve,reject){return result(false).then(resolve,reject)},
        };
        async function result(single){
          calls.push({type:payload?'insert':'select',token,table,filters:[...filters],payload});
          if(payload){
            if(payload.user_id!==owner?.id||!records.vehicles.some(v=>v.id===payload.vehicle_id&&v.user_id===owner?.id))return {data:null,error:{code:'42501'}};
            const row={id:'new-reading',captured_at:new Date().toISOString(),...payload};records[table].push(row);return {data:row,error:null};
          }
          // Intentionally do not simulate RLS here: verify explicit owner filtering too.
          const rows=records[table].filter(row=>filters.every(([key,value])=>row[key]===value));
          return {data:single?(rows[0]||null):rows,error:null};
        }
        return builder;
      },
    };
  };
  return {createClient,calls,records};
}
async function start(t){
  const fake=fakeSupabase();
  const server=createApp({createClient:fake.createClient}).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections()}));
  const base='http://127.0.0.1:'+server.address().port;
  const request=(route,token,body)=>fetch(base+route,{
    method:body===undefined?'GET':'POST',
    headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},
    ...(body===undefined?{}:{body:JSON.stringify(body)}),
  });
  return {...fake,request,base};
}
test('API recusa acesso sem token e token inválido',async t=>{
  const {request,calls}=await start(t);
  assert.equal((await request('/api/historico')).status,401);
  assert.equal((await request('/historico','invalid')).status,401);
  assert.equal(calls.filter(c=>c.type==='select').length,0);
  assert.ok(calls.some(c=>c.type==='verify'&&c.token==='invalid'));
});
test('API isola clientes e histórico em requisições simultâneas',async t=>{
  const {request,calls}=await start(t);
  const responses=await Promise.all([request('/historico','a'),request('/api/historico','b')]);
  const [a,b]=await Promise.all(responses.map(r=>r.json()));
  assert.deepEqual(a.map(x=>x.veiculo_id),[VA]);
  assert.deepEqual(b.map(x=>x.veiculo_id),[VB]);
  assert.ok(calls.some(c=>c.type==='select'&&c.token==='a'&&c.filters.some(([key,value])=>key==='user_id'&&value===A)));
});
test('API de usuário só retorna o perfil autenticado',async t=>{
  const {request}=await start(t);
  const result=await (await request('/api/usuario','a')).json();
  assert.equal(result.usuarios.length,1);
  assert.equal(result.usuarios[0].id,A);
});
test('API persiste telemetria com o usuário verificado, ignorando user_id enviado',async t=>{
  const {request,records}=await start(t);
  const response=await request('/rastreamento','a',{veiculo_id:VA,user_id:B,rpm:1800,temperatura:85,ignicao:true});
  assert.equal(response.status,200);
  const saved=records.telemetry_readings.at(-1);
  assert.equal(saved.user_id,A);
  assert.equal(saved.temperature,85);
  assert.equal((await response.json()).ok,true);
});
test('API propaga bloqueio RLS e valida valores antes de gravar',async t=>{
  const {request,records}=await start(t);
  assert.equal((await request('/api/rastreamento','a',{veiculo_id:VB,rpm:1000})).status,403);
  assert.equal((await request('/rastreamento','a',{veiculo_id:VA,rpm:'abc'})).status,400);
  assert.equal((await request('/rastreamento','a',{veiculo_id:1,rpm:1000})).status,400);
  assert.equal(records.telemetry_readings.length,2);
});
test('API preserva retorno de veículo e usa RPC transacional',async t=>{
  const {request,calls}=await start(t);
  assert.equal((await (await request('/api/meucarro','a')).json()).user.modelo,'Carro A');
  const response=await request('/api/meucarro/add','a',{modelo:'Carro A',ano:2026,cod_obd2:'OBD_A'});
  assert.equal(response.status,201);
  assert.ok(calls.some(c=>c.type==='rpc'&&c.name==='add_active_vehicle'&&c.token==='a'));
});
test('Cadastro preserva confirmação de e-mail e login usa Supabase Auth',async t=>{
  const {request,calls}=await start(t);
  const signup=await request('/api/usuario/add',null,{nome:'Motorista A',email:'A@example.test',senha:'valid-password'});
  assert.equal(signup.status,201);
  const created=await signup.json();
  assert.equal(created.needsEmailConfirmation,true);
  assert.equal(created.token,null);
  assert.equal((await request('/api/usuario/login',null,{email:'a@example.test',senha:'wrong'})).status,401);
  const login=await request('/api/usuario/login',null,{email:'a@example.test',senha:'valid-password'});
  assert.equal(login.status,200);
  assert.equal((await login.json()).token,'a');
  assert.equal(calls.find(c=>c.type==='signup').values.email,'a@example.test');
});
test('Rotas e páginas legadas permanecem disponíveis em desenvolvimento',async t=>{
  const {request}=await start(t);
  for(const route of ['/','/usuario','/usuario/add','/usuario/show/1','/usuario/edit/1','/meucarro','/meucarro/add','/monitoramento','/public/css/estilo.css'])assert.equal((await request(route)).status,200,route);
  const health=await (await request('/api/health')).json();assert.equal(health.database,'supabase');
  assert.equal((await request('/api/monitoramento','a')).status,200);
  assert.equal((await request('/api/dtc','a')).status,200);
});
