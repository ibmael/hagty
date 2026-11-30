import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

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
import type { Location } from '@/src/domain/location';
import { countItemsByLocation } from '@/src/inventory/summary';
import { errorMessage } from '@/src/inventory/format';
import { loadInventoryServices } from '@/src/services/runtime';
import { radius, spacing, useTheme } from '@/src/theme';

const unavailable = 'Local inventory storage is not available in the browser.';

export default function LocationsScreen() {
  const supported = isDatabaseSupported();
  const { colors } = useTheme();
  const request = useRef(0);
  const loaded = useRef(false);
  const [locations, setLocations] = useState<Location[]>([]);
  const [counts, setCounts] = useState<Map<string, number>>(new Map());
  const [loading, setLoading] = useState(supported);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (mode: 'load' | 'refresh') => {
      if (!supported) {
        return;
      }
      const current = request.current + 1;
      request.current = current;
      if (mode === 'refresh') {
        setRefreshing(true);
      } else if (!loaded.current) {
        setLoading(true);
      }
      try {
        const services = await loadInventoryServices();
        const [nextLocations, items] = await Promise.all([
          services.locations.listLocations(),
          services.items.listItems(),
        ]);
        if (request.current !== current) {
          return;
        }
        setLocations(nextLocations);
        setCounts(countItemsByLocation(items));
        setError(null);
        loaded.current = true;
      } catch (loadError) {
        if (request.current !== current) {
          return;
        }
        setError(errorMessage(loadError));
      } finally {
        if (request.current === current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [supported],
  );

  useFocusEffect(
    useCallback(() => {
      void load('load');
    }, [load]),
  );

  const addAction = (
    <Pressable
      accessibilityLabel="Add location"
      accessibilityRole="button"
      onPress={() => router.push('/locations/new')}
      style={styles.add}>
      <AppText color="primary" variant="label">
        Add
      </AppText>
    </Pressable>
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
        data={loading && !loaded.current ? [] : locations}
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
              onPress={() => router.push({ pathname: '/locations/[id]/index', params: { id: item.id } })}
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
          loading && !loaded.current ? (
            <View style={styles.skeletons}>
              <Skeleton height={64} />
              <Skeleton height={64} />
              <Skeleton height={64} />
            </View>
          ) : error && !loaded.current ? (
            <ErrorState message={error} onRetry={() => void load('load')} />
          ) : (
            <EmptyState message="Add a location to organize your items." title="No locations yet" />
          )
        }
        ListHeaderComponent={
          error && loaded.current ? (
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
