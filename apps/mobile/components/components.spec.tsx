import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, create } from 'react-test-renderer';
import { Platform } from 'react-native';
import { openBrowserAsync } from 'expo-web-browser';

import EditScreenInfo from './EditScreenInfo';
import { ExternalLink } from './ExternalLink';
import { Text as ThemedText, View as ThemedView, useThemeColor } from './Themed';
import { MonoText } from './StyledText';
import { useColorScheme } from './useColorScheme';
import SettingsScreen from './SettingsScreen';

import Colors from '@/constants/Colors';
import { useI18n } from '@/utils/i18n';
import { useThemeMode } from '@/utils/theme';

jest.mock('expo-router', () => ({
  Link: 'LinkHost',
}));

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(),
}));

jest.mock('./useColorScheme', () => ({
  useColorScheme: jest.fn(() => 'light'),
}));

jest.mock('@/utils/i18n', () => ({
  useI18n: jest.fn(),
}));

jest.mock('@/utils/theme', () => ({
  useThemeMode: jest.fn(),
}));

const mockUseColorScheme = jest.mocked(useColorScheme);
const mockUseI18n = jest.mocked(useI18n);
const mockUseThemeMode = jest.mocked(useThemeMode);
const mockOpenBrowserAsync = jest.mocked(openBrowserAsync);
const platformOSDescriptor = Object.getOwnPropertyDescriptor(Platform, 'OS');

function setPlatformOS(platformOS: string) {
  Object.defineProperty(Platform, 'OS', {
    configurable: true,
    value: platformOS,
  });
}

beforeEach(() => {
  mockUseColorScheme.mockReset();
  mockUseColorScheme.mockReturnValue('light');
  mockOpenBrowserAsync.mockReset();
  setPlatformOS('ios');
});

afterEach(() => {
  if (platformOSDescriptor) {
    Object.defineProperty(Platform, 'OS', platformOSDescriptor);
  }
  jest.restoreAllMocks();
});

test('resolves theme colors and renders themed text and views', () => {
  expect(useThemeColor({ light: 'light-custom' }, 'text')).toBe('light-custom');
  expect(useThemeColor({}, 'text')).toBe(Colors.light.text);

  mockUseColorScheme.mockReturnValue('dark');
  expect(useThemeColor({ dark: 'dark-custom' }, 'background')).toBe(
    'dark-custom',
  );
  expect(useThemeColor({}, 'background')).toBe(Colors.dark.background);

  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(
      <>
        <ThemedText lightColor="light-text" darkColor="dark-text">
          theme text
        </ThemedText>
        <ThemedView lightColor="light-background" darkColor="dark-background">
          <MonoText style={{ fontWeight: '600' }}>monospace</MonoText>
        </ThemedView>
      </>,
    );
  });

  const rendered = JSON.stringify(tree!.toJSON());
  expect(rendered).toContain('dark-text');
  expect(rendered).toContain('dark-background');
  expect(rendered).toContain('SpaceMono');
});

test('opens external links in-app on native and leaves web navigation alone', async () => {
  const href =
    'https://docs.example.test/help';
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<ExternalLink href={href}>Open help</ExternalLink>);
  });

  const link = tree!.root.find(
    (instance) =>
      instance.props.href === href && instance.props.target === '_blank',
  );
  expect(link.props.target).toBe('_blank');
  expect(link.props.href).toBe(href);

  const nativeEvent = { preventDefault: jest.fn() };
  await act(async () => {
    link.props.onPress(nativeEvent);
  });
  expect(nativeEvent.preventDefault).toHaveBeenCalledTimes(1);
  expect(mockOpenBrowserAsync).toHaveBeenCalledWith(href);

  setPlatformOS('web');
  const webEvent = { preventDefault: jest.fn() };
  await act(async () => {
    link.props.onPress(webEvent);
  });
  expect(webEvent.preventDefault).not.toHaveBeenCalled();
  expect(mockOpenBrowserAsync).toHaveBeenCalledTimes(1);
  act(() => tree!.unmount());
});

test('renders starter edit guidance and exercises theme and locale options', () => {
  const setLocale = jest.fn();
  const setMode = jest.fn();
  mockUseI18n.mockReturnValue({
    locale: 'en',
    locales: { en: 'English', es: 'Español', de: 'Deutsch' },
    setLocale,
    t: (key) => key,
  });
  mockUseThemeMode.mockReturnValue({
    colorScheme: 'light',
    mode: 'system',
    modes: { system: 'System', light: 'Light', dark: 'Dark' },
    setMode,
    screenBackground: 'none',
    setScreenBackground: jest.fn(),
  });

  let editInfo: ReturnType<typeof create>;
  act(() => {
    editInfo = create(<EditScreenInfo path="app/(tabs)/index.tsx" />);
  });
  expect(JSON.stringify(editInfo!.toJSON())).toContain(
    'app/(tabs)/index.tsx',
  );
  expect(JSON.stringify(editInfo!.toJSON())).toContain(
    'Open up the code for this screen:',
  );
  act(() => editInfo!.unmount());

  let settings: ReturnType<typeof create>;
  act(() => {
    settings = create(<SettingsScreen />);
  });
  const optionButtons = settings!.root.findAllByProps({
    accessibilityRole: 'button',
  });
  const optionHandlers = [
    ...new Set(
      optionButtons
        .map(({ props }) => props.onPress)
        .filter((handler) => typeof handler === 'function'),
    ),
  ];
  expect(optionHandlers).toHaveLength(6);

  act(() => {
    optionHandlers.forEach((handler) => handler());
  });

  expect(setMode.mock.calls.map(([mode]) => mode)).toEqual([
    'system',
    'light',
    'dark',
  ]);
  expect(setLocale.mock.calls.map(([locale]) => locale)).toEqual([
    'en',
    'es',
    'de',
  ]);
  act(() => settings!.unmount());
});
