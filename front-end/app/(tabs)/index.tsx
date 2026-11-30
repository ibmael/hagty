import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon, AppText, BrandMark, ScreenContainer, iconSize } from '@/src/components';
import { spacing, useTheme } from '@/src/theme';

export default function HomeScreen() {
  const { colors } = useTheme();
  return (
    <ScreenContainer style={styles.screen}>
      <View style={styles.intro}>
        <BrandMark size={52} />
        <AppText style={styles.wordmark} variant="display">
          Hagty
        </AppText>
        <AppText color="muted" style={styles.wordmark} variant="body">
          Your belongings, kept on this device.
        </AppText>
      </View>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open inventory"
          onPress={() => router.push('/inventory')}
          style={[styles.row, { borderColor: colors.border }]}>
          <AppIcon color={colors.primary} name="archive" size={iconSize.md} />
          <View style={styles.copy}>
            <AppText variant="label">Inventory</AppText>
            <AppText color="muted" variant="caption">
              Items stored on this device
            </AppText>
          </View>
          <AppIcon color={colors.muted} name="caret" size={iconSize.sm} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Appearance settings"
          onPress={() => router.push('/settings')}
          style={[styles.row, { borderColor: colors.border }]}>
          <AppIcon color={colors.text} name="gear" size={iconSize.md} />
          <View style={styles.copy}>
            <AppText variant="label">Appearance</AppText>
            <AppText color="muted" variant="caption">
              Light, dark, or system
            </AppText>
          </View>
          <AppIcon color={colors.muted} name="caret" size={iconSize.sm} />
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    justifyContent: 'space-between',
    paddingBottom: spacing.lg,
  },
  intro: {
    gap: spacing.sm,
    paddingTop: spacing.xl,
  },
  wordmark: {
    alignSelf: 'stretch',
  },
  actions: {
    gap: spacing.sm,
  },
  row: {
    minHeight: 64,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  copy: {
    flex: 1,
    gap: spacing.xs,
  },
});
