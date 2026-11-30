import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, ScreenContainer, ScreenHeader } from '@/src/components';
import { darkColors, lightColors, radius, spacing, useTheme, type Palette, type ThemePreference } from '@/src/theme';

const options: { value: ThemePreference; label: string; caption: string }[] = [
  { value: 'light', label: 'Light', caption: 'Bright surfaces' },
  { value: 'dark', label: 'Dark', caption: 'Dim surfaces' },
  { value: 'system', label: 'System', caption: 'Match this device' },
];

export default function SettingsScreen() {
  const { preference, setPreference } = useTheme();

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="Appearance" variant="nested" />
      <AppText color="muted" variant="body">
        Choose how Hagty looks. The choice stays on this device.
      </AppText>
      <View style={styles.list}>
        {options.map((option) => (
          <ThemeChoice
            key={option.value}
            caption={option.caption}
            label={option.label}
            selected={preference === option.value}
            value={option.value}
            onPress={() => setPreference(option.value)}
          />
        ))}
      </View>
    </ScreenContainer>
  );
}

function ThemeChoice({
  value,
  label,
  caption,
  selected,
  onPress,
}: {
  value: ThemePreference;
  label: string;
  caption: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${label}. ${caption}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.choice, { borderColor: selected ? colors.primary : colors.border, backgroundColor: colors.surface }]}>
      <ThemePreview value={value} />
      <View style={styles.copy}>
        <AppText variant="label">{label}</AppText>
        <AppText color="muted" variant="caption">
          {caption}
        </AppText>
      </View>
    </Pressable>
  );
}

function ThemePreview({ value }: { value: ThemePreference }) {
  if (value === 'system') {
    return (
      <View style={styles.preview}>
        <View style={[styles.previewHalf, { backgroundColor: lightColors.background }]}>
          <PreviewLines palette={lightColors} />
        </View>
        <View style={[styles.previewHalf, { backgroundColor: darkColors.background }]}>
          <PreviewLines palette={darkColors} />
        </View>
      </View>
    );
  }
  const palette = value === 'light' ? lightColors : darkColors;
  return (
    <View style={[styles.preview, { backgroundColor: palette.background }]}>
      <PreviewLines palette={palette} />
    </View>
  );
}

function PreviewLines({ palette }: { palette: Palette }) {
  return (
    <View style={styles.lines}>
      <View style={[styles.line, styles.lineShort, { backgroundColor: palette.text }]} />
      <View style={[styles.line, { backgroundColor: palette.border }]} />
      <View style={[styles.line, styles.lineAccent, { backgroundColor: palette.primary }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  choice: {
    minHeight: 88,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  copy: {
    flex: 1,
    gap: spacing.xs,
  },
  preview: {
    width: 72,
    height: 56,
    borderRadius: radius.sm,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  previewHalf: {
    flex: 1,
    justifyContent: 'center',
  },
  lines: {
    flex: 1,
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
  },
  line: {
    height: 4,
    borderRadius: 2,
    width: '100%',
  },
  lineShort: {
    width: '62%',
  },
  lineAccent: {
    width: '40%',
  },
});
