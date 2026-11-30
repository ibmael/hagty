import { StyleSheet, View } from 'react-native';

import { spacing } from '@/src/theme';

import { AppText } from './AppText';

type EmptyStateProps = {
  title: string;
  message: string;
};

export function EmptyState({ title, message }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <AppText variant="heading">{title}</AppText>
      <AppText variant="body" color="muted" style={styles.message}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xxl,
  },
  message: {
    textAlign: 'center',
  },
});
