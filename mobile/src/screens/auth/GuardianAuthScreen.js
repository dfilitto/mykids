import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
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
          <LinearGradient
            colors={['#312E81', '#4F46E5', '#6366F1']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
              <Text style={styles.backText}>Voltar</Text>
            </TouchableOpacity>
            <View style={styles.heroRow}>
              <Image source={require('../../../assets/icon.png')} style={styles.miniLogo} />
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Painel do Responsável</Text>
                <Text style={styles.subtitle}>
                  {tab === 'login'
                    ? 'Entre com seu e-mail e senha para acompanhar seus filhos.'
                    : 'Crie a conta da sua família e escolha seu avatar ou foto!'}
                </Text>
              </View>
            </View>
          </LinearGradient>

          <View style={styles.body}>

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
                  icon="person-outline"
                  value={name}
                  onChangeText={setName}
                  placeholder="Ex.: Maria Silva"
                  style={{ marginTop: 8 }}
                />
                <InputField
                  label="Nome da família (opcional)"
                  icon="home-outline"
                  value={familyName}
                  onChangeText={setFamilyName}
                  placeholder="Ex.: Família Silva"
                />
              </>
            ) : null}

            <InputField
              label="E-mail"
              icon="mail-outline"
              value={email}
              onChangeText={setEmail}
              placeholder="voce@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <InputField
              label="Senha"
              icon="lock-closed-outline"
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
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { paddingBottom: 40 },
  hero: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 34,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  miniLogo: {
    width: 56,
    height: 56,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 16,
  },
  backText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  title: { fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  subtitle: { fontSize: 13, color: '#E0E7FF', marginTop: 3, lineHeight: 18 },
  body: { paddingHorizontal: 20, marginTop: -16 },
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
