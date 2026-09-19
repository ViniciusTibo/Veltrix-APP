const path = require('node:path');
const {createClient} = require('@supabase/supabase-js');
require('dotenv').config({path:path.resolve(__dirname,'../../../.env'),quiet:true});

function getConfiguration() {
  const url=process.env.SUPABASE_URL?.trim();
  const key=process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
  if(!url||!key)throw new Error('Preencha SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY no .env da raiz.');
  if(!['http:','https:'].includes(new URL(url).protocol))throw new Error('SUPABASE_URL inválida.');
  if(!key.startsWith('sb_publishable_')){
    let role;
    try{role=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString()).role}catch{}
    if(role!=='anon')throw new Error('Use chave publishable ou anon; não use secret/service_role neste backend.');
  }
  return {url,key};
}
function createSupabaseClient(accessToken){
  const {url,key}=getConfiguration();
  // Um cliente por requisição: nenhuma sessão é compartilhada entre usuários.
  return createClient(url,key,{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
    global:{
      ...(accessToken?{headers:{Authorization:'Bearer '+accessToken}}:{}),
      fetch:(input,init={})=>fetch(input,{...init,signal:init.signal?AbortSignal.any([init.signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)}),
    },
  });
}
module.exports={createSupabaseClient,getConfiguration};
