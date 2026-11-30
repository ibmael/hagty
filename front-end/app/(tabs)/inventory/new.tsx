import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { EmptyState, ErrorState, InventoryForm, LoadingState, ScreenContainer, ScreenHeader, useToast } from '@/src/components';
import { isDatabaseSupported } from '@/src/data/database';
import type { Location } from '@/src/domain/location';
import type { CreateItemInput } from '@/src/domain/schemas';
import { errorMessage } from '@/src/inventory/format';
import { useHideTabBar } from '@/src/navigation/useHideTabBar';
import { loadInventoryServices, type InventoryServices } from '@/src/services/runtime';
import { hapticSuccess } from '@/src/theme/haptics';

const unavailable = 'Local inventory storage is not available in the browser.';

export default function AddItemScreen() {
  const supported = isDatabaseSupported();
  const showToast = useToast();
  const [services, setServices] = useState<InventoryServices | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(supported);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  useHideTabBar();

  const load = useCallback(() => {
    if (!supported) {
      return;
    }
    let active = true;
    setLoading(true);
    loadInventoryServices()
      .then(async (next) => {
        const rows = await next.locations.listLocations();
        if (!active) {
          return;
        }
        setServices(next);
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
  }, [supported]);

  useFocusEffect(load);

  async function save(input: CreateItemInput) {
    if (!services || saving) {
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await services.items.createItem(input);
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

  if (loading && !services) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Add item" variant="nested" />
        <LoadingState label="Loading locations." />
      </ScreenContainer>
    );
  }

  if (error && !services) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Add item" variant="nested" />
        <ErrorState message={error} onRetry={load} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="Add item" variant="nested" />
      <InventoryForm
        initialValues={{ name: '', quantity: '', unit: '', locationId: null }}
        locations={locations}
        submitLabel="Save item"
        saving={saving}
        formError={formError}
        onSubmit={(input) => void save(input)}
      />
    </ScreenContainer>
  );
}
