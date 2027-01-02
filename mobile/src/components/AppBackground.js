import React from 'react';
import { ImageBackground, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../context/AuthContext';
import { COLORS, getWallpaperMeta } from '../theme/theme';

export function AppBackground({ children, wallpaperKey = null, fallbackBg = COLORS.background, style }) {
  const { isChild, child, guardian } = useAuth();
  const resolvedKey =
    wallpaperKey || (isChild ? child?.wallpaper_key : guardian?.wallpaper_key) || 'wall_none';
  const meta = getWallpaperMeta(resolvedKey);

  if (meta.type === 'image' && meta.image) {
    return (
      <ImageBackground source={meta.image} style={[styles.flex, style]} resizeMode="cover">
        <View style={[styles.flex, { backgroundColor: meta.scrim || 'rgba(255,255,255,0.34)' }]}>
          {children}
        </View>
      </ImageBackground>
    );
  }

  if (meta.type === 'gradient' && Array.isArray(meta.colors)) {
    return (
      <LinearGradient colors={meta.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.flex, style]}>
        {children}
      </LinearGradient>
    );
  }

  return <View style={[styles.flex, { backgroundColor: fallbackBg }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
