import React,{useCallback,useEffect,useState} from 'react';
import {Alert,KeyboardAvoidingView,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View,useWindowDimensions} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {PrimaryButton,ScreenHeader,Skeleton,ThemedSafeAreaView} from '../components';
import {addMeuCarro,deleteMeuCarro,getMeuCarro,updateMeuCarro} from '../services/api';
import {useApp} from '../context/AppContext';
import {colors,lightColors,fonts,radii} from '../theme';

export default function VeiculosScreen({navigation}){
  const app=useApp(),p=app.colorMode==='light'?lightColors:colors,s=styles(p),{width}=useWindowDimensions();
  const [modelo,setModelo]=useState(''),[ano,setAno]=useState(''),[codigo,setCodigo]=useState('');
  const [editing,setEditing]=useState(false),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false);

  const {setVeiculoAtivo}=app;
  const load=useCallback(async()=>{setLoading(true);const result=await getMeuCarro();if(result.success)setVeiculoAtivo(result.data.user);else Alert.alert('Não foi possível carregar',result.error);setLoading(false)},[setVeiculoAtivo]);
  useEffect(()=>{load()},[load]);

  function startEdit(){const car=app.veiculoAtivo;if(!car)return;setModelo(car.modelo);setAno(String(car.ano));setCodigo(car.cod_obd2);setEditing(true)}
  function cancelEdit(){setModelo('');setAno('');setCodigo('');setEditing(false)}

  async function save(){
    if(modelo.trim().length<2||!/^\d{4}$/.test(ano)||!/^[A-Za-z0-9_-]{3,64}$/.test(codigo))return Alert.alert('Dados inválidos','Informe modelo, ano com 4 dígitos e um código OBD2 válido.');
    setSaving(true);
    const result=editing?await updateMeuCarro(app.veiculoAtivo.id,{modelo,ano,cod_obd2:codigo}):await addMeuCarro(modelo,ano,codigo);
    setSaving(false);
    if(!result.success)return Alert.alert('Não foi possível salvar',result.error);
    app.setVeiculoAtivo(result.data.user);cancelEdit();Alert.alert('Veículo pronto',editing?'Os dados foram atualizados.':'O veículo foi vinculado.');
  }

  function remove(){
    if(!app.veiculoAtivo)return;
    Alert.alert('Excluir veículo','O histórico e os diagnósticos deste veículo também serão excluídos.',[
      {text:'Cancelar',style:'cancel'},
      {text:'Excluir',style:'destructive',onPress:async()=>{setSaving(true);const result=await deleteMeuCarro(app.veiculoAtivo.id);setSaving(false);if(!result.success)return Alert.alert('Não foi possível excluir',result.error);app.setVeiculoAtivo(null);cancelEdit()}},
    ]);
  }

  return <ThemedSafeAreaView><KeyboardAvoidingView style={s.flex} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="always" keyboardDismissMode={Platform.OS==='ios'?'interactive':'none'}>
    <ScreenHeader eyebrow="Sua garagem" title="Veículos" action={<Pressable style={s.close} onPress={()=>navigation.goBack()}><Ionicons name="close" size={20} color={p.text}/></Pressable>}/>
    {loading?<Skeleton height={120}/>:app.veiculoAtivo&&<View style={s.car}><View style={s.silhouette}><Ionicons name="car-sport" size={34} color={p.lilac}/></View><View style={s.carText}><Text style={s.active}>ATIVO AGORA</Text><Text style={s.model} numberOfLines={1}>{app.veiculoAtivo.modelo}</Text><Text style={s.meta} numberOfLines={1}>{app.veiculoAtivo.ano} · {app.veiculoAtivo.cod_obd2}</Text></View><View style={s.actions}><Pressable onPress={startEdit} hitSlop={8}><Ionicons name="create-outline" size={20} color={p.lilac}/></Pressable><Pressable onPress={remove} disabled={saving} hitSlop={8}><Ionicons name="trash-outline" size={19} color={p.critical}/></Pressable></View></View>}
    <Text style={s.section}>{editing?'Editar veículo':'Vincular outro veículo'}</Text>
    <Text style={s.label}>Modelo</Text><TextInput style={s.input} value={modelo} onChangeText={setModelo} placeholder="Ex: Honda Civic Touring" placeholderTextColor={p.textDim}/>
    <View style={[s.two,width<360&&s.one]}><View style={s.yearField}><Text style={s.label}>Ano</Text><TextInput style={s.input} value={ano} onChangeText={setAno} keyboardType="numeric" maxLength={4} placeholder="2022" placeholderTextColor={p.textDim}/></View><View style={s.codeField}><Text style={s.label}>Código OBD2</Text><TextInput style={s.input} value={codigo} onChangeText={setCodigo} autoCapitalize="characters" placeholder="ELM327..." placeholderTextColor={p.textDim}/></View></View>
    <PrimaryButton title={saving?'Salvando...':editing?'Salvar alterações':'Vincular veículo'} onPress={save} disabled={saving} icon={editing?'checkmark':'add'}/>
    {editing&&<Pressable onPress={cancelEdit} style={s.cancel}><Text style={s.cancelText}>Cancelar edição</Text></Pressable>}
  </ScrollView></KeyboardAvoidingView></ThemedSafeAreaView>;
}

const styles=p=>StyleSheet.create({flex:{flex:1},scroll:{paddingHorizontal:20,paddingTop:14,paddingBottom:80,alignSelf:'center',width:'100%',maxWidth:620},close:{width:40,height:40,backgroundColor:p.high,borderRadius:12,alignItems:'center',justifyContent:'center'},car:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:p.raised,borderRadius:radii.panel,padding:16,borderWidth:1,borderColor:p.line},silhouette:{width:58,height:58,backgroundColor:p.inset,borderRadius:radii.control,alignItems:'center',justifyContent:'center'},carText:{flex:1,minWidth:0},active:{fontFamily:fonts.bold,color:p.success,fontSize:8},model:{fontFamily:fonts.display,color:p.text,fontSize:23},meta:{fontFamily:fonts.body,color:p.textMuted,fontSize:10},actions:{gap:14,alignItems:'center'},section:{fontFamily:fonts.bold,color:p.text,fontSize:15,marginTop:24,marginBottom:14},label:{fontFamily:fonts.bold,color:p.textDim,fontSize:10,marginBottom:7,textTransform:'uppercase'},input:{height:54,backgroundColor:p.raised,borderRadius:radii.control,paddingHorizontal:16,color:p.text,fontFamily:fonts.medium,fontSize:16,marginBottom:12,borderWidth:1,borderColor:p.line},two:{flexDirection:'row',gap:12},one:{flexDirection:'column',gap:0},yearField:{flex:.7,minWidth:100},codeField:{flex:1.3,minWidth:0},cancel:{padding:16},cancelText:{fontFamily:fonts.medium,color:p.textMuted,fontSize:12,textAlign:'center'}});
