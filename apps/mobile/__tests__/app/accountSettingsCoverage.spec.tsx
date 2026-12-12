import { expect, jest, test } from '@jest/globals';
import { act, create } from 'react-test-renderer';
import { SCREEN_BACKGROUND_OPTIONS } from 'theme-aware-expo-58';

import SettingsScreen from '../../app/(tabs)/(account)/SettingsScreen';

import { useI18n } from '@/utils/i18n';
import { useThemeMode } from '@/utils/theme';

jest.mock('theme-aware-expo-58', () => {
  return {
    SCREEN_BACKGROUND_OPTIONS: ['none', 'stars', 'gradient'],
    ThemeAwareScreen: 'ThemeAwareScreenHost',
    ThemeAwareText: 'ThemeAwareTextHost',
  };
});

jest.mock('@/utils/i18n', () => ({
  useI18n: jest.fn(),
}));

jest.mock('@/utils/theme', () => ({
  useThemeMode: jest.fn(),
}));

const mockUseI18n = jest.mocked(useI18n);
const mockUseThemeMode = jest.mocked(useThemeMode);

test('renders settings choices and saves every theme, background, and locale option', () => {
  const setLocale = jest.fn();
  const setMode = jest.fn();
  const setScreenBackground = jest.fn();
  mockUseI18n.mockReturnValue({
    locale: 'en',
    locales: { en: 'English', es: 'Español', de: 'Deutsch' },
    setLocale,
    t: (key) => key,
  });
  mockUseThemeMode.mockReturnValue({
    colorScheme: 'dark',
    mode: 'system',
    modes: { system: 'System', light: 'Light', dark: 'Dark' },
    setMode,
    screenBackground: SCREEN_BACKGROUND_OPTIONS[0],
    setScreenBackground,
  });

  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<SettingsScreen />);
  });

  expect(
    tree!.root.findByProps({ fillAvailableSpace: true }).props.fillAvailableSpace,
  ).toBe(true);

  const renderedOptions = tree!.root.findAllByProps({
    accessibilityRole: 'button',
  });
  const handlers = new Map<() => void, boolean>();
  for (const option of renderedOptions) {
    const { onPress, accessibilityState } = option.props;
    if (typeof onPress === 'function') {
      handlers.set(onPress, accessibilityState?.selected === true);
    }
  }

  const expectedOptionCount = 3 + SCREEN_BACKGROUND_OPTIONS.length + 3;
  expect(handlers.size).toBe(expectedOptionCount);
  expect([...handlers.values()].filter(Boolean)).toHaveLength(3);

  act(() => {
    for (const onPress of handlers.keys()) {
      onPress();
    }
  });

  expect(setMode.mock.calls.map(([mode]) => mode)).toEqual([
    'system',
    'light',
    'dark',
  ]);
  expect(setScreenBackground.mock.calls.map(([background]) => background)).toEqual(
    [...SCREEN_BACKGROUND_OPTIONS],
  );
  expect(setLocale.mock.calls.map(([locale]) => locale)).toEqual([
    'en',
    'es',
    'de',
  ]);
  expect(JSON.stringify(tree!.toJSON())).toContain('settings.screenBackground');
  act(() => tree!.unmount());
});
