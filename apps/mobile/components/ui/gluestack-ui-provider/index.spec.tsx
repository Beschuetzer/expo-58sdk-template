import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { colors, config } from './config';
import { GluestackUIProvider as NativeGluestackUIProvider } from './index';
import { script } from './script';
import { useCalendarTheme, useGluestackColors } from './useGluestackColors';

let mockColorScheme: 'light' | 'dark' = 'light';
const mockSetColorScheme = jest.fn();

jest.mock('nativewind', () => ({
  useColorScheme: () => ({
    colorScheme: mockColorScheme,
    setColorScheme: mockSetColorScheme,
  }),
  vars: (value: object) => value,
}));

jest.mock('@gluestack-ui/core/overlay/creator', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  return {
    OverlayProvider: ({ children }: { children?: import('react').ReactNode }) =>
      mockReact.createElement('OverlayProviderHost', null, children),
  };
});

jest.mock('@gluestack-ui/core/toast/creator', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  return {
    ToastProvider: ({ children }: { children?: import('react').ReactNode }) =>
      mockReact.createElement('ToastProviderHost', null, children),
  };
});

jest.mock('@gluestack-ui/utils/nativewind-utils', () => ({
  setFlushStyles: jest.fn(),
}));

jest.mock('react-native', () => ({
  View: 'ViewHost',
  AccessibilityInfo: {
    addEventListener: jest.fn(),
    isReduceMotionEnabled: () => Promise.resolve(false),
  },
  AppState: {
    addEventListener: jest.fn(),
    currentState: 'active',
  },
  Dimensions: {
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
    get: jest.fn(() => ({ height: 844, scale: 1, width: 390, fontScale: 1 })),
  },
  Appearance: {
    addChangeListener: jest.fn(() => ({ remove: jest.fn() })),
    getColorScheme: jest.fn(() => 'light'),
    setColorScheme: jest.fn(),
  },
  Platform: {
    constants: { reactNativeVersion: { minor: 88 } },
    OS: 'ios',
  },
}));

const { GluestackUIProvider: WebGluestackUIProvider } =
  jest.requireActual<typeof import('./index.web')>('./index.web');

function ColorProbe() {
  return React.createElement('ColorsHost', {
    calendar: useCalendarTheme(),
    colors: useGluestackColors(),
  });
}

function installBrowserGlobals() {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const previousDocument = Object.getOwnPropertyDescriptor(
    globalThis,
    'document',
  );
  const head = {
    appendChild: jest.fn(),
    querySelector: jest.fn().mockReturnValue(null),
  };
  const documentElement = {
    classList: {
      add: jest.fn(),
      remove: jest.fn(),
    },
    querySelector: jest.fn().mockReturnValue(head),
    style: { colorScheme: '' },
  };
  const styleElement = {
    appendChild: jest.fn(),
    id: '',
    innerHTML: '',
  };
  const documentMock = {
    createElement: jest.fn(() => styleElement),
    createTextNode: jest.fn(() => ({})),
    documentElement,
  };
  let onMediaChange: ((event: { matches: boolean }) => void) | undefined;
  const media = {
    addListener: jest.fn((callback: (event: { matches: boolean }) => void) => {
      onMediaChange = callback;
    }),
    matches: true,
    removeListener: jest.fn(),
  };
  const windowMock = {
    matchMedia: jest.fn(() => media),
  };

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: windowMock,
  });
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: documentMock,
  });

  return {
    documentElement,
    documentMock,
    head,
    media,
    onMediaChange: () => onMediaChange,
    restore() {
      if (previousWindow) {
        Object.defineProperty(globalThis, 'window', previousWindow);
      } else {
        Reflect.deleteProperty(globalThis, 'window');
      }
      if (previousDocument) {
        Object.defineProperty(globalThis, 'document', previousDocument);
      } else {
        Reflect.deleteProperty(globalThis, 'document');
      }
    },
    styleElement,
    windowMock,
  };
}

describe('Gluestack UI theme providers', () => {
  beforeEach(() => {
    mockColorScheme = 'light';
    mockSetColorScheme.mockClear();
  });

  it('converts configured palettes and provides a calendar theme per scheme', () => {
    expect(colors.light['--background']).toBe('255 255 255');
    expect(colors.dark['--background']).toBe('0 0 0');
    expect(config.light).toEqual(colors.light);

    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(<ColorProbe />);
    });
    const palette = screen.root.find(
      (node) => String(node.type) === 'ColorsHost',
    ).props;
    expect(palette.colors.background).toBe('#ffffff');
    expect(palette.calendar.calendarBackground).toBe('#ffffff');
    expect(palette.calendar.selectedDayBackgroundColor).toBe(
      palette.colors.primary,
    );
    act(() => screen.unmount());

    mockColorScheme = 'dark';
    act(() => {
      screen = renderer.create(<ColorProbe />);
    });
    const darkPalette = screen.root.find(
      (node) => String(node.type) === 'ColorsHost',
    ).props;
    expect(darkPalette.colors.background).toBe('#000000');
    expect(darkPalette.calendar.backgroundColor).toBe('#000000');
    expect(darkPalette.calendar.textSectionTitleColor).toBe(
      darkPalette.colors.mutedForeground,
    );
    act(() => screen.unmount());
  });

  it('falls back to default calendar colors for incomplete palettes', () => {
    jest.doMock('./config', () => ({
      colors: {
        dark: { plain: '1 2 3' },
        light: { plain: '3 3 3' },
      },
    }));

    try {
      jest.isolateModules(() => {
        const colorHooks =
          require('./useGluestackColors') as typeof import('./useGluestackColors');
        function IncompleteColorProbe() {
          return React.createElement('IncompleteColorsHost', {
            calendar: colorHooks.useCalendarTheme(),
            colors: colorHooks.useGluestackColors(),
          });
        }

        let screen!: renderer.ReactTestRenderer;
        act(() => {
          screen = renderer.create(<IncompleteColorProbe />);
        });
        const palette = screen.root.find(
          (node) => String(node.type) === 'IncompleteColorsHost',
        ).props;

        expect(palette.colors).toEqual({ plain: '#030303' });
        expect(palette.calendar).toEqual({
          backgroundColor: '#ffffff',
          calendarBackground: '#ffffff',
          textSectionTitleColor: '#6b6b6b',
          selectedDayBackgroundColor: '#171717',
          selectedDayTextColor: '#fafafa',
          todayTextColor: '#171717',
          todayBackgroundColor: '#f7f7f7',
          dayTextColor: '#0a0a0a',
          textDisabledColor: '#6b6b6b',
          dotColor: '#171717',
          selectedDotColor: '#fafafa',
          arrowColor: '#0a0a0a',
          monthTextColor: '#0a0a0a',
          indicatorColor: '#171717',
        });
        act(() => screen.unmount());
      });
    } finally {
      jest.dontMock('./config');
    }
  });

  it('applies native provider modes and forwards custom styles', () => {
    mockColorScheme = 'dark';
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <NativeGluestackUIProvider mode="dark" style={{ minHeight: 200 }}>
          <NativeChild />
        </NativeGluestackUIProvider>,
      );
    });

    expect(mockSetColorScheme).toHaveBeenCalledWith('dark');
    expect(
      screen.root.find((node) => String(node.type) === 'ViewHost').props.style,
    ).toEqual([
      config.dark,
      { flex: 1, height: '100%', width: '100%' },
      { minHeight: 200 },
    ]);
    expect(
      screen.root.findAll(
        (node) => String(node.type) === 'OverlayProviderHost',
      ),
    ).toHaveLength(1);
    act(() => screen.unmount());
  });

  it('uses a layout effect when loaded with browser globals', () => {
    const browser = installBrowserGlobals();
    try {
      jest.isolateModules(() => {
        const isolatedReact = require('react') as typeof React;
        const { useSafeLayoutEffect } =
          require('./index.web') as typeof import('./index.web');

        expect(useSafeLayoutEffect).toBe(isolatedReact.useLayoutEffect);
      });
    } finally {
      browser.restore();
    }
  });

  it('injects browser variables and follows system color mode changes', async () => {
    const browser = installBrowserGlobals();
    let screen!: renderer.ReactTestRenderer;
    try {
      await act(async () => {
        screen = renderer.create(
          <WebGluestackUIProvider mode="dark">
            <NativeChild />
          </WebGluestackUIProvider>,
        );
        await Promise.resolve();
      });

      expect(browser.documentElement.classList.add).toHaveBeenCalledWith(
        'dark',
      );
      expect(browser.documentElement.classList.remove).toHaveBeenCalledWith(
        'light',
      );
      expect(browser.documentElement.style.colorScheme).toBe('dark');
      expect(browser.documentMock.createElement).toHaveBeenCalledWith('style');
      expect(browser.styleElement.id).toBe('nativewind-style');
      expect(browser.styleElement.innerHTML).toContain('.dark');
      expect(browser.head.appendChild).toHaveBeenCalledWith(
        browser.styleElement,
      );

      act(() => screen.unmount());

      await act(async () => {
        screen = renderer.create(
          <WebGluestackUIProvider mode="system">
            <NativeChild />
          </WebGluestackUIProvider>,
        );
        await Promise.resolve();
      });
      expect(browser.media.addListener).toHaveBeenCalledTimes(1);
      act(() => browser.onMediaChange()?.({ matches: true }));
      expect(browser.documentElement.classList.add).toHaveBeenLastCalledWith(
        'dark',
      );
      expect(browser.documentElement.style.colorScheme).toBe('dark');
      act(() => browser.onMediaChange()?.({ matches: false }));
      expect(browser.documentElement.classList.add).toHaveBeenLastCalledWith(
        'light',
      );
      expect(browser.documentElement.style.colorScheme).toBe('light');

      act(() => screen.unmount());
      expect(browser.media.removeListener).toHaveBeenCalledTimes(1);
    } finally {
      browser.restore();
    }
  });

  it('defaults to light mode and reuses an existing style element', async () => {
    const browser = installBrowserGlobals();
    browser.head.querySelector.mockReturnValue({ id: 'nativewind-style' });
    let screen!: renderer.ReactTestRenderer;
    try {
      await act(async () => {
        screen = renderer.create(
          <WebGluestackUIProvider>
            <NativeChild />
          </WebGluestackUIProvider>,
        );
        await Promise.resolve();
      });

      expect(browser.documentElement.classList.add).toHaveBeenCalledWith(
        'light',
      );
      expect(browser.documentElement.classList.remove).toHaveBeenCalledWith(
        'dark',
      );
      expect(browser.documentMock.createElement).not.toHaveBeenCalled();
      expect(browser.head.appendChild).not.toHaveBeenCalled();
      act(() => screen.unmount());
    } finally {
      browser.restore();
    }
  });

  it('skips DOM updates when the document element is missing', async () => {
    const browser = installBrowserGlobals();
    Object.defineProperty(browser.documentMock, 'documentElement', {
      value: null,
    });
    let screen!: renderer.ReactTestRenderer;
    try {
      await act(async () => {
        screen = renderer.create(
          <WebGluestackUIProvider mode="dark">
            <NativeChild />
          </WebGluestackUIProvider>,
        );
        await Promise.resolve();
      });

      expect(browser.documentMock.createElement).not.toHaveBeenCalled();
      act(() => screen.unmount());
    } finally {
      browser.restore();
    }
  });

  it('does not inject styles without a browser window or head element', async () => {
    const browser = installBrowserGlobals();
    Reflect.deleteProperty(globalThis, 'window');
    let screen!: renderer.ReactTestRenderer;
    try {
      await act(async () => {
        screen = renderer.create(
          <WebGluestackUIProvider mode="dark">
            <NativeChild />
          </WebGluestackUIProvider>,
        );
        await Promise.resolve();
      });

      expect(browser.documentElement.classList.add).toHaveBeenCalledWith(
        'dark',
      );
      expect(browser.documentMock.createElement).not.toHaveBeenCalled();
      act(() => screen.unmount());

      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: browser.windowMock,
      });
      browser.documentElement.querySelector.mockReturnValue(null);
      await act(async () => {
        screen = renderer.create(
          <WebGluestackUIProvider mode="dark">
            <NativeChild />
          </WebGluestackUIProvider>,
        );
        await Promise.resolve();
      });
      expect(browser.documentMock.createElement).toHaveBeenCalledWith('style');
      expect(browser.head.appendChild).not.toHaveBeenCalled();
      act(() => screen.unmount());
    } finally {
      browser.restore();
    }
  });

  it('updates browser color mode and reports failures from the inline script', () => {
    const browser = installBrowserGlobals();
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    try {
      script('system');
      expect(browser.documentElement.classList.add).toHaveBeenCalledWith(
        'dark',
      );
      expect(browser.documentElement.style.colorScheme).toBe('dark');

      browser.media.matches = false;
      script('system');
      expect(browser.documentElement.classList.add).toHaveBeenLastCalledWith(
        'light',
      );

      const error = new Error('DOM update failed');
      browser.documentElement.classList.add.mockImplementationOnce(() => {
        throw error;
      });
      script('dark');
      expect(consoleError).toHaveBeenCalledWith(error);
    } finally {
      consoleError.mockRestore();
      browser.restore();
    }
  });
});

function NativeChild() {
  return React.createElement('NativeChildHost');
}
