import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import {
  AnimatedPressable,
  AppIcon,
  AppText,
  BrandMark,
  ConsumeDialog,
  EmptyState,
  ErrorState,
  InventoryItemCard,
  ScreenContainer,
  Skeleton,
  iconSize,
  useToast,
} from '@/src/components';
import { isDatabaseSupported } from '@/src/data/database';
import type { Item } from '@/src/domain/item';
import type { ConsumeItemInput } from '@/src/domain/schemas';
import { errorMessage } from '@/src/inventory/format';
import { countItemsByLocation, countUnassigned, recentItems } from '@/src/inventory/summary';
import { useInventoryStore } from '@/src/state';
import { hapticSuccess } from '@/src/theme/haptics';
import { radius, spacing, useTheme } from '@/src/theme';

const unavailable = 'Local inventory storage is not available in the browser.';

export default function HomeScreen() {
  const supported = isDatabaseSupported();
  const { colors } = useTheme();
  const showToast = useToast();
  const items = useInventoryStore((state) => state.items);
  const locations = useInventoryStore((state) => state.locations);
  const categories = useInventoryStore((state) => state.categories);
  const status = useInventoryStore((state) => state.status);
  const error = useInventoryStore((state) => state.error);
  const refresh = useInventoryStore((state) => state.refresh);
  const consumeItem = useInventoryStore((state) => state.consumeItem);
  const [refreshing, setRefreshing] = useState(false);
  const [consumeTarget, setConsumeTarget] = useState<Item | null>(null);
  const [consuming, setConsuming] = useState(false);
  const [consumeError, setConsumeError] = useState<string | null>(null);
  const data = useMemo(
    () => ({
      itemCount: items.length,
      locationCount: locations.length,
      unassignedCount: countUnassigned(items),
      recent: recentItems(items),
      locations,
      counts: countItemsByLocation(items),
    }),
    [items, locations],
  );
  const waiting = status === 'idle' || status === 'loading';

  const load = useCallback(
    async (mode: 'load' | 'refresh') => {
      if (!supported) {
        return;
      }
      if (mode === 'refresh') {
        setRefreshing(true);
      }
      try {
        await refresh();
      } catch {
        // The store keeps the SQLite error for the screen.
      } finally {
        if (mode === 'refresh') {
          setRefreshing(false);
        }
      }
    },
    [refresh, supported],
  );

  useFocusEffect(
    useCallback(() => {
      void load('load');
    }, [load]),
  );

  async function handleConsume(input: ConsumeItemInput) {
    if (!consumeTarget || consuming) {
      return;
    }
    setConsuming(true);
    setConsumeError(null);
    try {
      await consumeItem(consumeTarget.id, input);
      await hapticSuccess();
      setConsumeTarget(null);
      showToast('Stock updated');
    } catch (saveError) {
      setConsumeError(errorMessage(saveError));
    } finally {
      setConsuming(false);
    }
  }

  if (!supported) {
    return (
      <ScreenContainer>
        <HomeHeader />
        <EmptyState message={unavailable} title="Inventory unavailable" />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <HomeHeader />
      <FlatList
        contentContainerStyle={styles.list}
        data={data?.locations ?? []}
        keyExtractor={(location) => location.id}
        refreshControl={
          <RefreshControl
            colors={[colors.primary]}
            onRefresh={() => void load('refresh')}
            refreshing={refreshing}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => {
          const count = data?.counts.get(item.id) ?? 0;
          return (
            <AnimatedPressable
              accessibilityLabel={`${item.name}, ${count} ${count === 1 ? 'item' : 'items'}`}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/locations/[id]', params: { id: item.id } })}
              style={styles.row}>
              <View style={[styles.mark, { backgroundColor: colors.accentSurface }]}>
                <AppIcon color={colors.primary} name="location" size={iconSize.sm} />
              </View>
              <View style={styles.copy}>
                <AppText numberOfLines={1} variant="label">
                  {item.name}
                </AppText>
                <AppText color="muted" variant="caption">
                  {count} {count === 1 ? 'item' : 'items'}
                </AppText>
              </View>
              <AppIcon color={colors.muted} name="caret" size={iconSize.sm} />
            </AnimatedPressable>
          );
        }}
        style={styles.flex}
        ListEmptyComponent={
          waiting && data.itemCount === 0 && data.locationCount === 0 ? (
            <View style={styles.skeletons}>
              <Skeleton height={72} />
              <Skeleton height={120} />
            </View>
          ) : status === 'error' && data.itemCount === 0 && data.locationCount === 0 ? (
            <ErrorState message={error ?? 'Something went wrong.'} onRetry={() => void load('load')} />
          ) : (
            <EmptyState message="Add a location when you want to group items." title="No locations yet" />
          )
        }
        ListHeaderComponent={
          status === 'ready' || data.itemCount > 0 || data.locationCount > 0 ? (
            <View style={styles.header}>
              <View style={[styles.stats, { borderColor: colors.border }]}>
                <Stat label="Items" value={data.itemCount} />
                <Stat label="Locations" value={data.locationCount} />
                <Stat label="Unassigned" value={data.unassignedCount} />
              </View>
              <View style={styles.actions}>
                <Action icon="plus" label="Add item" onPress={() => router.push('/inventory/new')} />
                <Action icon="location" label="Add location" onPress={() => router.push('/locations/new')} />
              </View>
              <AppText variant="heading">Recent</AppText>
              {data.recent.length === 0 ? (
                <AppText color="muted" variant="body">
                  No items yet.
                </AppText>
              ) : (
                data.recent.map((item) => (
                  <InventoryItemCard
                    categoryName={
                      item.categoryId ? (categories.find((category) => category.id === item.categoryId)?.name ?? null) : null
                    }
                    item={item}
                    key={item.id}
                    locationName={item.locationId ? (data.locations.find((location) => location.id === item.locationId)?.name ?? null) : null}
                    onConsume={() => {
                      setConsumeError(null);
                      setConsumeTarget(item);
                    }}
                    onPress={() => router.push({ pathname: '/inventory/[id]', params: { id: item.id } })}
                  />
                ))
              )}
              {error ? (
                <AppText accessibilityRole="alert" color="danger" variant="caption">
                  {error}
                </AppText>
              ) : null}
              <AppText variant="heading">Locations</AppText>
            </View>
          ) : undefined
        }
      />
      <ConsumeDialog
        busy={consuming}
        error={consumeError}
        item={consumeTarget}
        onCancel={() => {
          if (!consuming) {
            setConsumeTarget(null);
            setConsumeError(null);
          }
        }}
        onConfirm={(input) => void handleConsume(input)}
        visible={consumeTarget !== null}
      />
    </ScreenContainer>
  );
}

function HomeHeader() {
  const { colors } = useTheme();
  return (
    <View style={styles.brandRow}>
      <BrandMark size={36} />
      <AppText style={styles.brandName} variant="title">
        Hagty
      </AppText>
      <Pressable
        accessibilityLabel="Appearance settings"
        accessibilityRole="button"
        onPress={() => router.push('/settings')}
        style={styles.settings}>
        <AppIcon color={colors.text} name="gear" size={iconSize.md} />
      </Pressable>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <AppText style={styles.statValue} variant="heading">
        {String(value)}
      </AppText>
      <AppText color="muted" style={styles.statValue} variant="caption">
        {label}
      </AppText>
    </View>
  );
}

function Action({ icon, label, onPress }: { icon: 'plus' | 'location'; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.action, { borderColor: colors.border }]}>
      <AppIcon color={colors.primary} name={icon} size={iconSize.sm} />
      <AppText variant="label">{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  list: {
    flexGrow: 1,
    paddingBottom: spacing.lg,
  },
  brandRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  brandName: {
    flex: 1,
  },
  settings: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  stats: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.md,
  },
  stat: {
    flex: 1,
    gap: spacing.xs,
  },
  statValue: {
    textAlign: 'center',
    alignSelf: 'stretch',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  mark: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: spacing.xs,
  },
  skeletons: {
    gap: spacing.sm,
  },
});
