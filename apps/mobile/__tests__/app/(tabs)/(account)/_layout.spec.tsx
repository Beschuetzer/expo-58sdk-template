import React from 'react';
import { expect, jest, test } from '@jest/globals';
import renderer, { act } from 'react-test-renderer';

import AccountLayout, {
  unstable_settings,
} from '../../../../app/(tabs)/(account)/_layout';

jest.mock('@expo/vector-icons/FontAwesome', () => ({
  __esModule: true,
  default: 'FontAwesomeHost',
}));

jest.mock('expo-router', () => {
  const React = jest.requireActual('react') as typeof import('react');
  const navigate = jest.fn();
  const Stack = Object.assign(
    ({ children, ...props }: Record<string, unknown>) =>
      React.createElement('StackHost', props, children as React.ReactNode),
    {
      Screen: (props: Record<string, unknown>) =>
        React.createElement('StackScreenHost', props),
    },
  );

  return { Stack, useRouter: () => ({ navigate }), mockNavigate: navigate };
});

jest.mock('@/components/useColorScheme', () => ({
  useColorScheme: () => 'dark',
}));

jest.mock('@/utils/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

jest.mock('@/utils/theme', () => ({
  getNavigationHeaderOptions: (colorScheme: string) => ({
    headerStyle: { colorScheme },
  }),
}));

test('places a settings action in the account tab header', () => {
  expect(unstable_settings.anchor).toBe('AccountScreen');

  let screen: renderer.ReactTestRenderer;
  act(() => {
    screen = renderer.create(<AccountLayout />);
  });

  const accountScreen = screen!.root.find(
    (instance) =>
      String(instance.type) === 'StackScreenHost' &&
      instance.props.name === 'AccountScreen',
  );
  expect(accountScreen.props.options.title).toBe('tabs.account');

  const settingsAction = accountScreen.props.options.headerRight();
  expect(settingsAction.props.accessibilityLabel).toBe('settings.title');
  act(() => settingsAction.props.onPress());
  expect(
    (jest.requireMock('expo-router') as { mockNavigate: jest.Mock })
      .mockNavigate,
  ).toHaveBeenCalledWith('/(tabs)/(account)/SettingsScreen');

  const settingsScreen = screen!.root.find(
    (instance) =>
      String(instance.type) === 'StackScreenHost' &&
      instance.props.name === 'SettingsScreen',
  );
  expect(settingsScreen.props.options.title).toBe('settings.title');

  act(() => screen!.unmount());
});
