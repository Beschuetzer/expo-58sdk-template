import { beforeEach, expect, jest, test } from '@jest/globals';
import { act, create } from 'react-test-renderer';
import { ThemeModeProvider, useThemeMode } from './theme';

const mockStorage = new Map<string, string>();
const mockSetItemCalls: [string, string][] = [];

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (key: string) => mockStorage.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      mockStorage.set(key, value);
      mockSetItemCalls.push([key, value]);
    },
  },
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

const SCREEN_BACKGROUND_STORAGE_KEY =
  '@expo-58sdk-template/screen-background';

function ThemeModeProbe({
  onChange,
}: {
  onChange: (value: ReturnType<typeof useThemeMode>) => void;
}) {
  onChange(useThemeMode());
  return null;
}

beforeEach(() => {
  mockStorage.clear();
  mockSetItemCalls.length = 0;
});

test('restores and persists the selected screen background', async () => {
  mockStorage.set(SCREEN_BACKGROUND_STORAGE_KEY, 'classic');

  let currentValue: ReturnType<typeof useThemeMode> | undefined;
  let unmount: (() => void) | undefined;

  await act(async () => {
    const tree = create(
      <ThemeModeProvider>
        <ThemeModeProbe onChange={(value) => (currentValue = value)} />
      </ThemeModeProvider>,
    );
    unmount = () => tree.unmount();
    await Promise.resolve();
  });

  expect(currentValue?.screenBackground).toBe('classic');

  await act(async () => {
    currentValue?.setScreenBackground('futuristic');
  });

  expect(currentValue?.screenBackground).toBe('futuristic');
  expect(mockSetItemCalls).toContainEqual([
    SCREEN_BACKGROUND_STORAGE_KEY,
    'futuristic',
  ]);
  unmount?.();
});
