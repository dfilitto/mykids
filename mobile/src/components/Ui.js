import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { api } from '../services/api';
import { COLORS, getAvatarMeta } from '../theme/theme';

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function PrimaryButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  color = COLORS.parentPrimary,
  outline = false,
  style,
  textStyle,
}) {
  const isDisabled = disabled || loading;
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={isDisabled}
      style={[
        styles.button,
        outline
          ? { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: color }
          : { backgroundColor: color },
        isDisabled && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={outline ? color : '#FFF'} size="small" />
      ) : (
        <Text
          style={[
            styles.buttonText,
            outline && { color },
            textStyle,
          ]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

export function InputField({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  multiline = false,
  maxLength,
  style,
}) {
  return (
    <View style={[styles.fieldWrap, style]}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textMuted}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        multiline={multiline}
        maxLength={maxLength}
        style={[styles.input, multiline && styles.inputMultiline]}
      />
    </View>
  );
}

export function StatusBadge({ label, tone = 'info', style }) {
  const map = {
    success: { bg: COLORS.successSoft, text: '#047857' },
    warning: { bg: COLORS.warningSoft, text: '#B45309' },
    danger: { bg: COLORS.dangerSoft, text: '#B91C1C' },
    info: { bg: COLORS.infoSoft, text: '#1D4ED8' },
    purple: { bg: COLORS.childSoft, text: COLORS.childPrimaryDark },
    neutral: { bg: '#E2E8F0', text: '#475569' },
  };
  const palette = map[tone] || map.info;

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }, style]}>
      <Text style={[styles.badgeText, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

export function ProgressBar({ percent = 0, color = COLORS.xp, height = 10, bg = '#E2E8F0' }) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  return (
    <View style={[styles.progressTrack, { height, backgroundColor: bg }]}>
      <View
        style={[
          styles.progressFill,
          { width: `${clamped}%`, backgroundColor: color, height },
        ]}
      />
    </View>
  );
}

export function AvatarCircle({
  avatarKey,
  photoUrl = null,
  localPhotoUri = null,
  size = 60,
  showAccent = true,
  editable = false,
  ringColor = null,
}) {
  const meta = getAvatarMeta(avatarKey);
  const [loadedUri, setLoadedUri] = useState(null);

  useEffect(() => {
    let active = true;
    if (localPhotoUri) {
      setLoadedUri(localPhotoUri);
      return;
    }
    if (!photoUrl) {
      setLoadedUri(null);
      return;
    }

    api
      .fetchProtectedImage(photoUrl)
      .then((uri) => {
        if (active) setLoadedUri(uri);
      })
      .catch(() => {
        if (active) setLoadedUri(null);
      });

    return () => {
      active = false;
    };
  }, [photoUrl, localPhotoUri]);

  const badgeSize = Math.max(20, Math.round(size * 0.36));
  const resolvedRing = ringColor || meta.ring || COLORS.parentPrimary;

  return (
    <View style={{ width: size, height: size, position: 'relative' }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: meta.bg,
          borderWidth: 3,
          borderColor: resolvedRing,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {loadedUri ? (
          <Image source={{ uri: loadedUri }} style={{ width: size, height: size }} resizeMode="cover" />
        ) : (
          <Text style={{ fontSize: Math.round(size * 0.56) }}>{meta.emoji}</Text>
        )}
      </View>

      {editable ? (
        <View
          style={{
            position: 'absolute',
            right: -3,
            bottom: -3,
            width: badgeSize + 4,
            height: badgeSize + 4,
            borderRadius: (badgeSize + 4) / 2,
            backgroundColor: '#FFFFFF',
            borderWidth: 2,
            borderColor: resolvedRing,
            alignItems: 'center',
            justifyContent: 'center',
            elevation: 3,
          }}
        >
          <Text style={{ fontSize: Math.round(badgeSize * 0.58) }}>📷</Text>
        </View>
      ) : !loadedUri && showAccent && meta.accent && size >= 50 ? (
        <View
          style={{
            position: 'absolute',
            right: -2,
            bottom: -2,
            width: badgeSize,
            height: badgeSize,
            borderRadius: badgeSize / 2,
            backgroundColor: '#FFFFFF',
            borderWidth: 1.5,
            borderColor: resolvedRing,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: Math.round(badgeSize * 0.58) }}>{meta.accent}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function EmptyState({ emoji = '✨', title, subtitle, actionLabel, onAction, accent = COLORS.parentPrimary }) {
  return (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyEmoji}>{emoji}</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySub}>{subtitle}</Text> : null}
      {actionLabel && onAction ? (
        <PrimaryButton title={actionLabel} onPress={onAction} color={accent} style={{ marginTop: 14, paddingHorizontal: 22 }} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E8EDF5',
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  button: {
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  fieldWrap: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.text,
  },
  inputMultiline: {
    minHeight: 82,
    textAlignVertical: 'top',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressTrack: {
    width: '100%',
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    borderRadius: 999,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  emptyEmoji: {
    fontSize: 40,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 19,
  },
});
