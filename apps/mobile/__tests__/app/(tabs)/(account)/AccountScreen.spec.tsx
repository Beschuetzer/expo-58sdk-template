import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useOAuth2Auth, type OAuth2AuthContextValue } from 'oauth2-mobile';

import AccountScreen from '../../../../app/(tabs)/(account)/AccountScreen';

import { logError } from '@/utils/logging';

jest.mock('@expo/vector-icons/FontAwesome', () => ({
  __esModule: true,
  default: 'FontAwesomeHost',
}));
jest.mock('expo-image', () => ({
  Image: 'ImageHost',
}));
jest.mock('oauth2-mobile', () => ({
  getAccountProviderFromClaims: (claims: Record<string, unknown>) =>
    claims.provider === 'google' ? 'google' : undefined,
  getDisplayNameFromClaims: (claims: Record<string, unknown>) =>
    typeof claims.name === 'string' ? claims.name : undefined,
  getProfilePictureFromClaims: () => undefined,
  useOAuth2Auth: jest.fn(),
}));
jest.mock('theme-aware-expo-58', () => ({
  ThemeAwareButton: 'ThemeAwareButtonHost',
  ThemeAwareCardSurface: 'ThemeAwareCardSurfaceHost',
  ThemeAwareHeading: 'ThemeAwareHeadingHost',
  ThemeAwareScreen: 'ThemeAwareScreenHost',
  ThemeAwareText: 'ThemeAwareTextHost',
  useThemeAwareColors: () => ({ colorScheme: 'light' }),
}));
jest.mock('@/utils/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));
jest.mock('@/utils/logging', () => ({
  logError: jest.fn(),
}));

const mockUseOAuth2Auth = jest.mocked(useOAuth2Auth);
const mockLogError = jest.mocked(logError);

function createAuthValue(
  overrides: Partial<OAuth2AuthContextValue> = {},
): OAuth2AuthContextValue {
  return {
    callAuthenticatedEndpoint: jest.fn(async () => false),
    hasSetupError: false,
    isAuthenticated: false,
    isReady: true,
    refreshAuthenticatedSession: jest.fn(async () => undefined),
    retryAuthenticationSetup: jest.fn(),
    resetAuthentication: jest.fn(async () => undefined),
    redirectUri: 'expo-58sdk-template://oauth/callback',
    signOut: jest.fn(async () => undefined),
    state: 'idle',
    user: null,
    ...overrides,
  };
}

async function renderAccountScreen() {
  let tree: ReactTestRenderer | undefined;
  await act(async () => {
    tree = create(<AccountScreen />);
  });
  return tree!;
}

function getRenderedText(tree: ReactTestRenderer) {
  return tree.root
    .findAll((instance) => String(instance.type) === 'ThemeAwareTextHost')
    .map((instance) => instance.children.join(''))
    .join(' ');
}

beforeEach(() => {
  mockUseOAuth2Auth.mockReset();
  mockLogError.mockReset();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('starts the OAuth2 sign-in flow from the account screen', async () => {
  const auth = createAuthValue();
  mockUseOAuth2Auth.mockReturnValue(auth);
  const tree = await renderAccountScreen();

  await act(async () => {
    await tree.root.findByProps({ testID: 'account-sign-in' }).props.onPress();
  });

  expect(auth.callAuthenticatedEndpoint).toHaveBeenCalledTimes(1);
  await act(async () => tree.unmount());
});

test('shows profile claims and reports a sign-out failure', async () => {
  const auth = createAuthValue({
    isAuthenticated: true,
    resetAuthentication: jest.fn(async () => {
      throw new Error('logout failed');
    }),
    state: 'success',
    user: {
      claims: {
        aud: ['mobile', 'api'],
        email: 'alex@example.test',
        iss: 'https://identity.example.test',
        name: 'Alex Example',
        provider: 'google',
      },
      subject: 'account-123',
    },
  });
  mockUseOAuth2Auth.mockReturnValue(auth);
  const tree = await renderAccountScreen();

  expect(getRenderedText(tree)).toContain('Alex Example');
  expect(getRenderedText(tree)).toContain('alex@example.test');
  expect(getRenderedText(tree)).toContain('provider.google');
  expect(getRenderedText(tree)).toContain('mobile, api');

  await act(async () => {
    await tree.root.findByProps({ testID: 'account-sign-out' }).props.onPress();
  });

  expect(getRenderedText(tree)).toContain('account.signOutFailed');
  expect(mockLogError).toHaveBeenCalledWith('account_sign_out_failed', {
    errorName: 'Error',
  });
  await act(async () => tree.unmount());
});
