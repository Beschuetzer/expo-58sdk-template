import { describe, expect, it, jest } from '@jest/globals';
import { act, create } from 'react-test-renderer';

import { AppErrorBoundary } from './AppErrorBoundary';

jest.mock('../utils/appSettings', () => ({
  APP_LOCALES: ['en', 'es', 'de'],
  useAppSettings: () => ({ locale: 'en', themeMode: 'light' }),
}));

jest.mock('theme-aware-expo-58', () => ({
  COLORS: {
    light: {
      background: '#fff',
      border: '#ccc',
      text: '#000',
    },
    dark: {
      background: '#000',
      border: '#222',
      text: '#fff',
    },
  },
}));

function BrokenScreen(): never {
  throw new Error('Simulated render failure');
}

describe('AppErrorBoundary', () => {
  it('renders the localized fallback when a child throws', async () => {
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    let renderer: ReturnType<typeof create> | undefined;

    try {
      await act(async () => {
        renderer = create(
          <AppErrorBoundary>
            <BrokenScreen />
          </AppErrorBoundary>,
        );
      });

      expect(
        renderer?.root.findByProps({ testID: 'app-error-message' }).props
          .children,
      ).toBe('Something went wrong.');
    } finally {
      consoleError.mockRestore();
      if (renderer) {
        await act(async () => renderer?.unmount());
      }
    }
  });
});
