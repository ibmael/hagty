import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { spacing, useTheme } from '@/src/theme';

import { AppText } from './AppText';

type LoadingStateProps = {
  label?: string;
};

export function LoadingState({ label = 'Loading inventory.' }: LoadingStateProps) {
  const { colors } = useTheme();
  return (
    <View accessibilityLabel={label} style={styles.container}>
      <ActivityIndicator color={colors.primary} size="small" />
      <AppText variant="body" color="muted">
        {label}
      </AppText>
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
});
