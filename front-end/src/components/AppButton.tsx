import { StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, useTheme } from '@/src/theme';

import { AnimatedPressable } from './AnimatedPressable';
import { AppText } from './AppText';

type ButtonVariant = 'primary' | 'secondary' | 'danger';

export type AppButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  variant?: ButtonVariant;
  style?: StyleProp<ViewStyle>;
};

export function AppButton({
  label,
  variant = 'primary',
  disabled,
  accessibilityLabel,
  style,
  ...rest
}: AppButtonProps) {
  const { colors } = useTheme();
  const palette = {
    primary: { background: colors.primary, label: colors.onPrimary },
    secondary: { background: colors.accentSurface, label: colors.text },
    danger: { background: colors.danger, label: colors.onDanger },
  }[variant];

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      style={[styles.button, { backgroundColor: palette.background, opacity: disabled ? 0.5 : 1 }, style]}
      {...rest}>
      <AppText variant="label" style={{ color: palette.label }}>
        {label}
      </AppText>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
