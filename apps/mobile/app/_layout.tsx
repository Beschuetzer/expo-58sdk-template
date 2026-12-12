import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import {
  GluestackUIProvider,
  ThemeAwareAppUiProvider,
} from 'theme-aware-expo-58';
import { OAuth2AuthProvider } from 'oauth2-mobile';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useCallback, useEffect, type ReactNode } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { setupOAuth2Mobile } from '@/features/auth/setup';
import {
  getThemeAwareMessage,
  I18nProvider,
  useI18n,
} from '@/utils/i18n';
import { ThemeModeProvider, useThemeMode } from '@/utils/theme';

import '../global.css';

setupOAuth2Mobile();

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  anchor: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <I18nProvider>
        <ThemeModeProvider>
          <OAuth2AuthProvider>
            <AppUiProviders>
              <RootLayoutNav />
            </AppUiProviders>
          </OAuth2AuthProvider>
        </ThemeModeProvider>
      </I18nProvider>
    </GestureHandlerRootView>
  );
}

function AppUiProviders({ children }: { children: ReactNode }) {
  const { colorScheme, mode, screenBackground } = useThemeMode();
  const { locale } = useI18n();
  const translate = useCallback(
    (key: Parameters<typeof getThemeAwareMessage>[1], defaultValue: string) =>
      getThemeAwareMessage(locale, key, defaultValue),
    [locale],
  );

  return (
    <ThemeAwareAppUiProvider
      colorScheme={colorScheme}
      locale={locale}
      screenBackground={screenBackground}
      translate={translate}
    >
      <GluestackUIProvider mode={mode}>{children}</GluestackUIProvider>
    </ThemeAwareAppUiProvider>
  );
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}
