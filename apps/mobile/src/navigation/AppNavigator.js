import React from 'react';
import {ActivityIndicator,StyleSheet,Text,View} from 'react-native';
import {NavigationContainer,DarkTheme,DefaultTheme} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import {useApp} from '../context/AppContext';
import {colors,lightColors,fonts,shadows} from '../theme';
import LoginScreen from '../screens/LoginScreen'; import CadastroScreen from '../screens/CadastroScreen'; import HomeScreen from '../screens/HomeScreen'; import MonitoramentoScreen from '../screens/MonitoramentoScreen'; import DiagnosticoScreen from '../screens/DiagnosticoScreen'; import HistoricoScreen from '../screens/HistoricoScreen'; import VeiculosScreen from '../screens/VeiculosScreen'; import PerfilScreen from '../screens/PerfilScreen';

import RecuperarSenhaScreen from '../screens/RecuperarSenhaScreen';

const Stack=createNativeStackNavigator(),Tab=createBottomTabNavigator();
const items={Home:['speedometer','Início'],Diagnóstico:['warning','Diagnóstico'],Monitoramento:['pulse','Ao vivo'],Histórico:['analytics','Histórico'],Perfil:['person','Perfil']};

function TabIcon({route,focused,palette}){const [icon,label]=items[route.name];const primary=route.name==='Monitoramento';return <View style={[s.item,focused&&{backgroundColor:palette.high}]}><Ionicons name={icon} size={primary?21:19} color={focused?palette.purple:palette.textDim}/><Text style={[s.label,{color:focused?palette.text:palette.textDim}]}>{label}</Text></View>}

function Tabs(){const insets=useSafeAreaInsets(),{colorMode}=useApp(),palette=colorMode==='light'?lightColors:colors;return <Tab.Navigator backBehavior="history" screenOptions={({route})=>({headerShown:false,animation:'none',sceneStyle:{backgroundColor:palette.base},tabBarShowLabel:false,tabBarActiveTintColor:palette.purple,tabBarInactiveTintColor:palette.textDim,tabBarStyle:[s.tab,{height:62+insets.bottom,paddingBottom:Math.max(insets.bottom,8),backgroundColor:palette.canvas,borderColor:palette.line}],tabBarItemStyle:s.tabItem,tabBarIcon:({focused})=><TabIcon route={route} focused={focused} palette={palette}/>,tabBarHideOnKeyboard:true})}><Tab.Screen name="Home" component={HomeScreen}/><Tab.Screen name="Diagnóstico" component={DiagnosticoScreen}/><Tab.Screen name="Monitoramento" component={MonitoramentoScreen}/><Tab.Screen name="Histórico" component={HistoricoScreen}/><Tab.Screen name="Perfil" component={PerfilScreen}/></Tab.Navigator>}

export default function AppNavigator(){const {usuario,authLoading,colorMode,passwordRecovery}=useApp(),palette=colorMode==='light'?lightColors:colors,base=colorMode==='light'?DefaultTheme:DarkTheme;if(authLoading)return <View style={[s.loading,{backgroundColor:palette.base}]}><ActivityIndicator size="large" color={palette.purple}/></View>;return <NavigationContainer theme={{...base,dark:colorMode==='dark',colors:{...base.colors,background:palette.base,card:palette.canvas,text:palette.text,primary:palette.purple,border:palette.line}}}><Stack.Navigator screenOptions={{headerShown:false,animation:'slide_from_right',animationDuration:280,contentStyle:{backgroundColor:palette.base}}}>{passwordRecovery?<Stack.Screen name="Nova senha" component={RecuperarSenhaScreen}/>:!usuario?<><Stack.Screen name="Login" component={LoginScreen}/><Stack.Screen name="Cadastro" component={CadastroScreen}/><Stack.Screen name="Recuperar senha" component={RecuperarSenhaScreen}/></>:<><Stack.Screen name="Main" component={Tabs}/><Stack.Screen name="Veículos" component={VeiculosScreen}/></>}</Stack.Navigator></NavigationContainer>}

const s=StyleSheet.create({loading:{flex:1,alignItems:'center',justifyContent:'center'},tab:{position:'absolute',left:12,right:12,bottom:0,borderTopWidth:1,borderTopLeftRadius:20,borderTopRightRadius:20,paddingTop:7,...shadows.float},tabItem:{height:50},item:{width:62,height:44,alignItems:'center',justifyContent:'center',gap:2,borderRadius:12},label:{fontFamily:fonts.medium,fontSize:8}});
