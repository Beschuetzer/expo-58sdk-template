import { afterEach, expect, test } from '@jest/globals';

import { getBackendUrl, getIdentityProviderUrl } from './platform';

const originalApiUrl = process.env.EXPO_PUBLIC_API_URL;
const originalIdpUrl = process.env.EXPO_PUBLIC_IDP_URL;

function restoreEnvironmentVariable(
  name: string,
  value: string | undefined,
) {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

afterEach(() => {
  restoreEnvironmentVariable('EXPO_PUBLIC_API_URL', originalApiUrl);
  restoreEnvironmentVariable('EXPO_PUBLIC_IDP_URL', originalIdpUrl);
});

test('normalizes the API and identity provider URLs', () => {
  process.env.EXPO_PUBLIC_API_URL = '  https://api.example.test///  ';
  process.env.EXPO_PUBLIC_IDP_URL = ' https://login.example.test/ ';

  expect(getBackendUrl()).toBe('https://api.example.test');
  expect(getIdentityProviderUrl()).toBe('https://login.example.test');
});

test('rejects missing and blank public URLs with their configuration names', () => {
  delete process.env.EXPO_PUBLIC_API_URL;
  expect(() => getBackendUrl()).toThrow(
    'EXPO_PUBLIC_API_URL must be supplied by AppHost or EAS.',
  );

  process.env.EXPO_PUBLIC_API_URL = '   ';
  expect(() => getBackendUrl()).toThrow(
    'EXPO_PUBLIC_API_URL must be supplied by AppHost or EAS.',
  );

  delete process.env.EXPO_PUBLIC_IDP_URL;
  expect(() => getIdentityProviderUrl()).toThrow(
    'EXPO_PUBLIC_IDP_URL must be supplied by AppHost or EAS.',
  );
});
