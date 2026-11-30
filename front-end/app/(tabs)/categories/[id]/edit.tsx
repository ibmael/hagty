import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { CategoryForm, EmptyState, ErrorState, LoadingState, ScreenContainer, ScreenHeader, useToast } from '@/src/components';
import { isDatabaseSupported } from '@/src/data/database';
import type { Category } from '@/src/domain/category';
import { errorMessage } from '@/src/inventory/format';
import { useHideTabBar } from '@/src/navigation/useHideTabBar';
import { useInventoryStore } from '@/src/state';
import { hapticSuccess } from '@/src/theme/haptics';

const unavailable = 'Local inventory storage is not available in the browser.';

export default function EditCategoryScreen() {
  const supported = isDatabaseSupported();
  const showToast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const categoryId = Array.isArray(id) ? id[0] : id;
  const refresh = useInventoryStore((state) => state.refresh);
  const getCategory = useInventoryStore((state) => state.getCategory);
  const updateCategory = useInventoryStore((state) => state.updateCategory);
  const [category, setCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(supported);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  useHideTabBar();

  const load = useCallback(() => {
    if (!supported || !categoryId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    refresh()
      .then(() => getCategory(categoryId))
      .then((current) => {
        if (!active) {
          return;
        }
        setCategory(current);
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
  }, [categoryId, getCategory, refresh, supported]);

  useFocusEffect(load);

  async function save(name: string) {
    if (!category || saving) {
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await updateCategory(category.id, name);
      await hapticSuccess();
      showToast('Category updated');
      router.back();
    } catch (saveError) {
      setFormError(errorMessage(saveError));
      setSaving(false);
    }
  }

  if (!supported) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Rename category" variant="nested" />
        <EmptyState message={unavailable} title="Categories unavailable" />
      </ScreenContainer>
    );
  }

  if (!categoryId) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Rename category" variant="nested" />
        <ErrorState message="This category link is not valid." title="Category unavailable" />
      </ScreenContainer>
    );
  }

  if (loading && !category) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Rename category" variant="nested" />
        <LoadingState label="Loading category." />
      </ScreenContainer>
    );
  }

  if (!category) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader title="Rename category" variant="nested" />
        <ErrorState message={error ?? 'That category no longer exists.'} onRetry={load} title="Category unavailable" />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="Rename category" variant="nested" />
      <CategoryForm
        formError={formError}
        initialName={category.name}
        key={category.name}
        onSubmit={(name) => void save(name)}
        saving={saving}
        submitLabel="Save name"
      />
    </ScreenContainer>
  );
}
