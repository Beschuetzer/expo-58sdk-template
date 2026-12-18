# theme-aware-expo-58

Reusable, theme-aware React Native components for Expo applications. The package includes its own component implementations, Gluestack primitives, theme defaults, screen artwork, and English fallback text.

## Install

Add `theme-aware-expo-58` as a workspace dependency to the consuming app:

```json
{
  "dependencies": {
    "theme-aware-expo-58": "*"
  }
}
```

The package uses the Expo SDK 58 / React Native 0.88 UI stack. Install compatible peer dependencies in the consuming app with `npx expo install` where applicable:

- `@expo/html-elements`, `@expo/vector-icons`
- `@gluestack-ui/core`, `@gluestack-ui/utils`, `@legendapp/motion`
- `@marceloterreiro/flash-calendar`, `@react-native-community/datetimepicker`
- `@react-navigation/elements`, `@shopify/flash-list`
- `expo-checkbox`, `expo-image`, `expo-image-picker`, `expo-linear-gradient`, `expo-router`
- `nativewind`, `react`, `react-native`
- `react-native-collapsible`, `react-native-gesture-handler`, `react-native-reanimated`
- `react-native-safe-area-context`, `react-native-svg`, `react-native-worklets`
- `reanimated-color-picker`

## Configure NativeWind

Include the package source in Tailwind's content scan and add the package preset so its Gluestack color tokens are generated:

```js
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './node_modules/theme-aware-expo-58/src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [
    require('nativewind/preset'),
    require('theme-aware-expo-58/tailwind-preset'),
  ],
};
```

Configure NativeWind and Reanimated in Babel using the setup required by the consuming Expo SDK. Reanimated's Babel plugin must remain the final plugin.

## Use components

Wrap the app in `GluestackUIProvider` to provide the NativeWind color tokens. `ThemeAwareAppUiProvider` is optional; without it, components use system colors, system fonts, default screen settings, and English text.

```tsx
import {
  GluestackUIProvider,
  ThemeAwareAppUiProvider,
  ThemeAwareButton,
  ThemeAwareScreen,
  ThemeAwareText,
} from 'theme-aware-expo-58';

export function App() {
  return (
    <ThemeAwareAppUiProvider>
      <GluestackUIProvider mode="system">
        <ThemeAwareScreen>
          <ThemeAwareText>Welcome</ThemeAwareText>
          <ThemeAwareButton onPress={() => undefined}>Continue</ThemeAwareButton>
        </ThemeAwareScreen>
      </GluestackUIProvider>
    </ThemeAwareAppUiProvider>
  );
}
```

`ThemeAwareAppUiProvider` can also receive `colorScheme`, `fontFamily`, `locale`, `screenBackground`, `screenBackgroundColor`, `customScreenBackgroundColor`, `tileSet`, `tileGradientsEnabled`, and `tileGradientSettings` to connect the components to an application's existing theme and settings.

## Optional internationalization

User-facing labels use English defaults when no translator is supplied. To use an existing i18n setup, pass its translation function and active locale to `ThemeAwareAppUiProvider`:

```tsx
const { t, locale } = useI18n();

<ThemeAwareAppUiProvider
  locale={locale}
  translate={(key) => t(key)}
>
  {children}
</ThemeAwareAppUiProvider>
```

The translator receives a `ThemeAwareTranslationKey` and an English `defaultValue`. With i18next, forward both arguments:

```tsx
<ThemeAwareAppUiProvider
  locale={i18n.language}
  translate={(key, defaultValue) => i18n.t(key, { defaultValue })}
>
  {children}
</ThemeAwareAppUiProvider>
```

If a translation is missing or returns the key unchanged, the component uses its English default. Exported `ThemeAwareTranslationKey` lists the keys used by the package.
