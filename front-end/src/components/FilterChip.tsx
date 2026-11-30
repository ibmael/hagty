import { StyleSheet } from 'react-native';

import { radius, spacing, useTheme } from '@/src/theme';
import { hapticSelection } from '@/src/theme/haptics';

import { AnimatedPressable } from './AnimatedPressable';
import { AppText } from './AppText';

type FilterChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
};

export function FilterChip({ label, selected, onPress, accessibilityLabel }: FilterChipProps) {
  const { colors } = useTheme();
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={() => {
        if (!selected) {
          void hapticSelection();
        }
        onPress();
      }}
      style={[
        styles.chip,
        {
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected ? colors.accentSurface : colors.surface,
        },
      ]}>
      <AppText variant="label" color={selected ? 'primary' : 'text'} numberOfLines={1}>
        {label}
      </AppText>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
  },
});
