import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Item } from '@/src/domain/item';
import { radius, spacing, useTheme } from '@/src/theme';

import { AnimatedPressable } from './AnimatedPressable';
import { AppIcon, iconSize } from './AppIcon';
import { AppText } from './AppText';

type InventoryItemCardProps = {
  item: Item;
  locationName: string | null;
  categoryName?: string | null;
  onPress: () => void;
};

export const InventoryItemCard = memo(function InventoryItemCard({
  item,
  locationName,
  categoryName = null,
  onPress,
}: InventoryItemCardProps) {
  const { colors } = useTheme();
  const place = locationName ?? 'Unassigned';
  const meta = categoryName ? `${place} · ${categoryName}` : place;
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.quantity} ${item.unit}, ${meta}`}
      onPress={onPress}
      style={styles.row}>
      <View style={[styles.mark, { backgroundColor: colors.accentSurface }]}>
        <AppIcon name="archive" color={colors.primary} size={iconSize.sm} />
      </View>
      <View style={styles.copy}>
        <AppText accessibilityRole="text" numberOfLines={2} variant="heading">
          {item.name}
        </AppText>
        <AppText color="muted" numberOfLines={1} variant="caption">
          {meta}
        </AppText>
      </View>
      <AppText style={styles.quantity} variant="label">
        {item.quantity} {item.unit}
      </AppText>
      <AppIcon name="caret" color={colors.muted} size={iconSize.sm} />
    </AnimatedPressable>
  );
});

const styles = StyleSheet.create({
  row: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  mark: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: spacing.xs,
  },
  quantity: {
    flexShrink: 0,
    textAlign: 'right',
  },
});
