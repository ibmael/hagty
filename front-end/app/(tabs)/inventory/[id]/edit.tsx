import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { EmptyState, ErrorState, InventoryForm, LoadingState, ScreenContainer, ScreenHeader, useToast } from '@/src/components';
import { isDatabaseSupported } from '@/src/data/database';
import type { Item } from '@/src/domain/item';
import type { Location } from '@/src/domain/location';
import type { CreateItemInput } from '@/src/domain/schemas';
import { errorMessage } from '@/src/inventory/format';
import { useHideTabBar } from '@/src/navigation/useHideTabBar';
import { loadInventoryServices, type InventoryServices } from '@/src/services/runtime';
import { hapticSuccess } from '@/src/theme/haptics';

const unavailable = 'Local inventory storage is not available in the browser.';

export default function EditItemScreen() {
  const supported = isDatabaseSupported();
  const showToast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const itemId = Array.isArray(id) ? id[0] : id;
  const [services, setServices] = useState<InventoryServices | null>(null);
  const [item, setItem] = useState<Item | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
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
    loadInventoryServices()
      .then(async (next) => {
        const [current, rows] = await Promise.all([next.items.getItem(itemId), next.locations.listLocations()]);
        if (!active) {
          return;
        }
        setServices(next);
        setItem(current);
        setLocations(rows);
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
  }, [itemId, supported]);

  useFocusEffect(load);

  async function save(input: CreateItemInput) {
    if (!services || !item || saving) {
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await services.items.updateItem(item.id, {
        name: input.name,
        quantity: input.quantity,
        unit: input.unit,
        locationId: input.locationId,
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
        }}
        locations={locations}
        submitLabel="Save changes"
        saving={saving}
        formError={formError}
        onSubmit={(input) => void save(input)}
      />
    </ScreenContainer>
  );
}
