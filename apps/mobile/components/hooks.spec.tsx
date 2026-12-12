import { expect, jest, test } from '@jest/globals';
import { act, create } from 'react-test-renderer';
import { createElement } from 'react';

import { useColorScheme as useWebColorScheme } from './useColorScheme.web';
import { useClientOnlyValue as useWebClientOnlyValue } from './useClientOnlyValue.web';

jest.mock('@/utils/theme', () => ({
  useThemeMode: () => ({ colorScheme: 'dark' }),
}));

const { useColorScheme: useNativeColorScheme } =
  jest.requireActual<typeof import('./useColorScheme')>(
    './useColorScheme.ts',
  );
const { useClientOnlyValue: useClientOnlyValueWithoutEffect } =
  jest.requireActual<typeof import('./useClientOnlyValue')>(
    './useClientOnlyValue.ts',
  );

test('reads the active theme color scheme for native and web', () => {
  expect(useNativeColorScheme()).toBe('dark');
  expect(useWebColorScheme()).toBe('dark');
});

test('uses client-only values on web and after the native first render', async () => {
  expect(useClientOnlyValueWithoutEffect('server', 'client')).toBe('client');

  function Probe() {
    return createElement(
      'ClientOnlyProbe',
      null,
      useWebClientOnlyValue('server', 'client'),
    );
  }

  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(createElement(Probe));
  });
  expect(JSON.stringify(tree!.toJSON())).toContain('client');
  act(() => tree!.unmount());
});
