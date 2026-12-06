import { expect, jest, test } from '@jest/globals';
import { getThemeAwareMessage } from './i18n';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async () => null,
    setItem: async () => undefined,
  },
}));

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
