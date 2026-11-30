import { Tabs } from 'expo-router';

import { CustomTabBar } from '@/src/components';
import { useTheme } from '@/src/theme';

export default function TabLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor: colors.background },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="inventory" options={{ title: 'Inventory', headerShown: false }} />
      <Tabs.Screen name="locations" options={{ title: 'Locations', headerShown: false }} />
      <Tabs.Screen name="categories" options={{ title: 'Categories', headerShown: false }} />
    </Tabs>
  );
}
