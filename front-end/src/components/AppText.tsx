import { Text, type TextProps, type TextStyle } from 'react-native';

import {
  scriptForText,
  typographyStyle,
  useTheme,
  writingDirectionFor,
  type ColorName,
  type TypographyVariant,
} from '@/src/theme';

const headerVariants = new Set<TypographyVariant>(['display', 'title', 'heading']);

export type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  color?: ColorName;
};

export function AppText({ variant = 'body', color = 'text', accessibilityRole, style, children, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  const content = typeof children === 'string' || typeof children === 'number' ? String(children) : '';
  const script = scriptForText(content);
  const variantStyle: TextStyle = typographyStyle(variant, script);

  return (
    <Text
      accessibilityRole={accessibilityRole ?? (headerVariants.has(variant) ? 'header' : undefined)}
      style={[variantStyle, { color: colors[color], writingDirection: writingDirectionFor(content) }, style]}
      {...rest}>
      {children}
    </Text>
  );
}
