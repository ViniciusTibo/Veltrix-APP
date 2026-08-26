import React,{useState} from 'react';
import {Alert,KeyboardAvoidingView,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import {PrimaryButton} from '../components';
import {addUsuario} from '../services/api';
import {useApp} from '../context/AppContext';
import {colors,fonts,radii} from '../theme';

export default function CadastroScreen({navigation}){
  const {setUsuario}=useApp();
  const [nome,setNome]=useState(''),[email,setEmail]=useState(''),[senha,setSenha]=useState(''),[confirmacao,setConfirmacao]=useState('');
  const [showPassword,setShowPassword]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState('');
  async function submit(){
    if(nome.trim().length<2) return setError('Informe seu nome.');
    if(!email.trim().includes('@')) return setError('Digite um e-mail válido.');
    if(senha.length<8) return setError('Crie uma senha com pelo menos 8 caracteres.');
    if(senha!==confirmacao) return setError('As senhas não coincidem.');
    setError(''); setLoading(true);
    const res=await addUsuario(nome.trim(),email.trim().toLowerCase(),senha);
    setLoading(false);
    if(!res.success){setError(res.error||'Não foi possível criar a conta.');return;}
    if(res.data.needsEmailConfirmation){Alert.alert('Confirme seu e-mail','Enviamos um link de confirmação. Depois de confirmar, volte e entre com sua senha.',[{text:'Voltar ao login',onPress:()=>navigation.goBack()}]);return;}
    setUsuario(res.data.user);
  }

  const field=(label,icon,props)=><><Text style={s.label}>{label}</Text><View style={s.inputWrap}><Ionicons name={icon} size={18} color={colors.textDim}/><TextInput style={s.input} placeholderTextColor={colors.textDim} {...props}/>{props.secureTextEntry!==undefined&&<Pressable onPress={()=>setShowPassword(v=>!v)} hitSlop={10}><Ionicons name={showPassword?'eye-off-outline':'eye-outline'} size={19} color={colors.textMuted}/></Pressable>}</View></>;
  return <SafeAreaView style={s.safe} edges={['top','right','bottom','left']}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="always" keyboardDismissMode={Platform.OS==='ios'?'interactive':'none'} automaticallyAdjustKeyboardInsets={Platform.OS==='ios'} showsVerticalScrollIndicator={false}><View><Pressable onPress={()=>navigation.goBack()} style={s.back}><Ionicons name="arrow-back" size={19} color={colors.text}/></Pressable><Text style={s.title}>Crie sua conta</Text><Text style={s.subtitle}>Leva menos de um minuto para começar.</Text><View style={s.form}>{field('Nome','person-outline',{value:nome,onChangeText:setNome,placeholder:'Seu nome completo',autoComplete:'name'})}{field('E-mail','mail-outline',{value:email,onChangeText:setEmail,placeholder:'seu@email.com',keyboardType:'email-address',autoCapitalize:'none',autoComplete:'email'})}{field('Senha','lock-closed-outline',{value:senha,onChangeText:setSenha,placeholder:'Mínimo de 8 caracteres',secureTextEntry:!showPassword})}{field('Confirmar senha','checkmark-circle-outline',{value:confirmacao,onChangeText:setConfirmacao,placeholder:'Digite novamente',secureTextEntry:!showPassword})}{!!error&&<Text style={s.error}>{error}</Text>}<PrimaryButton title={loading?'Criando conta...':'Criar conta'} disabled={loading} onPress={submit}/><Pressable onPress={()=>navigation.goBack()} style={s.login}><Text style={s.loginText}>Já possui uma conta? <Text style={s.loginAccent}>Entrar</Text></Text></Pressable></View></View></ScrollView></KeyboardAvoidingView></SafeAreaView>;
}

const s=StyleSheet.create({safe:{flex:1,backgroundColor:colors.base},page:{flexGrow:1,paddingHorizontal:24,paddingVertical:20},back:{width:42,height:42,borderRadius:14,backgroundColor:colors.raised,borderWidth:1,borderColor:colors.line,alignItems:'center',justifyContent:'center',marginBottom:34},title:{fontFamily:fonts.display,color:colors.text,fontSize:36},subtitle:{fontFamily:fonts.body,color:colors.textMuted,fontSize:13,marginTop:3,marginBottom:24},form:{backgroundColor:colors.canvas,borderRadius:20,padding:20,borderWidth:1,borderColor:colors.line},label:{fontFamily:fonts.medium,color:colors.textMuted,fontSize:11,marginBottom:7,marginLeft:2},labelFocused:{color:colors.lilac},inputWrap:{minHeight:52,flexDirection:'row',alignItems:'center',gap:10,backgroundColor:colors.raised,borderRadius:radii.control,borderWidth:1,borderColor:colors.line,paddingHorizontal:14,marginBottom:14},inputFocused:{borderColor:colors.purple,backgroundColor:colors.high},input:{flex:1,minWidth:0,color:colors.text,fontFamily:fonts.medium,fontSize:16,paddingVertical:12},error:{fontFamily:fonts.body,color:colors.critical,fontSize:11,marginBottom:13},login:{paddingTop:19},loginText:{fontFamily:fonts.body,color:colors.textMuted,fontSize:12,textAlign:'center'},loginAccent:{fontFamily:fonts.bold,color:colors.lilac}});
