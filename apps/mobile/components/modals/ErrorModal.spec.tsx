import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { ErrorModal } from './ErrorModal';

import { ERRORS_INITIAL, setErrors } from '@/state/slices/generalSlice';
import type { Error as AppError } from '@/types/errors';

const mockDispatch = jest.fn();
let mockErrors: AppError[] | null = [];
const mockLogInfo = jest.fn();

jest.mock('@/state/store', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: () => mockErrors,
}));

jest.mock('@/utils/logging', () => ({
  logInfo: (...args: unknown[]) => mockLogInfo(...args),
}));

jest.mock('react-native', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  return {
    FlatList: ({
      data,
      keyExtractor,
      renderItem,
    }: {
      data: AppError[];
      keyExtractor: (item: AppError, index: number) => string;
      renderItem: (args: { item: AppError; index: number }) => React.ReactNode;
    }) =>
      mockReact.createElement(
        'FlatListHost',
        null,
        data.map((item, index) =>
          mockReact.createElement(
            'FlatListItemHost',
            { key: keyExtractor(item, index) },
            renderItem({ item, index }),
          ),
        ),
      ),
  };
});

jest.mock('theme-aware-expo-58', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: import('react').ReactNode }) =>
      mockReact.createElement(name, props, children);

  return {
    ThemedModal: createHost('ThemedModalHost'),
    ThemeAwareButton: createHost('ThemeAwareButtonHost'),
  };
});

jest.mock('@/components/ui/hstack', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  return {
    HStack: ({
      children,
      ...props
    }: Record<string, unknown> & { children?: import('react').ReactNode }) =>
      mockReact.createElement('HStackHost', props, children),
  };
});

describe('ErrorModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockErrors = [];
  });

  it('deduplicates errors, logs requested details, and clears on confirmation', () => {
    mockErrors = [
      { message: 'same', stack: 'stack', statusCode: 500, code: 'E' },
      { message: 'same', stack: 'duplicate' },
      {
        message: 'nested',
        error: { message: 'nested fallback', name: 'NestedError', code: 'N' },
      },
      { message: '' },
    ];

    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(<ErrorModal />);
    });

    const modal = screen.root.findByType('ThemedModalHost' as never);
    expect(modal.props.isVisible).toBe(true);

    const buttons = screen.root.findAll(
      (instance) => String(instance.type) === 'ThemeAwareButtonHost',
    );
    expect(buttons.map((button) => button.props.children)).toEqual([
      '1). same',
      '2). nested',
    ]);

    act(() => buttons[0].props.onPress());
    expect(mockLogInfo).toHaveBeenCalledWith(
      'error_details_requested',
      expect.objectContaining({
        code: 'E',
        hasMessage: true,
        hasStackTrace: true,
        name: undefined,
        statusCode: 500,
      }),
    );
    act(() => buttons[1].props.onPress());
    expect(mockLogInfo).toHaveBeenLastCalledWith(
      'error_details_requested',
      expect.objectContaining({
        code: 'N',
        hasMessage: true,
        name: 'NestedError',
      }),
    );

    act(() => modal.props.confirmButton.onPress());
    expect(mockDispatch).toHaveBeenCalledWith(setErrors(ERRORS_INITIAL));
    act(() => screen.unmount());
  });

  it('hides the modal when the selector does not return an error list', () => {
    mockErrors = null;
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(<ErrorModal />);
    });

    expect(
      screen.root.findByType('ThemedModalHost' as never).props.isVisible,
    ).toBe(false);
    act(() => screen.unmount());
  });
});
