import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { PrimaryButton } from './Ui';
import {
  APP_WALLPAPERS,
  CHILD_THEMES,
  COLORS,
  FONTS,
  PIGGY_MASCOTS,
} from '../theme/theme';

export function AppearanceModal({
  visible,
  onClose,
  mode = 'child', // 'child' | 'guardian'
  initialTheme = 'purple',
  initialPiggy = 'piggy_classic',
  initialWallpaper = 'wall_none',
  onSave,
  saving = false,
}) {
  const [themeKey, setThemeKey] = useState(initialTheme || 'purple');
  const [piggyKey, setPiggyKey] = useState(initialPiggy || 'piggy_classic');
  const [wallpaperKey, setWallpaperKey] = useState(initialWallpaper || 'wall_none');

  useEffect(() => {
    if (visible) {
      setThemeKey(initialTheme || 'purple');
      setPiggyKey(initialPiggy || 'piggy_classic');
      setWallpaperKey(initialWallpaper || 'wall_none');
    }
  }, [visible, initialTheme, initialPiggy, initialWallpaper]);

  const activeTheme = CHILD_THEMES.find((t) => t.key === themeKey) || CHILD_THEMES[0];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Personalizar Aparência</Text>
            <Text style={styles.headerSub}>
              {mode === 'child'
                ? 'Deixe o app, o porquinho e o fundo com a sua cara!'
                : 'Escolha um papel de parede suave para o seu painel'}
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          {mode === 'child' ? (
            <>
              <Text style={styles.sectionTitle}>Cor do Seu Painel</Text>
              <View style={styles.themeRow}>
                {CHILD_THEMES.map((t) => {
                  const selected = themeKey === t.key;
                  return (
                    <TouchableOpacity
                      key={t.key}
                      activeOpacity={0.85}
                      onPress={() => setThemeKey(t.key)}
                      style={[
                        styles.themeTile,
                        selected && { borderColor: t.primary, backgroundColor: t.soft },
                      ]}
                    >
                      <LinearGradient
                        colors={t.gradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.themeCircle}
                      >
                        {selected ? <Ionicons name="checkmark" size={18} color="#FFFFFF" /> : null}
                      </LinearGradient>
                      <Text style={[styles.themeLabel, selected && { color: t.dark }]} numberOfLines={1}>
                        {t.label.split(' ')[0]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.sectionTitle, { marginTop: 18 }]}>Mascote do Porquinho</Text>
              <Text style={styles.sectionHint}>
                Escolha qual porquinho vai guardar as suas moedas no Cofrinho!
              </Text>
              <View style={styles.piggyGrid}>
                {PIGGY_MASCOTS.map((p) => {
                  const selected = piggyKey === p.key;
                  return (
                    <TouchableOpacity
                      key={p.key}
                      activeOpacity={0.85}
                      onPress={() => setPiggyKey(p.key)}
                      style={[
                        styles.piggyTile,
                        selected && { borderColor: activeTheme.primary, backgroundColor: activeTheme.soft },
                      ]}
                    >
                      <View style={[styles.piggyImgWrap, { borderColor: selected ? activeTheme.primary : p.ring }]}>
                        <Image source={p.image} style={styles.piggyImg} resizeMode="cover" />
                        {selected ? (
                          <View style={[styles.checkDot, { backgroundColor: activeTheme.primary }]}>
                            <Ionicons name="checkmark" size={13} color="#FFFFFF" />
                          </View>
                        ) : null}
                      </View>
                      <Text style={[styles.piggyLabel, selected && { color: activeTheme.dark }]}>
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          ) : null}

          <Text style={[styles.sectionTitle, mode === 'child' ? { marginTop: 18 } : null]}>
            Papel de Parede do App
          </Text>
          <Text style={styles.sectionHint}>
            Fundos suaves pensados para deixar o app lindo sem atrapalhar a leitura.
          </Text>
          <View style={styles.wallGrid}>
            {APP_WALLPAPERS.map((w) => {
              const selected = wallpaperKey === w.key;
              return (
                <TouchableOpacity
                  key={w.key}
                  activeOpacity={0.85}
                  onPress={() => setWallpaperKey(w.key)}
                  style={[
                    styles.wallCard,
                    selected && { borderColor: mode === 'child' ? activeTheme.primary : COLORS.parentPrimary },
                  ]}
                >
                  <View style={styles.wallPreviewWrap}>
                    {w.type === 'image' && w.image ? (
                      <Image source={w.image} style={styles.wallPreviewImg} resizeMode="cover" />
                    ) : (
                      <LinearGradient
                        colors={w.previewColors}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.wallPreviewImg}
                      />
                    )}
                    <View style={styles.wallMiniCard} />
                    {selected ? (
                      <View
                        style={[
                          styles.checkDot,
                          { backgroundColor: mode === 'child' ? activeTheme.primary : COLORS.parentPrimary },
                        ]}
                      >
                        <Ionicons name="checkmark" size={13} color="#FFFFFF" />
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.wallLabel}>{w.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <PrimaryButton
            title="Salvar Personalização ✨"
            color={mode === 'child' ? activeTheme.primary : COLORS.parentPrimary}
            loading={saving}
            onPress={() =>
              onSave({
                theme_key: themeKey,
                piggy_key: piggyKey,
                wallpaper_key: wallpaperKey,
              })
            }
            style={{ marginTop: 22 }}
          />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: FONTS.black,
    fontWeight: '900',
    color: COLORS.text,
  },
  headerSub: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { padding: 18, paddingBottom: 36 },
  sectionTitle: {
    fontSize: 15,
    fontFamily: FONTS.bold,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionHint: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: 10,
  },
  themeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  themeTile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  themeCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeLabel: {
    fontSize: 11,
    fontFamily: FONTS.semiBold,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  piggyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  piggyTile: {
    width: '31%',
    alignItems: 'center',
    padding: 8,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  piggyImgWrap: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 16,
    borderWidth: 2.5,
    overflow: 'hidden',
    position: 'relative',
  },
  piggyImg: {
    width: '100%',
    height: '100%',
  },
  piggyLabel: {
    fontSize: 12,
    fontFamily: FONTS.bold,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 6,
  },
  wallGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  wallCard: {
    width: '31%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 6,
    borderWidth: 2.5,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  wallPreviewWrap: {
    width: '100%',
    height: 92,
    borderRadius: 11,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'flex-end',
    padding: 6,
  },
  wallPreviewImg: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  wallMiniCard: {
    height: 24,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.88)',
  },
  wallLabel: {
    fontSize: 12,
    fontFamily: FONTS.bold,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 6,
  },
  checkDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});
