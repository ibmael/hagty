import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { createItemInputSchema, type CreateItemInput } from '@/src/domain/schemas';
import { parseQuantityInput } from '@/src/inventory/quantity';
import { inputIssueMessage } from '@/src/services/input';
import { spacing, useTheme } from '@/src/theme';

import { AppButton } from './AppButton';
import { AppInput } from './AppInput';
import { AppText } from './AppText';
import { FormField } from './FormField';
import { LocationSelector, type LocationOption } from './LocationSelector';

export type InventoryFormValues = {
  name: string;
  quantity: string;
  unit: string;
  locationId: string | null;
};

type InventoryFormProps = {
  initialValues: InventoryFormValues;
  locations: readonly LocationOption[];
  submitLabel: string;
  saving: boolean;
  formError?: string | null;
  onSubmit: (input: CreateItemInput) => void;
};

type FieldErrors = Partial<Record<'name' | 'quantity' | 'unit' | 'locationId', string>>;

export function InventoryForm({
  initialValues,
  locations,
  submitLabel,
  saving,
  formError,
  onSubmit,
}: InventoryFormProps) {
  const [name, setName] = useState(initialValues.name);
  const [quantity, setQuantity] = useState(initialValues.quantity);
  const [unit, setUnit] = useState(initialValues.unit);
  const [locationId, setLocationId] = useState<string | null>(initialValues.locationId);
  const [errors, setErrors] = useState<FieldErrors>({});
  const { colors } = useTheme();

  function submit() {
    if (saving) {
      return;
    }
    const parsed = createItemInputSchema.safeParse({
      name,
      quantity: parseQuantityInput(quantity),
      unit,
      locationId,
    });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if ((field === 'name' || field === 'quantity' || field === 'unit' || field === 'locationId') && !next[field]) {
          next[field] = inputIssueMessage(field, issue.message);
        }
      }
      setErrors(next);
      return;
    }
    setErrors({});
    onSubmit(parsed.data);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <FormField label="Name" error={errors.name}>
          <AppInput accessibilityLabel="Item name" value={name} onChangeText={setName} autoCapitalize="sentences" />
        </FormField>
        <View style={styles.split}>
          <View style={styles.half}>
            <FormField label="Quantity" error={errors.quantity}>
              <AppInput
                accessibilityLabel="Quantity"
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="decimal-pad"
                inputMode="decimal"
              />
            </FormField>
          </View>
          <View style={styles.half}>
            <FormField label="Unit" error={errors.unit}>
              <AppInput accessibilityLabel="Unit" value={unit} onChangeText={setUnit} autoCapitalize="none" />
            </FormField>
          </View>
        </View>
        <FormField label="Location" error={errors.locationId}>
          <LocationSelector locations={locations} value={locationId} onChange={setLocationId} />
          {locations.length === 0 ? (
            <AppText variant="caption" color="muted">
              No saved locations yet. You can keep this item unassigned.
            </AppText>
          ) : null}
        </FormField>
        {formError ? (
          <AppText accessibilityRole="alert" color="danger" variant="body">
            {formError}
          </AppText>
        ) : null}
      </ScrollView>
      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <AppButton disabled={saving} label={saving ? 'Saving...' : submitLabel} onPress={submit} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  form: {
    gap: spacing.lg,
    paddingBottom: spacing.lg,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  split: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  half: {
    flex: 1,
  },
});
