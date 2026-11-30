import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { addQuantity } from '@/src/data/repositories/transaction-repository';
import type { Item } from '@/src/domain/item';
import { restockItemInputSchema, type RestockItemInput } from '@/src/domain/schemas';
import { parseQuantityInput } from '@/src/inventory/quantity';
import { inputIssueMessage } from '@/src/services/input';
import { spacing, useTheme } from '@/src/theme';

import { AppButton } from './AppButton';
import { AppCard } from './AppCard';
import { AppInput } from './AppInput';
import { AppText } from './AppText';
import { FormField } from './FormField';

type RestockDialogProps = {
  visible: boolean;
  item: Item | null;
  busy?: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: (input: RestockItemInput) => void;
};

export function RestockDialog({
  visible,
  item,
  busy = false,
  error,
  onCancel,
  onConfirm,
}: RestockDialogProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setQuantity('');
      setNote('');
      setLocalError(null);
    }
  }, [visible, item?.id]);

  if (!item) {
    return null;
  }

  const parsedNumber = parseQuantityInput(quantity);
  const validPositive = Number.isFinite(parsedNumber) && parsedNumber > 0;
  const resulting = validPositive ? addQuantity(item.quantity, parsedNumber) : null;
  const displayError = localError ?? error ?? null;

  function submit() {
    if (busy || !item) {
      return;
    }
    const parsed = restockItemInputSchema.safeParse({
      quantity: parseQuantityInput(quantity),
      note,
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setLocalError(inputIssueMessage(issue?.path[0], issue?.message));
      return;
    }
    setLocalError(null);
    onConfirm(parsed.data);
  }

  return (
    <Modal
      animationType={reducedMotion ? 'none' : 'fade'}
      transparent
      visible={visible}
      onRequestClose={busy ? undefined : onCancel}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.backdrop, { backgroundColor: colors.scrim }]}>
        <AppCard style={styles.card}>
          <AppText numberOfLines={2} variant="heading">
            Restock {item.name}
          </AppText>
          <AppText color="muted" variant="body">
            Current stock: {item.quantity} {item.unit}
          </AppText>
          <FormField error={displayError ?? undefined} label={`Quantity to add (${item.unit})`}>
            <AppInput
              accessibilityLabel="Quantity to restock"
              editable={!busy}
              inputMode="decimal"
              keyboardType="decimal-pad"
              onChangeText={(value) => {
                setQuantity(value);
                if (localError) {
                  setLocalError(null);
                }
              }}
              placeholder="0"
              value={quantity}
            />
          </FormField>
          {resulting !== null ? (
            <AppText color="primary" variant="caption">
              Stock after restock: {resulting} {item.unit}
            </AppText>
          ) : null}
          <FormField label="Note (optional)">
            <AppInput
              accessibilityLabel="Restock note"
              editable={!busy}
              onChangeText={setNote}
              placeholder="Optional note"
              value={note}
            />
          </FormField>
          <View style={styles.actions}>
            <AppButton label="Cancel" variant="secondary" disabled={busy} onPress={onCancel} style={styles.action} />
            <AppButton
              label={busy ? 'Restocking...' : 'Restock'}
              disabled={busy}
              onPress={submit}
              style={styles.action}
            />
          </View>
        </AppCard>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    gap: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
  },
});
