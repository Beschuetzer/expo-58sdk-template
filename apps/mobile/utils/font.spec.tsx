import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { FontProvider, useFont } from './font';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

function FontProbe() {
  const { font, setFont } = useFont();

  return (
    <Text testID="font" onPress={() => setFont('codex')}>
      {font}
    </Text>
  );
}

describe('FontProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(AsyncStorage.getItem).mockResolvedValue(null);
    jest.mocked(AsyncStorage.setItem).mockResolvedValue(undefined);
  });

  it('loads a saved font and persists a user selection', async () => {
    jest.mocked(AsyncStorage.getItem).mockResolvedValue('kindred');
    let screen!: renderer.ReactTestRenderer;

    await act(async () => {
      screen = renderer.create(
        <FontProvider>
          <FontProbe />
        </FontProvider>,
      );
      await Promise.resolve();
    });

    const font = () => screen.root.findByProps({ testID: 'font' });
    expect(font().props.children).toBe('kindred');

    await act(async () => {
      font().props.onPress();
      await Promise.resolve();
    });

    expect(font().props.children).toBe('codex');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@mobile/font-family',
      'codex',
    );
    act(() => screen.unmount());
  });

  it('keeps the default for invalid stored values and storage failures', async () => {
    jest.mocked(AsyncStorage.getItem).mockResolvedValue('unknown-font');
    let screen!: renderer.ReactTestRenderer;

    await act(async () => {
      screen = renderer.create(
        <FontProvider>
          <FontProbe />
        </FontProvider>,
      );
      await Promise.resolve();
    });
    expect(screen.root.findByProps({ testID: 'font' }).props.children).toBe(
      'spaceMono',
    );
    act(() => screen.unmount());

    jest
      .mocked(AsyncStorage.getItem)
      .mockRejectedValue(new Error('read failed'));
    jest
      .mocked(AsyncStorage.setItem)
      .mockRejectedValue(new Error('write failed'));
    await act(async () => {
      screen = renderer.create(
        <FontProvider>
          <FontProbe />
        </FontProvider>,
      );
      await Promise.resolve();
    });
    await act(async () => {
      screen.root.findByProps({ testID: 'font' }).props.onPress();
      await Promise.resolve();
    });
    expect(screen.root.findByProps({ testID: 'font' }).props.children).toBe(
      'codex',
    );
    act(() => screen.unmount());
  });

  it('provides a safe default when used outside the provider', () => {
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(<FontProbe />);
    });

    expect(screen.root.findByProps({ testID: 'font' }).props.children).toBe(
      'spaceMono',
    );
    act(() => screen.root.findByProps({ testID: 'font' }).props.onPress());
    expect(screen.root.findByProps({ testID: 'font' }).props.children).toBe(
      'spaceMono',
    );
    act(() => screen.unmount());
  });
});
