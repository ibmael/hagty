import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { EmptyState, ErrorState, LoadingState, LocationForm, ScreenContainer, ScreenHeader, useToast } from '@/src/components';
import { isDatabaseSupported } from '@/src/data/database';
import { errorMessage } from '@/src/inventory/format';
import { useHideTabBar } from '@/src/navigation/useHideTabBar';
import { loadInventoryServices, type InventoryServices } from '@/src/services/runtime';
import { hapticSuccess } from '@/src/theme/haptics';

const unavailable = 'Local inventory storage is not available in the browser.';

export default function AddLocationScreen() {
  const supported = isDatabaseSupported();
  const showToast = useToast();
  const [services, setServices] = useState<InventoryServices | null>(null);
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
      .then((next) => {
        if (!active) {
          return;
        }
        setServices(next);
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

  async function save(name: string) {
    if (!services || saving) {
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await services.locations.createLocation({ name });
      await hapticSuccess();
      showToast('Location saved');
      router.back();
    } catch (saveError) {
      setFormError(errorMessage(saveError));
      setSaving(false);
    }
  }

  if (!supported) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Add location" variant="nested" />
        <EmptyState message={unavailable} title="Locations unavailable" />
      </ScreenContainer>
    );
  }

  if (loading && !services) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Add location" variant="nested" />
        <LoadingState label="Preparing location form." />
      </ScreenContainer>
    );
  }

  if (error && !services) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Add location" variant="nested" />
        <ErrorState message={error} onRetry={load} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="Add location" variant="nested" />
      <LocationForm
        formError={formError}
        initialName=""
        onSubmit={(name) => void save(name)}
        saving={saving}
        submitLabel="Save location"
      />
    </ScreenContainer>
  );
}
