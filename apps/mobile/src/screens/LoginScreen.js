import React,{useEffect,useRef,useState} from 'react';
import {Alert,Animated,KeyboardAvoidingView,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import {useApp} from '../context/AppContext';
import {loginUsuario,setAuthToken} from '../services/api';
import {PrimaryButton} from '../components';
import {colors,fonts,radii} from '../theme';

export default function LoginScreen({navigation}){
  const {setUsuario}=useApp();
  const [email,setEmail]=useState('');
  const [senha,setSenha]=useState('');
  const [focused,setFocused]=useState(null);
  const [showPassword,setShowPassword]=useState(false);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const entrance=useRef(new Animated.Value(0)).current;
  const scrollRef=useRef(null);
  const passwordRef=useRef(null);

  useEffect(()=>{Animated.spring(entrance,{toValue:1,damping:18,stiffness:120,useNativeDriver:true}).start();},[]);

  function focusField(field){
    setFocused(field);
    setError('');
    if(field==='senha') setTimeout(()=>scrollRef.current?.scrollToEnd({animated:true}),180);
  }

  async function enter(){
    const cleanEmail=email.trim().toLowerCase();
    if(!cleanEmail.includes('@')){setError('Digite um e-mail válido.');setFocused('email');return;}
    if(senha.length<8){setError('A senha precisa ter pelo menos 8 caracteres.');setFocused('senha');passwordRef.current?.focus();return;}
    setError('');setLoading(true);
    const res=await loginUsuario(cleanEmail,senha);
    setLoading(false);
    if(!res.success){setError(res.error||'Não foi possível entrar.');return;}
    setAuthToken(res.data.token);setUsuario(res.data.user);
  }

  return <SafeAreaView style={s.safe} edges={['top','right','bottom','left']}>
    <KeyboardAvoidingView style={s.keyboard} behavior={Platform.OS==='ios'?'padding':'height'} keyboardVerticalOffset={Platform.OS==='ios'?8:0}>
      <ScrollView ref={scrollRef} style={s.scroll} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets={Platform.OS==='ios'} showsVerticalScrollIndicator={false}>
        <Animated.View style={[s.content,{opacity:entrance,transform:[{translateY:entrance.interpolate({inputRange:[0,1],outputRange:[18,0]})}]}]}>
          <View style={s.brandRow}><View style={s.mark}><View style={s.markNeedle}/></View><Text style={s.word}>VELTRIX</Text></View>
          <View style={s.welcome}><Text style={s.title}>Bem-vindo de volta</Text><Text style={s.subtitle}>Entre para acompanhar seu veículo.</Text></View>
          <View style={s.form}>
            <Text style={[s.label,focused==='email'&&s.labelFocused]}>E-mail</Text>
            <View style={[s.inputWrap,focused==='email'&&s.inputFocused]}><Ionicons name="mail-outline" size={18} color={focused==='email'?colors.purple:colors.textDim}/><TextInput style={s.input} value={email} onChangeText={setEmail} onFocus={()=>focusField('email')} onBlur={()=>setFocused(null)} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" returnKeyType="next" onSubmitEditing={()=>passwordRef.current?.focus()} blurOnSubmit={false} placeholder="seu@email.com" placeholderTextColor={colors.textDim}/>{email.length>0&&<Pressable onPress={()=>setEmail('')} hitSlop={10}><Ionicons name="close-circle" size={18} color={colors.textDim}/></Pressable>}</View>
            <Text style={[s.label,focused==='senha'&&s.labelFocused]}>Senha</Text>
            <View style={[s.inputWrap,focused==='senha'&&s.inputFocused]}><Ionicons name="lock-closed-outline" size={18} color={focused==='senha'?colors.purple:colors.textDim}/><TextInput ref={passwordRef} style={s.input} value={senha} onChangeText={setSenha} onFocus={()=>focusField('senha')} onBlur={()=>setFocused(null)} secureTextEntry={!showPassword} autoComplete="password" returnKeyType="done" onSubmitEditing={enter} placeholder="Digite sua senha" placeholderTextColor={colors.textDim}/><Pressable onPress={()=>setShowPassword(v=>!v)} hitSlop={12} accessibilityLabel={showPassword?'Ocultar senha':'Mostrar senha'}><Ionicons name={showPassword?'eye-off-outline':'eye-outline'} size={20} color={focused==='senha'?colors.lilac:colors.textMuted}/></Pressable></View>
            <View style={s.formMeta}><Text style={s.hint}>Mínimo de 8 caracteres</Text><Pressable onPress={()=>Alert.alert('Recuperação de senha','A recuperação por e-mail será disponibilizada em breve.')}><Text style={s.forgot}>Esqueceu a senha?</Text></Pressable></View>
            {!!error&&<View style={s.errorBox}><Ionicons name="alert-circle-outline" size={16} color={colors.critical}/><Text style={s.error}>{error}</Text></View>}
            <PrimaryButton title={loading?'Entrando...':'Entrar'} disabled={loading} onPress={enter}/>
            <Pressable onPress={()=>navigation.navigate('Cadastro')} style={s.register}><Text style={s.registerText}>Ainda não tem uma conta? <Text style={s.registerAccent}>Cadastre-se</Text></Text></Pressable>
          </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const s=StyleSheet.create({safe:{flex:1,backgroundColor:colors.base},keyboard:{flex:1},scroll:{flex:1},page:{flexGrow:1,paddingHorizontal:24,paddingTop:22,paddingBottom:32},content:{flex:1,justifyContent:'center',minHeight:570},brandRow:{flexDirection:'row',alignItems:'center',gap:11,marginBottom:44},mark:{width:34,height:34,borderRadius:11,borderWidth:1,borderColor:colors.purple,alignItems:'center',justifyContent:'center'},markNeedle:{width:14,height:2,backgroundColor:colors.purple,transform:[{rotate:'-45deg'}],borderRadius:2},word:{fontFamily:fonts.display,color:colors.text,fontSize:23,letterSpacing:4},welcome:{marginBottom:24},title:{fontFamily:fonts.display,color:colors.text,fontSize:36,lineHeight:40},subtitle:{fontFamily:fonts.body,color:colors.textMuted,fontSize:14,marginTop:6},form:{backgroundColor:colors.canvas,borderRadius:20,padding:20,borderWidth:1,borderColor:colors.line},label:{fontFamily:fonts.medium,color:colors.textMuted,fontSize:11,marginBottom:7,marginLeft:2},labelFocused:{color:colors.lilac},inputWrap:{height:54,flexDirection:'row',alignItems:'center',gap:10,backgroundColor:colors.raised,borderRadius:radii.control,borderWidth:1,borderColor:colors.line,paddingHorizontal:15,marginBottom:16},inputFocused:{borderColor:colors.purple,backgroundColor:colors.high,shadowColor:colors.purple,shadowOpacity:.12,shadowRadius:8,elevation:2},input:{flex:1,color:colors.text,fontFamily:fonts.medium,fontSize:14,paddingVertical:0},formMeta:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:-7,marginBottom:16},hint:{fontFamily:fonts.body,color:colors.textDim,fontSize:9},forgot:{fontFamily:fonts.medium,color:colors.lilac,fontSize:10},errorBox:{flexDirection:'row',alignItems:'center',gap:7,backgroundColor:'#E9657212',borderRadius:10,padding:10,marginBottom:13},error:{flex:1,fontFamily:fonts.body,color:colors.critical,fontSize:11},register:{paddingTop:21,paddingBottom:2},registerText:{fontFamily:fonts.body,color:colors.textMuted,fontSize:12,textAlign:'center'},registerAccent:{fontFamily:fonts.bold,color:colors.lilac}});
