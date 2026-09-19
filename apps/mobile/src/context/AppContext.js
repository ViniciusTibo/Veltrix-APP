import React,{createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {Alert,Platform} from 'react-native';
import * as Linking from 'expo-linking';
import {parseAuthCallback} from '../lib/authRedirect';
import {getCurrentUser,logoutUsuario,onAuthStateChange,updateProfile} from '../services/api';
import {isSupabaseConfigured,watchAuthAppState,requireSupabase} from '../lib/supabase';

const AppContext=createContext(null);

export function AppProvider({children}){
  const [usuario,setUsuario]=useState(null);
  const [passwordRecovery,setPasswordRecovery]=useState(false);
  const [authLoading,setAuthLoading]=useState(true);
  const [veiculoAtivo,setVeiculoAtivo]=useState(null);
  const [isConnected,setIsConnected]=useState(false);
  const [demoMode,setDemoModeState]=useState(true);
  const [colorMode,setColorModeState]=useState('dark');
  const userId=useRef(null);
  const preferences=useRef({demoMode:true,colorMode:'dark'});
  const preferenceQueue=useRef(Promise.resolve());

  const applyUser=useCallback(user=>{
    if(userId.current!==user?.id){setVeiculoAtivo(null);setIsConnected(false)}
    userId.current=user?.id??null;
    setUsuario(user);
    const next={demoMode:user?.demo_mode??true,colorMode:user?.color_mode||'dark'};
    preferences.current=next;
    setDemoModeState(next.demoMode);
    setColorModeState(next.colorMode);
  },[]);

  useEffect(()=>{
    let mounted=true;
    let revision=0;
    const stopRefresh=watchAuthAppState();
    async function restore(){
      const current=++revision;
      if(!isSupabaseConfigured){setAuthLoading(false);return}
      const result=await getCurrentUser();
      if(!mounted||current!==revision)return;
      if(result.success)applyUser(result.data);
      setAuthLoading(false);
    }
    const {data:{subscription}}=onAuthStateChange((session,event)=>{
      if(!mounted)return;
      // Never await another auth call while Supabase holds its auth lock.
      if(!session){revision++;applyUser(null);if(event==='SIGNED_OUT')setPasswordRecovery(false);setAuthLoading(false);return}
      if(event==='PASSWORD_RECOVERY')setPasswordRecovery(true);
      if(event==='TOKEN_REFRESHED'&&userId.current===session.user.id)return;
      revision++;
      setTimeout(()=>{if(mounted)restore()},0);
    });
    restore();
    return()=>{mounted=false;revision++;subscription.unsubscribe();stopRefresh()};
  },[applyUser]);

  useEffect(()=>{
      if(!isSupabaseConfigured)return;
      let mounted=true;
      let lastUrl=null;
      async function handle(url){
        if(!url||url===lastUrl||!mounted)return;
        lastUrl=url;
        let recovery=false;
        try{
          const callback=parseAuthCallback(url);
          if(!callback)return;
          recovery=callback.recovery;
          setPasswordRecovery(recovery);
          const {error}=await requireSupabase().auth.setSession({access_token:callback.access_token,refresh_token:callback.refresh_token});
          if(error)throw error;
          if(Platform.OS==='web'&&typeof window!=='undefined')window.history.replaceState(null,'',window.location.pathname);
        }catch(error){
          if(mounted){if(recovery)setPasswordRecovery(false);Alert.alert('Link de autenticação inválido',error.message)}
        }
      }
      Linking.getInitialURL().then(handle).catch(()=>{});
      const listener=Linking.addEventListener('url',({url})=>handle(url));
      return()=>{mounted=false;listener.remove()};
    },[]);
  
    const savePreference=useCallback((key,value)=>{
    const next=typeof value==='function'?value(preferences.current[key]):value;
    preferences.current={...preferences.current,[key]:next};
    if(key==='demoMode')setDemoModeState(next);else setColorModeState(next);
    const owner=userId.current;
    if(!owner)return;
    preferenceQueue.current=preferenceQueue.current.then(async()=>{
      if(userId.current!==owner)return;
      const result=await updateProfile({[key]:next});
      if(!result.success&&userId.current===owner)Alert.alert('Preferência não salva',result.error);
    }).catch(()=>{Alert.alert('Preferência não salva','Tente novamente quando a conexão estiver disponível.')});
  },[]);
  const toggleColorMode=useCallback(()=>savePreference('colorMode',v=>v==='dark'?'light':'dark'),[savePreference]);
  const setDemoMode=useCallback(value=>savePreference('demoMode',value),[savePreference]);
  const logout=useCallback(async()=>{
    const result=await logoutUsuario();
    if(!result.success){Alert.alert('Não foi possível sair',result.error);return}
    setPasswordRecovery(false);
    applyUser(null);
  },[applyUser]);

  const value=useMemo(()=>({usuario,setUsuario:applyUser,passwordRecovery,setPasswordRecovery,authLoading,veiculoAtivo,setVeiculoAtivo,isConnected,setIsConnected,demoMode,setDemoMode,colorMode,setColorMode:setColorModeState,toggleColorMode,logout}),[usuario,applyUser,passwordRecovery,authLoading,veiculoAtivo,isConnected,demoMode,setDemoMode,colorMode,toggleColorMode,logout]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(){const context=useContext(AppContext);if(!context)throw new Error('useApp deve ser usado dentro de AppProvider');return context}
