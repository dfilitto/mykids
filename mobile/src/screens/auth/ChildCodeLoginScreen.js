import React, { useState } from 'react';
import {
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
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← Voltar</Text>
          </TouchableOpacity>

          <View style={styles.center}>
            <Text style={styles.emoji}>🚀✨</Text>
            <Text style={styles.title}>Entrar nas Missões!</Text>
            <Text style={styles.subtitle}>
              Peça o código mágico para o seu pai ou sua mãe e digite abaixo:
            </Text>
          </View>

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
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.childBg },
  scroll: { padding: 22 },
  backBtn: { marginBottom: 14 },
  backText: { color: COLORS.childPrimary, fontWeight: '700', fontSize: 15 },
  center: { alignItems: 'center', marginBottom: 20 },
  emoji: { fontSize: 52, marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '900', color: COLORS.childPrimaryDark },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 300,
    lineHeight: 20,
  },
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
