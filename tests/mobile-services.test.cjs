const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const babel=require('@babel/core');

function load(relative,mocks,extra={}){
  const code=babel.transformSync(fs.readFileSync(path.resolve(__dirname,'../apps/mobile/src',relative),'utf8'),{
    babelrc:false,configFile:false,plugins:['@babel/plugin-transform-modules-commonjs']
  }).code;
  const exports={};
  vm.runInNewContext(code,{exports,require:name=>{if(name in mocks)return mocks[name];throw Error('Unexpected import '+name)},console:{warn(){}},URL,URLSearchParams,process:{env:{}},...extra});
  return exports;
}
function api(client){
  return load('services/api.js',{
    '../lib/supabase':{supabase:client,requireSupabase(){if(!client)throw Error('Supabase não configurado');return client}},
    '../lib/authRedirect':{getAuthRedirectUrl:()=> 'veltrix://auth/callback'}
  });
}
test('Sem configuração, assinatura é segura e login informa erro',async()=>{
  const service=api(null);
  service.onAuthStateChange(()=>{}).data.subscription.unsubscribe();
  assert.equal((await service.loginUsuario('test@example.test','password')).success,false);
});
test('Sem sessão, inicialização termina sem consulta a perfil',async()=>{
  const result=await api({auth:{getSession:async()=>({data:{session:null},error:null})}}).getCurrentUser();
  assert.equal(result.success,true);
  assert.equal(result.data,null);
});
test('Cadastro preserva confirmação de e-mail e URL de retorno',async()=>{
  let input;
  const result=await api({auth:{signUp:async value=>{input=value;return {data:{user:{id:'u1',email:value.email},session:null}}}}}).addUsuario('Motorista','test@example.test','password');
  assert.equal(input.options.emailRedirectTo,'veltrix://auth/callback');
  assert.equal(result.data.needsEmailConfirmation,true);
  assert.equal(result.data.token,null);
});
test('Cadastro de veículo usa RPC atômico e preserva contrato das telas',async()=>{
  let args;
  const result=await api({rpc:async(name,params)=>{args={name,params};return {data:{id:'v1',model:'Civic',year:2025,obd2_code:'OBD123',is_active:true}}}}).addMeuCarro(' Civic ','2025',' OBD123 ');
  assert.equal(args.name,'add_active_vehicle');
  assert.equal(args.params.p_year,2025);
  assert.equal(result.data.user.modelo,'Civic');
  assert.equal(result.data.user.ano,'2025');
});
test('Leitura numérica inválida é recusada antes da gravação',async()=>{
  const service=api({auth:{getUser:async()=>({data:{user:{id:'u1'}}})},from(){throw Error('Não deve gravar')}});
  const result=await service.postRastreamento({vehicle_id:'v1',rpm:'inválido'});
  assert.equal(result.success,false);
  assert.match(result.error,/numérica inválida/);
});
test('Callback valida origem, recupera sessão e distingue recuperação de senha',()=>{
  const auth=load('lib/authRedirect.js',{'react-native':{Platform:{OS:'android'}},'expo-linking':{createURL:()=> 'veltrix://auth/callback'}});
  assert.equal(auth.parseAuthCallback('https://outro.test/#access_token=a&refresh_token=b'),null);
  assert.equal(auth.parseAuthCallback('veltrix://other/#access_token=a&refresh_token=b'),null);
  const result=auth.parseAuthCallback('veltrix://auth/callback#access_token=a&refresh_token=b&type=recovery');
  assert.equal(result.recovery,true);
  assert.equal(result.access_token,'a');
  assert.equal(auth.parseAuthCallback('veltrix://auth/callback'),null);
  assert.throws(()=>auth.parseAuthCallback('veltrix://auth/callback#error_description=Link%20expirado'),/Link expirado/);
});
