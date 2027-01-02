import React from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { COLORS, FONTS, getChildTheme } from '../theme/theme';

// Auth screens
import { WelcomeScreen } from '../screens/auth/WelcomeScreen';
import { GuardianAuthScreen } from '../screens/auth/GuardianAuthScreen';
import { ChildCodeLoginScreen } from '../screens/auth/ChildCodeLoginScreen';

// Guardian screens
import { GuardianHomeScreen } from '../screens/guardian/GuardianHomeScreen';
import { ApprovalQueueScreen } from '../screens/guardian/ApprovalQueueScreen';
import { GuardianTasksScreen } from '../screens/guardian/GuardianTasksScreen';
import { GuardianFamilyScreen } from '../screens/guardian/GuardianFamilyScreen';

// Child screens
import { ChildMissionsScreen } from '../screens/child/ChildMissionsScreen';
import { ChildWalletScreen } from '../screens/child/ChildWalletScreen';
import { ChildGoalsScreen } from '../screens/child/ChildGoalsScreen';
import { ChildRewardsScreen } from '../screens/child/ChildRewardsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="GuardianAuth" component={GuardianAuthScreen} />
      <Stack.Screen name="ChildCodeLogin" component={ChildCodeLoginScreen} />
    </Stack.Navigator>
  );
}

function GuardianTabs() {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(10, insets.bottom);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.parentPrimary,
        tabBarInactiveTintColor: '#64748B',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E8EDF5',
          borderTopWidth: 1,
          borderTopLeftRadius: 22,
          borderTopRightRadius: 22,
          height: 64 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 8,
          shadowColor: '#0F172A',
          shadowOpacity: 0.08,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: -4 },
          elevation: 14,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '800', marginTop: 2 },
        tabBarIcon: ({ focused, color }) => {
          const map = {
            Inicio: focused ? 'home' : 'home-outline',
            Aprovar: focused ? 'checkmark-done-circle' : 'checkmark-done-circle-outline',
            Tarefas: focused ? 'clipboard' : 'clipboard-outline',
            Familia: focused ? 'people' : 'people-outline',
          };
          return (
            <View style={[styles.tabPill, focused && { backgroundColor: '#EEF2FF' }]}>
              <Ionicons name={map[route.name] || 'ellipse'} size={22} color={color} />
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="Inicio" component={GuardianHomeScreen} options={{ title: 'Início' }} />
      <Tab.Screen name="Aprovar" component={ApprovalQueueScreen} options={{ title: 'Aprovar' }} />
      <Tab.Screen name="Tarefas" component={GuardianTasksScreen} options={{ title: 'Tarefas' }} />
      <Tab.Screen name="Familia" component={GuardianFamilyScreen} options={{ title: 'Família' }} />
    </Tab.Navigator>
  );
}

const CHILD_TAB_THEME = {
  Missoes: { color: '#7C3AED', bg: '#F3E8FF', label: 'Missões' },
  Carteira: { color: '#D97706', bg: '#FEF3C7', label: 'Carteira' },
  Cofrinho: { color: '#FF6B00', bg: '#FFF0E5', label: 'Cofrinho' },
  Premios: { color: '#0284C7', bg: '#E0F2FE', label: 'Prêmios' },
};

function ChildTabs() {
  const { child } = useAuth();
  const childTheme = getChildTheme(child?.theme_key);
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(10, insets.bottom);

  const tabThemeMap = {
    ...CHILD_TAB_THEME,
    Missoes: { color: childTheme.primary, bg: childTheme.soft, label: 'Missões' },
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => {
        const theme = tabThemeMap[route.name] || tabThemeMap.Missoes;
        return {
          headerShown: false,
          tabBarActiveTintColor: theme.color,
          tabBarInactiveTintColor: '#64748B',
          tabBarStyle: {
            backgroundColor: '#FFFFFF',
            borderTopColor: '#F1E8FF',
            borderTopWidth: 1,
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
            height: 68 + bottomPad,
            paddingBottom: bottomPad,
            paddingTop: 8,
            shadowColor: '#4C1D95',
            shadowOpacity: 0.1,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: -4 },
            elevation: 16,
          },
          tabBarLabelStyle: { fontSize: 11, fontWeight: '800', marginTop: 3 },
          tabBarIcon: ({ focused }) => {
            const iconColor = focused ? theme.color : '#64748B';
            return (
              <View style={[styles.childTabPill, focused && { backgroundColor: theme.bg }]}>
                {route.name === 'Cofrinho' ? (
                  <FontAwesome5 name="piggy-bank" size={20} color={iconColor} />
                ) : route.name === 'Missoes' ? (
                  <Ionicons name={focused ? 'rocket' : 'rocket-outline'} size={22} color={iconColor} />
                ) : route.name === 'Carteira' ? (
                  <Ionicons name={focused ? 'wallet' : 'wallet-outline'} size={22} color={iconColor} />
                ) : (
                  <Ionicons name={focused ? 'trophy' : 'trophy-outline'} size={22} color={iconColor} />
                )}
              </View>
            );
          },
        };
      }}
    >
      <Tab.Screen name="Missoes" component={ChildMissionsScreen} options={{ title: 'Missões' }} />
      <Tab.Screen name="Carteira" component={ChildWalletScreen} options={{ title: 'Carteira' }} />
      <Tab.Screen name="Cofrinho" component={ChildGoalsScreen} options={{ title: 'Cofrinho' }} />
      <Tab.Screen name="Premios" component={ChildRewardsScreen} options={{ title: 'Prêmios' }} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { initializing, isGuardian, isChild } = useAuth();

  if (initializing) {
    return (
      <View style={styles.splash}>
        <Image source={require('../../assets/icon.png')} style={styles.splashLogo} />
        <Text style={styles.splashTitle}>MyKids</Text>
        <Text style={styles.splashSub}>Missões, Coins & Educação Financeira</Text>
        <ActivityIndicator color={COLORS.parentPrimary} style={{ marginTop: 18 }} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {isGuardian ? <GuardianTabs /> : isChild ? <ChildTabs /> : <AuthStack />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  splashLogo: {
    width: 104,
    height: 104,
    borderRadius: 28,
    marginBottom: 14,
  },
  splashTitle: {
    fontSize: 32,
    fontFamily: FONTS.black,
    fontWeight: '900',
    color: COLORS.parentPrimary,
  },
  splashSub: {
    fontSize: 13,
    fontFamily: FONTS.semiBold,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  tabPill: {
    width: 46,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  childTabPill: {
    width: 50,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
