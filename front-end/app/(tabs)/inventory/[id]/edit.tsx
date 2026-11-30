import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { EmptyState, ErrorState, InventoryForm, LoadingState, ScreenContainer, ScreenHeader, useToast } from '@/src/components';
import { isDatabaseSupported } from '@/src/data/database';
import type { Item } from '@/src/domain/item';
import type { CreateItemInput } from '@/src/domain/schemas';
import { errorMessage } from '@/src/inventory/format';
import { useHideTabBar } from '@/src/navigation/useHideTabBar';
import { useInventoryStore } from '@/src/state';
import { hapticSuccess } from '@/src/theme/haptics';

const unavailable = 'Local inventory storage is not available in the browser.';

export default function EditItemScreen() {
  const supported = isDatabaseSupported();
  const showToast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const itemId = Array.isArray(id) ? id[0] : id;
  const locations = useInventoryStore((state) => state.locations);
  const categories = useInventoryStore((state) => state.categories);
  const refresh = useInventoryStore((state) => state.refresh);
  const getItem = useInventoryStore((state) => state.getItem);
  const updateItem = useInventoryStore((state) => state.updateItem);
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(supported);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  useHideTabBar();

  const load = useCallback(() => {
    if (!supported || !itemId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    refresh()
      .then(() => getItem(itemId))
      .then((current) => {
        if (!active) {
          return;
        }
        setItem(current);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (active) {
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
  }, [getItem, itemId, refresh, supported]);

  useFocusEffect(load);

  async function save(input: CreateItemInput) {
    if (!item || saving) {
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await updateItem(item.id, {
        name: input.name,
        quantity: input.quantity,
        unit: input.unit,
        locationId: input.locationId,
        categoryId: input.categoryId,
      });
      await hapticSuccess();
      showToast('Item updated');
      router.back();
    } catch (saveError) {
      setFormError(errorMessage(saveError));
      setSaving(false);
    }
  }

  if (!supported) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Edit item" variant="nested" />
        <EmptyState title="Inventory unavailable" message={unavailable} />
      </ScreenContainer>
    );
  }

  if (!itemId) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Edit item" variant="nested" />
        <ErrorState title="Item unavailable" message="This item link is not valid." />
      </ScreenContainer>
    );
  }

  if (loading && !item) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Edit item" variant="nested" />
        <LoadingState label="Loading item." />
      </ScreenContainer>
    );
  }

  if (!item) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Edit item" variant="nested" />
        <ErrorState title="Item unavailable" message={error ?? 'That item no longer exists.'} onRetry={load} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="Edit item" variant="nested" />
      <InventoryForm
        key={item.updatedAt}
        initialValues={{
          name: item.name,
          quantity: String(item.quantity),
          unit: item.unit,
          locationId: item.locationId,
          categoryId: item.categoryId,
        }}
        locations={locations}
        categories={categories}
        submitLabel="Save changes"
        saving={saving}
        formError={formError}
        onSubmit={(input) => void save(input)}
      />
    </ScreenContainer>
  );
}
