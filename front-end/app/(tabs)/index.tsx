import { StyleSheet } from 'react-native';

import { Text, View } from '@/components/Themed';
import { colors } from '@/src/theme/colors';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.mark}>
        <Text style={styles.markText}>H</Text>
      </View>
      <Text style={styles.title}>Hagty</Text>
      <Text style={styles.subtitle}>Personal inventory</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: 24,
  },
  mark: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    marginBottom: 20,
  },
  markText: {
    color: colors.primary,
    fontSize: 32,
    fontWeight: '700',
  },
  title: {
    color: colors.text,
    fontSize: 36,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 8,
    color: colors.secondary,
    fontSize: 16,
  },
});
