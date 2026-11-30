export const colors = {
  background: '#101412',
  surface: '#191F1C',
  card: '#222B26',
  primary: '#36C98F',
  text: '#F4F7F5',
  secondary: '#929D96',
} as const;

export type ColorName = keyof typeof colors;
