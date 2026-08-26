import {AppState} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {createClient} from '@supabase/supabase-js';

const supabaseUrl=process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured=Boolean(supabaseUrl&&supabaseKey);

export const supabase=createClient(
  supabaseUrl||'https://placeholder.supabase.co',
  supabaseKey||'sb_publishable_placeholder',
  {auth:{storage:AsyncStorage,autoRefreshToken:true,persistSession:true,detectSessionInUrl:false}},
);

if(isSupabaseConfigured){
  AppState.addEventListener('change',state=>{
    if(state==='active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export function requireSupabase(){
  if(!isSupabaseConfigured) throw new Error('Supabase não configurado. Defina EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.');
  return supabase;
}
