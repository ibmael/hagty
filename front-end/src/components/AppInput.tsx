import { useState } from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { radius, spacing, typographyStyle, useTheme } from '@/src/theme';

export type AppInputProps = TextInputProps & {
  accessibilityLabel: string;
};

export function AppInput({ style, onFocus, onBlur, ...rest }: AppInputProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      selectionColor={colors.primary}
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
        typographyStyle('body'),
        {
          color: colors.text,
          backgroundColor: colors.surface,
          borderColor: focused ? colors.primary : colors.border,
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
