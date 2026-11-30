import * as Haptics from 'expo-haptics';

async function run(action: () => Promise<void>): Promise<void> {
  try {
    await action();
  } catch {
    // Haptics are unavailable on web and some devices.
  }
}

export function hapticSuccess(): Promise<void> {
  return run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

export function hapticSelection(): Promise<void> {
  return run(() => Haptics.selectionAsync());
}
