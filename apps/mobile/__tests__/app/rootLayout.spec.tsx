import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, create } from 'react-test-renderer';
import { Component, createElement, type ReactNode } from 'react';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import RootLayout from '../../app/_layout';

import { useColorScheme } from '@/components/useColorScheme';
import { setupOAuth2Mobile } from '@/features/auth/setup';
import { getThemeAwareMessage, useI18n } from '@/utils/i18n';
import { useThemeMode } from '@/utils/theme';

jest.mock('expo-font', () => ({
  useFonts: jest.fn(),
}));

jest.mock('expo-router', () => {
  const React = jest.requireActual('react') as typeof import('react');
  const Stack = Object.assign(
    ({ children }: { children?: ReactNode }) =>
      React.createElement('StackHost', null, children),
    { Screen: 'StackScreenHost' },
  );

  return {
    DarkTheme: { name: 'dark' },
    DefaultTheme: { name: 'default' },
    Stack,
    ThemeProvider: 'ThemeProviderHost',
  };
});

jest.mock('expo-splash-screen', () => ({
  hideAsync: jest.fn(),
  preventAutoHideAsync: jest.fn(),
}));

jest.mock('theme-aware-expo-58', () => ({
  GluestackUIProvider: 'GluestackUIProviderHost',
  ThemeAwareAppUiProvider: 'ThemeAwareAppUiProviderHost',
}));

jest.mock('oauth2-mobile', () => ({
  OAuth2AuthProvider: 'OAuth2AuthProviderHost',
}));

jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: 'GestureHandlerRootViewHost',
}));

jest.mock('react-native-reanimated', () => ({}));
jest.mock('../../global.css', () => ({}));

jest.mock('@/components/useColorScheme', () => ({
  useColorScheme: jest.fn(),
}));

jest.mock('@/features/auth/setup', () => ({
  setupOAuth2Mobile: jest.fn(),
}));

jest.mock('@/utils/i18n', () => ({
  getThemeAwareMessage: jest.fn(
    (locale: string, key: string, defaultValue: string) =>
      `${locale}:${key}:${defaultValue}`,
  ),
  I18nProvider: 'I18nProviderHost',
  useI18n: jest.fn(),
}));

jest.mock('@/utils/theme', () => ({
  ThemeModeProvider: 'ThemeModeProviderHost',
  useThemeMode: jest.fn(),
}));

const mockUseFonts = jest.mocked(useFonts);
const mockUseColorScheme = jest.mocked(useColorScheme);
const mockUseI18n = jest.mocked(useI18n);
const mockUseThemeMode = jest.mocked(useThemeMode);
const mockGetThemeAwareMessage = jest.mocked(getThemeAwareMessage);
const mockSetupOAuth2Mobile = jest.mocked(setupOAuth2Mobile);
const mockHideSplash = jest.mocked(SplashScreen.hideAsync);
const mockPreventAutoHide = jest.mocked(SplashScreen.preventAutoHideAsync);

class CaptureErrorBoundary extends Component<
  { children: ReactNode },
  { message: string | null }
> {
  state = { message: null };

  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }

  render() {
    return this.state.message
      ? createElement('FontErrorHost', null, this.state.message)
      : this.props.children;
  }
}

beforeEach(() => {
  mockUseFonts.mockClear();
  mockUseColorScheme.mockClear();
  mockUseI18n.mockClear();
  mockUseThemeMode.mockClear();
  mockGetThemeAwareMessage.mockClear();
  mockHideSplash.mockClear();
  mockUseFonts.mockReturnValue([false, null]);
  mockUseColorScheme.mockReturnValue('light');
  mockUseI18n.mockReturnValue({
    locale: 'es',
    locales: { en: 'English', es: 'Español', de: 'Deutsch' },
    setLocale: jest.fn(),
    t: (key) => key,
  });
  mockUseThemeMode.mockReturnValue({
    colorScheme: 'dark',
    mode: 'dark',
    modes: { system: 'System', light: 'Light', dark: 'Dark' },
    setMode: jest.fn(),
    screenBackground: 'none',
    setScreenBackground: jest.fn(),
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('waits for fonts before rendering the application providers', () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(createElement(RootLayout));
  });

  expect(tree!.toJSON()).toBeNull();
  expect(mockUseFonts).toHaveBeenCalledTimes(1);
  expect(mockHideSplash).not.toHaveBeenCalled();
  act(() => tree!.unmount());
});

test('surfaces font loading errors through the application error boundary', () => {
  mockUseFonts.mockReturnValue([false, new Error('font loading failed')]);
  const consoleError = jest
    .spyOn(console, 'error')
    .mockImplementation(() => undefined);

  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(
      createElement(
        CaptureErrorBoundary,
        null,
        createElement(RootLayout),
      ),
    );
  });

  expect(JSON.stringify(tree!.toJSON())).toContain('font loading failed');
  act(() => tree!.unmount());
  consoleError.mockRestore();
});

test('wires localization, theme providers, navigation and splash behavior', () => {
  mockUseFonts.mockReturnValue([true, null]);
  mockUseColorScheme.mockReturnValue('dark');

  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(createElement(RootLayout));
  });

  expect(mockSetupOAuth2Mobile).toHaveBeenCalledTimes(1);
  expect(mockPreventAutoHide).toHaveBeenCalledTimes(1);
  expect(mockHideSplash).toHaveBeenCalledTimes(1);
  expect(tree!.root.findByProps({ mode: 'dark' }).props.mode).toBe('dark');
  expect(tree!.root.findByProps({ value: DarkTheme }).props.value).toBe(
    DarkTheme,
  );

  const appUiProvider = tree!.root.findByProps({
    colorScheme: 'dark',
    locale: 'es',
    screenBackground: 'none',
  });
  expect(appUiProvider.props).toMatchObject({
    colorScheme: 'dark',
    locale: 'es',
    screenBackground: 'none',
  });
  expect(appUiProvider.props.translate('common.backToTop', 'Default')).toBe(
    'es:common.backToTop:Default',
  );
  expect(mockGetThemeAwareMessage).toHaveBeenCalledWith(
    'es',
    'common.backToTop',
    'Default',
  );

  const tabsScreen = tree!.root.findByProps({ name: '(tabs)' });
  const modalScreen = tree!.root.findByProps({ name: 'modal' });
  expect(tabsScreen.props.options.headerShown).toBe(false);
  expect(modalScreen.props.options.presentation).toBe('modal');
  act(() => tree!.unmount());

  mockUseColorScheme.mockReturnValue('light');
  act(() => {
    tree = create(createElement(RootLayout));
  });
  expect(tree!.root.findByProps({ value: DefaultTheme }).props.value).toBe(
    DefaultTheme,
  );
  act(() => tree!.unmount());
});
