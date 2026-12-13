import React from 'react';
import renderer, { act } from 'react-test-renderer';

import HomeStackLayout, {
  unstable_settings,
} from '../app/(tabs)/(home)/_layout';

jest.mock('expo-router', () => {
  const React = jest.requireActual('react') as typeof import('react');
  const Stack = Object.assign(
    ({ children, ...props }: Record<string, unknown>) =>
      React.createElement('StackHost', props, children as React.ReactNode),
    {
      Screen: (props: Record<string, unknown>) =>
        React.createElement('StackScreenHost', props),
    },
  );

  return { Stack };
});

jest.mock('@/components/hooks/useClientOnlyValue', () => ({
  useClientOnlyValue: (_server: unknown, client: unknown) => client,
}));

jest.mock('@/components/hooks/useColorScheme', () => ({
  useColorScheme: () => 'light',
}));

jest.mock('@/utils/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

describe('HomeStackLayout', () => {
  it('registers only the home screen in the home stack', () => {
    expect(unstable_settings.anchor).toBe('index');

    let screen: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(<HomeStackLayout />);
    });

    const stackScreens = screen!.root.findAll(
      (instance) => String(instance.type) === 'StackScreenHost',
    );
    expect(stackScreens).toHaveLength(1);
    expect(stackScreens[0].props.name).toBe('index');
    expect(stackScreens[0].props.options.headerShown).toBe(true);
    expect(stackScreens[0].props.options.title).toBe('tabs.home');

    act(() => screen!.unmount());
  });
});
