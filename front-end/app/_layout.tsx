import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { DatabaseGate } from '@/src/components';
import { colors } from '@/src/theme';

export { ErrorBoundary } from 'expo-router';

const HagtyTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.card,
    notification: colors.primary,
  },
};

export default function RootLayout() {
  return (
    <ThemeProvider value={HagtyTheme}>
      <StatusBar style="light" />
      <DatabaseGate>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
            contentStyle: { backgroundColor: colors.background },
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      </DatabaseGate>
    </ThemeProvider>
  );
}
