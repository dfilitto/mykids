import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AVATARS, COLORS } from '../theme/theme';
import { pickProfilePhoto } from '../services/photoHelper';
import { showAlert } from '../services/feedback';
import { AvatarCircle } from './Ui';

/**
 * Seletor de Avatares estilo Netflix / Crunchyroll (grade grande de retratos ilustrados)
 * + opcao de adicionar foto real pela camera ou galeria.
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
      {/* Previa grande estilo perfil streaming */}
      <View style={styles.previewRow}>
        <AvatarCircle
          avatarKey={selectedKey}
          photoUrl={hasPhoto && !pickedPhoto?.uri ? photoUrl : null}
          localPhotoUri={pickedPhoto?.uri || null}
          size={92}
          roundedSquare
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.previewTitle}>Escolha seu Personagem</Text>
          <Text style={styles.previewSub}>
            Selecione um avatar estilo anime/streaming abaixo ou use sua própria foto!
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
            <TouchableOpacity onPress={onClearPhoto} style={{ marginTop: 7 }}>
              <Text style={styles.clearPhotoText}>Remover foto e usar avatar ilustrado</Text>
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
            👨‍👩‍👧‍👦 Família & Pessoas
          </Text>
        </TouchableOpacity>
      </View>

      {/* Grade 3 colunas estilo Netflix / Crunchyroll */}
      <View style={styles.grid}>
        {filtered.map((av) => {
          const isSelected = !hasPhoto && selectedKey === av.key;
          return (
            <TouchableOpacity
              key={av.key}
              activeOpacity={0.85}
              onPress={() => {
                if (hasPhoto && onClearPhoto) {
                  onClearPhoto();
                }
                onSelectKey(av.key);
              }}
              style={styles.tileWrap}
            >
              <View
                style={[
                  styles.portraitFrame,
                  { backgroundColor: av.bg },
                  isSelected && {
                    borderColor: accentColor,
                    borderWidth: 3.5,
                    transform: [{ scale: 1.03 }],
                  },
                ]}
              >
                <Image source={av.image} style={styles.portraitImg} resizeMode="cover" />
                {isSelected ? (
                  <View style={[styles.checkBadge, { backgroundColor: accentColor }]}>
                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  </View>
                ) : null}
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.avatarLabel,
                  isSelected && { color: accentColor, fontWeight: '900' },
                ]}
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
  container: { marginVertical: 6 },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  previewTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  previewSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2, lineHeight: 16 },
  photoBtns: { flexDirection: 'row', gap: 8, marginTop: 10 },
  photoBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1.5,
    backgroundColor: '#F8FAFC',
  },
  photoBtnText: { fontSize: 12, fontWeight: '800' },
  clearPhotoText: { fontSize: 11, fontWeight: '700', color: COLORS.danger },
  catTabs: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 14,
    padding: 4,
    marginBottom: 14,
  },
  catTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  catTabActive: { backgroundColor: '#FFFFFF' },
  catTabText: { fontSize: 12, fontWeight: '800', color: COLORS.textSecondary },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  tileWrap: {
    width: '31%',
    alignItems: 'center',
  },
  portraitFrame: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    position: 'relative',
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  portraitImg: {
    width: '100%',
    height: '100%',
  },
  checkBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  avatarLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 6,
    textAlign: 'center',
  },
});
