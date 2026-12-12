import React from 'react';
import { expect, jest, test } from '@jest/globals';
import renderer, { act } from 'react-test-renderer';

import TabLayout from './_layout';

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
  getNavigationTabBarOptions: () => ({}),
}));

test('places Account as the second tab', () => {
  let screen: renderer.ReactTestRenderer;
  act(() => {
    screen = renderer.create(<TabLayout />);
  });

  const tabs = screen!.root.findAll(
    (instance) => String(instance.type) === 'TabsScreenHost',
  );
  expect(tabs.map((tab) => tab.props.name)).toEqual(['index', '(account)']);
  expect(tabs[1].props.options.title).toBe('tabs.account');

  act(() => screen!.unmount());
});
