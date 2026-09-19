const {getConfiguration}=require('../apps/backend/database/connection');
async function main(){
  const {url,key}=getConfiguration();
  const response=await fetch(new URL('/auth/v1/health',url),{headers:{apikey:key},signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Supabase Auth respondeu HTTP '+response.status);
  console.log('Backend configurado: Supabase Auth acessível; MySQL e JWT_SECRET local não são necessários.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1});
