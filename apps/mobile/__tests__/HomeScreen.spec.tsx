import React from 'react';
import renderer, { act } from 'react-test-renderer';

import HomeScreen from '../app/(tabs)/(home)/index';

jest.mock('expo-router', () => {
  const React = jest.requireActual('react') as typeof import('react');
  return {
    Stack: {
      Screen: (props: Record<string, unknown>) =>
        React.createElement('StackScreenHost', props),
    },
  };
});

jest.mock('theme-aware-expo-58', () => {
  const React = jest.requireActual('react') as typeof import('react');
  const createHost =
    (name: string) =>
    ({ children, ...props }: Record<string, unknown>) =>
      React.createElement(name, props, children as React.ReactNode);

  return {
    ThemeAwareHeading: createHost('ThemeAwareHeadingHost'),
    ThemeAwareScreen: createHost('ThemeAwareScreenHost'),
    ThemeAwareText: createHost('ThemeAwareTextHost'),
  };
});

jest.mock('@/components/ui/MainTabNavigationMenu', () => ({
  MainTabNavigationMenu: 'MainTabNavigationMenuHost',
}));

jest.mock('@/components/ui/vstack', () => {
  const React = jest.requireActual('react') as typeof import('react');
  return {
    VStack: ({ children, ...props }: Record<string, unknown>) =>
      React.createElement('VStackHost', props, children as React.ReactNode),
  };
});

jest.mock('@/utils/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

describe('HomeScreen', () => {
  it('renders generic localized content and retains the header navigation menu', () => {
    let screen: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(<HomeScreen />);
    });

    expect(
      screen!.root.find(
        (instance) => String(instance.type) === 'ThemeAwareHeadingHost',
      ).props.children,
    ).toBe('tabs.home');
    expect(
      screen!.root.find(
        (instance) => String(instance.type) === 'ThemeAwareTextHost',
      ).props.children,
    ).toBe('home.startMessage');

    const stackScreen = screen!.root.find(
      (instance) => String(instance.type) === 'StackScreenHost',
    );
    expect(stackScreen.props.options.headerLeft().type).toBe(
      'MainTabNavigationMenuHost',
    );

    act(() => screen!.unmount());
  });
});
