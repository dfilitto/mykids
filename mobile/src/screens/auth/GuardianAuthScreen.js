import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { Card, InputField, PrimaryButton } from '../../components/Ui';
import { AvatarSelector } from '../../components/AvatarSelector';
import { COLORS } from '../../theme/theme';

export function GuardianAuthScreen({ navigation }) {
  const { loginGuardian, registerGuardian } = useAuth();
  const [tab, setTab] = useState('login'); // login | register
  const [name, setName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatarKey, setAvatarKey] = useState('person_mom');
  const [avatarPhoto, setAvatarPhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    try {
      if (tab === 'login') {
        await loginGuardian({ email: email.trim(), password });
      } else {
        await registerGuardian({
          name: name.trim(),
          familyName: familyName.trim(),
          email: email.trim(),
          password,
          avatarKey,
          avatarPhoto,
        });
      }
    } catch (e) {
      setError(e.message || 'Erro ao autenticar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← Voltar</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Painel do Responsável</Text>
          <Text style={styles.subtitle}>
            {tab === 'login'
              ? 'Entre com seu e-mail e senha para acompanhar seus filhos.'
              : 'Crie a conta da sua família e escolha seu avatar ou foto!'}
          </Text>

          <View style={styles.tabs}>
            <TouchableOpacity
              onPress={() => {
                setTab('login');
                setError('');
              }}
              style={[styles.tabBtn, tab === 'login' && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, tab === 'login' && styles.tabTextActive]}>
                Já tenho conta
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setTab('register');
                setError('');
              }}
              style={[styles.tabBtn, tab === 'register' && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, tab === 'register' && styles.tabTextActive]}>
                Criar conta
              </Text>
            </TouchableOpacity>
          </View>

          <Card>
            {tab === 'register' ? (
              <>
                <AvatarSelector
                  selectedKey={avatarKey}
                  onSelectKey={setAvatarKey}
                  pickedPhoto={avatarPhoto}
                  onPickPhoto={setAvatarPhoto}
                  onClearPhoto={() => setAvatarPhoto(null)}
                  defaultCategory="people"
                  accentColor={COLORS.parentPrimary}
                />

                <InputField
                  label="Seu nome"
                  value={name}
                  onChangeText={setName}
                  placeholder="Ex.: Maria Silva"
                  style={{ marginTop: 8 }}
                />
                <InputField
                  label="Nome da família (opcional)"
                  value={familyName}
                  onChangeText={setFamilyName}
                  placeholder="Ex.: Família Silva"
                />
              </>
            ) : null}

            <InputField
              label="E-mail"
              value={email}
              onChangeText={setEmail}
              placeholder="voce@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <InputField
              label="Senha"
              value={password}
              onChangeText={setPassword}
              placeholder="Mínimo 6 caracteres"
              secureTextEntry
              autoCapitalize="none"
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <PrimaryButton
              title={tab === 'login' ? 'Entrar no MyKids' : 'Criar Conta da Família'}
              onPress={handleSubmit}
              loading={loading}
              color={COLORS.parentPrimary}
              style={{ marginTop: 6 }}
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 20, paddingBottom: 40 },
  backBtn: { marginBottom: 14 },
  backText: { color: COLORS.parentPrimary, fontWeight: '700', fontSize: 15 },
  title: { fontSize: 26, fontWeight: '900', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 4, marginBottom: 18 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  tabText: {
    fontWeight: '700',
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  tabTextActive: {
    color: COLORS.parentPrimary,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
});
