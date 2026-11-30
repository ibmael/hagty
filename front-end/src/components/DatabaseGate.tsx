import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { initializeDatabase, isDatabaseSupported } from '@/src/data/database';
import { colors, spacing } from '@/src/theme';

import { AppButton } from './AppButton';
import { AppText } from './AppText';
import { ScreenContainer } from './ScreenContainer';

const webMessage =
  'The on-device database is unavailable in the browser. Inventory data is not loaded.';

type GateStatus = 'loading' | 'ready' | 'error';

type DatabaseGateProps = {
  children: ReactNode;
};

export function DatabaseGate({ children }: DatabaseGateProps) {
  const supported = isDatabaseSupported();
  const request = useRef(0);
  const [status, setStatus] = useState<GateStatus>(supported ? 'loading' : 'ready');
  const [message, setMessage] = useState<string | null>(null);

  const start = useCallback(() => {
    if (!supported) {
      return;
    }

    const current = request.current + 1;
    request.current = current;
    setStatus('loading');
    setMessage(null);

    initializeDatabase()
      .then(() => {
        if (request.current === current) {
          setStatus('ready');
        }
      })
      .catch((error: unknown) => {
        if (request.current !== current) {
          return;
        }
        setStatus('error');
        setMessage(error instanceof Error ? error.message : 'Database initialization failed.');
      });
  }, [supported]);

  useEffect(() => {
    start();
  }, [start]);

  if (!supported) {
    return (
      <View style={styles.host}>
        <View accessibilityRole="alert" style={styles.notice}>
          <AppText variant="caption" color="warning">
            {webMessage}
          </AppText>
        </View>
        <View style={styles.content}>{children}</View>
      </View>
    );
  }

  if (status === 'loading') {
    return (
      <ScreenContainer edges={['top', 'right', 'bottom', 'left']} style={styles.center}>
        <AppText variant="title">Hagty</AppText>
        <AppText variant="body" color="muted">
          Preparing the on-device database.
        </AppText>
      </ScreenContainer>
    );
  }

  if (status === 'error') {
    return (
      <ScreenContainer edges={['top', 'right', 'bottom', 'left']} style={styles.center}>
        <AppText variant="heading">Database unavailable</AppText>
        <AppText accessibilityRole="alert" variant="body" color="muted" style={styles.errorMessage}>
          {message}
        </AppText>
        <AppButton label="Retry" onPress={() => start()} />
      </ScreenContainer>
    );
  }

  return children;
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
    backgroundColor: colors.background,
  },
  notice: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
  },
  content: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  errorMessage: {
    textAlign: 'center',
  },
});
