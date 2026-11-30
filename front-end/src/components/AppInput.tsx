import { useState } from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { radius, scriptForText, spacing, typographyStyle, useTheme, writingDirectionFor } from '@/src/theme';

export type AppInputProps = TextInputProps & {
  accessibilityLabel: string;
};

export function AppInput({ style, onFocus, onBlur, value, ...rest }: AppInputProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const text = typeof value === 'string' ? value : '';
  const direction = writingDirectionFor(text);
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      selectionColor={colors.primary}
      value={value}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={[
        styles.input,
        typographyStyle('body', scriptForText(text)),
        {
          color: colors.text,
          backgroundColor: colors.surface,
          borderColor: focused ? colors.primary : colors.border,
          writingDirection: direction,
          ...(direction === 'rtl' ? { textAlign: 'right' as const } : null),
        },
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
  },
});
