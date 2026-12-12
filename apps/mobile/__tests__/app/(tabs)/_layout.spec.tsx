import React from 'react';
import { expect, jest, test } from '@jest/globals';
import renderer, { act } from 'react-test-renderer';

import TabLayout from '../../../app/(tabs)/_layout';

jest.mock('expo-symbols', () => ({
  SymbolView: 'SymbolViewHost',
}));

jest.mock('expo-router', () => {
  const React = jest.requireActual('react') as typeof import('react');
  const Tabs = Object.assign(
    ({ children, ...props }: Record<string, unknown>) =>
      React.createElement('TabsHost', props, children as React.ReactNode),
    {
      Screen: (props: Record<string, unknown>) =>
        React.createElement('TabsScreenHost', props),
    },
  );

  return { Link: 'LinkHost', Tabs };
});

jest.mock('@/components/useClientOnlyValue', () => ({
  useClientOnlyValue: (_server: unknown, client: unknown) => client,
}));

jest.mock('@/components/useColorScheme', () => ({
  useColorScheme: () => 'light',
}));

jest.mock('@/utils/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

jest.mock('@/utils/theme', () => ({
  getNavigationTabBarOptions: (colorScheme: string, bottomInset: number) => ({
    tabBarStyle: { colorScheme, bottomInset },
  }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 24, left: 0 }),
}));

test('places Account as the second tab', () => {
  let screen: renderer.ReactTestRenderer;
  act(() => {
    screen = renderer.create(<TabLayout />);
  });

  const tabsHost = screen!.root.find(
    (instance) => String(instance.type) === 'TabsHost',
  );
  expect(tabsHost.props.screenOptions.headerShown).toBe(true);
  expect(tabsHost.props.screenOptions.tabBarStyle).toEqual({
    colorScheme: 'light',
    bottomInset: 24,
  });

  const tabs = screen!.root.findAll(
    (instance) => String(instance.type) === 'TabsScreenHost',
  );
  expect(tabs.map((tab) => tab.props.name)).toEqual(['index', '(account)']);
  expect(tabs[1].props.options.title).toBe('tabs.account');

  act(() => screen!.unmount());
});

test('renders icons and the modal header action for both press states', () => {
  let screen: renderer.ReactTestRenderer;
  act(() => {
    screen = renderer.create(<TabLayout />);
  });

  const tabs = screen!.root.findAll(
    (instance) => String(instance.type) === 'TabsScreenHost',
  );
  const homeOptions = tabs[0].props.options;
  const accountOptions = tabs[1].props.options;

  const homeIcon = homeOptions.tabBarIcon({ color: 'home-color' });
  expect(homeIcon.props.name).toEqual({
    ios: 'house.fill',
    android: 'home',
    web: 'home',
  });
  expect(homeIcon.props.tintColor).toBe('home-color');

  const accountIcon = accountOptions.tabBarIcon({ color: 'account-color' });
  expect(accountIcon.props.name).toEqual({
    ios: 'person.crop.circle.fill',
    android: 'account_circle',
    web: 'account_circle',
  });
  expect(accountIcon.props.tintColor).toBe('account-color');

  const headerLink = homeOptions.headerRight();
  expect(headerLink.props.href).toBe('/modal');
  const renderInfoIcon = headerLink.props.children.props.children;
  const normalIcon = renderInfoIcon({ pressed: false });
  const pressedIcon = renderInfoIcon({ pressed: true });

  expect(normalIcon.props.style).toEqual({ opacity: 1 });
  expect(pressedIcon.props.style).toEqual({ opacity: 0.5 });

  act(() => screen!.unmount());
});
