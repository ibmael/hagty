import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { EmptyState, ErrorState, LoadingState, LocationForm, ScreenContainer, ScreenHeader, useToast } from '@/src/components';
import { isDatabaseSupported } from '@/src/data/database';
import { errorMessage } from '@/src/inventory/format';
import { useHideTabBar } from '@/src/navigation/useHideTabBar';
import { useInventoryStore } from '@/src/state';
import { hapticSuccess } from '@/src/theme/haptics';

const unavailable = 'Local inventory storage is not available in the browser.';

export default function AddLocationScreen() {
  const supported = isDatabaseSupported();
  const showToast = useToast();
  const status = useInventoryStore((state) => state.status);
  const storeError = useInventoryStore((state) => state.error);
  const refresh = useInventoryStore((state) => state.refresh);
  const createLocation = useInventoryStore((state) => state.createLocation);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  useHideTabBar();

  const load = useCallback(() => {
    if (!supported) {
      return;
    }
    void refresh().catch(() => undefined);
  }, [refresh, supported]);

  useFocusEffect(load);

  async function save(name: string) {
    if (saving || status !== 'ready') {
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await createLocation(name);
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

  if (status === 'idle' || status === 'loading') {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Add location" variant="nested" />
        <LoadingState label="Preparing location form." />
      </ScreenContainer>
    );
  }

  if (status === 'error') {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Add location" variant="nested" />
        <ErrorState message={storeError ?? 'Something went wrong.'} onRetry={load} />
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
