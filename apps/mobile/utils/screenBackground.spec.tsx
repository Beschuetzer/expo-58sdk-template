import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import {
  ScreenBackgroundProvider,
  useScreenBackground,
} from './screenBackground';

import { logError } from '@/utils/logging';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('@/utils/logging', () => ({
  logError: jest.fn(),
}));

function ScreenBackgroundProbe({
  customColor = '#123abc',
}: {
  customColor?: string;
}) {
  const {
    screenBackground,
    screenBackgroundColor,
    customScreenBackgroundColor,
    setScreenBackground,
    setScreenBackgroundColor,
    setCustomScreenBackgroundColor,
  } = useScreenBackground();

  return (
    <>
      <Text
        testID="screen-background"
        onPress={() => setScreenBackground('classic')}
      >
        {screenBackground}
      </Text>
      <Text
        testID="screen-background-color"
        onPress={() => setScreenBackgroundColor('sage')}
      >
        {screenBackgroundColor}
      </Text>
      <Text
        testID="screen-background-custom-color"
        onPress={() => setCustomScreenBackgroundColor(customColor)}
      >
        {customScreenBackgroundColor}
      </Text>
    </>
  );
}

describe('ScreenBackgroundProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(AsyncStorage.getItem).mockResolvedValue(null);
    jest.mocked(AsyncStorage.setItem).mockResolvedValue(undefined);
  });

  it('restores and persists the background choice and color', async () => {
    jest
      .mocked(AsyncStorage.getItem)
      .mockImplementation((key) =>
        Promise.resolve(
          key === '@mobile/screen-background'
            ? 'futuristic'
            : key === '@mobile/screen-background-color'
              ? 'sage'
              : null,
        ),
      );

    let screen!: renderer.ReactTestRenderer;
    await act(async () => {
      screen = renderer.create(
        <ScreenBackgroundProvider>
          <ScreenBackgroundProbe />
        </ScreenBackgroundProvider>,
      );
      await Promise.resolve();
    });

    const backgroundProbe = () =>
      screen.root.findByProps({ testID: 'screen-background' });
    const colorProbe = () =>
      screen.root.findByProps({ testID: 'screen-background-color' });
    expect(backgroundProbe().props.children).toBe('futuristic');
    expect(colorProbe().props.children).toBe('sage');

    await act(async () => {
      backgroundProbe().props.onPress();
      colorProbe().props.onPress();
      await Promise.resolve();
    });

    expect(backgroundProbe().props.children).toBe('classic');
    expect(colorProbe().props.children).toBe('sage');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@mobile/screen-background',
      'classic',
    );
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@mobile/screen-background-color',
      'sage',
    );

    act(() => screen.unmount());
  });

  it('ignores stored values outside the supported options', async () => {
    jest
      .mocked(AsyncStorage.getItem)
      .mockResolvedValue('unsupported-background');

    let screen!: renderer.ReactTestRenderer;
    await act(async () => {
      screen = renderer.create(
        <ScreenBackgroundProvider>
          <ScreenBackgroundProbe />
        </ScreenBackgroundProvider>,
      );
      await Promise.resolve();
    });

    expect(
      screen.root.findByProps({ testID: 'screen-background' }).props.children,
    ).toBe('none');
    expect(
      screen.root.findByProps({ testID: 'screen-background-color' }).props
        .children,
    ).toBe('cream');

    act(() => screen.unmount());
  });

  it('restores and persists a custom background color', async () => {
    jest
      .mocked(AsyncStorage.getItem)
      .mockImplementation((key) =>
        Promise.resolve(
          key === '@mobile/screen-background-color'
            ? 'custom'
            : key === '@mobile/screen-background-custom-color'
              ? '#abc123'
              : null,
        ),
      );

    let screen!: renderer.ReactTestRenderer;
    await act(async () => {
      screen = renderer.create(
        <ScreenBackgroundProvider>
          <ScreenBackgroundProbe />
        </ScreenBackgroundProvider>,
      );
      await Promise.resolve();
    });

    const colorProbe = () =>
      screen.root.findByProps({ testID: 'screen-background-color' });
    const customColorProbe = () =>
      screen.root.findByProps({ testID: 'screen-background-custom-color' });

    expect(colorProbe().props.children).toBe('custom');
    expect(customColorProbe().props.children).toBe('#ABC123');

    await act(async () => {
      customColorProbe().props.onPress();
      await Promise.resolve();
    });

    expect(colorProbe().props.children).toBe('custom');
    expect(customColorProbe().props.children).toBe('#123ABC');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@mobile/screen-background-color',
      'custom',
    );
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@mobile/screen-background-custom-color',
      '#123ABC',
    );

    act(() => screen.unmount());
  });

  it('provides defaults and no-op setters outside the provider', () => {
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(<ScreenBackgroundProbe />);
    });

    const backgroundProbe = () =>
      screen.root.findByProps({ testID: 'screen-background' });
    const colorProbe = () =>
      screen.root.findByProps({ testID: 'screen-background-color' });
    const customColorProbe = () =>
      screen.root.findByProps({ testID: 'screen-background-custom-color' });

    expect(backgroundProbe().props.children).toBe('none');
    expect(colorProbe().props.children).toBe('cream');
    expect(customColorProbe().props.children).toBe('#F6F0E5');

    act(() => {
      backgroundProbe().props.onPress();
      colorProbe().props.onPress();
      customColorProbe().props.onPress();
    });

    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    act(() => screen.unmount());
  });

  it('preserves choices made before stored preferences finish loading', async () => {
    const pendingLoads = new Map<string, (value: string | null) => void>();
    jest.mocked(AsyncStorage.getItem).mockImplementation(
      (key) =>
        new Promise((resolve) => {
          pendingLoads.set(key, (value) => resolve(value));
        }),
    );

    let screen!: renderer.ReactTestRenderer;
    await act(async () => {
      screen = renderer.create(
        <ScreenBackgroundProvider>
          <ScreenBackgroundProbe />
        </ScreenBackgroundProvider>,
      );
      await Promise.resolve();
    });

    expect(pendingLoads.size).toBe(3);
    const backgroundProbe = () =>
      screen.root.findByProps({ testID: 'screen-background' });
    const colorProbe = () =>
      screen.root.findByProps({ testID: 'screen-background-color' });

    await act(async () => {
      backgroundProbe().props.onPress();
      colorProbe().props.onPress();
      pendingLoads.get('@mobile/screen-background')?.('futuristic');
      pendingLoads.get('@mobile/screen-background-color')?.('rose');
      pendingLoads.get('@mobile/screen-background-custom-color')?.('#abc123');
      await Promise.resolve();
    });

    expect(backgroundProbe().props.children).toBe('classic');
    expect(colorProbe().props.children).toBe('sage');

    act(() => screen.unmount());
  });

  it('ignores malformed custom colors restored from storage', async () => {
    jest
      .mocked(AsyncStorage.getItem)
      .mockImplementation((key) =>
        Promise.resolve(
          key === '@mobile/screen-background-color'
            ? 'custom'
            : key === '@mobile/screen-background-custom-color'
              ? '#12345'
              : null,
        ),
      );

    let screen!: renderer.ReactTestRenderer;
    await act(async () => {
      screen = renderer.create(
        <ScreenBackgroundProvider>
          <ScreenBackgroundProbe />
        </ScreenBackgroundProvider>,
      );
      await Promise.resolve();
    });

    expect(
      screen.root.findByProps({ testID: 'screen-background-color' }).props
        .children,
    ).toBe('cream');
    expect(
      screen.root.findByProps({ testID: 'screen-background-custom-color' })
        .props.children,
    ).toBe('#F6F0E5');

    act(() => screen.unmount());
  });

  it('rejects invalid custom colors without persisting them', async () => {
    let screen!: renderer.ReactTestRenderer;
    await act(async () => {
      screen = renderer.create(
        <ScreenBackgroundProvider>
          <ScreenBackgroundProbe customColor="not-a-color" />
        </ScreenBackgroundProvider>,
      );
      await Promise.resolve();
    });

    await act(async () => {
      screen.root
        .findByProps({ testID: 'screen-background-custom-color' })
        .props.onPress();
      await Promise.resolve();
    });

    expect(
      screen.root.findByProps({ testID: 'screen-background-color' }).props
        .children,
    ).toBe('cream');
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    expect(logError).toHaveBeenCalledWith(
      'screen_background_custom_color_invalid',
      { screenBackgroundColor: 'not-a-color' },
    );

    act(() => screen.unmount());
  });

  it('logs storage load failures', async () => {
    const error = new Error('Storage unavailable');
    jest.mocked(AsyncStorage.getItem).mockRejectedValue(error);

    let screen!: renderer.ReactTestRenderer;
    await act(async () => {
      screen = renderer.create(
        <ScreenBackgroundProvider>
          <ScreenBackgroundProbe />
        </ScreenBackgroundProvider>,
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(logError).toHaveBeenCalledWith('screen_background_load_failed', {
      error,
    });
    expect(logError).toHaveBeenCalledWith(
      'screen_background_color_load_failed',
      { error },
    );

    act(() => screen.unmount());
  });

  it('logs storage save failures', async () => {
    const error = new Error('Storage unavailable');
    jest.mocked(AsyncStorage.setItem).mockRejectedValue(error);

    let screen!: renderer.ReactTestRenderer;
    await act(async () => {
      screen = renderer.create(
        <ScreenBackgroundProvider>
          <ScreenBackgroundProbe />
        </ScreenBackgroundProvider>,
      );
      await Promise.resolve();
    });

    await act(async () => {
      screen.root.findByProps({ testID: 'screen-background' }).props.onPress();
      screen.root
        .findByProps({ testID: 'screen-background-color' })
        .props.onPress();
      screen.root
        .findByProps({ testID: 'screen-background-custom-color' })
        .props.onPress();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(logError).toHaveBeenCalledWith('screen_background_save_failed', {
      error,
      screenBackground: 'classic',
    });
    expect(logError).toHaveBeenCalledWith(
      'screen_background_color_save_failed',
      { error, screenBackgroundColor: 'sage' },
    );
    expect(logError).toHaveBeenCalledWith(
      'screen_background_color_save_failed',
      { error, screenBackgroundColor: 'custom' },
    );
    expect(logError).toHaveBeenCalledWith(
      'screen_background_custom_color_save_failed',
      { error, screenBackgroundColor: '#123ABC' },
    );

    act(() => screen.unmount());
  });
});
