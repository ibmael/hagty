import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { radius, spacing, useTheme } from '@/src/theme';

import { AnimatedPressable } from './AnimatedPressable';
import { AppIcon, iconSize } from './AppIcon';
import { AppText } from './AppText';

type ScreenHeaderProps = {
  title: string;
  variant?: 'root' | 'nested';
  action?: ReactNode;
};

export function ScreenHeader({ title, variant = 'root', action }: ScreenHeaderProps) {
  const { colors } = useTheme();

  if (variant === 'nested') {
    return (
      <View style={styles.row}>
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/');
            }
          }}
          style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppIcon name="back" color={colors.text} size={iconSize.md} />
        </AnimatedPressable>
        <AppText numberOfLines={1} style={styles.nestedTitle} variant="heading">
          {title}
        </AppText>
        <View style={styles.action}>{action}</View>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <AppText numberOfLines={1} style={styles.rootTitle} variant="title">
        {title}
      </AppText>
      <View style={styles.action}>{action}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  rootTitle: {
    flex: 1,
    alignSelf: 'stretch',
    textAlignVertical: 'center',
  },
  nestedTitle: {
    flex: 1,
    alignSelf: 'stretch',
    textAlignVertical: 'center',
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
