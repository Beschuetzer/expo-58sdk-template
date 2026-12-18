import React, { type ReactNode } from 'react';
import renderer, { act } from 'react-test-renderer';

import { MainTabNavigationMenu } from './MainTabNavigationMenu';

import { AppRoutePaths } from '@/constants/navigation';

const mockRouterNavigate = jest.fn();
const mockRouterPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    navigate: mockRouterNavigate,
    push: mockRouterPush,
  }),
}));

jest.mock('react-native', () => ({
  ScrollView: 'ScrollViewHost',
}));

jest.mock('@/components/ui/vstack', () => {
  const React = jest.requireActual('react') as typeof import('react');
  return {
    VStack: ({
      children,
      ...props
    }: {
      children?: ReactNode;
      [key: string]: unknown;
    }) => React.createElement('VStackHost', props, children),
  };
});

jest.mock('theme-aware-expo-58', () => {
  const React = jest.requireActual('react') as typeof import('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: {
      children?: ReactNode;
      [key: string]: unknown;
    }) =>
      React.createElement(name, props, children);

  return {
    ThemeAwareButton: createHost('ThemeAwareButtonHost'),
    ThemeAwareButtonPaletteProvider: createHost(
      'ThemeAwareButtonPaletteProviderHost',
    ),
    ThemeAwareHeading: createHost('ThemeAwareHeadingHost'),
    ThemeAwareMenu: createHost('ThemeAwareMenuHost'),
  };
});

jest.mock('@/utils/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

describe('MainTabNavigationMenu', () => {
  afterEach(() => {
    mockRouterNavigate.mockClear();
    mockRouterPush.mockClear();
  });

  it('lists settings and closes the menu before navigating', () => {
    let screen: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(<MainTabNavigationMenu />);
    });
    const getMenu = () =>
      screen!.root.find(
        (instance) => String(instance.type) === 'ThemeAwareMenuHost',
      );
    const menu = getMenu();

    expect(menu.props.side).toBe('left');
    expect(menu.props.header.props.children).toBe('menu.navigation');

    const actions = screen!.root.findAll(
      (instance) => String(instance.type) === 'ThemeAwareButtonHost',
    );
    expect(actions.map((action) => action.props.children)).toEqual([
      'tabs.settings',
    ]);

    const destinations = [AppRoutePaths.settings];

    act(() => {
      getMenu().props.onOpenChange(true);
    });
    expect(getMenu().props.open).toBe(true);

    actions.forEach((action, index) => {
      act(() => {
        action.props.onPress();
      });

      expect(mockRouterNavigate).toHaveBeenCalledWith(destinations[index]);
      expect(getMenu().props.open).toBe(false);
    });

    expect(mockRouterPush).not.toHaveBeenCalled();
    expect(mockRouterNavigate.mock.calls).toEqual([[AppRoutePaths.settings]]);

    act(() => screen!.unmount());
  });
});
