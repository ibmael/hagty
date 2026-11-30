import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import {
  AnimatedPressable,
  AppIcon,
  AppText,
  EmptyState,
  ErrorState,
  ScreenContainer,
  ScreenHeader,
  Skeleton,
  iconSize,
} from '@/src/components';
import { isDatabaseSupported } from '@/src/data/database';
import { countItemsByLocation } from '@/src/inventory/summary';
import { useInventoryStore } from '@/src/state';
import { radius, spacing, useTheme } from '@/src/theme';

const unavailable = 'Local inventory storage is not available in the browser.';

export default function LocationsScreen() {
  const supported = isDatabaseSupported();
  const { colors } = useTheme();
  const items = useInventoryStore((state) => state.items);
  const locations = useInventoryStore((state) => state.locations);
  const status = useInventoryStore((state) => state.status);
  const error = useInventoryStore((state) => state.error);
  const refresh = useInventoryStore((state) => state.refresh);
  const [refreshing, setRefreshing] = useState(false);
  const counts = useMemo(() => countItemsByLocation(items), [items]);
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

  const addAction = (
    <AnimatedPressable
      accessibilityLabel="Add location"
      accessibilityRole="button"
      onPress={() => router.push('/locations/new')}
      style={styles.add}>
      <AppText color="primary" variant="label">
        Add
      </AppText>
    </AnimatedPressable>
  );

  if (!supported) {
    return (
      <ScreenContainer>
        <ScreenHeader action={addAction} title="Locations" />
        <EmptyState message={unavailable} title="Locations unavailable" />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <ScreenHeader action={addAction} title="Locations" />
      <FlatList
        contentContainerStyle={styles.list}
        data={waiting && locations.length === 0 ? [] : locations}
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
          const count = counts.get(item.id) ?? 0;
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
                <AppText numberOfLines={2} variant="heading">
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
          waiting && locations.length === 0 ? (
            <View style={styles.skeletons}>
              <Skeleton height={64} />
              <Skeleton height={64} />
              <Skeleton height={64} />
            </View>
          ) : status === 'error' && locations.length === 0 ? (
            <ErrorState message={error ?? 'Something went wrong.'} onRetry={() => void load('load')} />
          ) : (
            <EmptyState message="Add a location to organize your items." title="No locations yet" />
          )
        }
        ListHeaderComponent={
          error && locations.length > 0 ? (
            <AppText accessibilityRole="alert" color="danger" variant="caption">
              {error}
            </AppText>
          ) : undefined
        }
      />
    </ScreenContainer>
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
  add: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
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
  skeletons: {
    gap: spacing.sm,
  },
});
