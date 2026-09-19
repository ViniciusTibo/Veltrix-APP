import React,{useState} from 'react';
import {KeyboardAvoidingView,Platform,ScrollView,StyleSheet,Text,TextInput,Pressable} from 'react-native';
import {PrimaryButton,ThemedSafeAreaView} from '../components';
import {useApp} from '../context/AppContext';
import {atualizarSenha,recuperarSenha} from '../services/api';
import {colors,fonts,radii} from '../theme';

export default function RecuperarSenhaScreen({navigation}){
  const {passwordRecovery,setPasswordRecovery,logout}=useApp();
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[confirmation,setConfirmation]=useState('');
  const [loading,setLoading]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
  async function submit(){
    setError('');setMessage('');
    if(passwordRecovery&&(password.length<8||password!==confirmation)){setError('Use pelo menos 8 caracteres e confirme a mesma senha.');return}
    if(!passwordRecovery&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){setError('Informe um e-mail válido.');return}
    setLoading(true);
    const result=passwordRecovery?await atualizarSenha(password):await recuperarSenha(email.trim().toLowerCase());
    setLoading(false);
    if(!result.success){setError(result.error);return}
    if(passwordRecovery){setPasswordRecovery(false);return}
    setMessage('Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha. Abra o link neste dispositivo.');
  }
  return <ThemedSafeAreaView><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled"><Text style={s.title}>{passwordRecovery?'Nova senha':'Recuperar senha'}</Text><Text style={s.copy}>{passwordRecovery?'Escolha a nova senha da sua conta.':'Informe o e-mail usado no cadastro.'}</Text>{passwordRecovery?<><TextInput accessibilityLabel="Nova senha" style={s.input} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" placeholder="Nova senha" placeholderTextColor={colors.textDim}/><TextInput accessibilityLabel="Confirmar nova senha" style={s.input} value={confirmation} onChangeText={setConfirmation} secureTextEntry placeholder="Confirmar senha" placeholderTextColor={colors.textDim}/></>:<TextInput accessibilityLabel="E-mail" style={s.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="seu@email.com" placeholderTextColor={colors.textDim}/>}
  {!!error&&<Text style={s.error}>{error}</Text>}{!!message&&<Text style={s.copy}>{message}</Text>}<PrimaryButton title={loading?'Aguarde...':passwordRecovery?'Salvar nova senha':'Enviar link'} onPress={submit} disabled={loading}/><Pressable disabled={loading} style={s.back} onPress={()=>passwordRecovery?logout():navigation.goBack()}><Text style={s.copy}>{passwordRecovery?'Sair da conta':'Voltar ao login'}</Text></Pressable></ScrollView></KeyboardAvoidingView></ThemedSafeAreaView>;
}
const s=StyleSheet.create({page:{flexGrow:1,justifyContent:'center',padding:24},title:{fontFamily:fonts.display,fontSize:34,color:colors.text,marginBottom:12},copy:{fontFamily:fonts.body,color:colors.textMuted,fontSize:14,lineHeight:21,marginBottom:18},input:{backgroundColor:colors.raised,color:colors.text,fontFamily:fonts.body,borderRadius:radii.control,padding:16,marginBottom:16},error:{color:colors.critical,marginBottom:16},back:{alignItems:'center',padding:18}});
