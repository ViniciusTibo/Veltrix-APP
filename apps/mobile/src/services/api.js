import {requireSupabase,supabase} from '../lib/supabase';
import {getAuthRedirectUrl} from '../lib/authRedirect';

const ok=data=>({success:true,data});
const fail=error=>{const message=error?.message||String(error);console.warn('Supabase:',message);return{success:false,error:translateError(message)}};

function translateError(message){
  if(/invalid login credentials/i.test(message)) return 'E-mail ou senha inválidos.';
  if(/email not confirmed/i.test(message)) return 'Confirme seu e-mail antes de entrar.';
  if(/user already registered/i.test(message)) return 'Este e-mail já está cadastrado.';
  if(/password should be at least/i.test(message)) return 'A senha precisa ter pelo menos 8 caracteres.';
  if(/network request failed|fetch failed/i.test(message)) return 'Não foi possível conectar ao Supabase. Verifique sua internet.';
  if(/add_active_vehicle|schema cache|does not exist/i.test(message)) return 'Banco Supabase desatualizado. Aplique as migrations do projeto.';
  if(/duplicate key/i.test(message)) return 'Este código OBD2 já está vinculado à sua conta.';
  return message;
}

const appUser=(authUser,profile)=>authUser?{id:authUser.id,email:authUser.email,nome:profile?.full_name||authUser.user_metadata?.full_name||authUser.email?.split('@')[0]||'Motorista',color_mode:profile?.color_mode||'dark',demo_mode:profile?.demo_mode??true}:null;
const appVehicle=row=>row?{id:row.id,modelo:row.model,ano:String(row.year),cod_obd2:row.obd2_code,is_active:row.is_active}:null;
const appReading=row=>row?{id:row.id,veiculo_id:row.vehicle_id,rpm:row.rpm,temperatura:row.temperature,combustivel:row.fuel_level,bateria:row.battery_voltage,velocidade:row.speed,latitude:row.latitude,longitude:row.longitude,ignicao:row.ignition,data_leitura:row.captured_at}:null;
const appDiagnostic=row=>row?{id:row.id,codigo:row.code,descricao:row.description,severidade:row.severity,sugestao:row.suggestion,detectado_em:row.detected_at}:null;

async function currentAuthUser(){const client=requireSupabase();const {data:{user},error}=await client.auth.getUser();if(error)throw error;if(!user)throw new Error('Sessão expirada. Entre novamente.');return user}
async function profileFor(user){const {data,error}=await supabase.from('profiles').select('id,full_name,color_mode,demo_mode').eq('id',user.id).single();if(error)throw error;return appUser(user,data)}

export function setAuthToken(){/* Compatibilidade temporária com chamadas antigas. */}
export async function getCurrentUser(){try{const client=requireSupabase();const {data,error}=await client.auth.getSession();if(error)throw error;if(!data.session)return ok(null);const user=await currentAuthUser();return ok(await profileFor(user))}catch(error){return fail(error)}}
export function onAuthStateChange(callback){return supabase?supabase.auth.onAuthStateChange((event,session)=>callback(session,event)):{data:{subscription:{unsubscribe(){}}}}}
export async function logoutUsuario(){try{const client=requireSupabase();const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;return ok(null)}catch(error){return fail(error)}}

export async function addUsuario(nome,email,senha){try{const client=requireSupabase();const {data,error}=await client.auth.signUp({email,password:senha,options:{data:{full_name:nome},emailRedirectTo:getAuthRedirectUrl()}});if(error)throw error;return ok({user:appUser(data.user,{full_name:nome}),token:data.session?.access_token||null,needsEmailConfirmation:!data.session})}catch(error){return fail(error)}}
export async function loginUsuario(email,senha){try{const client=requireSupabase();const {data,error}=await client.auth.signInWithPassword({email,password:senha});if(error)throw error;return ok({user:await profileFor(data.user),token:data.session.access_token})}catch(error){return fail(error)}}

export async function getMeuCarro(){try{const user=await currentAuthUser();const {data,error}=await supabase.from('vehicles').select('id,model,year,obd2_code,is_active').eq('user_id',user.id).eq('is_active',true).maybeSingle();if(error)throw error;return ok({user:appVehicle(data)})}catch(error){return fail(error)}}
export async function getVeiculos(){try{const user=await currentAuthUser();const {data,error}=await supabase.from('vehicles').select('id,model,year,obd2_code,is_active,created_at').eq('user_id',user.id).order('created_at',{ascending:false});if(error)throw error;return ok(data.map(appVehicle))}catch(error){return fail(error)}}
export async function addMeuCarro(modelo,ano,cod_obd2){try{const client=requireSupabase();const {data,error}=await client.rpc('add_active_vehicle',{p_model:modelo.trim(),p_year:Number(ano),p_obd2_code:cod_obd2.trim()});if(error)throw error;return ok({user:appVehicle(data)})}catch(error){return fail(error)}}
export async function updateMeuCarro(id,changes){try{await currentAuthUser();const values={};if(changes.modelo!==undefined)values.model=changes.modelo.trim();if(changes.ano!==undefined)values.year=Number(changes.ano);if(changes.cod_obd2!==undefined)values.obd2_code=changes.cod_obd2.trim();const {data,error}=await supabase.from('vehicles').update(values).eq('id',id).select('id,model,year,obd2_code,is_active').single();if(error)throw error;return ok({user:appVehicle(data)})}catch(error){return fail(error)}}
export async function deleteMeuCarro(id){try{await currentAuthUser();const {error}=await supabase.from('vehicles').delete().eq('id',id);if(error)throw error;return ok(null)}catch(error){return fail(error)}}
export async function getUsuarios(){try{const user=await currentAuthUser();return ok({usuarios:[await profileFor(user)]})}catch(error){return fail(error)}}

export async function postRastreamento(dados){try{const user=await currentAuthUser();const payload={user_id:user.id,vehicle_id:dados.veiculo_id||dados.vehicle_id,rpm:nullableNumber(dados.rpm),temperature:nullableNumber(dados.temperatura),fuel_level:nullableNumber(dados.combustivel),battery_voltage:nullableNumber(dados.bateria),speed:nullableNumber(dados.velocidade),latitude:nullableNumber(dados.latitude),longitude:nullableNumber(dados.longitude),ignition:typeof dados.ignicao==='boolean'?dados.ignicao:null};const {data,error}=await supabase.from('telemetry_readings').insert(payload).select('id,vehicle_id,rpm,temperature,fuel_level,battery_voltage,speed,latitude,longitude,ignition,captured_at').single();if(error)throw error;return ok(appReading(data))}catch(error){return fail(error)}}
export async function getHistorico(){try{const user=await currentAuthUser();const {data,error}=await supabase.from('telemetry_readings').select('id,vehicle_id,rpm,temperature,fuel_level,battery_voltage,speed,latitude,longitude,ignition,captured_at').eq('user_id',user.id).order('captured_at',{ascending:false}).limit(200);if(error)throw error;return ok(data.map(appReading))}catch(error){return fail(error)}}
export async function getMonitoramento(){try{const active=await getMeuCarro();if(!active.success)return active;if(!active.data.user)return ok(null);const {data,error}=await supabase.from('telemetry_readings').select('id,vehicle_id,rpm,temperature,fuel_level,battery_voltage,speed,latitude,longitude,ignition,captured_at').eq('vehicle_id',active.data.user.id).order('captured_at',{ascending:false}).limit(1).maybeSingle();if(error)throw error;return ok(appReading(data))}catch(error){return fail(error)}}

export async function getDTC(){try{const user=await currentAuthUser();const {data,error}=await supabase.from('diagnostic_events').select('id,code,description,severity,suggestion,detected_at').eq('user_id',user.id).is('cleared_at',null).order('detected_at',{ascending:false});if(error)throw error;return ok({dtcs:data.map(appDiagnostic)})}catch(error){return fail(error)}}
export async function salvarDTC(vehicleId,dtcs){try{const user=await currentAuthUser();if(!dtcs.length)return ok([]);const rows=dtcs.map(d=>({user_id:user.id,vehicle_id:vehicleId,code:d.codigo.toUpperCase(),description:d.descricao,severity:normalizeSeverity(d.severidade),suggestion:d.sugestao||d.correcao||null}));const {data,error}=await supabase.from('diagnostic_events').insert(rows).select('id,code,description,severity,suggestion,detected_at');if(error)throw error;return ok(data.map(appDiagnostic))}catch(error){return fail(error)}}
export async function limparDTC(){try{const user=await currentAuthUser();const {error}=await supabase.from('diagnostic_events').update({cleared_at:new Date().toISOString()}).eq('user_id',user.id).is('cleared_at',null);if(error)throw error;return ok({sucesso:true})}catch(error){return fail(error)}}

export async function updateProfile(changes){try{const user=await currentAuthUser();const values={};if(changes.nome!==undefined)values.full_name=changes.nome.trim();if(changes.colorMode!==undefined)values.color_mode=changes.colorMode;if(changes.demoMode!==undefined)values.demo_mode=changes.demoMode;const {data,error}=await supabase.from('profiles').update(values).eq('id',user.id).select('id,full_name,color_mode,demo_mode').single();if(error)throw error;return ok(appUser(user,data))}catch(error){return fail(error)}}

function nullableNumber(value){if(value===undefined||value===null||value==='')return null;const number=Number(value);if(!Number.isFinite(number))throw new Error('Leitura numérica inválida.');return number}
function normalizeSeverity(value){return String(value||'informativo').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}

  export async function recuperarSenha(email){try{const {error}=await requireSupabase().auth.resetPasswordForEmail(email,{redirectTo:getAuthRedirectUrl()});if(error)throw error;return ok(null)}catch(error){return fail(error)}}
  export async function atualizarSenha(password){try{const {error}=await requireSupabase().auth.updateUser({password});if(error)throw error;return ok(null)}catch(error){return fail(error)}}
  