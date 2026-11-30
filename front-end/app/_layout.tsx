import {
  Cairo_400Regular,
  Cairo_500Medium,
  Cairo_600SemiBold,
  Cairo_700Bold,
} from '@expo-google-fonts/cairo';
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
} from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';

import { BrandReveal, DatabaseGate, ToastProvider } from '@/src/components';
import { initializeDatabase, isDatabaseSupported } from '@/src/data/database';
import { HagtyThemeProvider, useTheme } from '@/src/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export { ErrorBoundary } from 'expo-router';

export default function RootLayout() {
  return (
    <HagtyThemeProvider>
      <ToastProvider>
        <Boot />
      </ToastProvider>
    </HagtyThemeProvider>
  );
}

function Boot() {
  const { ready: themeReady, mode, colors } = useTheme();
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
  });
  const [dbSettled, setDbSettled] = useState(!isDatabaseSupported());
  const [revealed, setRevealed] = useState(false);
  const finishReveal = useCallback(() => setRevealed(true), []);

  useEffect(() => {
    if (!isDatabaseSupported()) {
      return;
    }
    let active = true;
    initializeDatabase()
      .catch(() => undefined)
      .finally(() => {
        if (active) {
          setDbSettled(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => undefined);
      setRevealed(true);
    }, 8000);
    return () => clearTimeout(timer);
  }, []);

  const ready = (fontsLoaded || fontError !== null) && themeReady && dbSettled;
  const base = mode === 'dark' ? DarkTheme : DefaultTheme;

  useEffect(() => {
    if (!ready) {
      return;
    }
    SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <ThemeProvider
        value={{
          ...base,
          colors: {
            ...base.colors,
            primary: colors.primary,
            background: colors.background,
            card: colors.surface,
            text: colors.text,
            border: colors.border,
            notification: colors.primary,
          },
        }}>
        <DatabaseGate key={fontsLoaded ? 'fonts-ready' : 'fonts-pending'}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="settings" />
          </Stack>
        </DatabaseGate>
      </ThemeProvider>
      {revealed ? null : <BrandReveal active={ready} onDone={finishReveal} />}
    </>
  );
}
