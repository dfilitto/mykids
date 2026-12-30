import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TextInput, View } from 'react-native';
import { COLORS } from '../theme/theme';
import { PrimaryButton } from './Ui';

export function PinModal({ visible, onClose, onConfirm, loading = false, error = '' }) {
  const [pin, setPin] = useState('');

  const handleConfirm = async () => {
    if (pin.length !== 4) return;
    await onConfirm(pin);
    setPin('');
  };

  const handleCancel = () => {
    setPin('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleCancel}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.emoji}>🔐</Text>
          <Text style={styles.title}>Área do Responsável</Text>
          <Text style={styles.subtitle}>
            Digite o PIN de 4 dígitos para sair do Modo Criança e voltar ao painel dos pais.
          </Text>

          <TextInput
            value={pin}
            onChangeText={(txt) => setPin(txt.replace(/\D/g, '').slice(0, 4))}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={4}
            placeholder="••••"
            placeholderTextColor={COLORS.textMuted}
            style={styles.pinInput}
            autoFocus
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <View style={styles.row}>
            <PrimaryButton
              title="Cancelar"
              outline
              color={COLORS.textSecondary}
              onPress={handleCancel}
              style={{ flex: 1 }}
            />
            <PrimaryButton
              title="Desbloquear"
              color={COLORS.parentPrimary}
              disabled={pin.length !== 4}
              loading={loading}
              onPress={handleConfirm}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 24,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
  },
  emoji: {
    fontSize: 36,
    marginBottom: 8,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
    lineHeight: 19,
  },
  pinInput: {
    width: 170,
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: COLORS.parentPrimary,
    borderRadius: 14,
    paddingVertical: 12,
    color: COLORS.text,
    marginBottom: 12,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 4,
  },
});
