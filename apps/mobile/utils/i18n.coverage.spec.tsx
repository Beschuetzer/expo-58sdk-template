import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { Component, type ReactNode } from 'react';
import { act, create } from 'react-test-renderer';

import { getDeviceLocale, getMessage, I18nProvider, useI18n } from './i18n';

const LOCALE_STORAGE_KEY = '@expo-58sdk-template/locale';
const mockStorage = new Map<string, string>();
const mockGetItem = jest.fn(
  async (key: string) => mockStorage.get(key) ?? null,
);
const mockSetItem = jest.fn(async (key: string, value: string) => {
  mockStorage.set(key, value);
});
let mockLocales: { languageCode: string | null }[] = [{ languageCode: 'en' }];

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: (key: string) => mockGetItem(key),
    setItem: (key: string, value: string) => mockSetItem(key, value),
  },
}));
jest.mock('expo-localization', () => ({
  getLocales: () => mockLocales,
}));

type I18nValue = ReturnType<typeof useI18n>;

class TestErrorBoundary extends Component<
  { children: ReactNode; onError: (error: unknown) => void },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    this.props.onError(error);
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

function I18nProbe({ onChange }: { onChange: (value: I18nValue) => void }) {
  onChange(useI18n());
  return null;
}

function renderI18nProvider(onChange: (value: I18nValue) => void) {
  return create(
    <I18nProvider>
      <I18nProbe onChange={onChange} />
    </I18nProvider>,
  );
}

async function flushPromises() {
  await Promise.resolve();
  await Promise.resolve();
}

beforeEach(() => {
  mockStorage.clear();
  mockGetItem.mockReset();
  mockGetItem.mockImplementation(
    async (key: string) => mockStorage.get(key) ?? null,
  );
  mockSetItem.mockReset();
  mockSetItem.mockImplementation(async (key: string, value: string) => {
    mockStorage.set(key, value);
  });
  mockLocales = [{ languageCode: 'en' }];
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('normalizes device locales and falls back to English', () => {
  mockLocales = [{ languageCode: 'ES-MX' }];
  expect(getDeviceLocale()).toBe('es');
  expect(getDeviceLocale('de-DE')).toBe('de');
  expect(getDeviceLocale('FR-fr')).toBe('en');
  expect(getDeviceLocale(null)).toBe('en');

  mockLocales = [];
  expect(getDeviceLocale()).toBe('en');
});

test('looks up app translation messages', () => {
  expect(getMessage('de', 'tabs.home')).toBe('Start');
});

test('restores every supported saved locale', async () => {
  for (const locale of ['en', 'es', 'de'] as const) {
    mockStorage.set(LOCALE_STORAGE_KEY, locale);
    let currentValue: I18nValue | undefined;
    let tree: ReturnType<typeof create> | undefined;

    await act(async () => {
      tree = renderI18nProvider((value) => (currentValue = value));
      await flushPromises();
    });

    expect(currentValue?.locale).toBe(locale);
    await act(async () => tree?.unmount());
  }
});

test('ignores a saved locale that is not supported', async () => {
  mockStorage.set(LOCALE_STORAGE_KEY, 'fr');
  mockLocales = [{ languageCode: 'de-DE' }];

  let currentValue: I18nValue | undefined;
  let tree: ReturnType<typeof create> | undefined;
  await act(async () => {
    tree = renderI18nProvider((value) => (currentValue = value));
    await flushPromises();
  });

  expect(currentValue?.locale).toBe('de');
  await act(async () => tree?.unmount());
});

test('keeps a user-selected locale when a saved locale loads later', async () => {
  let resolveStoredLocale: (locale: string | null) => void = () => {};
  mockGetItem.mockImplementation(
    () =>
      new Promise<string | null>((resolve) => {
        resolveStoredLocale = resolve;
      }),
  );

  let currentValue: I18nValue | undefined;
  let tree: ReturnType<typeof create> | undefined;
  await act(async () => {
    tree = renderI18nProvider((value) => (currentValue = value));
  });

  await act(async () => {
    currentValue?.setLocale('de');
    resolveStoredLocale('es');
    await flushPromises();
  });

  expect(currentValue?.locale).toBe('de');
  expect(mockStorage.get(LOCALE_STORAGE_KEY)).toBe('de');
  await act(async () => tree?.unmount());
});

test('logs locale storage failures and keeps the in-memory selection', async () => {
  const storageError = new Error('storage unavailable');
  mockGetItem.mockRejectedValue(storageError);
  mockSetItem.mockRejectedValue(storageError);
  const consoleError = jest
    .spyOn(console, 'error')
    .mockImplementation(() => {});

  let currentValue: I18nValue | undefined;
  let tree: ReturnType<typeof create> | undefined;
  await act(async () => {
    tree = renderI18nProvider((value) => (currentValue = value));
    await flushPromises();
  });

  expect(consoleError).toHaveBeenCalledWith(
    'Unable to load the saved language preference.',
    storageError,
  );

  await act(async () => {
    currentValue?.setLocale('es');
    await flushPromises();
  });

  expect(currentValue?.locale).toBe('es');
  expect(consoleError).toHaveBeenCalledWith(
    'Unable to save the language preference.',
    storageError,
  );
  await act(async () => tree?.unmount());
  consoleError.mockRestore();
});

test('ignores a saved locale that resolves after the provider unmounts', async () => {
  const pendingLoads: ((locale: string | null) => void)[] = [];
  mockGetItem.mockImplementation(
    () =>
      new Promise<string | null>((resolve) => {
        pendingLoads.push(resolve);
      }),
  );

  let currentValue: I18nValue | undefined;
  let tree: ReturnType<typeof create> | undefined;
  await act(async () => {
    tree = renderI18nProvider((value) => (currentValue = value));
  });

  await act(async () => {
    tree?.unmount();
    pendingLoads[0]?.('es');
    await flushPromises();
  });

  expect(currentValue?.locale).toBe('en');
});

test('requires the provider when reading translations from the hook', async () => {
  let caughtError: unknown;

  await act(async () => {
    create(
      <TestErrorBoundary onError={(error) => (caughtError = error)}>
        <I18nProbe onChange={() => {}} />
      </TestErrorBoundary>,
    );
  });

  expect(caughtError).toEqual(
    expect.objectContaining({
      message: 'useI18n must be used inside I18nProvider.',
    }),
  );
});
