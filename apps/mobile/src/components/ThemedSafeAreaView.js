import React from 'react';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useApp} from '../context/AppContext';
import {colors,lightColors} from '../theme';
export function ThemedSafeAreaView({style,children,edges=['top','right','left'],...props}){const {colorMode}=useApp();const palette=colorMode==='light'?lightColors:colors;return <SafeAreaView {...props} edges={edges} style={[{flex:1,backgroundColor:palette.base},style,colorMode==='light'&&{backgroundColor:palette.base}]}>{children}</SafeAreaView>}
