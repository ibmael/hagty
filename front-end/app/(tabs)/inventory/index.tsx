import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import {
  AnimatedPressable,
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
import { errorMessage } from '@/src/inventory/format';
import { countItemsByLocation, countUnassigned } from '@/src/inventory/summary';
import { useInventoryStore } from '@/src/state';
import { radius, spacing, useTheme } from '@/src/theme';

type LocationFilter = 'all' | 'unassigned' | string;

const unavailable = 'Local inventory storage is not available in the browser.';

function noResultCopy(query: string, filter: LocationFilter, locationName: string | null): { title: string; message: string } {
  if (query.length > 0 && filter === 'unassigned') {
    return { title: 'No matching items', message: `No unassigned items match “${query}”.` };
  }
  if (query.length > 0 && filter !== 'all') {
    return {
      title: 'No matching items',
      message: `No items match “${query}” in ${locationName ?? 'this location'}.`,
    };
  }
  if (query.length > 0) {
    return { title: 'No matching items', message: `No items match “${query}”.` };
  }
  if (filter === 'unassigned') {
    return { title: 'No unassigned items', message: 'Every item is assigned to a location.' };
  }
  return {
    title: 'No items in this location',
    message: `${locationName ?? 'This location'} has no items yet.`,
  };
}

export default function InventoryScreen() {
  const supported = isDatabaseSupported();
  const { colors } = useTheme();
  const request = useRef(0);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [filter, setFilter] = useState<LocationFilter>('all');
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(supported);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef(false);
  const totals = useInventoryStore((state) => state.items);
  const locations = useInventoryStore((state) => state.locations);
  const refresh = useInventoryStore((state) => state.refresh);
  const searchItems = useInventoryStore((state) => state.searchItems);
  const summary = { items: totals.length, locations: locations.length };
  const unassignedCount = useMemo(() => countUnassigned(totals), [totals]);
  const locationCounts = useMemo(() => countItemsByLocation(totals), [totals]);
  const selectedLocation = locations.find((location) => location.id === filter) ?? null;

  useEffect(() => {
    if (filter !== 'all' && filter !== 'unassigned' && !locations.some((location) => location.id === filter)) {
      setFilter('all');
    }
  }, [filter, locations]);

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
        await refresh();
        const locationId = filter === 'all' ? undefined : filter === 'unassigned' ? null : filter;
        const nextItems = await searchItems({ search: appliedSearch, locationId });
        if (request.current !== current) {
          return;
        }
        setItems(nextItems);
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
    [appliedSearch, filter, refresh, searchItems, supported],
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
  const query = appliedSearch.trim();
  const filtering = query.length > 0 || filter !== 'all';
  const emptyCopy = noResultCopy(query, filter, selectedLocation?.name ?? null);

  function showAll() {
    setSearch('');
    setAppliedSearch('');
    setFilter('all');
  }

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
            <AnimatedPressable accessibilityRole="button" accessibilityLabel="Add item" onPress={() => router.push('/inventory/new')} style={styles.add}>
              <AppText color="primary" variant="label">
                Add
              </AppText>
            </AnimatedPressable>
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
          <AnimatedPressable accessibilityRole="button" accessibilityLabel="Add item" onPress={() => router.push('/inventory/new')} style={styles.add}>
            <AppText color="primary" variant="label">
              Add
            </AppText>
          </AnimatedPressable>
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
          <AnimatedPressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setSearch('')} style={styles.clear}>
            <AppIcon name="clear" color={colors.muted} size={iconSize.sm} />
          </AnimatedPressable>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filters}>
        <FilterChip
          accessibilityLabel={`All, ${summary.items} ${summary.items === 1 ? 'item' : 'items'}`}
          label="All"
          selected={filter === 'all'}
          onPress={() => setFilter('all')}
        />
        <FilterChip
          accessibilityLabel={`Unassigned, ${unassignedCount} ${unassignedCount === 1 ? 'item' : 'items'}`}
          label="Unassigned"
          selected={filter === 'unassigned'}
          onPress={() => setFilter('unassigned')}
        />
        {locations.map((location) => {
          const count = locationCounts.get(location.id) ?? 0;
          return (
            <FilterChip
              key={location.id}
              accessibilityLabel={`${location.name}, ${count} ${count === 1 ? 'item' : 'items'}`}
              label={location.name}
              selected={filter === location.id}
              onPress={() => setFilter(location.id)}
            />
          );
        })}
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
              title={filtering ? emptyCopy.title : 'No items yet'}
              message={filtering ? emptyCopy.message : 'Add an item to start your inventory.'}
              actionLabel={filtering ? 'Show all items' : undefined}
              onAction={filtering ? showAll : undefined}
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
    borderRadius: radius.sm,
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
