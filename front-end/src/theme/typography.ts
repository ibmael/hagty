import { Platform, type TextStyle } from 'react-native';

export const fontFamilies = {
  latin: {
    regular: 'Manrope_400Regular',
    medium: 'Manrope_500Medium',
    semibold: 'Manrope_600SemiBold',
    bold: 'Manrope_700Bold',
  },
  arabic: {
    regular: 'Cairo_400Regular',
    medium: 'Cairo_500Medium',
    semibold: 'Cairo_600SemiBold',
    bold: 'Cairo_700Bold',
  },
} as const;

export type FontScript = keyof typeof fontFamilies;
export type FontWeightName = keyof (typeof fontFamilies)['latin'];

const scale = {
  display: { fontSize: 32, lineHeight: 44, weight: 'bold' },
  title: { fontSize: 28, lineHeight: 36, weight: 'bold' },
  heading: { fontSize: 17, lineHeight: 26, weight: 'semibold' },
  body: { fontSize: 16, lineHeight: 24, weight: 'regular' },
  label: { fontSize: 14, lineHeight: 20, weight: 'medium' },
  caption: { fontSize: 12, lineHeight: 18, weight: 'medium' },
  numeric: { fontSize: 28, lineHeight: 36, weight: 'semibold' },
} as const;

export type TypographyVariant = keyof typeof scale;

export function typographyStyle(variant: TypographyVariant, script: FontScript = 'latin'): TextStyle {
  const token = scale[variant];
  const lineHeight = script === 'arabic' ? Math.round(token.lineHeight * 1.12) : token.lineHeight;
  return {
    fontFamily: fontFamilies[script][token.weight],
    fontSize: token.fontSize,
    lineHeight,
    letterSpacing: script === 'latin' && variant !== 'display' && variant !== 'numeric' ? 0.15 : 0,
    fontVariant: variant === 'numeric' ? ['tabular-nums'] : undefined,
    ...(Platform.OS === 'android' ? { includeFontPadding: false, textAlignVertical: 'center' as const } : null),
  };
}

export function writingDirectionFor(value: string): 'auto' | 'ltr' | 'rtl' {
  const arabic = /[\u0600-\u06FF]/.test(value);
  const latin = /[A-Za-z]/.test(value);
  if (arabic && latin) {
    return 'auto';
  }
  return arabic ? 'rtl' : 'ltr';
}

export function scriptForText(value: string): FontScript {
  return /[\u0600-\u06FF]/.test(value) ? 'arabic' : 'latin';
}
