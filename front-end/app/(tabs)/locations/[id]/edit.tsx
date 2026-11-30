import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { EmptyState, ErrorState, LoadingState, LocationForm, ScreenContainer, ScreenHeader, useToast } from '@/src/components';
import { isDatabaseSupported } from '@/src/data/database';
import type { Location } from '@/src/domain/location';
import { errorMessage } from '@/src/inventory/format';
import { useHideTabBar } from '@/src/navigation/useHideTabBar';
import { useInventoryStore } from '@/src/state';
import { hapticSuccess } from '@/src/theme/haptics';

const unavailable = 'Local inventory storage is not available in the browser.';

export default function EditLocationScreen() {
  const supported = isDatabaseSupported();
  const showToast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const locationId = Array.isArray(id) ? id[0] : id;
  const refresh = useInventoryStore((state) => state.refresh);
  const getLocation = useInventoryStore((state) => state.getLocation);
  const updateLocation = useInventoryStore((state) => state.updateLocation);
  const [location, setLocation] = useState<Location | null>(null);
  const [loading, setLoading] = useState(supported);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  useHideTabBar();

  const load = useCallback(() => {
    if (!supported || !locationId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    refresh()
      .then(() => getLocation(locationId))
      .then((current) => {
        if (!active) {
          return;
        }
        setLocation(current);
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
  }, [getLocation, locationId, refresh, supported]);

  useFocusEffect(load);

  async function save(name: string) {
    if (!location || saving) {
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await updateLocation(location.id, name);
      await hapticSuccess();
      showToast('Location updated');
      router.back();
    } catch (saveError) {
      setFormError(errorMessage(saveError));
      setSaving(false);
    }
  }

  if (!supported) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Rename location" variant="nested" />
        <EmptyState message={unavailable} title="Locations unavailable" />
      </ScreenContainer>
    );
  }

  if (!locationId) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Rename location" variant="nested" />
        <ErrorState message="This location link is not valid." title="Location unavailable" />
      </ScreenContainer>
    );
  }

  if (loading && !location) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Rename location" variant="nested" />
        <LoadingState label="Loading location." />
      </ScreenContainer>
    );
  }

  if (!location) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Rename location" variant="nested" />
        <ErrorState message={error ?? 'That location no longer exists.'} onRetry={load} title="Location unavailable" />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="Rename location" variant="nested" />
      <LocationForm
        formError={formError}
        initialName={location.name}
        key={location.name}
        onSubmit={(name) => void save(name)}
        saving={saving}
        submitLabel="Save name"
      />
    </ScreenContainer>
  );
}
