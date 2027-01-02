import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../theme/theme';

export function WelcomeScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <LinearGradient
        colors={['#3730A3', '#4F46E5', '#7C3AED']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.decor} />
        <View style={styles.logoBadge}>
          <Image source={require('../../../assets/icon.png')} style={styles.logoImg} />
        </View>
        <Text style={styles.brand}>MyKids</Text>
        <Text style={styles.tagline}>
          Rotina divertida, conquistas em família e educação financeira na prática!
        </Text>
      </LinearGradient>

      <View style={styles.container}>
        <Text style={styles.prompt}>Quem vai usar o app agora?</Text>

        <View style={styles.cards}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.roleCard, styles.parentCard]}
            onPress={() => navigation.navigate('GuardianAuth')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#EEF2FF' }]}>
              <Ionicons name="people" size={28} color={COLORS.parentPrimary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.roleTitle}>Sou Responsável</Text>
              <Text style={styles.roleSub}>
                Gerenciar filhos, tarefas, prêmios, mesada e aprovar missões.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color={COLORS.parentPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.roleCard, styles.childCard]}
            onPress={() => navigation.navigate('ChildCodeLogin')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#F3E8FF' }]}>
              <Ionicons name="rocket" size={28} color={COLORS.childPrimary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.roleTitle}>Sou Criança / Jovem</Text>
              <Text style={styles.roleSub}>
                Entrar com meu código mágico para cumprir missões e juntar coins!
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color={COLORS.childPrimary} />
          </TouchableOpacity>
        </View>

        <Text style={styles.footerHint}>
          💡 Dica: você também pode ativar o Modo Criança no celular do responsável protegido por PIN.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  hero: {
    paddingHorizontal: 26,
    paddingTop: 34,
    paddingBottom: 38,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  decor: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.1)',
    top: -60,
    right: -40,
  },
  logoBadge: {
    width: 92,
    height: 92,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    padding: 4,
    marginBottom: 14,
    shadowColor: '#1E1B4B',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  logoImg: { width: '100%', height: '100%', borderRadius: 24 },
  brand: { fontSize: 38, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.6 },
  tagline: {
    fontSize: 14,
    color: '#E0E7FF',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
    maxWidth: 300,
  },
  container: {
    flex: 1,
    padding: 22,
    justifyContent: 'space-between',
  },
  prompt: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 6,
    marginBottom: 12,
  },
  cards: { gap: 14 },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: 22,
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  parentCard: { borderColor: '#C7D2FE' },
  childCard: { borderColor: '#DDD6FE' },
  iconBox: {
    width: 58,
    height: 58,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleEmoji: { fontSize: 32 },
  roleTitle: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  roleSub: { fontSize: 13, color: COLORS.textSecondary, marginTop: 3, lineHeight: 18 },
  footerHint: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 4,
    lineHeight: 18,
  },
});
