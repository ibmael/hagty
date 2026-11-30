import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { subtractQuantity } from '@/src/data/repositories/transaction-repository';
import type { Item } from '@/src/domain/item';
import { consumeItemInputSchema, type ConsumeItemInput } from '@/src/domain/schemas';
import { parseQuantityInput } from '@/src/inventory/quantity';
import { inputIssueMessage } from '@/src/services/input';
import { spacing, useTheme } from '@/src/theme';

import { AppButton } from './AppButton';
import { AppCard } from './AppCard';
import { AppInput } from './AppInput';
import { AppText } from './AppText';
import { FormField } from './FormField';

type ConsumeDialogProps = {
  visible: boolean;
  item: Item | null;
  busy?: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: (input: ConsumeItemInput) => void;
};

export function ConsumeDialog({
  visible,
  item,
  busy = false,
  error,
  onCancel,
  onConfirm,
}: ConsumeDialogProps) {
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
  const exceedsStock = validPositive && parsedNumber > item.quantity;
  const remaining = validPositive && !exceedsStock ? subtractQuantity(item.quantity, parsedNumber) : null;
  const displayError = exceedsStock
    ? `Not enough stock. Available: ${item.quantity} ${item.unit}.`
    : localError ?? error ?? null;

  function submit() {
    if (busy || !item) {
      return;
    }
    const parsed = consumeItemInputSchema.safeParse({
      quantity: parseQuantityInput(quantity),
      note,
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setLocalError(inputIssueMessage(issue?.path[0], issue?.message));
      return;
    }
    if (parsed.data.quantity > item.quantity) {
      setLocalError(`Not enough stock. Available: ${item.quantity} ${item.unit}.`);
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
            Consume {item.name}
          </AppText>
          <AppText color="muted" variant="body">
            Current stock: {item.quantity} {item.unit}
          </AppText>
          <FormField error={displayError ?? undefined} label={`Quantity (${item.unit})`}>
            <AppInput
              accessibilityLabel="Quantity to consume"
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
          {remaining !== null ? (
            <AppText color="primary" variant="caption">
              Remaining after consume: {remaining} {item.unit}
            </AppText>
          ) : null}
          <FormField label="Note (optional)">
            <AppInput
              accessibilityLabel="Consumption note"
              editable={!busy}
              onChangeText={setNote}
              placeholder="Optional note"
              value={note}
            />
          </FormField>
          <View style={styles.actions}>
            <AppButton label="Cancel" variant="secondary" disabled={busy} onPress={onCancel} style={styles.action} />
            <AppButton
              label={busy ? 'Consuming...' : 'Consume'}
              disabled={busy || exceedsStock}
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
