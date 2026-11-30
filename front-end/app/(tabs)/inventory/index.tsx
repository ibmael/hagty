import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppIcon,
  AppInput,
  AppText,
  EmptyState,
  ErrorState,
  FilterChip,
  InventoryItemCard,
  ScreenContainer,
  ScreenHeader,
  Skeleton,
  iconSize,
} from '@/src/components';
import { isDatabaseSupported } from '@/src/data/database';
import type { Item } from '@/src/domain/item';
import type { Location } from '@/src/domain/location';
import { errorMessage } from '@/src/inventory/format';
import { loadInventoryServices } from '@/src/services/runtime';
import { spacing, useTheme } from '@/src/theme';

type LocationFilter = 'all' | 'unassigned' | string;

const unavailable = 'Local inventory storage is not available in the browser.';

export default function InventoryScreen() {
  const supported = isDatabaseSupported();
  const { colors } = useTheme();
  const request = useRef(0);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [filter, setFilter] = useState<LocationFilter>('all');
  const [items, setItems] = useState<Item[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [summary, setSummary] = useState({ items: 0, locations: 0 });
  const [loading, setLoading] = useState(supported);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef(false);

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
        const locationId = filter === 'all' ? undefined : filter === 'unassigned' ? null : filter;
        const [totals, nextItems, nextLocations] = await Promise.all([
          services.items.listItems(),
          services.items.searchItems({ search: appliedSearch, locationId }),
          services.locations.listLocations(),
        ]);
        if (request.current !== current) {
          return;
        }
        setSummary({ items: totals.length, locations: nextLocations.length });
        setItems(nextItems);
        setLocations(nextLocations);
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
    [appliedSearch, filter, supported],
  );

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => setAppliedSearch(search), 250);
      return () => clearTimeout(timer);
    }, [search]),
  );

  useFocusEffect(
    useCallback(() => {
      void load('load');
    }, [load]),
  );

  const locationNames = useMemo(() => new Map(locations.map((location) => [location.id, location.name])), [locations]);
  const filtering = appliedSearch.trim().length > 0 || filter !== 'all';

  const renderItem = useCallback(
    ({ item }: { item: Item }) => (
      <InventoryItemCard
        item={item}
        locationName={item.locationId ? (locationNames.get(item.locationId) ?? null) : null}
        onPress={() => router.push({ pathname: '/inventory/[id]', params: { id: item.id } })}
      />
    ),
    [locationNames],
  );

  if (!supported) {
    return (
      <ScreenContainer>
        <ScreenHeader
          title="Inventory"
          action={
            <Pressable accessibilityRole="button" accessibilityLabel="Add item" onPress={() => router.push('/inventory/new')} style={styles.add}>
              <AppText color="primary" variant="label">
                Add
              </AppText>
            </Pressable>
          }
        />
        <EmptyState title="Inventory unavailable" message={unavailable} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer style={styles.screen}>
      <ScreenHeader
        title="Inventory"
        action={
          <Pressable accessibilityRole="button" accessibilityLabel="Add item" onPress={() => router.push('/inventory/new')} style={styles.add}>
            <AppText color="primary" variant="label">
              Add
            </AppText>
          </Pressable>
        }
      />
      <AppText color="muted" variant="caption">
        {summary.items} {summary.items === 1 ? 'item' : 'items'} · {summary.locations}{' '}
        {summary.locations === 1 ? 'location' : 'locations'}
      </AppText>
      <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppIcon name="search" color={colors.muted} size={iconSize.sm} />
        <AppInput
          accessibilityLabel="Search items"
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.searchInput}
        />
        {search.length > 0 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setSearch('')} style={styles.clear}>
            <AppIcon name="clear" color={colors.muted} size={iconSize.sm} />
          </Pressable>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filters}>
        <FilterChip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
        <FilterChip label="Unassigned" selected={filter === 'unassigned'} onPress={() => setFilter('unassigned')} />
        {locations.map((location) => (
          <FilterChip
            key={location.id}
            label={location.name}
            selected={filter === location.id}
            onPress={() => setFilter(location.id)}
          />
        ))}
      </ScrollView>
      <FlatList
        style={styles.flex}
        data={loading && !loaded.current ? [] : items}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void load('refresh')}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.section}>
            <AppText variant="heading">Items</AppText>
            {error && loaded.current ? (
              <AppText accessibilityRole="alert" variant="caption" color="danger">
                {error}
              </AppText>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loading && !loaded.current ? (
            <View style={styles.skeletons}>
              <Skeleton height={64} />
              <Skeleton height={64} />
              <Skeleton height={64} />
              <Skeleton height={64} />
            </View>
          ) : error && !loaded.current ? (
            <ErrorState message={error} onRetry={() => void load('load')} />
          ) : (
            <EmptyState
              title={filtering ? 'No matching items' : 'No items yet'}
              message={filtering ? 'Try another search or location filter.' : 'Add an item to start your inventory.'}
            />
          )
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  filterScroll: {
    flexGrow: 0,
  },
  list: {
    flexGrow: 1,
    paddingTop: spacing.sm,
  },
  section: {
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  add: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  clear: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  search: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    minHeight: 44,
    borderWidth: 0,
    paddingHorizontal: 0,
    backgroundColor: 'transparent',
  },
  filters: {
    gap: spacing.sm,
  },
  skeletons: {
    gap: spacing.sm,
  },
});
