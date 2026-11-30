# Visual identity

The interface below is the current baseline. It is not a mandatory final design. Phase 15 is the complete UI/UX redesign and branding. That work, or an earlier redesign that is explicitly approved, may replace the colors, typography, icons, branding, layouts, components, navigation, and animations.

These stay in place through a visual change:

- System, light, and dark themes. The first launch follows the system scheme. The choice is stored in AsyncStorage under `hagty.theme`, outside SQLite.
- Arabic and English text, including mixed item names.
- Accessible contrast, labels, font scaling, and reduced motion.
- Responsive layouts and safe areas.
- Inventory behavior. Totals come from the unfiltered item list. Search results do not change that count.

## Current baseline

`HagtyThemeProvider` resolves `system`, `light`, or `dark`. Screens read colors from `useTheme()`.

| Token | Light | Dark |
| --- | --- | --- |
| Background | `#F7F8F6` | `#101412` |
| Surface | `#FFFFFF` | `#191F1C` |
| Card | `#FFFFFF` | `#222B26` |
| Primary | `#168A60` | `#36C98F` |
| On primary | `#FFFFFF` | `#10211A` |
| Accent surface | `#E4F3EB` | `#203B30` |
| Text | `#171C19` | `#F4F7F5` |
| Muted | `#737D76` | `#929D96` |
| Border | `#E5E9E6` | `#303A34` |
| Danger | `#C94040` | `#F07171` |
| Warning | `#8A5A12` | `#F3B95F` |

Latin text uses Manrope. Text that contains Arabic (`U+0600`–`U+06FF`) uses Cairo. Weights in use are 400, 500, 600, and 700. The current scale is display, title, heading, body, label, caption, and numeric. Numeric text uses tabular figures. `writingDirection` follows the string: Arabic, Latin, or mixed.

Icons go through `AppIcon` and currently use Phosphor. `expo-symbols` is still installed from the Expo template and is not used by screens.

`BrandMark` draws a provisional rounded square. `assets/images/splash-mark-light.png` and `splash-mark-dark.png` are the native splash images. The launcher icon is still the Expo template asset.

Motion tokens live in `src/theme/motion.ts`. The current app uses Reanimated for press scale, the tab indicator, skeleton pulse, the startup wordmark, and toast entrance. Stack transitions come from React Navigation. Dialogs use a fade, or no animation when reduced motion is on. Haptics fire for a saved item, an updated item, a confirmed delete, and a tab change. Unsupported platforms ignore haptic errors.

Shared UI currently includes `ThemeProvider`, `AppText`, `AppButton`, `AppInput`, `AppCard`, `AppIcon`, `ScreenContainer`, `ScreenHeader`, `AnimatedPressable`, `CustomTabBar`, `FilterChip`, `Skeleton`, `Toast`, `ConfirmDialog`, and `BrandMark`.

Appearance is a stack screen at `/settings`, opened from Home. It is not a tab. Status bar style follows the resolved mode. On Android, `expo-navigation-bar` sets the button style. Android 15 edge-to-edge does not provide a reliable navigation-bar background color.

## Splash

`app.json` uses `userInterfaceStyle: automatic` and a light/dark `expo-splash-screen` image. The app calls `preventAutoHideAsync` and hides the native splash after fonts, the stored theme, and native database initialization settle. A failure still hides the splash. An eight-second timer also hides it so a hung startup cannot leave the splash up forever. A short in-app reveal then fades out, and is skipped when reduced motion is enabled.

Native splash images are compiled into the native project. They are not fully visible in Expo Go until a new development or production build.

## Dependencies used by this baseline

`expo-haptics`, `expo-navigation-bar`, `@react-native-async-storage/async-storage`, `react-native-svg`, `phosphor-react-native`, `@expo-google-fonts/manrope`, and `@expo-google-fonts/cairo`. The Expo SDK was not changed for this baseline. A later approved redesign may add or replace a UI dependency.

## Manual checks

These were not run on a device for this baseline:

- Light, dark, and system theme, including a relaunch after changing Appearance.
- Status bar and Android navigation buttons in both themes.
- Arabic and mixed item names.
- Font scaling, reduced motion, and responsive layouts.
- Create, edit, and delete haptics on a phone.
- Keyboard over the inventory search field and the item form.
- Native splash on a development build.
- Empty inventory, empty search, and location filters.
