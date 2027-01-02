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
import { Ionicons } from '@expo/vector-icons';
import { api } from '../services/api';
import { COLORS, FONTS, getAvatarMeta, getPiggyMeta, getTaskIconMeta } from '../theme/theme';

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
  icon = null,
  style,
}) {
  const [hidden, setHidden] = useState(secureTextEntry);

  useEffect(() => {
    setHidden(secureTextEntry);
  }, [secureTextEntry]);

  return (
    <View style={[styles.fieldWrap, style]}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <View style={[styles.inputBox, multiline && styles.inputBoxMultiline]}>
        {icon ? (
          <Ionicons name={icon} size={18} color={COLORS.textMuted} style={styles.inputIcon} />
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          secureTextEntry={hidden}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          multiline={multiline}
          maxLength={maxLength}
          style={[styles.inputInner, multiline && styles.inputMultiline]}
        />
        {secureTextEntry ? (
          <TouchableOpacity onPress={() => setHidden((prev) => !prev)} style={styles.eyeBtn}>
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

export function TaskIconBadge({ iconKey, size = 44 }) {
  const meta = getTaskIconMeta(iconKey);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.34),
        backgroundColor: meta.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={meta.icon || 'star'} size={Math.round(size * 0.5)} color={meta.color} />
    </View>
  );
}

export function PiggyAvatar({ piggyKey = 'piggy_classic', size = 72, editable = false }) {
  const meta = getPiggyMeta(piggyKey);
  const badgeSize = Math.max(22, Math.round(size * 0.34));
  return (
    <View style={{ width: size, height: size, position: 'relative' }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.28),
          backgroundColor: meta.bg,
          borderWidth: 3,
          borderColor: '#FFFFFF',
          overflow: 'hidden',
          shadowColor: '#0F172A',
          shadowOpacity: 0.22,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
        }}
      >
        <Image source={meta.image} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
      </View>
      {editable ? (
        <View
          style={{
            position: 'absolute',
            right: -4,
            bottom: -4,
            width: badgeSize + 2,
            height: badgeSize + 2,
            borderRadius: (badgeSize + 2) / 2,
            backgroundColor: '#FFFFFF',
            borderWidth: 2,
            borderColor: '#FF6B00',
            alignItems: 'center',
            justifyContent: 'center',
            elevation: 4,
          }}
        >
          <Ionicons name="color-palette" size={Math.round(badgeSize * 0.58)} color="#FF6B00" />
        </View>
      ) : null}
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
  size = 64,
  editable = false,
  roundedSquare = false,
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

  const badgeSize = Math.max(22, Math.round(size * 0.36));
  const resolvedRing = ringColor || meta.ring || COLORS.parentPrimary;
  const radius = roundedSquare ? Math.round(size * 0.24) : size / 2;

  return (
    <View style={{ width: size, height: size, position: 'relative' }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: meta.bg,
          borderWidth: 3,
          borderColor: resolvedRing,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          shadowColor: '#0F172A',
          shadowOpacity: 0.16,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 3 },
          elevation: 4,
        }}
      >
        {loadedUri ? (
          <Image source={{ uri: loadedUri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        ) : meta.image ? (
          <Image source={meta.image} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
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
            width: badgeSize + 2,
            height: badgeSize + 2,
            borderRadius: (badgeSize + 2) / 2,
            backgroundColor: '#FFFFFF',
            borderWidth: 2,
            borderColor: resolvedRing,
            alignItems: 'center',
            justifyContent: 'center',
            elevation: 4,
          }}
        >
          <Text style={{ fontSize: Math.round(badgeSize * 0.55) }}>📷</Text>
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
    fontFamily: FONTS.bold,
    fontWeight: '700',
    fontSize: 15,
  },
  fieldWrap: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 13,
    fontFamily: FONTS.semiBold,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  inputBoxMultiline: {
    alignItems: 'flex-start',
    paddingVertical: 6,
  },
  inputIcon: {
    marginRight: 8,
  },
  inputInner: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: FONTS.regular,
    color: COLORS.text,
  },
  eyeBtn: {
    paddingLeft: 8,
    paddingVertical: 6,
  },
  inputMultiline: {
    minHeight: 78,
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
    fontFamily: FONTS.bold,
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
