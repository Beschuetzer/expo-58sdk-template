import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  GluestackUIProvider,
  ThemeAwareAppUiProvider,
} from 'theme-aware-expo-58';
import type { ThemeAwareTranslate } from 'theme-aware-expo-58';

import { AppErrorBoundary } from '../components/AppErrorBoundary';
import { AppSettingsProvider, useAppSettings } from '../utils/appSettings';
import { FONT_FAMILIES } from '../utils/font';
import { getThemeAwareMessage } from '../utils/i18n';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppSettingsProvider>
          <AppErrorBoundary>
            <RootNavigation />
          </AppErrorBoundary>
        </AppSettingsProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigation() {
  const settings = useAppSettings();
  const translate = useCallback<ThemeAwareTranslate>(
    (key, defaultValue) =>
      getThemeAwareMessage(settings.locale, key, defaultValue),
    [settings.locale],
  );

  if (!settings.isReady) {
    return null;
  }

  const colorScheme =
    settings.themeMode === 'system' ? undefined : settings.themeMode;
  const statusBarStyle =
    settings.themeMode === 'dark'
      ? 'light'
      : settings.themeMode === 'light'
        ? 'dark'
        : 'auto';

  return (
    <ThemeAwareAppUiProvider
      colorScheme={colorScheme}
      customScreenBackgroundColor={settings.customScreenBackgroundColor}
      fontFamily={FONT_FAMILIES[settings.fontName]}
      locale={settings.locale}
      screenBackground={settings.screenBackground}
      screenBackgroundColor={settings.screenBackgroundColor}
      translate={translate}
    >
      <GluestackUIProvider mode={settings.themeMode}>
        <StatusBar style={statusBarStyle} />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
        </Stack>
      </GluestackUIProvider>
    </ThemeAwareAppUiProvider>
  );
}
