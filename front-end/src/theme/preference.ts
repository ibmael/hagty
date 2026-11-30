import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ThemePreference } from './colors';

const storageKey = 'hagty.theme';

export async function readThemePreference(): Promise<ThemePreference> {
  const stored = await AsyncStorage.getItem(storageKey);
  if (stored === 'light' || stored === 'dark' || stored === 'system') {
    return stored;
  }
  return 'system';
}

export async function writeThemePreference(preference: ThemePreference): Promise<void> {
  await AsyncStorage.setItem(storageKey, preference);
}
