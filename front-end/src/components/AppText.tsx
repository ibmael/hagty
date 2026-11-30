import { Text, type TextProps, type TextStyle } from 'react-native';

import { colors, typography, type ColorName, type TypographyVariant } from '@/src/theme';

const headerVariants = new Set<TypographyVariant>(['display', 'title', 'heading']);

export type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  color?: ColorName;
};

export function AppText({
  variant = 'body',
  color = 'text',
  accessibilityRole,
  style,
  ...rest
}: AppTextProps) {
  const variantStyle: TextStyle = typography[variant];

  return (
    <Text
      accessibilityRole={accessibilityRole ?? (headerVariants.has(variant) ? 'header' : undefined)}
      style={[variantStyle, { color: colors[color] }, style]}
      {...rest}
    />
  );
}
