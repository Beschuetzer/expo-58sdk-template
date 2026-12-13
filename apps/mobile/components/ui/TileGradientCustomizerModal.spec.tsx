import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { TileGradientCustomizerModal } from './TileGradientCustomizerModal';

import { DEFAULT_TILE_GRADIENT_SETTINGS } from '@/utils/tileGradient';

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: 'LinearGradientHost',
}));
jest.mock('reanimated-color-picker', () => {
  const React = jest.requireActual('react') as typeof import('react');
  return {
    __esModule: true,
    default: ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(
        'ColorPickerHost',
        props,
        children as React.ReactNode,
      ),
    HueSlider: 'ColorPickerHueSliderHost',
    Panel1: 'ColorPickerPanelHost',
  };
});
jest.mock('@/components/ui/ThemeAwareButton', () => ({
  ThemeAwareButton: 'ThemeAwareButtonHost',
}));
jest.mock('@/components/ui/ThemeAwareInput', () => ({
  ThemeAwareInput: 'ThemeAwareInputHost',
}));
jest.mock('@/components/ui/ThemeAwareText', () => ({
  ThemeAwareText: 'ThemeAwareTextHost',
}));
jest.mock('@/components/ui/ThemedModal', () => {
  const React = jest.requireActual('react') as typeof import('react');
  return {
    ThemedModal: ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(
        'ThemedModalHost',
        props,
        children as React.ReactNode,
      ),
  };
});
jest.mock('@/components/ui/hstack', () => ({ HStack: 'HStackHost' }));
jest.mock('@/components/ui/vstack', () => ({ VStack: 'VStackHost' }));
jest.mock('@/components/ui/useThemeAwareColors', () => ({
  useThemeAwareColors: () => ({ colorScheme: 'light' }),
}));
jest.mock('@/utils/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

describe('TileGradientCustomizerModal', () => {
  it('saves angle, colors, stop positions, and opacity', () => {
    const onSave = jest.fn();
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <TileGradientCustomizerModal
          initialSettings={DEFAULT_TILE_GRADIENT_SETTINGS}
          isVisible
          onCancel={jest.fn()}
          onSave={onSave}
        />,
      );
    });

    const input = (label: string) =>
      screen.root.find(
        (instance) =>
          String(instance.type) === 'ThemeAwareInputHost' &&
          instance.props.inputFieldProps.accessibilityLabel === label,
      );
    const colorPickers = () =>
      screen.root.findAll(
        (instance) => String(instance.type) === 'ColorPickerHost',
      );

    act(() => {
      input('tileSet.gradientAngle').props.onChangeText('90');
      input('tileSet.gradientOpacity').props.onChangeText('75');
      colorPickers()[0].props.onCompleteJS({ hex: '#1234566B' });
      colorPickers()[2].props.onCompleteJS({ hex: '#abcdefE6' });
      input('tileSet.gradientStartPosition').props.onChangeText('10');
      input('tileSet.gradientMiddlePosition').props.onChangeText('42');
      input('tileSet.gradientEndPosition').props.onChangeText('100');
    });
    expect(colorPickers()).toHaveLength(3);
    expect(
      screen.root.findAll(
        (instance) => String(instance.type) === 'ColorPickerPanelHost',
      ),
    ).toHaveLength(3);
    expect(
      screen.root.findAll(
        (instance) => String(instance.type) === 'ColorPickerHueSliderHost',
      ),
    ).toHaveLength(3);

    const modal = screen.root.find(
      (instance) => String(instance.type) === 'ThemedModalHost',
    );
    expect(modal.props.confirmButton.isEnabled).toBe(true);
    act(() => modal.props.confirmButton.onPress());

    expect(onSave).toHaveBeenCalledWith({
      angle: 90,
      colors: ['#123456', null, '#ABCDEF'],
      locations: [10, 42, 100],
      opacity: 75,
    });
    act(() => screen.unmount());
  });

  it('disables applying invalid or out-of-order stop positions', () => {
    const onSave = jest.fn();
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <TileGradientCustomizerModal
          initialSettings={DEFAULT_TILE_GRADIENT_SETTINGS}
          isVisible
          onCancel={jest.fn()}
          onSave={onSave}
        />,
      );
    });

    const middlePosition = screen.root.find(
      (instance) =>
        String(instance.type) === 'ThemeAwareInputHost' &&
        instance.props.inputFieldProps.accessibilityLabel ===
          'tileSet.gradientMiddlePosition',
    );
    act(() => middlePosition.props.onChangeText('0'));

    const modal = screen.root.find(
      (instance) => String(instance.type) === 'ThemedModalHost',
    );
    expect(modal.props.confirmButton.isEnabled).toBe(false);
    act(() => modal.props.confirmButton.onPress());
    expect(onSave).not.toHaveBeenCalled();

    act(() => screen.unmount());
  });

  it('rejects malformed values and restores default gradient settings', () => {
    const onSave = jest.fn();
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <TileGradientCustomizerModal
          initialSettings={DEFAULT_TILE_GRADIENT_SETTINGS}
          isVisible
          onCancel={jest.fn()}
          onSave={onSave}
        />,
      );
    });

    const input = (label: string) =>
      screen.root.find(
        (instance) =>
          String(instance.type) === 'ThemeAwareInputHost' &&
          instance.props.inputFieldProps.accessibilityLabel === label,
      );
    const modal = () =>
      screen.root.find(
        (instance) => String(instance.type) === 'ThemedModalHost',
      );
    const isApplyEnabled = () => modal().props.confirmButton.isEnabled;

    act(() =>
      input('tileSet.gradientAngle').props.onChangeText('not-a-number'),
    );
    expect(isApplyEnabled()).toBe(false);
    act(() => input('tileSet.gradientAngle').props.onChangeText('360'));
    expect(isApplyEnabled()).toBe(false);
    act(() => input('tileSet.gradientAngle').props.onChangeText('90'));
    act(() => input('tileSet.gradientOpacity').props.onChangeText('101'));
    expect(isApplyEnabled()).toBe(false);
    act(() => input('tileSet.gradientOpacity').props.onChangeText('75'));
    act(() => input('tileSet.gradientStartPosition').props.onChangeText('bad'));
    expect(isApplyEnabled()).toBe(false);
    act(() => input('tileSet.gradientStartPosition').props.onChangeText('0'));

    const colorPicker = screen.root.findAll(
      (instance) => String(instance.type) === 'ColorPickerHost',
    )[0];
    act(() => colorPicker.props.onCompleteJS({ hex: '#1234' }));
    expect(isApplyEnabled()).toBe(false);
    expect(
      screen.root
        .findAll((instance) => String(instance.type) === 'ThemeAwareTextHost')
        .map((instance) => instance.props.children),
    ).toContain('tileSet.gradientInputInvalid');

    const useDefaultColorButton = screen.root
      .findAll((instance) => String(instance.type) === 'ThemeAwareButtonHost')
      .find(
        (instance) =>
          instance.props.children === 'tileSet.gradientUseDefaultColor' &&
          instance.props.isDisabled === false,
      );
    if (!useDefaultColorButton) {
      throw new Error('Expected the edited color to be resettable');
    }
    act(() => useDefaultColorButton.props.onPress());
    expect(isApplyEnabled()).toBe(true);

    const resetButton = screen.root.find(
      (instance) =>
        String(instance.type) === 'ThemeAwareButtonHost' &&
        instance.props.children === 'tileSet.gradientReset',
    );
    act(() => resetButton.props.onPress());
    act(() => modal().props.confirmButton.onPress());
    expect(onSave).toHaveBeenCalledWith({
      angle: DEFAULT_TILE_GRADIENT_SETTINGS.angle,
      colors: DEFAULT_TILE_GRADIENT_SETTINGS.colors,
      locations: DEFAULT_TILE_GRADIENT_SETTINGS.locations,
      opacity: DEFAULT_TILE_GRADIENT_SETTINGS.opacity,
    });

    act(() => screen.unmount());
  });

  it('rejects a gradient end position equal to the middle position', () => {
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <TileGradientCustomizerModal
          initialSettings={DEFAULT_TILE_GRADIENT_SETTINGS}
          isVisible
          onCancel={jest.fn()}
          onSave={jest.fn()}
        />,
      );
    });

    const endPosition = screen.root.find(
      (instance) =>
        String(instance.type) === 'ThemeAwareInputHost' &&
        instance.props.inputFieldProps.accessibilityLabel ===
          'tileSet.gradientEndPosition',
    );
    act(() => endPosition.props.onChangeText('48'));

    const modal = screen.root.find(
      (instance) => String(instance.type) === 'ThemedModalHost',
    );
    expect(modal.props.confirmButton.isEnabled).toBe(false);

    act(() => screen.unmount());
  });

  it('updates preview geometry when the measured size changes', () => {
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <TileGradientCustomizerModal
          initialSettings={DEFAULT_TILE_GRADIENT_SETTINGS}
          isVisible
          onCancel={jest.fn()}
          onSave={jest.fn()}
        />,
      );
    });

    const angleInput = screen.root.find(
      (instance) =>
        String(instance.type) === 'ThemeAwareInputHost' &&
        instance.props.inputFieldProps.accessibilityLabel ===
          'tileSet.gradientAngle',
    );
    act(() => angleInput.props.onChangeText('45'));

    const gradient = () =>
      screen.root.find(
        (instance) => String(instance.type) === 'LinearGradientHost',
      );
    const initialEnd = gradient().props.end;
    act(() =>
      gradient().props.onLayout({
        nativeEvent: { layout: { height: 0, width: 0 } },
      }),
    );
    expect(gradient().props.end).toEqual(initialEnd);

    act(() =>
      gradient().props.onLayout({
        nativeEvent: { layout: { height: 100, width: 200 } },
      }),
    );
    expect(gradient().props.end).not.toEqual(initialEnd);

    act(() => screen.unmount());
  });

  it('preserves edits while hidden and reloads settings when shown', () => {
    const onCancel = jest.fn();
    const onSave = jest.fn();
    const initialSettings = {
      ...DEFAULT_TILE_GRADIENT_SETTINGS,
      angle: 12,
    };
    const updatedSettings = {
      ...DEFAULT_TILE_GRADIENT_SETTINGS,
      angle: 180,
    };
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <TileGradientCustomizerModal
          initialSettings={initialSettings}
          isVisible={false}
          onCancel={onCancel}
          onSave={onSave}
        />,
      );
    });

    const angleInput = () =>
      screen.root.find(
        (instance) =>
          String(instance.type) === 'ThemeAwareInputHost' &&
          instance.props.inputFieldProps.accessibilityLabel ===
            'tileSet.gradientAngle',
      );
    act(() => angleInput().props.onChangeText('45'));
    act(() => {
      screen.update(
        <TileGradientCustomizerModal
          initialSettings={updatedSettings}
          isVisible={false}
          onCancel={onCancel}
          onSave={onSave}
        />,
      );
    });
    expect(angleInput().props.value).toBe('45');

    act(() => {
      screen.update(
        <TileGradientCustomizerModal
          initialSettings={updatedSettings}
          isVisible
          onCancel={onCancel}
          onSave={onSave}
        />,
      );
    });
    expect(angleInput().props.value).toBe('180');

    act(() => screen.unmount());
  });
});
