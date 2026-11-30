import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { motion, spacing, useTheme } from '@/src/theme';

import { AppText } from './AppText';
import { BrandMark } from './BrandMark';

type BrandRevealProps = {
  active: boolean;
  onDone: () => void;
};

export function BrandReveal({ active, onDone }: BrandRevealProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const intro = useSharedValue(0);
  const fade = useSharedValue(1);
  const markStyle = useAnimatedStyle(() => ({
    opacity: 0.85 + intro.value * 0.15,
    transform: [{ scale: 0.94 + intro.value * 0.06 }],
  }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: intro.value,
    transform: [{ translateY: (1 - intro.value) * 8 }],
  }));
  const overlayStyle = useAnimatedStyle(() => ({ opacity: fade.value }));

  useEffect(() => {
    if (!active) {
      return;
    }
    if (reducedMotion) {
      onDone();
      return;
    }
    const backup = setTimeout(onDone, 900);
    intro.value = withTiming(1, { duration: motion.duration.base, easing: motion.easing }, (finished) => {
      if (!finished) {
        return;
      }
      fade.value = withTiming(0, { duration: motion.duration.fast, easing: motion.easing }, (done) => {
        if (done) {
          runOnJS(onDone)();
        }
      });
    });
    return () => clearTimeout(backup);
  }, [active, fade, intro, onDone, reducedMotion]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="auto"
      style={[StyleSheet.absoluteFill, styles.overlay, { backgroundColor: colors.background }, overlayStyle]}>
      <Animated.View style={markStyle}>
        <BrandMark size={72} />
      </Animated.View>
      <Animated.View style={wordStyle}>
        <AppText variant="title">Hagty</AppText>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
});
