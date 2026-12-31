import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/theme';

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
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 58 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 6,
          elevation: 12,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
        tabBarIcon: ({ color, size }) => {
          const icons = {
            Inicio: 'home',
            Aprovar: 'checkmark-done-circle',
            Tarefas: 'list-circle',
            Familia: 'people',
          };
          return <Ionicons name={icons[route.name] || 'ellipse'} size={size} color={color} />;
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

function ChildTabs() {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(10, insets.bottom);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.childPrimary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E9D5FF',
          borderTopWidth: 1,
          height: 60 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 6,
          elevation: 12,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '800' },
        tabBarIcon: ({ color, size }) => {
          const icons = {
            Missoes: 'rocket',
            Carteira: 'wallet',
            Cofrinho: 'star',
            Premios: 'trophy',
          };
          return <Ionicons name={icons[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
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
        <Text style={{ fontSize: 48, marginBottom: 10 }}>🌟🪙</Text>
        <Text style={styles.splashTitle}>MyKids</Text>
        <ActivityIndicator color={COLORS.parentPrimary} style={{ marginTop: 14 }} />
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
  splashTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORS.parentPrimary,
  },
});
