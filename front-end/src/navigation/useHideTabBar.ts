import { useLayoutEffect } from 'react';
import { useNavigation } from 'expo-router';

type ParentNavigation = {
  getParent: () => ParentNavigation | undefined;
  getState: () => { type?: string };
  setOptions: (options: { tabBarStyle?: { display: 'none' } | undefined }) => void;
};

export function useHideTabBar() {
  const navigation = useNavigation() as unknown as ParentNavigation;

  useLayoutEffect(() => {
    let parent = navigation.getParent();
    let tabs: ParentNavigation | undefined;
    while (parent) {
      if (parent.getState().type === 'tab') {
        tabs = parent;
        break;
      }
      parent = parent.getParent();
    }
    tabs?.setOptions({ tabBarStyle: { display: 'none' } });
    return () => {
      tabs?.setOptions({ tabBarStyle: undefined });
    };
  }, [navigation]);
}
