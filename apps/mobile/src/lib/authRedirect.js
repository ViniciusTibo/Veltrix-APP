import {Platform} from 'react-native';
import * as Linking from 'expo-linking';

export function getAuthRedirectUrl(){
  const configured=process.env.EXPO_PUBLIC_AUTH_REDIRECT_URL?.trim();
  if(configured)return configured;
  if(Platform.OS==='web'&&typeof window!=='undefined')return window.location.origin;
  return Linking.createURL('auth/callback');
}

export function parseAuthCallback(url){
  if(!url)return null;
  const parsed=new URL(url);
  const expected=new URL(getAuthRedirectUrl());
  if(parsed.protocol!==expected.protocol||parsed.host!==expected.host||parsed.pathname!==expected.pathname)return null;
  const params=new URLSearchParams(parsed.hash.slice(1));
  for(const [key,value] of parsed.searchParams)if(!params.has(key))params.set(key,value);
  if(params.get('error_description'))throw new Error(params.get('error_description'));
  const access_token=params.get('access_token'),refresh_token=params.get('refresh_token');
  if(!access_token||!refresh_token)return null;
  return {access_token,refresh_token,recovery:params.get('type')==='recovery'};
}
