import { Stack } from 'expo-router';

import { useTheme } from '@/src/theme';

export const unstable_settings = {
  initialRouteName: 'index',
};

export default function CategoriesLayout() {
  const { colors } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="new" />
      <Stack.Screen name="[id]" />
    </Stack>
  );
}
