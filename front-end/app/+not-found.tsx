import { Link, Stack } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AppText, ScreenContainer } from '@/src/components';
import { spacing } from '@/src/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']} style={styles.container}>
        <AppText variant="heading">This screen doesn't exist.</AppText>
        <Link href="/" style={styles.link} accessibilityRole="link">
          <AppText variant="label" color="primary">
            Go to home screen
          </AppText>
        </Link>
      </ScreenContainer>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  link: {
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
  },
});
