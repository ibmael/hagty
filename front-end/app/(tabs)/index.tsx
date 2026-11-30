import { StyleSheet, View } from 'react-native';

import { AppCard, AppText, ScreenContainer } from '@/src/components';
import { colors, radius, spacing } from '@/src/theme';

export default function HomeScreen() {
  return (
    <ScreenContainer style={styles.container}>
      <AppCard style={styles.brand}>
        <View style={styles.mark}>
          <AppText variant="title" color="primary">
            H
          </AppText>
        </View>
        <AppText variant="display">Hagty</AppText>
        <AppText variant="body" color="muted" style={styles.subtitle}>
          Personal inventory
        </AppText>
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  mark: {
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    marginBottom: spacing.lg,
  },
  subtitle: {
    marginTop: spacing.sm,
  },
});
