import React, { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
} from '@expo-google-fonts/nunito';
import { AuthProvider } from './src/context/AuthContext';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  const [fontsLoaded] = useFonts({
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });

  // Aplica tipografia Nunito globalmente na versao Web e suaviza scrollbars
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const id = 'mykids-web-polish';
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    style.id = id;
    style.textContent = `
      html, body, #root {
        height: 100%;
        background: linear-gradient(135deg, #EEF2FF 0%, #F5F3FF 50%, #FFF7ED 100%);
        font-family: 'Nunito_600SemiBold', 'Nunito_500Medium', system-ui, -apple-system, sans-serif;
      }
      * {
        font-family: 'Nunito_600SemiBold', 'Nunito_500Medium', system-ui, -apple-system, sans-serif;
      }
    `;
    document.head.appendChild(style);
  }, [fontsLoaded]);

  const content = (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <AppNavigator fontsReady={fontsLoaded} />
      </AuthProvider>
    </SafeAreaProvider>
  );

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webOuter}>
        <View style={styles.webShell}>{content}</View>
      </View>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  webOuter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  webShell: {
    flex: 1,
    width: '100%',
    maxWidth: 490,
    backgroundColor: '#F6F8FC',
    shadowColor: '#1E1B4B',
    shadowOpacity: 0.14,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 10 },
    overflow: 'hidden',
  },
});
