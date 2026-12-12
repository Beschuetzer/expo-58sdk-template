import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Input } from '../src/input';

jest.mock('@gluestack-ui/core/input/creator', () => {
  const React = jest.requireActual<typeof import('react')>('react');

  return {
    createInput: () => {
      const InputRoot = React.forwardRef(
        (props: Record<string, unknown>, ref: React.ForwardedRef<unknown>) =>
          React.createElement('InputRootHost', { ...props, ref }),
      );

      return Object.assign(InputRoot, {
        Icon: 'InputIconHost',
        Input: 'InputFieldHost',
        Slot: 'InputSlotHost',
      });
    },
  };
});

jest.mock('@gluestack-ui/utils/nativewind-utils', () => ({
  tva:
    ({ base }: { base: string }) =>
    ({ class: className }: { class?: string } = {}) =>
      [base, className].filter(Boolean).join(' '),
  withStyleContext: (component: unknown) => component,
}));

jest.mock('../src/icon', () => ({
  UIIcon: 'InputIconHost',
}));

describe('Input', () => {
  it('uses the theme background for its light surface and keeps its dark surface', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<Input />);
    });
    const inputRoot = tree.root.find(
      (instance) => String(instance.type) === 'InputRootHost',
    );
    const className = inputRoot.props.className as string;

    expect(className).toContain('bg-background');
    expect(className).toContain('dark:bg-input/30');
    expect(className).not.toContain('bg-transparent');

    act(() => tree.unmount());
  });
});
