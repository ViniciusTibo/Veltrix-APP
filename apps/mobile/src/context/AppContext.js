import React,{createContext,useCallback,useContext,useEffect,useMemo,useState} from 'react';
import {getCurrentUser,logoutUsuario,onAuthStateChange,updateProfile} from '../services/api';
import {isSupabaseConfigured} from '../lib/supabase';

const AppContext=createContext(null);

export function AppProvider({children}){
  const [usuario,setUsuario]=useState(null);
  const [authLoading,setAuthLoading]=useState(true);
  const [veiculoAtivo,setVeiculoAtivo]=useState(null);
  const [isConnected,setIsConnected]=useState(false);
  const [demoMode,setDemoModeState]=useState(true);
  const [colorMode,setColorModeState]=useState('dark');

  const applyUser=useCallback(user=>{
    setUsuario(user);
    if(user){setDemoModeState(user.demo_mode??true);setColorModeState(user.color_mode||'dark')}
  },[]);

  useEffect(()=>{
    let mounted=true;
    async function restore(){
      if(!isSupabaseConfigured){if(mounted)setAuthLoading(false);return}
      const result=await getCurrentUser();
      if(mounted){if(result.success)applyUser(result.data);setAuthLoading(false)}
    }
    restore();
    const {data:{subscription}}=onAuthStateChange(session=>{
      if(!session){if(mounted){setUsuario(null);setVeiculoAtivo(null);setAuthLoading(false)};return}
      setTimeout(async()=>{const result=await getCurrentUser();if(mounted&&result.success){applyUser(result.data);setAuthLoading(false)}},0);
    });
    return()=>{mounted=false;subscription.unsubscribe()};
  },[applyUser]);

  const toggleColorMode=useCallback(()=>{
    setColorModeState(current=>{const next=current==='dark'?'light':'dark';if(usuario)updateProfile({colorMode:next});return next});
  },[usuario]);

  const setDemoMode=useCallback(value=>{
    setDemoModeState(current=>{const next=typeof value==='function'?value(current):value;if(usuario)updateProfile({demoMode:next});return next});
  },[usuario]);

  const logout=useCallback(async()=>{await logoutUsuario();setUsuario(null);setVeiculoAtivo(null);setIsConnected(false);setColorModeState('dark')},[]);

  const value=useMemo(()=>({usuario,setUsuario:applyUser,authLoading,veiculoAtivo,setVeiculoAtivo,isConnected,setIsConnected,demoMode,setDemoMode,colorMode,setColorMode:setColorModeState,toggleColorMode,logout}),[usuario,applyUser,authLoading,veiculoAtivo,isConnected,demoMode,setDemoMode,colorMode,toggleColorMode,logout]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(){const context=useContext(AppContext);if(!context)throw new Error('useApp deve ser usado dentro de AppProvider');return context}
