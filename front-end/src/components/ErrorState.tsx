import { StyleSheet, View } from 'react-native';

import { spacing } from '@/src/theme';

import { AppButton } from './AppButton';
import { AppText } from './AppText';

type ErrorStateProps = {
  title?: string;
  message: string;
  onRetry?: () => void;
};

export function ErrorState({ title = 'Something went wrong', message, onRetry }: ErrorStateProps) {
  return (
    <View style={styles.container}>
      <AppText variant="heading">{title}</AppText>
      <AppText accessibilityRole="alert" variant="body" color="muted" style={styles.message}>
        {message}
      </AppText>
      {onRetry ? <AppButton label="Retry" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  message: {
    textAlign: 'center',
  },
});
