import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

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
  onConsume?: () => void;
  onRestock?: () => void;
};

export const InventoryItemCard = memo(function InventoryItemCard({
  item,
  locationName,
  categoryName = null,
  onPress,
  onConsume,
  onRestock,
}: InventoryItemCardProps) {
  const { colors } = useTheme();
  const place = locationName ?? 'Unassigned';
  const meta = categoryName ? `${place} · ${categoryName}` : place;
  const canConsume = item.quantity > 0;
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
      <View style={styles.right}>
        <AppText style={styles.quantity} variant="label">
          {item.quantity} {item.unit}
        </AppText>
        <View style={styles.actions}>
          {onRestock ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Restock ${item.name}`}
              hitSlop={6}
              onPress={(event) => {
                event.stopPropagation();
                onRestock();
              }}
              style={({ pressed }) => [
                styles.actionButton,
                {
                  backgroundColor: colors.accentSurface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}>
              <AppText color="primary" variant="caption">
                Restock
              </AppText>
            </Pressable>
          ) : null}
          {onConsume ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Consume ${item.name}`}
              accessibilityState={{ disabled: !canConsume }}
              disabled={!canConsume}
              hitSlop={6}
              onPress={(event) => {
                event.stopPropagation();
                onConsume();
              }}
              style={({ pressed }) => [
                styles.actionButton,
                {
                  backgroundColor: colors.accentSurface,
                  borderColor: colors.border,
                  opacity: !canConsume ? 0.45 : pressed ? 0.75 : 1,
                },
              ]}>
              <AppText color="primary" variant="caption">
                Consume
              </AppText>
            </Pressable>
          ) : null}
        </View>
      </View>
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
  right: {
    alignItems: 'flex-end',
    gap: spacing.xs,
    flexShrink: 0,
  },
  quantity: {
    flexShrink: 0,
    textAlign: 'right',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  actionButton: {
    minHeight: 28,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
