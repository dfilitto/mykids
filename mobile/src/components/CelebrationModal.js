import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS } from '../theme/theme';

const CONFETTI_COLORS = ['#FF6B00', '#7C3AED', '#F59E0B', '#10B981', '#EC4899', '#38BDF8', '#FACC15'];

function ConfettiPiece({ index, total, active }) {
  const fall = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;

  const config = useMemo(() => {
    const width = Math.min(Dimensions.get('window').width, 460);
    const left = ((index + 0.5) / total) * width + ((index % 3) - 1) * 14;
    const delay = (index % 7) * 90;
    const duration = 1700 + (index % 5) * 260;
    const size = 8 + (index % 4) * 3;
    const color = CONFETTI_COLORS[index % CONFETTI_COLORS.length];
    return { left, delay, duration, size, color };
  }, [index, total]);

  useEffect(() => {
    if (!active) return;
    fall.setValue(0);
    spin.setValue(0);

    const anim = Animated.parallel([
      Animated.timing(fall, {
        toValue: 1,
        duration: config.duration,
        delay: config.delay,
        useNativeDriver: true,
      }),
      Animated.timing(spin, {
        toValue: 1,
        duration: config.duration,
        delay: config.delay,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [active, config, fall, spin]);

  const translateY = fall.interpolate({
    inputRange: [0, 1],
    outputRange: [-40, 520],
  });
  const translateX = fall.interpolate({
    inputRange: [0, 0.35, 0.7, 1],
    outputRange: [0, index % 2 === 0 ? 18 : -18, index % 2 === 0 ? -12 : 12, 0],
  });
  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', index % 2 === 0 ? '420deg' : '-420deg'],
  });
  const opacity = fall.interpolate({
    inputRange: [0, 0.8, 1],
    outputRange: [1, 0.9, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: config.left,
        width: config.size,
        height: config.size * 1.45,
        borderRadius: 3,
        backgroundColor: config.color,
        opacity,
        transform: [{ translateY }, { translateX }, { rotate }],
      }}
    />
  );
}

export function CelebrationModal({
  visible,
  onClose,
  emoji = '🎉',
  image = null,
  title = 'Parabéns!',
  subtitle = '',
  buttonLabel = 'Incrível!',
  gradient = ['#7C3AED', '#4F46E5'],
}) {
  const scale = useRef(new Animated.Value(0.75)).current;

  useEffect(() => {
    if (visible) {
      scale.setValue(0.75);
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        tension: 75,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, scale]);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.confettiLayer} pointerEvents="none">
          {Array.from({ length: 24 }).map((_, i) => (
            <ConfettiPiece key={i} index={i} total={24} active={visible} />
          ))}
        </View>

        <Animated.View style={[styles.cardWrap, { transform: [{ scale }] }]}>
          <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.topBanner}>
            {image ? (
              <Image source={image} style={styles.mascotImg} />
            ) : (
              <Text style={styles.bigEmoji}>{emoji}</Text>
            )}
          </LinearGradient>

          <View style={styles.body}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            <TouchableOpacity activeOpacity={0.85} onPress={onClose} style={[styles.cta, { backgroundColor: gradient[0] || COLORS.childPrimary }]}>
              <Text style={styles.ctaText}>{buttonLabel}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  confettiLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
    alignItems: 'center',
  },
  cardWrap: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 16,
  },
  topBanner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 26,
  },
  mascotImg: {
    width: 104,
    height: 104,
    borderRadius: 28,
    borderWidth: 4,
    borderColor: '#FFFFFF',
  },
  bigEmoji: {
    fontSize: 64,
  },
  body: {
    padding: 22,
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontFamily: FONTS.black,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  cta: {
    marginTop: 18,
    width: '100%',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: FONTS.bold,
    fontWeight: '800',
  },
});
