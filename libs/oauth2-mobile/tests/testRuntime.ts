import { configureOAuth2Mobile } from '../src/config';
import type { requestNativeToken } from '../src/nativeTokenRequest';

export const mockNativeTokenRequest = jest.fn<
  ReturnType<typeof requestNativeToken>,
  Parameters<typeof requestNativeToken>
>();

jest.mock('../src/nativeTokenRequest', () => ({
  requestNativeToken: (...args: Parameters<typeof requestNativeToken>) =>
    mockNativeTokenRequest(...args),
}));

beforeEach(() => {
  mockNativeTokenRequest.mockImplementation((...args) =>
    globalThis.fetch(...args),
  );
});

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
