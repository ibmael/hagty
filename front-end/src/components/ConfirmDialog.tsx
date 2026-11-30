import { Modal, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { spacing, useTheme } from '@/src/theme';

import { AppButton } from './AppButton';
import { AppCard } from './AppCard';
import { AppText } from './AppText';

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();

  return (
    <Modal
      animationType={reducedMotion ? 'none' : 'fade'}
      transparent
      visible={visible}
      onRequestClose={busy ? undefined : onCancel}>
      <View style={[styles.backdrop, { backgroundColor: colors.scrim }]}>
        <AppCard style={styles.card}>
          <AppText variant="heading">{title}</AppText>
          <AppText variant="body" color="muted">
            {message}
          </AppText>
          <View style={styles.actions}>
            <AppButton label="Cancel" variant="secondary" disabled={busy} onPress={onCancel} style={styles.action} />
            <AppButton
              label={busy ? 'Deleting...' : confirmLabel}
              variant="danger"
              disabled={busy}
              onPress={onConfirm}
              style={styles.action}
            />
          </View>
        </AppCard>
      </View>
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
