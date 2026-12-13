import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { MainTabNavigationMenu } from '@/components/ui/MainTabNavigationMenu';
import { AppRoutePaths } from '@/constants/navigation';

const mockNavigate = jest.fn();
const mockPush = jest.fn();
const mockTabsNavigate = jest.fn();

jest.mock('expo-router', () => ({
  useNavigation: () => ({ navigate: mockTabsNavigate }),
  useRouter: () => ({ navigate: mockNavigate, push: mockPush }),
}));

jest.mock('@/components/ui/vstack', () => {
  const React = jest.requireActual('react') as typeof import('react');
  return {
    VStack: ({ children, ...props }: Record<string, unknown>) =>
      React.createElement('VStackHost', props, children as React.ReactNode),
  };
});

jest.mock('theme-aware-expo-58', () => {
  const React = jest.requireActual('react') as typeof import('react');
  const createHost =
    (name: string) =>
    ({ children, ...props }: Record<string, unknown>) =>
      React.createElement(name, props, children as React.ReactNode);

  return {
    ThemeAwareButton: createHost('ThemeAwareButtonHost'),
    ThemeAwareButtonPaletteProvider: ({
      children,
    }: {
      children: React.ReactNode;
    }) => React.createElement(React.Fragment, null, children),
    ThemeAwareHeading: createHost('ThemeAwareHeadingHost'),
    ThemeAwareMenu: createHost('ThemeAwareMenuHost'),
  };
});

jest.mock('@/utils/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

const MENU_ITEM_ROUTES = [
  { label: 'tabs.settings', route: AppRoutePaths.settings },
] as const;

describe('MainTabNavigationMenu', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('navigates to settings destinations and closes the menu', () => {
    let screen: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(<MainTabNavigationMenu />);
    });

    const menu = screen!.root.find(
      (instance) => String(instance.type) === 'ThemeAwareMenuHost',
    );
    act(() => {
      menu.props.onOpenChange(true);
    });

    for (const { label } of MENU_ITEM_ROUTES) {
      const button = screen!.root.find(
        (instance) =>
          String(instance.type) === 'ThemeAwareButtonHost' &&
          instance.props.children === label,
      );

      act(() => {
        button.props.onPress();
      });
      expect(menu.props.open).toBe(false);
    }

    expect(mockPush).not.toHaveBeenCalled();
    expect(mockNavigate.mock.calls).toEqual(
      MENU_ITEM_ROUTES.map(({ route }) => [route]),
    );
    expect(mockTabsNavigate).not.toHaveBeenCalled();
  });
});
