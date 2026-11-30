import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import {
  AppButton,
  AppIcon,
  AppText,
  ConfirmDialog,
  ConsumeDialog,
  EmptyState,
  ErrorState,
  InventoryItemCard,
  LoadingState,
  ScreenContainer,
  ScreenHeader,
  iconSize,
  useToast,
} from '@/src/components';
import { isDatabaseSupported } from '@/src/data/database';
import type { Category } from '@/src/domain/category';
import type { Item } from '@/src/domain/item';
import type { ConsumeItemInput } from '@/src/domain/schemas';
import { errorMessage } from '@/src/inventory/format';
import { useHideTabBar } from '@/src/navigation/useHideTabBar';
import { useInventoryStore } from '@/src/state';
import { hapticSuccess } from '@/src/theme/haptics';
import { spacing, useTheme } from '@/src/theme';

const unavailable = 'Local inventory storage is not available in the browser.';

export default function CategoryDetailsScreen() {
  const supported = isDatabaseSupported();
  const { colors } = useTheme();
  const showToast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const categoryId = Array.isArray(id) ? id[0] : id;
  const [category, setCategory] = useState<Category | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(supported);
  const [error, setError] = useState<string | null>(null);
  const locations = useInventoryStore((state) => state.locations);
  const refresh = useInventoryStore((state) => state.refresh);
  const getCategory = useInventoryStore((state) => state.getCategory);
  const searchItems = useInventoryStore((state) => state.searchItems);
  const consumeItem = useInventoryStore((state) => state.consumeItem);
  const deleteCategory = useInventoryStore((state) => state.deleteCategory);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [consumeTarget, setConsumeTarget] = useState<Item | null>(null);
  const [consuming, setConsuming] = useState(false);
  const [consumeError, setConsumeError] = useState<string | null>(null);
  const locationNames = useMemo(() => new Map(locations.map((location) => [location.id, location.name])), [locations]);
  useHideTabBar();

  const load = useCallback(() => {
    if (!supported || !categoryId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    refresh()
      .then(() => Promise.all([getCategory(categoryId), searchItems({ categoryId })]))
      .then(([nextCategory, nextItems]) => {
        if (!active) {
          return;
        }
        setCategory(nextCategory);
        setItems(nextItems);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setCategory(null);
          setError(errorMessage(loadError));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [categoryId, getCategory, refresh, searchItems, supported]);

  useFocusEffect(load);

  async function handleConsume(input: ConsumeItemInput) {
    if (!consumeTarget || consuming) {
      return;
    }
    setConsuming(true);
    setConsumeError(null);
    try {
      const result = await consumeItem(consumeTarget.id, input);
      await hapticSuccess();
      setItems((prev) => prev.map((entry) => (entry.id === result.item.id ? result.item : entry)));
      setConsumeTarget(null);
      showToast('Stock updated');
    } catch (saveError) {
      setConsumeError(errorMessage(saveError));
    } finally {
      setConsuming(false);
    }
  }

  async function remove() {
    if (!category || deleting) {
      return;
    }
    setDeleting(true);
    try {
      await deleteCategory(category.id);
      await hapticSuccess();
      setConfirming(false);
      showToast('Category deleted');
      router.back();
    } catch (deleteError) {
      setDeleting(false);
      setConfirming(false);
      setError(errorMessage(deleteError));
    }
  }

  if (!supported) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Category" variant="nested" />
        <EmptyState message={unavailable} title="Categories unavailable" />
      </ScreenContainer>
    );
  }

  if (!categoryId) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Category" variant="nested" />
        <ErrorState message="This category link is not valid." title="Category unavailable" />
      </ScreenContainer>
    );
  }

  if (loading && !category) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Category" variant="nested" />
        <LoadingState label="Loading category." />
      </ScreenContainer>
    );
  }

  if (!category) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Category" variant="nested" />
        <ErrorState message={error ?? 'That category no longer exists.'} onRetry={load} title="Category unavailable" />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="Category" variant="nested" />
      <FlatList
        contentContainerStyle={styles.list}
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <InventoryItemCard
            categoryName={category.name}
            item={item}
            locationName={item.locationId ? (locationNames.get(item.locationId) ?? null) : null}
            onConsume={() => {
              setConsumeError(null);
              setConsumeTarget(item);
            }}
            onPress={() => router.push({ pathname: '/inventory/[id]', params: { id: item.id } })}
          />
        )}
        ListHeaderComponent={
          <View style={styles.header}>
            <AppText style={styles.stretch} variant="display">
              {category.name}
            </AppText>
            <AppText color="muted" variant="body">
              {items.length} {items.length === 1 ? 'item' : 'items'}
            </AppText>
            {error ? (
              <AppText accessibilityRole="alert" color="danger" variant="body">
                {error}
              </AppText>
            ) : null}
            <AppButton
              label="Add item"
              onPress={() => router.push({ pathname: '/inventory/new', params: { categoryId: category.id } })}
            />
            <AppButton
              label="Rename"
              variant="secondary"
              onPress={() => router.push({ pathname: '/categories/[id]/edit', params: { id: category.id } })}
            />
            <AppText variant="heading">Items</AppText>
          </View>
        }
        ListEmptyComponent={<EmptyState message="Items you assign to this category will show in this list." title="No items here" />}
        ListFooterComponent={
          <Pressable
            accessibilityLabel="Delete category"
            accessibilityRole="button"
            onPress={() => setConfirming(true)}
            style={styles.delete}>
            <AppIcon color={colors.danger} name="trash" size={iconSize.sm} />
            <AppText color="danger" variant="label">
              Delete category
            </AppText>
          </Pressable>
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
      <ConfirmDialog
        busy={deleting}
        confirmLabel="Delete"
        message={`Delete ${category.name}? Items in this category will become uncategorized.`}
        onCancel={() => {
          if (!deleting) {
            setConfirming(false);
          }
        }}
        onConfirm={() => void remove()}
        title="Delete category"
        visible={confirming}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: {
    flexGrow: 1,
    paddingBottom: spacing.lg,
  },
  header: {
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  stretch: {
    alignSelf: 'stretch',
  },
  delete: {
    minHeight: 48,
    marginTop: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
});
