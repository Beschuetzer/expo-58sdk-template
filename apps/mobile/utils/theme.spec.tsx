import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, create } from 'react-test-renderer';

import {
  getNavigationHeaderOptions,
  getNavigationTabBarOptions,
  resolveColorScheme,
  ThemeModeProvider,
  themeModes,
  useThemeMode,
} from './theme';

import Colors from '@/constants/Colors';

const mockStorage = new Map<string, string>();
const mockLoadErrors = new Map<string, Error>();
const mockSaveErrors = new Map<string, Error>();
const mockSetItemCalls: [string, string][] = [];
const mockGetItem = jest.fn(async (key: string) => {
  const error = mockLoadErrors.get(key);
  if (error) throw error;
  return mockStorage.get(key) ?? null;
});
const mockSetItem = jest.fn(async (key: string, value: string) => {
  const error = mockSaveErrors.get(key);
  if (error) throw error;
  mockStorage.set(key, value);
  mockSetItemCalls.push([key, value]);
});
let mockSystemColorScheme: 'light' | 'dark' | null = 'light';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: (key: string) => mockGetItem(key),
    setItem: (key: string, value: string) => mockSetItem(key, value),
  },
}));
jest.mock('react-native', () => ({
  useColorScheme: () => mockSystemColorScheme,
}));
jest.mock('theme-aware-expo-58', () => ({
  SCREEN_BACKGROUND_OPTIONS: [
    'none',
    'color',
    'default',
    'futuristic',
    'classic',
  ],
}));

const THEME_STORAGE_KEY = '@expo-58sdk-template/theme-mode';
const SCREEN_BACKGROUND_STORAGE_KEY = '@expo-58sdk-template/screen-background';

type ThemeValue = ReturnType<typeof useThemeMode>;

function ThemeModeProbe({
  onChange,
}: {
  onChange: (value: ThemeValue) => void;
}) {
  onChange(useThemeMode());
  return null;
}

function renderThemeProvider(onChange: (value: ThemeValue) => void) {
  return create(
    <ThemeModeProvider>
      <ThemeModeProbe onChange={onChange} />
    </ThemeModeProvider>,
  );
}

async function flushPromises() {
  await Promise.resolve();
  await Promise.resolve();
}

beforeEach(() => {
  mockStorage.clear();
  mockLoadErrors.clear();
  mockSaveErrors.clear();
  mockSetItemCalls.length = 0;
  mockGetItem.mockReset();
  mockGetItem.mockImplementation(async (key: string) => {
    const error = mockLoadErrors.get(key);
    if (error) throw error;
    return mockStorage.get(key) ?? null;
  });
  mockSetItem.mockReset();
  mockSetItem.mockImplementation(async (key: string, value: string) => {
    const error = mockSaveErrors.get(key);
    if (error) throw error;
    mockStorage.set(key, value);
    mockSetItemCalls.push([key, value]);
  });
  mockSystemColorScheme = 'light';
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('resolves system and explicit color schemes', () => {
  expect(resolveColorScheme('system', 'light')).toBe('light');
  expect(resolveColorScheme('system', 'dark')).toBe('dark');
  expect(resolveColorScheme('light', 'dark')).toBe('light');
  expect(resolveColorScheme('dark', 'light')).toBe('dark');
});

test('builds theme-aware navigation options for both color schemes', () => {
  const bottomInset = 24;
  for (const colorScheme of ['light', 'dark'] as const) {
    expect(getNavigationHeaderOptions(colorScheme)).toEqual({
      headerStyle: { backgroundColor: Colors[colorScheme].background },
      headerTintColor: Colors[colorScheme].tint,
    });
    expect(getNavigationTabBarOptions(colorScheme, bottomInset)).toEqual({
      tabBarStyle: {
        backgroundColor: Colors[colorScheme].background,
        borderTopColor: Colors[colorScheme].border,
        height: 56 + bottomInset,
        paddingBottom: bottomInset,
      },
      tabBarActiveTintColor: Colors[colorScheme].tint,
      tabBarInactiveTintColor: Colors[colorScheme].tabIconDefault,
    });
  }
});

test('restores and persists the selected screen background', async () => {
  mockStorage.set(THEME_STORAGE_KEY, 'dark');
  mockStorage.set(SCREEN_BACKGROUND_STORAGE_KEY, 'classic');

  let currentValue: ThemeValue | undefined;
  let tree: ReturnType<typeof create> | undefined;

  await act(async () => {
    tree = renderThemeProvider((value) => (currentValue = value));
    await flushPromises();
  });

  expect(currentValue?.mode).toBe('dark');
  expect(currentValue?.colorScheme).toBe('dark');
  expect(currentValue?.screenBackground).toBe('classic');
  expect(currentValue?.modes).toEqual(themeModes);

  await act(async () => {
    currentValue?.setMode('light');
    currentValue?.setScreenBackground('futuristic');
    await flushPromises();
  });

  expect(currentValue?.mode).toBe('light');
  expect(currentValue?.screenBackground).toBe('futuristic');
  expect(mockSetItemCalls).toContainEqual([
    SCREEN_BACKGROUND_STORAGE_KEY,
    'futuristic',
  ]);
  expect(mockSetItemCalls).toContainEqual([THEME_STORAGE_KEY, 'light']);
  await act(async () => tree?.unmount());
});

test('restores all valid theme modes', async () => {
  mockSystemColorScheme = 'dark';

  for (const mode of ['system', 'light', 'dark'] as const) {
    mockStorage.set(THEME_STORAGE_KEY, mode);
    let currentValue: ThemeValue | undefined;
    let tree: ReturnType<typeof create> | undefined;

    await act(async () => {
      tree = renderThemeProvider((value) => (currentValue = value));
      await flushPromises();
    });

    expect(currentValue?.mode).toBe(mode);
    expect(currentValue?.colorScheme).toBe(mode === 'system' ? 'dark' : mode);
    await act(async () => tree?.unmount());
  }
});

test('ignores invalid stored preferences and defaults to light without a system scheme', async () => {
  mockStorage.set(THEME_STORAGE_KEY, 'auto');
  mockStorage.set(SCREEN_BACKGROUND_STORAGE_KEY, 'stripes');
  mockSystemColorScheme = null;

  let currentValue: ThemeValue | undefined;
  let tree: ReturnType<typeof create> | undefined;
  await act(async () => {
    tree = renderThemeProvider((value) => (currentValue = value));
    await flushPromises();
  });

  expect(currentValue?.mode).toBe('system');
  expect(currentValue?.screenBackground).toBe('none');
  expect(currentValue?.colorScheme).toBe('light');
  await act(async () => tree?.unmount());
});

test('logs preference storage failures without losing in-memory updates', async () => {
  const storageError = new Error('storage unavailable');
  mockLoadErrors.set(THEME_STORAGE_KEY, storageError);
  mockLoadErrors.set(SCREEN_BACKGROUND_STORAGE_KEY, storageError);
  mockSaveErrors.set(THEME_STORAGE_KEY, storageError);
  mockSaveErrors.set(SCREEN_BACKGROUND_STORAGE_KEY, storageError);
  const consoleError = jest
    .spyOn(console, 'error')
    .mockImplementation(() => {});

  let currentValue: ThemeValue | undefined;
  let tree: ReturnType<typeof create> | undefined;
  await act(async () => {
    tree = renderThemeProvider((value) => (currentValue = value));
    await flushPromises();
  });

  expect(consoleError).toHaveBeenCalledWith(
    'Unable to load the saved theme preference.',
    storageError,
  );
  expect(consoleError).toHaveBeenCalledWith(
    'Unable to load the saved screen background.',
    storageError,
  );

  await act(async () => {
    currentValue?.setMode('dark');
    currentValue?.setScreenBackground('classic');
    await flushPromises();
  });

  expect(currentValue?.mode).toBe('dark');
  expect(currentValue?.screenBackground).toBe('classic');
  expect(consoleError).toHaveBeenCalledWith(
    'Unable to save the theme preference.',
    storageError,
  );
  expect(consoleError).toHaveBeenCalledWith(
    'Unable to save the screen background.',
    storageError,
  );
  await act(async () => tree?.unmount());
});

test('does not apply saved preferences after the provider unmounts', async () => {
  const pendingLoads: ((value: string | null) => void)[] = [];
  mockGetItem.mockImplementation(
    () =>
      new Promise<string | null>((resolve) => {
        pendingLoads.push(resolve);
      }),
  );

  let currentValue: ThemeValue | undefined;
  let tree: ReturnType<typeof create> | undefined;
  await act(async () => {
    tree = renderThemeProvider((value) => (currentValue = value));
  });

  await act(async () => {
    tree?.unmount();
    pendingLoads.forEach((resolve) => resolve('classic'));
    await flushPromises();
  });

  expect(currentValue?.mode).toBe('system');
  expect(currentValue?.screenBackground).toBe('none');
});

test('uses the system fallback outside a provider and logs setter calls', async () => {
  mockSystemColorScheme = 'dark';
  const consoleError = jest
    .spyOn(console, 'error')
    .mockImplementation(() => {});
  let currentValue: ThemeValue | undefined;
  let tree: ReturnType<typeof create> | undefined;

  await act(async () => {
    tree = create(
      <ThemeModeProbe onChange={(value) => (currentValue = value)} />,
    );
  });

  expect(currentValue?.colorScheme).toBe('dark');
  expect(currentValue?.mode).toBe('system');
  expect(currentValue?.screenBackground).toBe('none');

  await act(async () => {
    currentValue?.setMode('light');
    currentValue?.setScreenBackground('classic');
  });

  expect(consoleError).toHaveBeenCalledWith(
    'ThemeModeProvider is required to change the theme.',
  );
  expect(consoleError).toHaveBeenCalledWith(
    'ThemeModeProvider is required to change the screen background.',
  );
  await act(async () => tree?.unmount());
});
