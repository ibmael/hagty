export const lightColors = {
  background: '#F7F8F6',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  primary: '#168A60',
  onPrimary: '#FFFFFF',
  accentSurface: '#E4F3EB',
  text: '#171C19',
  muted: '#737D76',
  border: '#E5E9E6',
  danger: '#C94040',
  onDanger: '#FFFFFF',
  warning: '#8A5A12',
  scrim: 'rgba(23, 28, 25, 0.42)',
} as const;

export const darkColors = {
  background: '#101412',
  surface: '#191F1C',
  card: '#222B26',
  primary: '#36C98F',
  onPrimary: '#10211A',
  accentSurface: '#203B30',
  text: '#F4F7F5',
  muted: '#929D96',
  border: '#303A34',
  danger: '#F07171',
  onDanger: '#2A1212',
  warning: '#F3B95F',
  scrim: 'rgba(0, 0, 0, 0.62)',
} as const;

export type Palette = { [Key in keyof typeof lightColors]: string };
export type ColorName = keyof Palette;
export type ThemeMode = 'light' | 'dark';
export type ThemePreference = ThemeMode | 'system';

export const palettes: Record<ThemeMode, Palette> = {
  light: lightColors,
  dark: darkColors,
};
