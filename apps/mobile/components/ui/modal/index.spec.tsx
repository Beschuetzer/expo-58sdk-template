import React from 'react';
import renderer, { act } from 'react-test-renderer';

import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
} from './index';

jest.mock('react-native', () => ({
  TouchableOpacity: 'TouchableOpacityHost',
  View: 'ViewHost',
}));

jest.mock('react-native-gesture-handler', () => ({
  ScrollView: 'GestureHandlerScrollViewHost',
}));

jest.mock('react-native-reanimated', () => {
  const animation = {
    duration: () => animation,
    easing: () => animation,
    withInitialValues: () => animation,
  };

  return {
    __esModule: true,
    default: { createAnimatedComponent: (component: unknown) => component },
    Easing: { linear: jest.fn() },
    FadeIn: animation,
    FadeOut: animation,
    ZoomIn: animation,
    ZoomOut: animation,
  };
});

jest.mock('@gluestack-ui/utils/nativewind-utils', () => ({
  tva: () => () => 'style',
  useStyleContext: () => ({ size: 'md' }),
  withStyleContext: (component: unknown) => component,
}));

jest.mock('nativewind', () => ({
  cssInterop: jest.fn(),
}));

jest.mock('@gluestack-ui/core/modal/creator', () => {
  const React = jest.requireActual('react') as typeof import('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(name, props, children);

  return {
    createModal: (components: Record<string, unknown>) =>
      Object.assign(createHost('ModalHost'), {
        Backdrop: createHost('ModalBackdropHost'),
        Body: components.Body,
        CloseButton: createHost('ModalCloseButtonHost'),
        Content: createHost('ModalContentHost'),
        Footer: createHost('ModalFooterHost'),
        Header: createHost('ModalHeaderHost'),
      }),
  };
});

describe('ModalBody', () => {
  it('allows scrolling by default', () => {
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(<ModalBody>Scrollable content</ModalBody>);
    });

    const body = screen.root.find(
      (instance) => String(instance.type) === 'GestureHandlerScrollViewHost',
    );
    expect(body.props.scrollEnabled).not.toBe(false);

    act(() => screen.unmount());
  });

  it('preserves an explicit scrollEnabled override', () => {
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <ModalBody scrollEnabled={false}>Static content</ModalBody>,
      );
    });

    expect(
      screen.root.find(
        (instance) => String(instance.type) === 'GestureHandlerScrollViewHost',
      ).props.scrollEnabled,
    ).toBe(false);

    act(() => screen.unmount());
  });
});

describe('Modal', () => {
  it('renders the styled modal parts and applies the requested sizes', () => {
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <>
          <Modal />
          <Modal size="lg">
            <ModalBackdrop />
            <ModalContent size="sm">
              <ModalHeader />
              <ModalBody>Dialog content</ModalBody>
              <ModalFooter />
              <ModalCloseButton />
            </ModalContent>
          </Modal>
        </>,
      );
    });

    const modalRoots = screen.root.findAll(
      (instance) => String(instance.type) === 'ModalHost',
    );
    expect(modalRoots).toHaveLength(2);
    expect(modalRoots[0].props.context).toEqual({ size: 'md' });
    expect(modalRoots[1].props.context).toEqual({ size: 'lg' });
    expect(
      screen.root.findAll(
        (instance) => String(instance.type) === 'ModalBackdropHost',
      ),
    ).toHaveLength(1);
    expect(
      screen.root.findAll(
        (instance) => String(instance.type) === 'ModalContentHost',
      ),
    ).toHaveLength(1);
    expect(
      screen.root.findAll(
        (instance) => String(instance.type) === 'ModalHeaderHost',
      ),
    ).toHaveLength(1);
    expect(
      screen.root.findAll(
        (instance) => String(instance.type) === 'ModalFooterHost',
      ),
    ).toHaveLength(1);
    expect(
      screen.root.findAll(
        (instance) => String(instance.type) === 'ModalCloseButtonHost',
      ),
    ).toHaveLength(1);

    act(() => screen.unmount());
  });
});
