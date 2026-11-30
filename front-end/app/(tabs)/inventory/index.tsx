import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import {
  AnimatedPressable,
  AppIcon,
  AppInput,
  AppText,
  ConsumeDialog,
  EmptyState,
  ErrorState,
  FilterChip,
  InventoryItemCard,
  RestockDialog,
  ScreenContainer,
  ScreenHeader,
  Skeleton,
  iconSize,
  useToast,
} from '@/src/components';
import { isDatabaseSupported } from '@/src/data/database';
import type { Item } from '@/src/domain/item';
import type { ConsumeItemInput, RestockItemInput } from '@/src/domain/schemas';
import { errorMessage } from '@/src/inventory/format';
import {
  countItemsByCategory,
  countItemsByLocation,
  countUnassigned,
  countUncategorized,
} from '@/src/inventory/summary';
import { useInventoryStore } from '@/src/state';
import { hapticSuccess } from '@/src/theme/haptics';
import { radius, spacing, useTheme } from '@/src/theme';

type LocationFilter = 'all' | 'unassigned' | string;
type CategoryFilter = 'all' | 'uncategorized' | string;

const unavailable = 'Local inventory storage is not available in the browser.';

function noResultCopy(
  query: string,
  locationFilter: LocationFilter,
  locationName: string | null,
  categoryFilter: CategoryFilter,
  categoryName: string | null,
): { title: string; message: string } {
  const hasQuery = query.length > 0;
  const hasLocation = locationFilter !== 'all';
  const hasCategory = categoryFilter !== 'all';

  if (!hasQuery && locationFilter === 'unassigned' && !hasCategory) {
    return { title: 'No unassigned items', message: 'Every item is assigned to a location.' };
  }
  if (!hasQuery && !hasLocation && categoryFilter === 'uncategorized') {
    return { title: 'No uncategorized items', message: 'Every item is assigned to a category.' };
  }
  if (!hasQuery && hasLocation && !hasCategory) {
    return {
      title: 'No items in this location',
      message: `${locationName ?? 'This location'} has no items yet.`,
    };
  }
  if (!hasQuery && !hasLocation && hasCategory) {
    return {
      title: 'No items in this category',
      message: `${categoryName ?? 'This category'} has no items yet.`,
    };
  }

  const scopes: string[] = [];
  if (locationFilter === 'unassigned') {
    scopes.push('unassigned locations');
  } else if (hasLocation) {
    scopes.push(locationName ?? 'this location');
  }
  if (categoryFilter === 'uncategorized') {
    scopes.push('uncategorized items');
  } else if (hasCategory) {
    scopes.push(categoryName ?? 'this category');
  }

  if (hasQuery && scopes.length > 0) {
    return {
      title: 'No matching items',
      message: `No items match “${query}” in ${scopes.join(' and ')}.`,
    };
  }
  if (hasQuery) {
    return { title: 'No matching items', message: `No items match “${query}”.` };
  }
  return {
    title: 'No matching items',
    message: `No items found in ${scopes.join(' and ')}.`,
  };
}

export default function InventoryScreen() {
  const supported = isDatabaseSupported();
  const { colors } = useTheme();
  const showToast = useToast();
  const request = useRef(0);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [filter, setFilter] = useState<LocationFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(supported);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [consumeTarget, setConsumeTarget] = useState<Item | null>(null);
  const [consuming, setConsuming] = useState(false);
  const [consumeError, setConsumeError] = useState<string | null>(null);
  const [restockTarget, setRestockTarget] = useState<Item | null>(null);
  const [restocking, setRestocking] = useState(false);
  const [restockError, setRestockError] = useState<string | null>(null);
  const loaded = useRef(false);
  const totals = useInventoryStore((state) => state.items);
  const locations = useInventoryStore((state) => state.locations);
  const categories = useInventoryStore((state) => state.categories);
  const refresh = useInventoryStore((state) => state.refresh);
  const searchItems = useInventoryStore((state) => state.searchItems);
  const consumeItem = useInventoryStore((state) => state.consumeItem);
  const restockItem = useInventoryStore((state) => state.restockItem);
  const summary = { items: totals.length, locations: locations.length, categories: categories.length };
  const unassignedCount = useMemo(() => countUnassigned(totals), [totals]);
  const locationCounts = useMemo(() => countItemsByLocation(totals), [totals]);
  const uncategorizedCount = useMemo(() => countUncategorized(totals), [totals]);
  const categoryCounts = useMemo(() => countItemsByCategory(totals), [totals]);
  const selectedLocation = locations.find((location) => location.id === filter) ?? null;
  const selectedCategory = categories.find((category) => category.id === categoryFilter) ?? null;

  useEffect(() => {
    if (filter !== 'all' && filter !== 'unassigned' && !locations.some((location) => location.id === filter)) {
      setFilter('all');
    }
  }, [filter, locations]);

  useEffect(() => {
    if (
      categoryFilter !== 'all' &&
      categoryFilter !== 'uncategorized' &&
      !categories.some((category) => category.id === categoryFilter)
    ) {
      setCategoryFilter('all');
    }
  }, [categoryFilter, categories]);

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
        const categoryId =
          categoryFilter === 'all' ? undefined : categoryFilter === 'uncategorized' ? null : categoryFilter;
        const nextItems = await searchItems({ search: appliedSearch, locationId, categoryId });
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
    [appliedSearch, categoryFilter, filter, refresh, searchItems, supported],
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
  const categoryNames = useMemo(() => new Map(categories.map((category) => [category.id, category.name])), [categories]);
  const query = appliedSearch.trim();
  const filtering = query.length > 0 || filter !== 'all' || categoryFilter !== 'all';
  const emptyCopy = noResultCopy(
    query,
    filter,
    selectedLocation?.name ?? null,
    categoryFilter,
    selectedCategory?.name ?? null,
  );

  function showAll() {
    setSearch('');
    setAppliedSearch('');
    setFilter('all');
    setCategoryFilter('all');
  }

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
      await load('load');
    } catch (saveError) {
      setConsumeError(errorMessage(saveError));
    } finally {
      setConsuming(false);
    }
  }

  function openNewItem() {
    const params: { locationId?: string; categoryId?: string } = {};
    if (filter !== 'all' && filter !== 'unassigned') {
      params.locationId = filter;
    }
    if (categoryFilter !== 'all' && categoryFilter !== 'uncategorized') {
      params.categoryId = categoryFilter;
    }
    if (params.locationId || params.categoryId) {
      router.push({ pathname: '/inventory/new', params });
      return;
    }
    router.push('/inventory/new');
  }

  const renderItem = useCallback(
    ({ item }: { item: Item }) => (
      <InventoryItemCard
        item={item}
        locationName={item.locationId ? (locationNames.get(item.locationId) ?? null) : null}
        categoryName={item.categoryId ? (categoryNames.get(item.categoryId) ?? null) : null}
        onConsume={() => {
          setConsumeError(null);
          setConsumeTarget(item);
        }}
        onPress={() => router.push({ pathname: '/inventory/[id]', params: { id: item.id } })}
      />
    ),
    [categoryNames, locationNames],
  );

  if (!supported) {
    return (
      <ScreenContainer>
        <ScreenHeader
          title="Inventory"
          action={
            <AnimatedPressable accessibilityRole="button" accessibilityLabel="Add item" onPress={openNewItem} style={styles.add}>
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
          <AnimatedPressable accessibilityRole="button" accessibilityLabel="Add item" onPress={openNewItem} style={styles.add}>
            <AppText color="primary" variant="label">
              Add
            </AppText>
          </AnimatedPressable>
        }
      />
      <AppText color="muted" variant="caption">
        {summary.items} {summary.items === 1 ? 'item' : 'items'} · {summary.locations}{' '}
        {summary.locations === 1 ? 'location' : 'locations'} · {summary.categories}{' '}
        {summary.categories === 1 ? 'category' : 'categories'}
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
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filters}>
        <FilterChip
          accessibilityLabel={`All categories, ${summary.items} ${summary.items === 1 ? 'item' : 'items'}`}
          label="All categories"
          selected={categoryFilter === 'all'}
          onPress={() => setCategoryFilter('all')}
        />
        <FilterChip
          accessibilityLabel={`Uncategorized, ${uncategorizedCount} ${uncategorizedCount === 1 ? 'item' : 'items'}`}
          label="Uncategorized"
          selected={categoryFilter === 'uncategorized'}
          onPress={() => setCategoryFilter('uncategorized')}
        />
        {categories.map((category) => {
          const count = categoryCounts.get(category.id) ?? 0;
          return (
            <FilterChip
              key={category.id}
              accessibilityLabel={`${category.name}, ${count} ${count === 1 ? 'item' : 'items'}`}
              label={category.name}
              selected={categoryFilter === category.id}
              onPress={() => setCategoryFilter(category.id)}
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
