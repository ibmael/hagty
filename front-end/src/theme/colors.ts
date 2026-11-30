export const colors = {
  background: '#101412',
  surface: '#191F1C',
  card: '#222B26',
  primary: '#36C98F',
  secondary: '#1E8E65',
  text: '#F4F7F5',
  muted: '#929D96',
  danger: '#F07171',
  warning: '#F3B95F',
} as const;

export type ColorName = keyof typeof colors;
