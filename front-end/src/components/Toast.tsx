import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, useTheme } from '@/src/theme';

import { AppText } from './AppText';

const ToastContext = createContext<(message: string) => void>(() => undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [message, setMessage] = useState<string | null>(null);
  const visible = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((next: string) => {
    if (visible.current === next) {
      return;
    }
    visible.current = next;
    setMessage(next);
    if (timer.current) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => {
      visible.current = null;
      setMessage(null);
    }, 2200);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {message ? (
        <Animated.View
          accessibilityRole="alert"
          entering={reducedMotion ? undefined : FadeInDown.duration(180)}
          exiting={reducedMotion ? undefined : FadeOutDown.duration(140)}
          pointerEvents="none"
          style={[
            styles.toast,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              bottom: insets.bottom + spacing.xl,
            },
          ]}>
          <AppText variant="label">{message}</AppText>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): (message: string) => void {
  return useContext(ToastContext);
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
});
