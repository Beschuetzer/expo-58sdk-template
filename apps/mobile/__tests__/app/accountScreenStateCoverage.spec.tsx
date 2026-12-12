import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import AccountScreen from '../../app/(tabs)/(account)/AccountScreen';

import { logError } from '@/utils/logging';

const mockCallAuthenticatedEndpoint = jest.fn(() => Promise.resolve());
const mockResetAuthentication = jest.fn(() => Promise.resolve());
const mockRetryAuthenticationSetup = jest.fn();
let mockOAuth2Value: Record<string, unknown>;

function createAuthValue(overrides: Record<string, unknown> = {}) {
  return {
    callAuthenticatedEndpoint: mockCallAuthenticatedEndpoint,
    hasSetupError: false,
    isAuthenticated: false,
    isReady: true,
    retryAuthenticationSetup: mockRetryAuthenticationSetup,
    resetAuthentication: mockResetAuthentication,
    state: 'idle',
    user: null,
    ...overrides,
  };
}

jest.mock('expo-image', () => ({
  Image: 'ImageHost',
}));

jest.mock('@expo/vector-icons/FontAwesome', () => ({
  __esModule: true,
  default: 'FontAwesomeHost',
}));

jest.mock('oauth2-mobile', () => ({
  getAccountProviderFromClaims: (claims: Record<string, unknown>) =>
    claims.provider,
  getDisplayNameFromClaims: (claims: Record<string, unknown>) =>
    typeof claims.name === 'string' ? claims.name : undefined,
  getProfilePictureFromClaims: (claims: Record<string, unknown>) =>
    typeof claims.picture === 'string' ? claims.picture : undefined,
  useOAuth2Auth: () => mockOAuth2Value,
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

const mockLogError = jest.mocked(logError);

function renderAccount() {
  let tree: ReactTestRenderer;
  act(() => {
    tree = create(<AccountScreen />);
  });
  return tree!;
}

function findButton(tree: ReactTestRenderer, testID: string) {
  return tree.root.find(
    (instance) =>
      instance.props.testID === testID &&
      typeof instance.props.onPress === 'function',
  );
}

function unmount(tree: ReactTestRenderer) {
  act(() => tree.unmount());
}

beforeEach(() => {
  mockCallAuthenticatedEndpoint.mockReset();
  mockCallAuthenticatedEndpoint.mockImplementation(() => Promise.resolve());
  mockResetAuthentication.mockReset();
  mockResetAuthentication.mockImplementation(() => Promise.resolve());
  mockRetryAuthenticationSetup.mockReset();
  mockLogError.mockReset();
  mockOAuth2Value = createAuthValue();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('shows auth status and disables actions while authentication is busy', () => {
  const states = [
    ['authenticating', 'account.preparing', true],
    ['loading', 'common.loading', true],
    ['cancelled', 'account.authCancelled', false],
    ['error', 'account.authFailed', false],
  ] as const;

  for (const [state, message, isBusy] of states) {
    mockOAuth2Value = createAuthValue({ state });
    const tree = renderAccount();
    expect(JSON.stringify(tree.toJSON())).toContain(message);
    expect(findButton(tree, 'account-sign-in').props.disabled).toBe(isBusy);
    unmount(tree);
  }
});

test('shows setup guidance and retries an unavailable authentication setup', () => {
  mockOAuth2Value = createAuthValue({
    hasSetupError: true,
    isReady: false,
    state: 'error',
  });

  const tree = renderAccount();
  const rendered = JSON.stringify(tree.toJSON());
  expect(rendered).toContain('account.setupFailed');
  expect(rendered).toContain('account.retry');
  expect(rendered).not.toContain('account.authFailed');

  const retryButton = tree.root.find(
    (instance) =>
      instance.props.children === 'account.retry' &&
      typeof instance.props.onPress === 'function',
  );
  act(() => retryButton.props.onPress());
  expect(mockRetryAuthenticationSetup).toHaveBeenCalledTimes(1);
  unmount(tree);
});

test('renders profile details and completes sign-in and sign-out actions', async () => {
  mockOAuth2Value = createAuthValue({
    isAuthenticated: true,
    state: 'authenticated',
    user: {
      subject: undefined,
      claims: {
        name: 'Casey',
        picture: 'https://images.example.test/casey.png',
        email: '  casey@example.test  ',
        preferred_username: [' ', null],
        nickname: ' casey ',
        provider: 'google',
        sub: [' subject-1 ', 42, '', 'subject-2'],
        iss: [],
        aud: ['api', 2, 'mobile'],
      },
    },
  });

  const tree = renderAccount();
  const rendered = JSON.stringify(tree.toJSON());
  expect(rendered).toContain('ImageHost');
  expect(rendered).toContain('account.profileTitle');
  expect(rendered).toContain('account.identityTitle');
  expect(rendered).toContain('casey@example.test');
  expect(rendered).toContain('subject-1');
  expect(rendered).toContain('api, mobile');

  await act(async () => {
    await findButton(tree, 'account-sign-out').props.onPress();
  });
  expect(mockResetAuthentication).toHaveBeenCalledTimes(1);
  unmount(tree);
});

test('logs sign-in and sign-out failures for both Error and non-Error values', async () => {
  const signInError = new Error('sign-in failure');
  mockCallAuthenticatedEndpoint.mockImplementation(() =>
    Promise.reject(signInError),
  );
  const signedOutTree = renderAccount();

  await act(async () => {
    await findButton(signedOutTree, 'account-sign-in').props.onPress();
  });
  expect(mockLogError).toHaveBeenCalledWith('account_sign_in_failed', {
    errorName: 'Error',
  });
  expect(JSON.stringify(signedOutTree.toJSON())).toContain('account.authFailed');
  unmount(signedOutTree);

  mockOAuth2Value = createAuthValue({ isAuthenticated: true });
  mockResetAuthentication.mockImplementation(() => Promise.reject('unknown'));
  const signedInTree = renderAccount();

  await act(async () => {
    await findButton(signedInTree, 'account-sign-out').props.onPress();
  });
  expect(mockLogError).toHaveBeenCalledWith('account_sign_out_failed', {
    errorName: 'UnknownError',
  });
  expect(JSON.stringify(signedInTree.toJSON())).toContain(
    'account.signOutFailed',
  );
  unmount(signedInTree);
});
