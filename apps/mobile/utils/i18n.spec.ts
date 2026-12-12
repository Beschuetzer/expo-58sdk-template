import { Component, createElement, type ReactNode } from 'react';
import { act, create } from 'react-test-renderer';
import { beforeEach, expect, jest, test } from '@jest/globals';
import {
  getDeviceLocale,
  getMessage,
  getThemeAwareMessage,
  I18nProvider,
  useI18n,
} from './i18n';

const LOCALE_STORAGE_KEY = '@expo-58sdk-template/locale';
const mockStorage = new Map<string, string>();
const mockSetItemCalls: [string, string][] = [];
let mockGetItemImpl: (key: string) => Promise<string | null>;
let mockSetItemImpl: (key: string, value: string) => Promise<void>;

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: (key: string) => mockGetItemImpl(key),
    setItem: (key: string, value: string) => mockSetItemImpl(key, value),
  },
}));
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: 'de' }],
}));

function I18nProbe({
  onChange,
}: {
  onChange: (value: ReturnType<typeof useI18n>) => void;
}) {
  onChange(useI18n());
  return null;
}

class ErrorBoundary extends Component<
  { children: ReactNode },
  { message: string | null }
> {
  state = { message: null };

  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }

  render() {
    return this.state.message
      ? createElement('ErrorOutput', null, this.state.message)
      : this.props.children;
  }
}

beforeEach(() => {
  mockStorage.clear();
  mockSetItemCalls.length = 0;
  mockGetItemImpl = async (key) => mockStorage.get(key) ?? null;
  mockSetItemImpl = async (key, value) => {
    mockSetItemCalls.push([key, value]);
    mockStorage.set(key, value);
  };
});

test('normalizes supported device locales and defaults to English', () => {
  expect(getDeviceLocale('ES-MX')).toBe('es');
  expect(getDeviceLocale('de-DE')).toBe('de');
  expect(getDeviceLocale('fr-FR')).toBe('en');
  expect(getDeviceLocale(null)).toBe('en');
  expect(getDeviceLocale()).toBe('de');
});

test('returns a translated message for the requested locale', () => {
  expect(getMessage('de', 'common.loading')).toBe('Wird geladen…');
});

test('uses the app translation for shared theme-aware messages', () => {
  expect(getThemeAwareMessage('es', 'common.loading', 'Loading...')).toBe(
    'Cargando…',
  );
});

test('uses the library fallback for messages without an app translation', () => {
  expect(getThemeAwareMessage('de', 'datePicker.cancel', 'Cancel')).toBe(
    'Cancel',
  );
});

test('restores a saved locale and persists a user selection', async () => {
  mockStorage.set(LOCALE_STORAGE_KEY, 'de');

  let currentValue: ReturnType<typeof useI18n> | undefined;
  let unmount: (() => void) | undefined;

  await act(async () => {
    const tree = create(
      createElement(
        I18nProvider,
        null,
        createElement(I18nProbe, {
          onChange: (value) => (currentValue = value),
        }),
      ),
    );
    unmount = () => act(() => tree.unmount());
    await Promise.resolve();
  });

  expect(currentValue?.locale).toBe('de');
  expect(currentValue?.t('common.loading')).toBe('Wird geladen…');

  await act(async () => {
    currentValue?.setLocale('es');
    await Promise.resolve();
  });

  expect(currentValue?.locale).toBe('es');
  expect(mockSetItemCalls).toContainEqual([LOCALE_STORAGE_KEY, 'es']);
  unmount?.();
});

test('ignores an invalid saved locale', async () => {
  mockStorage.set(LOCALE_STORAGE_KEY, 'fr');

  let currentValue: ReturnType<typeof useI18n> | undefined;
  let unmount: (() => void) | undefined;

  await act(async () => {
    const tree = create(
      createElement(
        I18nProvider,
        null,
        createElement(I18nProbe, {
          onChange: (value) => (currentValue = value),
        }),
      ),
    );
    unmount = () => act(() => tree.unmount());
    await Promise.resolve();
  });

  expect(currentValue?.locale).toBe('de');
  unmount?.();
});

test('keeps a user selection when a saved locale resolves later', async () => {
  let resolveStoredLocale!: (value: string | null) => void;
  mockGetItemImpl = () =>
    new Promise((resolve) => {
      resolveStoredLocale = resolve;
    });

  let currentValue: ReturnType<typeof useI18n> | undefined;
  let unmount: (() => void) | undefined;

  await act(async () => {
    const tree = create(
      createElement(
        I18nProvider,
        null,
        createElement(I18nProbe, {
          onChange: (value) => (currentValue = value),
        }),
      ),
    );
    unmount = () => act(() => tree.unmount());
  });

  await act(async () => {
    currentValue?.setLocale('es');
  });

  await act(async () => {
    resolveStoredLocale('de');
    await Promise.resolve();
  });

  expect(currentValue?.locale).toBe('es');
  unmount?.();
});

test('ignores a saved locale that resolves after unmount', async () => {
  let resolveStoredLocale!: (value: string | null) => void;
  mockGetItemImpl = () =>
    new Promise((resolve) => {
      resolveStoredLocale = resolve;
    });

  let unmount: (() => void) | undefined;

  await act(async () => {
    const tree = create(createElement(I18nProvider));
    unmount = () => tree.unmount();
  });

  await act(async () => {
    unmount?.();
    resolveStoredLocale('es');
    await Promise.resolve();
  });
});

test('logs locale storage failures', async () => {
  const error = new Error('storage unavailable');
  mockGetItemImpl = async () => {
    throw error;
  };
  const consoleError = jest
    .spyOn(console, 'error')
    .mockImplementation(() => undefined);

  let unmount: (() => void) | undefined;
  await act(async () => {
    const tree = create(createElement(I18nProvider));
    unmount = () => tree.unmount();
    await Promise.resolve();
  });

  expect(consoleError).toHaveBeenCalledWith(
    'Unable to load the saved language preference.',
    error,
  );
  unmount?.();
  consoleError.mockRestore();
});

test('logs locale save failures', async () => {
  const error = new Error('storage unavailable');
  mockSetItemImpl = async () => {
    throw error;
  };
  const consoleError = jest
    .spyOn(console, 'error')
    .mockImplementation(() => undefined);

  let currentValue: ReturnType<typeof useI18n> | undefined;
  let unmount: (() => void) | undefined;

  await act(async () => {
    const tree = create(
      createElement(
        I18nProvider,
        null,
        createElement(I18nProbe, {
          onChange: (value) => (currentValue = value),
        }),
      ),
    );
    unmount = () => tree.unmount();
    await Promise.resolve();
  });

  await act(async () => {
    currentValue?.setLocale('es');
    await Promise.resolve();
  });

  expect(consoleError).toHaveBeenCalledWith(
    'Unable to save the language preference.',
    error,
  );
  unmount?.();
  consoleError.mockRestore();
});

test('requires the provider when reading the i18n context', () => {
  const consoleError = jest
    .spyOn(console, 'error')
    .mockImplementation(() => undefined);

  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(
      createElement(
        ErrorBoundary,
        null,
        createElement(I18nProbe, { onChange: () => undefined }),
      ),
    );
  });

  expect(JSON.stringify(tree!.toJSON())).toContain(
    'useI18n must be used inside I18nProvider.',
  );
  act(() => tree!.unmount());
  consoleError.mockRestore();
});
