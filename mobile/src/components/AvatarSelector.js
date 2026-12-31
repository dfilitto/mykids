import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AVATARS, COLORS } from '../theme/theme';
import { pickProfilePhoto } from '../services/photoHelper';
import { showAlert } from '../services/feedback';
import { AvatarCircle } from './Ui';

/**
 * Seletor completo de Avatar Grande (Fantasia/Herois + Pessoas) e Foto Real (Camera/Galeria).
 * Funciona tanto para Pais quanto para Criancas.
 */
export function AvatarSelector({
  selectedKey,
  onSelectKey,
  photoUrl = null,
  pickedPhoto = null,
  onPickPhoto,
  onClearPhoto,
  defaultCategory = 'fantasy',
  accentColor = COLORS.parentPrimary,
}) {
  const [category, setCategory] = useState(defaultCategory);

  const filtered = AVATARS.filter((a) => a.category === category);
  const hasPhoto = Boolean(pickedPhoto?.uri || photoUrl);

  const handlePhoto = async (source) => {
    try {
      const file = await pickProfilePhoto(source);
      if (file && onPickPhoto) {
        onPickPhoto(file);
      }
    } catch (e) {
      showAlert('Foto de perfil', e.message || 'Não foi possível selecionar a foto.');
    }
  };

  return (
    <View style={styles.container}>
      {/* Previa grande centralizada */}
      <View style={styles.previewRow}>
        <AvatarCircle
          avatarKey={selectedKey}
          photoUrl={hasPhoto && !pickedPhoto?.uri ? photoUrl : null}
          localPhotoUri={pickedPhoto?.uri || null}
          size={88}
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.previewTitle}>Foto ou Avatar</Text>
          <Text style={styles.previewSub}>
            Escolha um personagem grande abaixo ou adicione uma foto real!
          </Text>
          <View style={styles.photoBtns}>
            <TouchableOpacity
              onPress={() => handlePhoto('camera')}
              style={[styles.photoBtn, { borderColor: accentColor }]}
            >
              <Text style={[styles.photoBtnText, { color: accentColor }]}>📷 Câmera</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handlePhoto('gallery')}
              style={[styles.photoBtn, { borderColor: accentColor }]}
            >
              <Text style={[styles.photoBtnText, { color: accentColor }]}>🖼️ Galeria</Text>
            </TouchableOpacity>
          </View>
          {hasPhoto && onClearPhoto ? (
            <TouchableOpacity onPress={onClearPhoto} style={{ marginTop: 6 }}>
              <Text style={styles.clearPhotoText}>Usar avatar ilustrado no lugar da foto</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Abas de categoria */}
      <View style={styles.catTabs}>
        <TouchableOpacity
          onPress={() => setCategory('fantasy')}
          style={[styles.catTab, category === 'fantasy' && styles.catTabActive]}
        >
          <Text style={[styles.catTabText, category === 'fantasy' && { color: accentColor }]}>
            ⚔️ Fantasia & Heróis
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setCategory('people')}
          style={[styles.catTab, category === 'people' && styles.catTabActive]}
        >
          <Text style={[styles.catTabText, category === 'people' && { color: accentColor }]}>
            👨‍👩‍👧‍👦 Pessoas
          </Text>
        </TouchableOpacity>
      </View>

      {/* Grade de avatares grandes */}
      <View style={styles.grid}>
        {filtered.map((av) => {
          const isSelected = !hasPhoto && selectedKey === av.key;
          return (
            <TouchableOpacity
              key={av.key}
              activeOpacity={0.8}
              onPress={() => {
                if (hasPhoto && onClearPhoto) {
                  onClearPhoto();
                }
                onSelectKey(av.key);
              }}
              style={[
                styles.avatarCard,
                isSelected && {
                  borderColor: accentColor,
                  backgroundColor: '#EEF2FF',
                },
              ]}
            >
              <AvatarCircle avatarKey={av.key} size={58} />
              <Text
                numberOfLines={1}
                style={[styles.avatarLabel, isSelected && { color: accentColor, fontWeight: '800' }]}
              >
                {av.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  previewSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  photoBtns: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  photoBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
  },
  photoBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  clearPhotoText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.danger,
  },
  catTabs: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 3,
    marginBottom: 12,
  },
  catTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  catTabActive: {
    backgroundColor: '#FFFFFF',
  },
  catTabText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  avatarCard: {
    width: '23%',
    minWidth: 74,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  avatarLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 6,
    textAlign: 'center',
  },
});
