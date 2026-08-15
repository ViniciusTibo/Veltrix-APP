// Configure EXPO_PUBLIC_API_URL com o endereço HTTPS da API em produção.
// Para desenvolvimento local em dispositivo físico, use o IP local do computador.
export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://SEU_IP:3000';
let authToken = null;
export function setAuthToken(token){authToken=token||null}
async function apiFetch(endpoint,options={}){try{const response=await fetch(`${API_URL}${endpoint}`,{...options,headers:{Accept:'application/json','Content-Type':'application/json',...(authToken?{Authorization:`Bearer ${authToken}`} : {}),...options.headers},body:options.body?JSON.stringify(options.body):undefined});const text=await response.text();const data=text?JSON.parse(text):null;if(!response.ok)throw new Error(data?.erro||data?.message||`Erro HTTP ${response.status}`);return{success:true,data}}catch(error){console.warn(`API ${endpoint}:`,error.message);return{success:false,error:error.message}}}
export const getMeuCarro=()=>apiFetch('/api/meucarro');
export const addMeuCarro=(modelo,ano,cod_obd2)=>apiFetch('/api/meucarro/add',{method:'POST',body:{modelo,ano,cod_obd2}});
export const getUsuarios=()=>apiFetch('/api/usuario');
export const addUsuario=(nome,email,senha)=>apiFetch('/api/usuario/add',{method:'POST',body:{nome,email,senha}});
export const loginUsuario=(email,senha)=>apiFetch('/api/usuario/login',{method:'POST',body:{email,senha}});
export const postRastreamento=dados=>apiFetch('/rastreamento',{method:'POST',body:dados});
export const getHistorico=()=>apiFetch('/historico');
export const getDTC=()=>apiFetch('/api/dtc');
export const limparDTC=()=>apiFetch('/api/dtc',{method:'DELETE'});
export const getMonitoramento=()=>apiFetch('/api/monitoramento');
