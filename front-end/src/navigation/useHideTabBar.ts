import { useCallback } from 'react';
import { useFocusEffect, useNavigation } from 'expo-router';

type ParentNavigation = {
  getParent: () => ParentNavigation | undefined;
  getState: () => { type?: string };
  setOptions: (options: { tabBarStyle?: { display: 'none' } | undefined }) => void;
};

export function useHideTabBar() {
  const navigation = useNavigation() as unknown as ParentNavigation;

  useFocusEffect(
    useCallback(() => {
      let current: ParentNavigation | undefined = navigation.getParent();
      let tabScreen: ParentNavigation | undefined;
      while (current) {
        const parent = current.getParent();
        if (parent?.getState().type === 'tab') {
          tabScreen = current;
          break;
        }
        current = parent;
      }
      tabScreen?.setOptions({ tabBarStyle: { display: 'none' } });
      return () => {
        tabScreen?.setOptions({ tabBarStyle: undefined });
      };
    }, [navigation]),
  );
}
