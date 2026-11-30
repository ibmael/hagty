import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { EmptyState, ErrorState, InventoryForm, LoadingState, ScreenContainer, ScreenHeader, useToast } from '@/src/components';
import { isDatabaseSupported } from '@/src/data/database';
import type { CreateItemInput } from '@/src/domain/schemas';
import { errorMessage } from '@/src/inventory/format';
import { useHideTabBar } from '@/src/navigation/useHideTabBar';
import { useInventoryStore } from '@/src/state';
import { hapticSuccess } from '@/src/theme/haptics';

const unavailable = 'Local inventory storage is not available in the browser.';

export default function AddItemScreen() {
  const supported = isDatabaseSupported();
  const showToast = useToast();
  const { locationId: paramLocationId, categoryId: paramCategoryId } = useLocalSearchParams<{
    locationId?: string;
    categoryId?: string;
  }>();
  const locations = useInventoryStore((state) => state.locations);
  const categories = useInventoryStore((state) => state.categories);
  const status = useInventoryStore((state) => state.status);
  const storeError = useInventoryStore((state) => state.error);
  const refresh = useInventoryStore((state) => state.refresh);
  const createItem = useInventoryStore((state) => state.createItem);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  useHideTabBar();

  const rawLocationId = Array.isArray(paramLocationId) ? paramLocationId[0] : paramLocationId;
  const rawCategoryId = Array.isArray(paramCategoryId) ? paramCategoryId[0] : paramCategoryId;
  const initialLocationId =
    rawLocationId && locations.some((location) => location.id === rawLocationId) ? rawLocationId : null;
  const initialCategoryId =
    rawCategoryId && categories.some((category) => category.id === rawCategoryId) ? rawCategoryId : null;

  const load = useCallback(() => {
    if (!supported) {
      return;
    }
    void refresh().catch(() => undefined);
  }, [refresh, supported]);

  useFocusEffect(load);

  async function save(input: CreateItemInput) {
    if (saving || status !== 'ready') {
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await createItem(input);
      await hapticSuccess();
      showToast('Item saved');
      router.back();
    } catch (saveError) {
      setFormError(errorMessage(saveError));
      setSaving(false);
    }
  }

  if (!supported) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Add item" variant="nested" />
        <EmptyState title="Inventory unavailable" message={unavailable} />
      </ScreenContainer>
    );
  }

  if (status === 'idle' || status === 'loading') {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Add item" variant="nested" />
        <LoadingState label="Loading locations." />
      </ScreenContainer>
    );
  }

  if (status === 'error') {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Add item" variant="nested" />
        <ErrorState message={storeError ?? 'Something went wrong.'} onRetry={load} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="Add item" variant="nested" />
      <InventoryForm
        key={`${initialLocationId ?? 'none'}-${initialCategoryId ?? 'none'}`}
        initialValues={{
          name: '',
          quantity: '',
          unit: '',
          locationId: initialLocationId,
          categoryId: initialCategoryId,
        }}
        locations={locations}
        categories={categories}
        submitLabel="Save item"
        saving={saving}
        formError={formError}
        onSubmit={(input) => void save(input)}
      />
    </ScreenContainer>
  );
}
