import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../../theme/theme';

export function WelcomeScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.hero}>
          <Text style={styles.logoEmoji}>🌟🪙</Text>
          <Text style={styles.brand}>MyKids</Text>
          <Text style={styles.tagline}>
            Tarefas do dia a dia viram missões, conquistas e educação financeira para toda a família!
          </Text>
        </View>

        <View style={styles.cards}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.roleCard, styles.parentCard]}
            onPress={() => navigation.navigate('GuardianAuth')}
          >
            <Text style={styles.roleEmoji}>👨‍👩‍👧‍👦</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.roleTitle}>Sou Responsável</Text>
              <Text style={styles.roleSub}>
                Criar conta da família, cadastrar filhos, tarefas, prêmios e aprovar atividades.
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.roleCard, styles.childCard]}
            onPress={() => navigation.navigate('ChildCodeLogin')}
          >
            <Text style={styles.roleEmoji}>🚀</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.roleTitle}>Sou Criança</Text>
              <Text style={styles.roleSub}>
                Entrar com o código mágico fornecido pelo meu pai ou mãe!
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <Text style={styles.footerHint}>
          Também é possível usar o Modo Criança no mesmo celular do responsável protegido por PIN.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'space-between',
  },
  hero: {
    alignItems: 'center',
    marginTop: 32,
  },
  logoEmoji: {
    fontSize: 54,
    marginBottom: 8,
  },
  brand: {
    fontSize: 38,
    fontWeight: '900',
    color: COLORS.parentPrimary,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 22,
    maxWidth: 320,
  },
  cards: {
    gap: 14,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 20,
    borderRadius: 20,
    borderWidth: 2,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  parentCard: {
    backgroundColor: '#FFFFFF',
    borderColor: COLORS.parentPrimary,
  },
  childCard: {
    backgroundColor: '#F5F3FF',
    borderColor: COLORS.childPrimary,
  },
  roleEmoji: {
    fontSize: 40,
  },
  roleTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
  },
  roleSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  footerHint: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 8,
  },
});
