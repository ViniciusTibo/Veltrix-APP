import 'react-native-url-polyfill/auto';
import {AppState, Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {createClient, processLock} from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const validUrl = (() => {
  try { return ['https:', 'http:'].includes(new URL(supabaseUrl).protocol); }
  catch { return false; }
})();
export const isSupabaseConfigured = Boolean(validUrl && supabaseKey && !supabaseKey.startsWith('sb_secret_'));

export const supabase = isSupabaseConfigured ? createClient(supabaseUrl, supabaseKey, {
  auth: {
    ...(Platform.OS !== 'web' ? {storage: AsyncStorage, lock: processLock} : {}),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
}) : null;

// Register from the provider so unmount/Fast Refresh removes the native listener.
export function watchAuthAppState() {
  if (!supabase || Platform.OS === 'web') return () => {};
  const update = state => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  };
  update(AppState.currentState);
  const subscription = AppState.addEventListener('change', update);
  return () => { subscription.remove(); supabase.auth.stopAutoRefresh(); };
}

export function requireSupabase() {
  if (!supabase) throw new Error('Supabase não configurado. Preencha a URL e a chave publishable em apps/mobile/.env.');
  return supabase;
}
