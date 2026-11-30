import { Platform } from 'react-native';
import * as NavigationBar from 'expo-navigation-bar';

import type { ThemeMode } from './colors';

export function applySystemBars(mode: ThemeMode, _background: string): void {
  if (Platform.OS !== 'android') {
    return;
  }
  NavigationBar.setStyle(mode === 'dark' ? 'dark' : 'light');
}
