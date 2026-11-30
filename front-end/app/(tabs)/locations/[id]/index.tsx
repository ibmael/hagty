import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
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
import type { Item } from '@/src/domain/item';
import type { Location } from '@/src/domain/location';
import type { ConsumeItemInput } from '@/src/domain/schemas';
import { errorMessage } from '@/src/inventory/format';
import { useHideTabBar } from '@/src/navigation/useHideTabBar';
import { useInventoryStore } from '@/src/state';
import { hapticSuccess } from '@/src/theme/haptics';
import { spacing, useTheme } from '@/src/theme';

const unavailable = 'Local inventory storage is not available in the browser.';

export default function LocationDetailsScreen() {
  const supported = isDatabaseSupported();
  const { colors } = useTheme();
  const showToast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const locationId = Array.isArray(id) ? id[0] : id;
  const [location, setLocation] = useState<Location | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(supported);
  const [error, setError] = useState<string | null>(null);
  const refresh = useInventoryStore((state) => state.refresh);
  const categories = useInventoryStore((state) => state.categories);
  const getLocation = useInventoryStore((state) => state.getLocation);
  const searchItems = useInventoryStore((state) => state.searchItems);
  const consumeItem = useInventoryStore((state) => state.consumeItem);
  const deleteLocation = useInventoryStore((state) => state.deleteLocation);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [consumeTarget, setConsumeTarget] = useState<Item | null>(null);
  const [consuming, setConsuming] = useState(false);
  const [consumeError, setConsumeError] = useState<string | null>(null);
  useHideTabBar();

  const load = useCallback(() => {
    if (!supported || !locationId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    refresh()
      .then(() => Promise.all([getLocation(locationId), searchItems({ locationId })]))
      .then(([nextLocation, nextItems]) => {
        if (!active) {
          return;
        }
        setLocation(nextLocation);
        setItems(nextItems);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setLocation(null);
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
  }, [getLocation, locationId, refresh, searchItems, supported]);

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
    if (!location || deleting) {
      return;
    }
    setDeleting(true);
    try {
      await deleteLocation(location.id);
      await hapticSuccess();
      setConfirming(false);
      showToast('Location deleted');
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
        <ScreenHeader title="Location" variant="nested" />
        <EmptyState message={unavailable} title="Locations unavailable" />
      </ScreenContainer>
    );
  }

  if (!locationId) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Location" variant="nested" />
        <ErrorState message="This location link is not valid." title="Location unavailable" />
      </ScreenContainer>
    );
  }

  if (loading && !location) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Location" variant="nested" />
        <LoadingState label="Loading location." />
      </ScreenContainer>
    );
  }

  if (!location) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Location" variant="nested" />
        <ErrorState message={error ?? 'That location no longer exists.'} onRetry={load} title="Location unavailable" />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="Location" variant="nested" />
      <FlatList
        contentContainerStyle={styles.list}
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <InventoryItemCard
            categoryName={
              item.categoryId ? (categories.find((category) => category.id === item.categoryId)?.name ?? null) : null
            }
            item={item}
            locationName={location.name}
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
              {location.name}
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
              onPress={() => router.push({ pathname: '/inventory/new', params: { locationId: location.id } })}
            />
            <AppButton
              label="Rename"
              variant="secondary"
              onPress={() => router.push({ pathname: '/locations/[id]/edit', params: { id: location.id } })}
            />
            <AppText variant="heading">Items</AppText>
          </View>
        }
        ListEmptyComponent={<EmptyState message="Items you assign here will show in this list." title="No items here" />}
        ListFooterComponent={
          <Pressable
            accessibilityLabel="Delete location"
            accessibilityRole="button"
            onPress={() => setConfirming(true)}
            style={styles.delete}>
            <AppIcon color={colors.danger} name="trash" size={iconSize.sm} />
            <AppText color="danger" variant="label">
              Delete location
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
        message={`Delete ${location.name}? Items in this location will become unassigned.`}
        onCancel={() => {
          if (!deleting) {
            setConfirming(false);
          }
        }}
        onConfirm={() => void remove()}
        title="Delete location"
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
