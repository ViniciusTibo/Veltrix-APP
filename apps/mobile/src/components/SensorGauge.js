import React from 'react';
import {StyleSheet,Text,View} from 'react-native';
import Svg,{Circle} from 'react-native-svg';
import {useApp} from '../context/AppContext';
import {colors,lightColors,fonts,radii} from '../theme';

export function SensorGauge({label,value=0,unit,max=100,color=colors.purple,size=160,compact=false}){
  const {colorMode}=useApp();
  const palette=colorMode==='light'?lightColors:colors;
  const accent=color===colors.purple&&colorMode==='light'?palette.purple:color;
  const numeric=Math.max(0,Math.min(Number(value)||0,max));
  const radius=47;
  const circumference=2*Math.PI*radius;
  const progress=numeric/max;
  const cardHeight=compact?174:Math.max(190,size*.72);
  return <View style={[s.card,{width:size,height:cardHeight,backgroundColor:palette.raised,borderColor:palette.line}]}><View style={s.heading}><Text style={[s.label,{color:palette.textMuted}]}>{label}</Text><View style={[s.status,{backgroundColor:accent}]}/></View><View style={s.meter}><Svg width="116" height="116" viewBox="0 0 116 116"><Circle cx="58" cy="58" r={radius} fill="none" stroke={palette.line} strokeWidth="7"/><Circle cx="58" cy="58" r={radius} fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${circumference*progress} ${circumference}`} rotation="-90" origin="58,58"/></Svg><View style={s.readout}><Text numberOfLines={1} adjustsFontSizeToFit style={[s.value,{color:palette.text},compact&&s.compact]}>{value}</Text><Text style={[s.unit,{color:palette.textMuted}]}>{unit}</Text></View></View></View>;
}

const s=StyleSheet.create({card:{backgroundColor:colors.raised,borderRadius:radii.panel,borderWidth:1,borderColor:colors.line,padding:14,alignItems:'center',overflow:'hidden'},heading:{width:'100%',flexDirection:'row',justifyContent:'space-between',alignItems:'center'},label:{fontFamily:fonts.medium,color:colors.textMuted,fontSize:10,textTransform:'uppercase',letterSpacing:.7},status:{width:6,height:6,borderRadius:6},meter:{height:126,minHeight:126,width:126,flexGrow:0,flexShrink:0,alignItems:'center',justifyContent:'center',marginTop:4},readout:{position:'absolute',alignItems:'center'},value:{fontFamily:fonts.display,color:colors.text,fontSize:34,lineHeight:36,fontVariant:['tabular-nums']},compact:{fontSize:29},unit:{fontFamily:fonts.medium,color:colors.textMuted,fontSize:9,textTransform:'uppercase',letterSpacing:.6}});
