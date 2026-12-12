import { configureOAuth2Mobile } from '../src/config';

export const mockGetBackendUrl = jest.fn(() => 'http://localhost:4200');
export const mockGetIdentityProviderUrl = jest.fn(
  () => 'https://identity.example.com',
);
export const mockClearPersistedQueryCache = jest.fn(async () => undefined);

configureOAuth2Mobile({
  getBackendUrl: mockGetBackendUrl,
  getIdentityProviderUrl: mockGetIdentityProviderUrl,
  logger: {
    debug: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
  },
  clearPersistedQueryCache: mockClearPersistedQueryCache,
});
