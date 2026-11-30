import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { palettes, type Palette, type ThemeMode, type ThemePreference } from './colors';
import { motion } from './motion';
import { readThemePreference, writeThemePreference } from './preference';
import { applySystemBars } from './system-bars';

type ThemeContextValue = {
  ready: boolean;
  preference: ThemePreference;
  mode: ThemeMode;
  colors: Palette;
  setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function HagtyThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [ready, setReady] = useState(false);
  const mode: ThemeMode = preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;
  const colors = palettes[mode];

  useEffect(() => {
    let active = true;
    readThemePreference()
      .then((stored) => {
        if (active) {
          setPreferenceState(stored);
        }
      })
      .finally(() => {
        if (active) {
          setReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) {
      return;
    }
    applySystemBars(mode, colors.background);
  }, [colors.background, mode, ready]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      ready,
      preference,
      mode,
      colors,
      setPreference: (next) => {
        setPreferenceState(next);
        void writeThemePreference(next);
      },
    }),
    [colors, mode, preference, ready],
  );

  return (
    <ThemeContext.Provider value={value}>
      <ThemeFade mode={mode} ready={ready}>
        {children}
      </ThemeFade>
    </ThemeContext.Provider>
  );
}

function ThemeFade({ mode, ready, children }: { mode: ThemeMode; ready: boolean; children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  const previous = useRef(mode);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value, flex: 1 }));

  useEffect(() => {
    if (!ready || previous.current === mode) {
      previous.current = mode;
      return;
    }
    previous.current = mode;
    if (reducedMotion) {
      return;
    }
    opacity.value = 0.92;
    opacity.value = withTiming(1, { duration: motion.duration.base, easing: motion.easing });
  }, [mode, opacity, ready, reducedMotion]);

  return <Animated.View style={style}>{children}</Animated.View>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme must be used within HagtyThemeProvider.');
  }
  return value;
}
