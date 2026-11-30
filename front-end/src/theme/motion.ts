import { Easing } from 'react-native-reanimated';

export const motion = {
  duration: {
    fast: 140,
    base: 220,
    slow: 420,
  },
  easing: Easing.out(Easing.cubic),
} as const;
