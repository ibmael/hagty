import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppButton, AppIcon, AppText, ConfirmDialog, EmptyState, ErrorState, LoadingState, ScreenContainer, ScreenHeader, iconSize } from '@/src/components';
import { isDatabaseSupported } from '@/src/data/database';
import type { Item } from '@/src/domain/item';
import { errorMessage, formatTimestamp } from '@/src/inventory/format';
import { useHideTabBar } from '@/src/navigation/useHideTabBar';
import { loadInventoryServices } from '@/src/services/runtime';
import { hapticSuccess } from '@/src/theme/haptics';
import { spacing, useTheme } from '@/src/theme';
import { useToast } from '@/src/components/Toast';

const unavailable = 'Local inventory storage is not available in the browser.';

export default function ItemDetailsScreen() {
  const supported = isDatabaseSupported();
  const { colors } = useTheme();
  const showToast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const itemId = Array.isArray(id) ? id[0] : id;
  const [item, setItem] = useState<Item | null>(null);
  const [locationName, setLocationName] = useState<string | null>(null);
  const [loading, setLoading] = useState(supported);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  useHideTabBar();

  const load = useCallback(() => {
    if (!supported || !itemId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    loadInventoryServices()
      .then(async (services) => {
        const next = await services.items.getItem(itemId);
        let place: string | null = null;
        if (next.locationId) {
          try {
            place = (await services.locations.getLocation(next.locationId)).name;
          } catch {
            place = null;
          }
        }
        if (!active) {
          return;
        }
        setItem(next);
        setLocationName(place);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setItem(null);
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
  }, [itemId, supported]);

  useFocusEffect(load);

  async function remove() {
    if (!item || deleting) {
      return;
    }
    setDeleting(true);
    try {
      const services = await loadInventoryServices();
      await services.items.deleteItem(item.id);
      await hapticSuccess();
      setConfirming(false);
      showToast('Item deleted');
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
        <ScreenHeader title="Details" variant="nested" />
        <EmptyState title="Inventory unavailable" message={unavailable} />
      </ScreenContainer>
    );
  }

  if (!itemId) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Details" variant="nested" />
        <ErrorState title="Item unavailable" message="This item link is not valid." />
      </ScreenContainer>
    );
  }

  if (loading && !item) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Details" variant="nested" />
        <LoadingState label="Loading item." />
      </ScreenContainer>
    );
  }

  if (!item) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Details" variant="nested" />
        <ErrorState title="Item unavailable" message={error ?? 'That item no longer exists.'} onRetry={load} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="Details" variant="nested" />
      <ScrollView contentContainerStyle={styles.content}>
        <AppText style={styles.stretch} variant="display">
          {item.name}
        </AppText>
        <AppText style={styles.stretch} variant="numeric">
          {item.quantity} {item.unit}
        </AppText>
        <View style={[styles.block, { borderColor: colors.border }]}>
          <Detail label="Location" value={locationName ?? 'Unassigned'} />
          <Detail label="Added" value={formatTimestamp(item.createdAt)} />
          <Detail label="Updated" value={formatTimestamp(item.updatedAt)} />
        </View>
        {error ? (
          <AppText accessibilityRole="alert" variant="body" color="danger">
            {error}
          </AppText>
        ) : null}
        <AppButton
          label="Edit item"
          onPress={() => router.push({ pathname: '/inventory/[id]/edit', params: { id: item.id } })}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Delete item"
          onPress={() => setConfirming(true)}
          style={styles.delete}>
          <AppIcon name="trash" color={colors.danger} size={iconSize.sm} />
          <AppText variant="label" color="danger">
            Delete item
          </AppText>
        </Pressable>
      </ScrollView>
      <ConfirmDialog
        visible={confirming}
        title="Delete item"
        message={`Delete ${item.name}? This cannot be undone.`}
        confirmLabel="Delete"
        busy={deleting}
        onCancel={() => {
          if (!deleting) {
            setConfirming(false);
          }
        }}
        onConfirm={() => void remove()}
      />
    </ScreenContainer>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.detail, { borderBottomColor: colors.border }]}>
      <AppText variant="label" color="muted">
        {label}
      </AppText>
      <AppText variant="body">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  stretch: {
    alignSelf: 'stretch',
  },
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  block: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  detail: {
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  delete: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
});
