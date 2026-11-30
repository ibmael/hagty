import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/src/theme';

import { AppText } from './AppText';

type ButtonVariant = 'primary' | 'secondary' | 'danger';

export type AppButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  variant?: ButtonVariant;
  style?: StyleProp<ViewStyle>;
};

const variantColors: Record<ButtonVariant, { background: string; label: string }> = {
  primary: { background: colors.primary, label: colors.background },
  secondary: { background: colors.secondary, label: colors.text },
  danger: { background: colors.danger, label: colors.text },
};

export function AppButton({
  label,
  variant = 'primary',
  disabled,
  accessibilityLabel,
  style,
  ...rest
}: AppButtonProps) {
  const palette = variantColors[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.background },
        disabled ? styles.disabled : null,
        pressed && !disabled ? styles.pressed : null,
        style,
      ]}
      {...rest}>
      <AppText variant="label" style={{ color: palette.label }}>
        {label}
      </AppText>
    </Pressable>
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
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.5,
  },
});
