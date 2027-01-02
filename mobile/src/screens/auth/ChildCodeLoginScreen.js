import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { Card, PrimaryButton } from '../../components/Ui';
import { COLORS } from '../../theme/theme';

export function ChildCodeLoginScreen({ navigation }) {
  const { loginChildByCode } = useAuth();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await loginChildByCode(code.trim());
    } catch (e) {
      setError(e.message || 'Código inválido.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <LinearGradient
            colors={['#5B21B6', '#7C3AED', '#2563EB']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
              <Text style={styles.backText}>Voltar</Text>
            </TouchableOpacity>

            <View style={styles.center}>
              <View style={styles.logoWrap}>
                <Image source={require('../../../assets/icon.png')} style={styles.logoImg} />
              </View>
              <Text style={styles.title}>Entrar nas Missões!</Text>
              <Text style={styles.subtitle}>
                Peça o código mágico para o seu pai ou sua mãe e digite abaixo:
              </Text>
            </View>
          </LinearGradient>

          <View style={styles.body}>
            <Card style={styles.card}>
            <Text style={styles.label}>Código da Criança</Text>
            <TextInput
              value={code}
              onChangeText={(t) => setCode(t.toUpperCase())}
              placeholder="MK-123ABC"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={12}
              style={styles.codeInput}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <PrimaryButton
              title="Entrar no meu painel!"
              onPress={handleLogin}
              loading={loading}
              disabled={code.trim().length < 4}
              color={COLORS.childPrimary}
            />
          </Card>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.childBg },
  scroll: { paddingBottom: 34 },
  hero: {
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 40,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 14,
  },
  backText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  center: { alignItems: 'center' },
  logoWrap: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    padding: 4,
    marginBottom: 12,
  },
  logoImg: { width: '100%', height: '100%', borderRadius: 20 },
  title: { fontSize: 26, fontWeight: '900', color: '#FFFFFF' },
  subtitle: {
    fontSize: 13,
    color: '#E9D5FF',
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 290,
    lineHeight: 19,
  },
  body: { paddingHorizontal: 22, marginTop: -22 },
  card: {
    borderColor: '#DDD6FE',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.childPrimaryDark,
    marginBottom: 8,
    textAlign: 'center',
  },
  codeInput: {
    backgroundColor: '#FAF5FF',
    borderWidth: 2,
    borderColor: COLORS.childPrimary,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 3,
    textAlign: 'center',
    color: COLORS.childPrimaryDark,
    marginBottom: 14,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
});
