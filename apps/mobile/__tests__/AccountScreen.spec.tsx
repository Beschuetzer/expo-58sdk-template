import React from 'react';
import renderer, { act } from 'react-test-renderer';

import AccountScreen from '../app/(tabs)/(account)/AccountScreen';

let mockColorScheme: 'light' | 'dark' = 'light';
const mockAuth = {
  callAuthenticatedEndpoint: jest.fn(),
  hasSetupError: false,
  isAuthenticated: false,
  isReady: true,
  retryAuthenticationSetup: jest.fn(),
  resetAuthentication: jest.fn(),
  state: 'idle',
  user: null as {
    claims: Record<string, unknown>;
    subject?: string;
  } | null,
};
const mockCheckExternalServiceConnections = jest.fn();

jest.mock('@expo/vector-icons/FontAwesome', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  return {
    __esModule: true,
    default: (props: Record<string, unknown>) =>
      mockReact.createElement('FontAwesomeHost', props),
  };
});

jest.mock('expo-image', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  return {
    Image: (props: Record<string, unknown>) =>
      mockReact.createElement('ImageHost', props),
  };
});

jest.mock('theme-aware-expo-58', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: import('react').ReactNode }) =>
      mockReact.createElement(name, props, children);

  return {
    ThemeAwareButton: createHost('ThemeAwareButtonHost'),
    ThemeAwareCardSurface: createHost('ThemeAwareCardSurfaceHost'),
    ThemeAwareHeading: createHost('ThemeAwareHeadingHost'),
    ThemeAwareScreen: createHost('ThemeAwareScreenHost'),
    ThemeAwareText: createHost('ThemeAwareTextHost'),
    useThemeAwareColors: () => ({ colorScheme: mockColorScheme }),
  };
});

jest.mock('@/components/ui/button', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  return {
    ButtonText: ({ children }: { children?: import('react').ReactNode }) =>
      mockReact.createElement('ButtonTextHost', null, children),
  };
});

jest.mock('@/components/ui/hstack', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  return {
    HStack: ({
      children,
      ...props
    }: Record<string, unknown> & { children?: import('react').ReactNode }) =>
      mockReact.createElement('HStackHost', props, children),
  };
});

jest.mock('@/components/ui/vstack', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  return {
    VStack: ({
      children,
      ...props
    }: Record<string, unknown> & { children?: import('react').ReactNode }) =>
      mockReact.createElement('VStackHost', props, children),
  };
});

jest.mock('@/features/auth/OAuth2AuthProvider', () => ({
  useOAuth2Auth: () => mockAuth,
}));

jest.mock('@/features/backend/api', () => ({
  checkExternalServiceConnections: (...args: unknown[]) =>
    mockCheckExternalServiceConnections(...args),
}));

jest.mock('@/utils/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

function getTextContent(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map(getTextContent).join('');
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(value)) {
    return getTextContent(value.props.children);
  }
  return '';
}

async function renderAccount() {
  let screen!: renderer.ReactTestRenderer;
  await act(async () => {
    screen = renderer.create(<AccountScreen />);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  return screen;
}

function buttonForLabel(screen: renderer.ReactTestRenderer, label: string) {
  return screen.root.find(
    (instance) =>
      String(instance.type) === 'ThemeAwareButtonHost' &&
      getTextContent(instance.props.children) === label,
  );
}

function textContents(screen: renderer.ReactTestRenderer) {
  return screen.root
    .findAll((instance) => String(instance.type) === 'ThemeAwareTextHost')
    .map((instance) => getTextContent(instance.props.children));
}

describe('AccountScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockColorScheme = 'light';
    mockAuth.callAuthenticatedEndpoint.mockReset();
    mockAuth.hasSetupError = false;
    mockAuth.isAuthenticated = false;
    mockAuth.isReady = true;
    mockAuth.retryAuthenticationSetup.mockReset();
    mockAuth.resetAuthentication.mockReset();
    mockAuth.state = 'idle';
    mockAuth.user = null;
    mockCheckExternalServiceConnections.mockResolvedValue({
      backend: 'connected',
      identityProvider: 'connected',
    });
  });

  it('lets signed-out users start sign-in and displays authentication status', async () => {
    const screen = await renderAccount();
    const signInButton = buttonForLabel(screen, 'actions.signIn');
    expect(signInButton.props.disabled).toBe(false);

    await act(async () => {
      await signInButton.props.onPress();
    });
    expect(mockAuth.callAuthenticatedEndpoint).toHaveBeenCalledTimes(1);

    for (const state of [
      'authenticating',
      'loading',
      'cancelled',
      'success',
      'error',
    ]) {
      mockAuth.state = state;
      act(() => screen.update(<AccountScreen />));
      expect(buttonForLabel(screen, 'actions.signIn').props.disabled).toBe(
        state === 'authenticating' || state === 'loading',
      );
    }

    act(() => screen.unmount());
  });

  it('shows setup progress and offers a retry after setup failure', async () => {
    mockAuth.isReady = false;
    const screen = await renderAccount();
    expect(textContents(screen)).toContain('status.preparingAuthentication');
    act(() => screen.unmount());

    mockAuth.hasSetupError = true;
    mockAuth.state = 'error';
    const failedScreen = await renderAccount();
    expect(textContents(failedScreen)).toContain(
      'errors.authenticationSetupFailed',
    );

    await act(async () => {
      await buttonForLabel(failedScreen, 'home.retry').props.onPress();
    });
    expect(mockAuth.retryAuthenticationSetup).toHaveBeenCalledTimes(1);
    act(() => failedScreen.unmount());
  });

  it('renders authenticated profile claims and supports logout and diagnostics retry', async () => {
    mockColorScheme = 'dark';
    mockAuth.isAuthenticated = true;
    mockAuth.state = 'success';
    mockAuth.user = {
      subject: 'user-123',
      claims: {
        aud: ['mobile-api', 'profile-api'],
        connection: 'github-oauth',
        email: '  alice@example.com  ',
        iss: 'https://identity.example.com/',
        name: 'Alice Example',
        picture: 'https://images.example.com/alice.png',
        preferred_username: ['alice', 4, 'alice-dev', '  '],
        sub: 'claim-subject',
      },
    };
    mockCheckExternalServiceConnections
      .mockResolvedValueOnce({
        backend: 'connected',
        identityProvider: 'unavailable',
      })
      .mockResolvedValueOnce({
        backend: 'connected',
        identityProvider: 'connected',
      });

    const screen = await renderAccount();
    expect(textContents(screen)).toEqual(
      expect.arrayContaining([
        'Alice Example',
        'alice@example.com',
        'alice, alice-dev',
        'account.providerGitHub',
        'user-123',
        'https://identity.example.com/',
        'mobile-api, profile-api',
        'status.connectionConnected',
        'status.connectionUnavailable',
      ]),
    );
    expect(screen.root.findByType('ImageHost' as never).props.source).toBe(
      'https://images.example.com/alice.png',
    );
    expect(
      screen.root
        .findAll((instance) => String(instance.type) === 'FontAwesomeHost')
        .some(
          (icon) =>
            icon.props.name === 'times-circle' &&
            icon.props.color === '#ff6b6b',
        ),
    ).toBe(true);

    await act(async () => {
      await buttonForLabel(screen, 'actions.logout').props.onPress();
    });
    expect(mockAuth.resetAuthentication).toHaveBeenCalledTimes(1);

    await act(async () => {
      await buttonForLabel(screen, 'actions.checkConnections').props.onPress();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(mockCheckExternalServiceConnections).toHaveBeenCalledTimes(2);
    act(() => screen.unmount());
  });

  it('falls back to the account icon and unavailable values for empty claims', async () => {
    mockAuth.isAuthenticated = true;
    mockAuth.user = {
      subject: 'fallback-subject',
      claims: {
        email: [1, '  '],
        name: '  ',
        nickname: ' ',
        picture: ['javascript', 'alert(1)'].join(':'),
        preferred_username: ' ',
        provider: 'unrecognized',
      },
    };

    const screen = await renderAccount();
    expect(textContents(screen)).toContain('fallback-subject');
    expect(textContents(screen)).toContain('account.unavailable');
    expect(textContents(screen)).toContain('account.custom');
    expect(
      screen.root.findAll((instance) => String(instance.type) === 'ImageHost'),
    ).toHaveLength(0);
    expect(
      screen.root
        .findAll((instance) => String(instance.type) === 'FontAwesomeHost')
        .some((icon) => icon.props.name === 'user-circle'),
    ).toBe(true);
    act(() => screen.unmount());
  });

  it('uses fallback labels and the light unavailable status color', async () => {
    mockAuth.isAuthenticated = true;
    mockAuth.user = {
      subject: undefined,
      claims: {
        picture: 'https://images.example.com/profile.png',
      },
    };
    mockCheckExternalServiceConnections.mockResolvedValue({
      backend: 'connected',
      identityProvider: 'unavailable',
    });

    const screen = await renderAccount();
    expect(
      screen.root.findByType('ImageHost' as never).props.accessibilityLabel,
    ).toBe('account.title');
    expect(textContents(screen)).toContain('account.unavailable');
    expect(
      screen.root
        .findAll((instance) => String(instance.type) === 'FontAwesomeHost')
        .some(
          (icon) =>
            icon.props.name === 'times-circle' &&
            icon.props.color === '#c0392b',
        ),
    ).toBe(true);
    act(() => screen.unmount());
  });

  it('ignores diagnostic results that arrive after unmount', async () => {
    type DiagnosticResult = {
      backend: 'connected';
      identityProvider: 'connected';
    };
    let resolveDiagnostics!: (result: DiagnosticResult) => void;
    mockCheckExternalServiceConnections.mockReturnValue(
      new Promise<DiagnosticResult>((resolve) => {
        resolveDiagnostics = resolve;
      }),
    );

    const screen = await renderAccount();
    act(() => screen.unmount());

    await act(async () => {
      resolveDiagnostics({
        backend: 'connected',
        identityProvider: 'connected',
      });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(mockCheckExternalServiceConnections).toHaveBeenCalledTimes(1);
  });
});
