const fs=require('node:fs');
const path=require('node:path');
const dotenv=require('dotenv');
const {createClient}=require('@supabase/supabase-js');

async function main(){
  const envPath=path.resolve(__dirname,'../apps/mobile/.env');
  const local=fs.existsSync(envPath)?dotenv.parse(fs.readFileSync(envPath)):{};
  const url=process.env.EXPO_PUBLIC_SUPABASE_URL||local.EXPO_PUBLIC_SUPABASE_URL;
  const key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY||local.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key)throw new Error('Preencha apps/mobile/.env com URL e chave publishable do projeto Supabase.');
  if(key.startsWith('sb_secret_'))throw new Error('Use uma chave pública, nunca secret/service_role.');
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const health=await fetch(new URL('/auth/v1/health',url),{headers:{apikey:key},signal:AbortSignal.timeout(15000)});
  if(!health.ok)throw new Error('Auth indisponível: HTTP '+health.status);
  console.log('URL, chave pública e serviço Auth acessíveis.');
  const email=process.env.SUPABASE_TEST_EMAIL,password=process.env.SUPABASE_TEST_PASSWORD;
  if(!email||!password){
    console.log('Verificação parcial: defina SUPABASE_TEST_EMAIL e SUPABASE_TEST_PASSWORD para verificar as tabelas com uma conta de teste existente.');
    process.exitCode=2;
    return;
  }
  const {error}=await client.auth.signInWithPassword({email,password});
  if(error)throw error;
  try{
    for(const table of ['profiles','vehicles','telemetry_readings','diagnostic_events']){
      const result=await client.from(table).select('id').limit(1);
      if(result.error)throw new Error(table+': '+result.error.message);
      console.log(table+': leitura autenticada OK');
    }
  }finally{await client.auth.signOut({scope:'local'})}
}
main().catch(error=>{console.error(error.message);process.exitCode=1});
