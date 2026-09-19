function httpError(message,status=400){return Object.assign(new Error(message),{status})}
function assertContext(context){
  if(!context?.supabase||!context?.auth?.sub)throw httpError('Autenticação necessária.',401);
  return context;
}
function unwrap(result){if(result.error)throw result.error;return result.data}
const vehicle=row=>row?{id:row.id,modelo:row.model,ano:String(row.year),cod_obd2:row.obd2_code,is_active:row.is_active,user_id:row.user_id}:null;
const user=(authUser,profile)=>authUser?{id:authUser.id,email:authUser.email,nome:profile?.full_name||authUser.user_metadata?.full_name||'Motorista',color_mode:profile?.color_mode||'dark',demo_mode:profile?.demo_mode??true}:null;
const reading=row=>({id:row.id,veiculo_id:row.vehicle_id,rpm:row.rpm,temperatura:row.temperature,combustivel:row.fuel_level,bateria:row.battery_voltage,velocidade:row.speed,latitude:row.latitude,longitude:row.longitude,ignicao:row.ignition,data_leitura:row.captured_at});
function uuid(value){
  if(typeof value!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))throw httpError('Informe o ID UUID de um veículo cadastrado no Supabase.');
  return value;
}
function number(value,min,max,name,integer=false){
  if(value===undefined||value===null||value==='')return null;
  const converted=Number(value);
  if(!['string','number'].includes(typeof value)||!Number.isFinite(converted)||converted<min||converted>max||(integer&&!Number.isInteger(converted)))throw httpError('Leitura inválida: '+name);
  return converted;
}
async function getProfile(context){
  const {supabase,auth}=assertContext(context);
  const profile=unwrap(await supabase.from('profiles').select('id,full_name,color_mode,demo_mode').eq('id',auth.sub).single());
  return user(context.authUser,profile);
}
async function activeVehicle(context){
  const {supabase,auth}=assertContext(context);
  return vehicle(unwrap(await supabase.from('vehicles').select('id,user_id,model,year,obd2_code,is_active').eq('user_id',auth.sub).eq('is_active',true).maybeSingle()));
}
async function addVehicle(context,values){
  const {supabase}=assertContext(context);
  const {modelo,ano,cod_obd2}=values;
  if(typeof modelo!=='string'||modelo.trim().length<2||modelo.trim().length>80||!/^\d{4}$/.test(String(ano))||Number(ano)<1886||Number(ano)>2100||typeof cod_obd2!=='string'||!/^[A-Za-z0-9_-]{3,64}$/.test(cod_obd2.trim()))throw httpError('Dados do veículo inválidos.');
  return vehicle(unwrap(await supabase.rpc('add_active_vehicle',{p_model:modelo.trim(),p_year:Number(ano),p_obd2_code:cod_obd2.trim()})));
}
async function saveReading(context,vehicleId,values){
  const {supabase,auth}=assertContext(context);
  uuid(vehicleId);
  if(values.ignicao!==undefined&&values.ignicao!==null&&typeof values.ignicao!=='boolean')throw httpError('Ignição inválida.');
  const payload={
    user_id:auth.sub,vehicle_id:vehicleId,
    rpm:number(values.rpm,0,20000,'rpm',true),
    temperature:number(values.temperatura,-50,250,'temperatura'),
    fuel_level:number(values.combustivel,0,100,'combustível'),
    battery_voltage:number(values.bateria,0,32,'bateria'),
    speed:number(values.velocidade,0,500,'velocidade'),
    latitude:number(values.latitude,-90,90,'latitude'),
    longitude:number(values.longitude,-180,180,'longitude'),
    ignition:values.ignicao??null,
  };
  // As políticas RLS também validam a propriedade do veículo.
  return reading(unwrap(await supabase.from('telemetry_readings').insert(payload).select('*').single()));
}
async function history(context){
  const {supabase,auth}=assertContext(context);
  return unwrap(await supabase.from('telemetry_readings').select('*').eq('user_id',auth.sub).order('captured_at',{ascending:false}).limit(200)).map(reading);
}
module.exports={httpError,assertContext,unwrap,user,vehicle,reading,getProfile,activeVehicle,addVehicle,saveReading,history};
