# Visual identity

Phase 3.2.1 applies a light and dark Hagty interface to the existing inventory screens. The home dashboard, location management, and later product features are unchanged.

The brand mark is provisional: a rounded square with two horizontal shelves. `BrandMark` draws it in the app. `assets/images/splash-mark-light.png` and `splash-mark-dark.png` are the native splash images. The launcher icon is still the Expo template asset until a final mark is approved.

## Theme

`HagtyThemeProvider` resolves `system`, `light`, or `dark`. The first launch uses the system scheme. The choice is stored in AsyncStorage under `hagty.theme`, outside SQLite, so schema version 1 stays unchanged.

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

Screens use `useTheme()`. Status bar style follows the resolved mode. On Android, `expo-navigation-bar` sets the button style. Android 15 edge-to-edge does not provide a reliable navigation-bar background color. Theme color changes swap immediately. There is no cross-fade of every surface.

Appearance is a stack screen at `/settings`, opened from Home. It is not a tab.

## Typography

Manrope is used for Latin text and Cairo for any string that contains Arabic (`U+0600`–`U+06FF`). Weights are 400, 500, 600, and 700, loaded with `expo-font` from `@expo-google-fonts/manrope` and `@expo-google-fonts/cairo`.

The scale is display, title, heading, body, label, caption, and numeric. Numeric text uses tabular figures. `writingDirection` is `auto`. The app layout stays left-to-right while the interface language is English.

## Icons and motion

Phosphor is the only icon family, through `AppIcon`. Regular weight is the default. Selected tabs use fill. `expo-symbols` remains installed from the Expo template and is not used by screens.

Motion tokens live in `src/theme/motion.ts`. Reanimated covers press scale, the tab indicator, skeleton pulse, the startup wordmark, and toast entrance. React Navigation keeps stack transitions. Dialogs use the native fade, or no animation when reduced motion is on. Haptics fire for a saved item, an updated item, a confirmed delete, and a tab change. Unsupported platforms ignore haptic errors.

## Splash

`app.json` uses `userInterfaceStyle: automatic` and a light/dark `expo-splash-screen` image. The app calls `preventAutoHideAsync` and hides the native splash after fonts, the stored theme, and native database initialization settle. A failure still hides the splash. An eight-second timer also hides it so a hung startup cannot leave the splash up forever. A short in-app reveal then fades out, and is skipped when reduced motion is enabled.

Native splash images and the automatic appearance are compiled into the native project. They are not fully visible in Expo Go until a new development or production build. The in-app reveal can be seen without that rebuild.

## Components

`ThemeProvider`, `AppText`, `AppButton`, `AppInput`, `AppCard`, `AppIcon`, `ScreenContainer`, `ScreenHeader`, `AnimatedPressable`, `CustomTabBar`, `FilterChip`, `Skeleton`, `Toast`, `ConfirmDialog`, and `BrandMark`.

Inventory totals come from the unfiltered item list. Search results do not change that count.

## Dependencies added for this pass

`expo-haptics`, `expo-navigation-bar`, `@react-native-async-storage/async-storage`, `react-native-svg`, `phosphor-react-native`, `@expo-google-fonts/manrope`, `@expo-google-fonts/cairo`. The Expo SDK was not changed.

## Layout correction

Shrink-wrapped text was measured before Manrope and Cairo finished loading, then not measured again. The last glyph was clipped, so Hagty, Home, and Inventory lost their final letter. The interface now mounts again after the fonts are ready, Android text uses `includeFontPadding: false`, and titles stretch to the row width instead of a tight text box.

Tab screens had dropped the top safe-area edge, so headers drew under the status bar. Nested screens do the same and always show a back button. Add, edit, and details hide the tab bar by finding the tab navigator, not the nearest stack. The gear button in the screenshots is not drawn by Hagty.

## Manual checks

These were not run on a device in this pass:

- Light, dark, and system theme, including a relaunch after changing Appearance.
- Status bar and Android navigation buttons in both themes.
- Arabic and mixed item names in the list, form, and details.
- Font scaling and reduced motion.
- Create, edit, and delete haptics on a phone.
- Tab indicator, press feedback, skeleton, toast, and delete dialog.
- Keyboard over the inventory search field and the item form.
- Native splash on a development build, including no white or black flash.
- Small and large inventories, empty inventory, and empty search.
