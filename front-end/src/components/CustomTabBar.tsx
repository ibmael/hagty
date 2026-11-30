import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { hapticSelection } from '@/src/theme/haptics';
import { motion, spacing, useTheme } from '@/src/theme';

import { AppIcon, type AppIconName, iconSize } from './AppIcon';
import { AppText } from './AppText';

type NestedRouteState = {
  index?: number;
  routes?: readonly { name?: string }[];
};

const tabIcons: Record<string, AppIconName> = {
  index: 'home',
  inventory: 'archive',
  locations: 'location',
  categories: 'tag',
};

export function CustomTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const tabWidth = width / Math.max(state.routes.length, 1);
  const indicatorWidth = 28;
  const offset = useSharedValue(0);
  const focusedRoute = state.routes[state.index] as
    | (typeof state.routes[number] & { state?: NestedRouteState })
    | undefined;
  const nestedState = focusedRoute?.state;
  let nestedRouteName: string | undefined;
  if (nestedState && typeof nestedState.index === 'number' && nestedState.routes) {
    nestedRouteName = nestedState.routes[nestedState.index]?.name;
  }
  const onTabRoot = nestedRouteName === undefined || nestedRouteName === 'index';
  const focusedKey = focusedRoute?.key;
  const focusedStyle = StyleSheet.flatten(focusedKey != null ? descriptors[focusedKey]?.options.tabBarStyle : undefined);
  const hidden = (!onTabRoot && focusedStyle?.display === 'none') || keyboardVisible;

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    offset.value = withTiming(state.index * tabWidth + (tabWidth - indicatorWidth) / 2, {
      duration: reducedMotion ? 0 : motion.duration.base,
      easing: motion.easing,
    });
  }, [offset, reducedMotion, state.index, tabWidth]);

  const indicatorStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));

  if (hidden) {
    return null;
  }

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: insets.bottom,
        },
      ]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.indicator,
          { width: indicatorWidth, backgroundColor: colors.primary },
          indicatorStyle,
        ]}
      />
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const options = descriptors[route.key]?.options;
        const color = focused ? colors.primary : colors.muted;
        const label = options?.title ?? route.name;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={typeof label === 'string' ? label : route.name}
            onPress={() => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                void hapticSelection();
                navigateToTab(route.key);
              }
            }}
            style={styles.tab}>
            <AppIcon
              name={tabIcons[route.name] ?? 'archive'}
              color={color}
              size={iconSize.md}
              weight={focused ? 'fill' : 'regular'}
            />
            <AppText numberOfLines={1} variant="caption" style={[styles.label, { color }]}>
              {typeof label === 'string' ? label : route.name}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    minHeight: 56,
  },
  indicator: {
    position: 'absolute',
    top: 6,
    left: 0,
    height: 3,
    borderRadius: 2,
  },
  tab: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  label: {
    alignSelf: 'stretch',
    textAlign: 'center',
  },
});
