import React from 'react';
import renderer, { act } from 'react-test-renderer';

import OAuthCallbackScreen from '../app/oauth/callback';
import OAuthLogoutScreen from '../app/oauth/logout';

import { AppRoutePaths } from '@/constants/navigation';

const mockReplace = jest.fn();
const mockUseOAuth2Auth = jest.fn();

jest.mock('expo-router', () => ({
  Stack: { Screen: 'StackScreenHost' },
  useRouter: () => ({ replace: mockReplace }),
}));

jest.mock('oauth2-mobile', () => ({
  useOAuth2Auth: () => mockUseOAuth2Auth(),
}));

jest.mock('theme-aware-expo-58', () => ({
  ThemeAwareHeading: 'HeadingHost',
  ThemeAwareScreen: 'ScreenHost',
  ThemeAwareSurface: 'SurfaceHost',
  ThemeAwareText: 'TextHost',
  useThemeAwareColors: () => ({ colorScheme: 'light' }),
}));
jest.mock('@/components/ui/vstack', () => ({
  VStack: 'VStackHost',
}));
jest.mock('@expo/vector-icons/FontAwesome', () => ({
  __esModule: true,
  default: 'FontAwesomeHost',
}));
jest.mock('@/utils/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

describe('OAuth redirect screens', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockUseOAuth2Auth.mockReset();
  });

  it('uses the shared centered layout and theme-aware callback content', () => {
    mockUseOAuth2Auth.mockReturnValue({
      isAuthenticated: false,
      state: 'loading',
    });

    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(<OAuthCallbackScreen />);
    });

    const screenHost = screen.root.find(
      (instance) => String(instance.type) === 'ScreenHost',
    );
    expect(screenHost.props.contentContainerStyle).toEqual({ flexGrow: 1 });
    expect(screenHost.props.style).toEqual(
      expect.objectContaining({
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
      }),
    );
    expect(
      screen.root
        .findAll((instance) => String(instance.type) === 'HeadingHost')
        .map((instance) => instance.props.children),
    ).toEqual(['auth.redirectingHome']);
    expect(
      screen.root.find(
        (instance) => String(instance.type) === 'StackScreenHost',
      ).props.options.headerShown,
    ).toBe(false);

    act(() => screen.unmount());
  });

  it('keeps the logout redirect styled and returns to the account screen', () => {
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(<OAuthLogoutScreen />);
    });

    expect(mockReplace).toHaveBeenCalledWith(AppRoutePaths.account);
    expect(
      screen.root
        .findAll((instance) => String(instance.type) === 'HeadingHost')
        .map((instance) => instance.props.children),
    ).toEqual(['auth.redirectingAccount']);
    expect(
      screen.root.find(
        (instance) => String(instance.type) === 'StackScreenHost',
      ).props.options.headerShown,
    ).toBe(false);

    act(() => screen.unmount());
  });

  it.each([
    { isReady: true, hasSetupError: false },
    { isReady: false, hasSetupError: true },
  ])('leaves an orphaned callback or failed setup: %j', (setup) => {
    mockUseOAuth2Auth.mockReturnValue({
      ...setup,
      isAuthenticated: false,
      state: 'idle',
    });
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(<OAuthCallbackScreen />);
    });
    expect(mockReplace).toHaveBeenCalledWith(AppRoutePaths.account);
    act(() => screen.unmount());
  });

  it('routes successful and failed callback states to their existing destinations', () => {
    let screen!: renderer.ReactTestRenderer;
    mockUseOAuth2Auth.mockReturnValue({
      isAuthenticated: true,
      state: 'success',
    });
    act(() => {
      screen = renderer.create(<OAuthCallbackScreen />);
    });
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)/(home)');
    act(() => screen.unmount());

    mockReplace.mockClear();
    mockUseOAuth2Auth.mockReturnValue({
      isAuthenticated: false,
      state: 'error',
    });
    act(() => {
      screen = renderer.create(<OAuthCallbackScreen />);
    });
    expect(mockReplace).toHaveBeenCalledWith(AppRoutePaths.account);
    act(() => screen.unmount());
  });
});
