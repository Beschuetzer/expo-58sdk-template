import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { ErrorBoundary } from './ErrorBoundary';

const mockReportDiagnostic = jest.fn();

jest.mock('@/utils/diagnostics', () => ({
  reportDiagnostic: (...args: unknown[]) => mockReportDiagnostic(...args),
}));

jest.mock('@/utils/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

jest.mock('react-native', () => ({
  ScrollView: 'ScrollViewHost',
  StyleSheet: {
    create: (styles: unknown) => styles,
  },
}));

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
    ThemeAwareText: createHost('ThemeAwareTextHost'),
    ThemeAwareView: createHost('ThemeAwareViewHost'),
  };
});

describe('ErrorBoundary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders children until a descendant throws', () => {
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <ErrorBoundary t={(key) => key}>
          <TextHost>healthy content</TextHost>
        </ErrorBoundary>,
      );
    });

    expect(
      screen.root.findByProps({ children: 'healthy content' }),
    ).toBeDefined();
    expect(mockReportDiagnostic).not.toHaveBeenCalled();
    act(() => screen.unmount());
  });

  it('reports the error and renders a translated fallback', () => {
    const error = new Error('render failed');
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    let screen!: renderer.ReactTestRenderer;

    try {
      act(() => {
        screen = renderer.create(
          <ErrorBoundary t={(key) => `translated:${key}`}>
            <ThrowError error={error} />
          </ErrorBoundary>,
        );
      });

      expect(mockReportDiagnostic).toHaveBeenCalledWith(
        error,
        expect.objectContaining({ source: 'ErrorBoundary' }),
      );
      expect(
        screen.root
          .findAll((instance) => String(instance.type) === 'ThemeAwareTextHost')
          .map((instance) => instance.props.children),
      ).toContain('translated:errors.errorBoundaryTitle');
      expect(
        screen.root
          .findAll((instance) => String(instance.type) === 'ThemeAwareTextHost')
          .map((instance) => instance.props.children),
      ).toContain('render failed');
    } finally {
      consoleError.mockRestore();
      screen?.unmount();
    }
  });
});

function TextHost({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

function ThrowError({ error }: { error: Error }): never {
  throw error;
}
