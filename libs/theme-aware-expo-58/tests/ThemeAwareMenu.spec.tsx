import React from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';

import { ThemeAwareMenu } from '../src/ThemeAwareMenu';

let mockColorScheme = 'light';

jest.mock('@expo/vector-icons/FontAwesome', () => {
  const React = jest.requireActual('react') as typeof import('react');

  return ({ name, ...props }: Record<string, unknown>) =>
    React.createElement(String(name), props);
});

jest.mock('@/components/ui/useThemeAwareColors', () => ({
  useThemeAwareColors: () => ({ colorScheme: mockColorScheme }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, right: 0, bottom: 24, left: 0 }),
}));

jest.mock('@/components/ui/useThemeAwareI18n', () => ({
  useThemeAwareI18n: () => ({
    t: (key: string) =>
      ({
        'menu.close': 'Close menu',
        'menu.moreActions': 'More menu actions',
        'menu.open': 'Open menu',
      })[key] ?? key,
  }),
}));

type PanResponderConfig = Parameters<typeof PanResponder.create>[0];
type PanResponderMoveHandler = NonNullable<
  PanResponderConfig['onMoveShouldSetPanResponder']
>;
type PanResponderEvent = Parameters<PanResponderMoveHandler>[0];
type PanResponderGestureState = Parameters<PanResponderMoveHandler>[1];

function capturePanResponderConfig() {
  let config: PanResponderConfig | undefined;
  const originalCreate = PanResponder.create.bind(PanResponder);
  jest.spyOn(PanResponder, 'create').mockImplementation((nextConfig) => {
    config = nextConfig;
    return originalCreate(nextConfig);
  });
  return () => config;
}

function createGestureState(
  dx: number,
  dy: number,
  vx = 0,
): PanResponderGestureState {
  return { dx, dy, vx } as PanResponderGestureState;
}

describe('ThemeAwareMenu', () => {
  let mountedTree: ReactTestRenderer | undefined;
  const originalPlatformDescriptor = Object.getOwnPropertyDescriptor(
    Platform,
    'OS',
  );

  afterEach(() => {
    if (mountedTree) {
      act(() => mountedTree?.unmount());
      mountedTree = undefined;
    }

    mockColorScheme = 'light';
    if (originalPlatformDescriptor) {
      Object.defineProperty(Platform, 'OS', originalPlatformDescriptor);
    }
    jest.restoreAllMocks();
  });

  it('renders a translated hamburger trigger and opens the drawer', () => {
    const onOpenChange = jest.fn();
    act(() => {
      mountedTree = renderer.create(
        <ThemeAwareMenu onOpenChange={onOpenChange}>
          <Text>Menu content</Text>
        </ThemeAwareMenu>,
      );
    });
    const tree = mountedTree;
    if (!tree) {
      throw new Error('Expected the menu renderer to be initialized.');
    }
    const trigger = tree.root.findByProps({ accessibilityLabel: 'Open menu' });

    expect(trigger.props.accessibilityState).toEqual({ expanded: false });

    act(() => {
      trigger.props.onPress();
    });

    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(tree.root.findByType(Modal).props.visible).toBe(true);
    expect(tree.root.findByType(Text).props.children).toBe('Menu content');
  });

  it('applies dark colors, width, and right-side positioning', () => {
    mockColorScheme = 'dark';
    act(() => {
      mountedTree = renderer.create(
        <ThemeAwareMenu
          darkBackground="#123456"
          darkBorderColor="#abcdef"
          darkIconColor="#fedcba"
          darkTextColor="#ffffff"
          open
          side="right"
          width={240}
        >
          <Text>Drawer content</Text>
        </ThemeAwareMenu>,
      );
    });
    const tree = mountedTree;
    if (!tree) {
      throw new Error('Expected the menu renderer to be initialized.');
    }
    const panel = tree.root
      .findAllByType(Animated.View)
      .find((instance) => Boolean(instance.props.accessibilityViewIsModal));

    expect(tree.root.findByType(Modal).props.visible).toBe(true);
    expect(panel).toBeDefined();
    const panelStyle = StyleSheet.flatten(panel?.props.style);

    expect(panelStyle?.right).toBe(0);
    expect(panelStyle?.width).toBe(240);
    expect(panelStyle?.backgroundColor).toBe('#123456');
    expect(panelStyle?.borderLeftColor).toBe('#abcdef');

    const trigger = tree.root.findByProps({ accessibilityLabel: 'Open menu' });
    expect(trigger.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: 'transparent' }),
      ]),
    );
  });

  it('supports a percentage width using the available viewport', () => {
    const viewportWidth = Dimensions.get('window').width;
    const availableWidth = viewportWidth > 0 ? viewportWidth : 320;
    act(() => {
      mountedTree = renderer.create(
        <ThemeAwareMenu defaultOpen width="100%">
          <Text>Drawer content</Text>
        </ThemeAwareMenu>,
      );
    });
    const tree = mountedTree;
    if (!tree) {
      throw new Error('Expected the menu renderer to be initialized.');
    }
    const panel = tree.root
      .findAllByType(Animated.View)
      .find((instance) => Boolean(instance.props.accessibilityViewIsModal));

    expect(StyleSheet.flatten(panel?.props.style)?.width).toBe(availableWidth);
  });

  it('rejects non-finite and negative menu widths', () => {
    expect(() =>
      renderer.create(
        <ThemeAwareMenu width={Number.NaN}>
          <Text>Drawer content</Text>
        </ThemeAwareMenu>,
      ),
    ).toThrow(RangeError);
    expect(() =>
      renderer.create(
        <ThemeAwareMenu width={-1}>
          <Text>Drawer content</Text>
        </ThemeAwareMenu>,
      ),
    ).toThrow(RangeError);
    expect(() =>
      renderer.create(
        <ThemeAwareMenu width="-1%">
          <Text>Drawer content</Text>
        </ThemeAwareMenu>,
      ),
    ).toThrow(RangeError);
  });

  it('keeps drawer content within the top and bottom system safe areas', () => {
    act(() => {
      mountedTree = renderer.create(
        <ThemeAwareMenu defaultOpen>
          <Text>Drawer content</Text>
        </ThemeAwareMenu>,
      );
    });
    const tree = mountedTree;
    if (!tree) {
      throw new Error('Expected the menu renderer to be initialized.');
    }
    const drawerContent = tree.root
      .findAllByType(View)
      .find(
        (instance) =>
          StyleSheet.flatten(instance.props.style)?.paddingTop === 24,
      );

    expect(StyleSheet.flatten(drawerContent?.props.style)).toEqual(
      expect.objectContaining({
        flex: 1,
        paddingBottom: 24,
        paddingTop: 24,
      }),
    );
  });

  it.each([
    { side: 'left' as const, closeDelta: -80, openDelta: 80 },
    { side: 'right' as const, closeDelta: 80, openDelta: -80 },
  ])(
    'closes the $side menu when swiped toward its edge',
    ({ side, closeDelta, openDelta }) => {
      const onOpenChange = jest.fn();
      const getPanResponderConfig = capturePanResponderConfig();
      act(() => {
        mountedTree = renderer.create(
          <ThemeAwareMenu defaultOpen onOpenChange={onOpenChange} side={side}>
            <Text>Drawer content</Text>
          </ThemeAwareMenu>,
        );
      });
      const tree = mountedTree;
      if (!tree) {
        throw new Error('Expected the menu renderer to be initialized.');
      }
      const panel = tree.root
        .findAllByType(Animated.View)
        .find((instance) => Boolean(instance.props.accessibilityViewIsModal));
      if (!panel) {
        throw new Error('Expected the drawer panel to be rendered.');
      }
      const config = getPanResponderConfig();
      if (
        !config?.onMoveShouldSetPanResponder ||
        !config.onPanResponderRelease
      ) {
        throw new Error('Expected swipe handlers to be configured.');
      }
      const event = {} as PanResponderEvent;

      expect(
        config.onMoveShouldSetPanResponder(
          event,
          createGestureState(openDelta, 0),
        ),
      ).toBe(false);
      expect(
        config.onMoveShouldSetPanResponder(
          event,
          createGestureState(closeDelta / 4, 60),
        ),
      ).toBe(false);
      expect(
        config.onMoveShouldSetPanResponder(
          event,
          createGestureState(closeDelta / 4, 0),
        ),
      ).toBe(true);
      expect(panel.props.onMoveShouldSetResponder).toEqual(
        expect.any(Function),
      );

      act(() => {
        config.onPanResponderRelease?.(
          event,
          createGestureState(closeDelta, 0),
        );
      });

      expect(onOpenChange).toHaveBeenCalledWith(false);
    },
  );

  it('closes on a quick flick toward the closing edge', () => {
    const onOpenChange = jest.fn();
    const getPanResponderConfig = capturePanResponderConfig();
    act(() => {
      mountedTree = renderer.create(
        <ThemeAwareMenu defaultOpen onOpenChange={onOpenChange} side="left">
          <Text>Drawer content</Text>
        </ThemeAwareMenu>,
      );
    });
    const tree = mountedTree;
    if (!tree) {
      throw new Error('Expected the menu renderer to be initialized.');
    }
    const panel = tree.root
      .findAllByType(Animated.View)
      .find((instance) => Boolean(instance.props.accessibilityViewIsModal));
    if (!panel) {
      throw new Error('Expected the drawer panel to be rendered.');
    }
    const config = getPanResponderConfig();
    if (!config?.onMoveShouldSetPanResponder || !config.onPanResponderRelease) {
      throw new Error('Expected swipe handlers to be configured.');
    }
    const event = {} as PanResponderEvent;
    const gestureState = createGestureState(-20, 0, -0.6);

    expect(config.onMoveShouldSetPanResponder(event, gestureState)).toBe(true);
    expect(panel.props.onResponderRelease).toEqual(expect.any(Function));
    act(() => {
      config.onPanResponderRelease?.(event, gestureState);
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('runs native quick actions and closes their action list', () => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      value: 'ios',
    });
    const onSelect = jest.fn();
    act(() => {
      mountedTree = renderer.create(
        <ThemeAwareMenu
          defaultOpen
          quickActions={[{ id: 'settings', label: 'Settings', onSelect }]}
        >
          <Text>Drawer content</Text>
        </ThemeAwareMenu>,
      );
    });
    const tree = mountedTree;
    if (!tree) {
      throw new Error('Expected the menu renderer to be initialized.');
    }
    const quickActionsTrigger = tree.root.findByProps({
      accessibilityLabel: 'More menu actions',
    });

    act(() => {
      quickActionsTrigger.props.onPress();
    });

    const header = tree.root.findAllByType(View).find((instance) => {
      const style = StyleSheet.flatten(instance.props.style);
      return style?.borderBottomWidth === StyleSheet.hairlineWidth;
    });
    const quickActionsPanel = tree.root.findAllByType(View).find((instance) => {
      const style = StyleSheet.flatten(instance.props.style);
      return style?.minWidth === 180;
    });

    expect(StyleSheet.flatten(header?.props.style)).toEqual(
      expect.objectContaining({ elevation: 1, zIndex: 1 }),
    );
    expect(StyleSheet.flatten(quickActionsPanel?.props.style)).toEqual(
      expect.objectContaining({
        backgroundColor: '#000',
        elevation: 12,
        zIndex: 2,
      }),
    );
    const actionLabel = tree.root
      .findAllByType(Text)
      .find((instance) => instance.props.children === 'Settings');
    expect(actionLabel?.props.style).toEqual({ color: '#fff' });

    const actionButton = tree.root.findByProps({
      accessibilityLabel: 'Settings',
    });

    act(() => {
      actionButton?.props.onPress();
    });

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(
      tree.root.findAll(
        (instance) => instance.props.accessibilityLabel === 'Settings',
      ),
    ).toHaveLength(0);
  });

  it.each([
    {
      label: 'defaults to inverted colors',
      quickActionsColorSchemeInversion: undefined,
      expectedBackgroundColor: '#fedcba',
      expectedTextColor: '#123456',
    },
    {
      label: 'matches menu colors when inversion is disabled',
      quickActionsColorSchemeInversion: false,
      expectedBackgroundColor: '#123456',
      expectedTextColor: '#fedcba',
    },
  ])(
    '$label for web quick actions',
    ({
      quickActionsColorSchemeInversion,
      expectedBackgroundColor,
      expectedTextColor,
    }) => {
      Object.defineProperty(Platform, 'OS', {
        configurable: true,
        value: 'web',
      });
      mockColorScheme = 'dark';
      act(() => {
        mountedTree = renderer.create(
          <ThemeAwareMenu
            darkBackground="#123456"
            darkTextColor="#fedcba"
            defaultOpen
            quickActionsColorSchemeInversion={quickActionsColorSchemeInversion}
            quickActions={[
              { id: 'settings', label: 'Settings', onSelect: jest.fn() },
            ]}
            side="right"
          >
            <Text>Drawer content</Text>
          </ThemeAwareMenu>,
        );
      });
      const tree = mountedTree;
      if (!tree) {
        throw new Error('Expected the menu renderer to be initialized.');
      }
      const quickActionsTrigger = tree.root.findByProps({
        accessibilityLabel: 'More menu actions',
      });

      act(() => {
        quickActionsTrigger.props.onPress();
      });

      const menu = tree.root.findByProps({ accessibilityRole: 'menu' });
      const menuStyle = StyleSheet.flatten(menu.props.style);
      const menuItem = tree.root.findByProps({
        accessibilityLabel: 'Settings',
      });
      const menuItemText = tree.root
        .findAllByType(Text)
        .find((instance) => instance.props.children === 'Settings');

      expect(quickActionsTrigger.props.accessibilityState).toEqual({
        expanded: true,
      });
      expect(menu.props.accessibilityViewIsModal).toBe(true);
      expect(menuStyle).toEqual(
        expect.objectContaining({
          backgroundColor: expectedBackgroundColor,
          right: 48,
          top: 72,
        }),
      );
      expect(menuItem.props.accessibilityRole).toBe('menuitem');
      expect(menuItem.props.onPress).toEqual(expect.any(Function));
      expect(menuItemText?.props.style.color).toBe(expectedTextColor);
    },
  );

  it('closes web quick actions on Escape and outside press', () => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      value: 'web',
    });
    act(() => {
      mountedTree = renderer.create(
        <ThemeAwareMenu
          defaultOpen
          quickActions={[
            { id: 'settings', label: 'Settings', onSelect: jest.fn() },
          ]}
        >
          <Text>Drawer content</Text>
        </ThemeAwareMenu>,
      );
    });
    const tree = mountedTree;
    if (!tree) {
      throw new Error('Expected the menu renderer to be initialized.');
    }
    const quickActionsTrigger = tree.root.findByProps({
      accessibilityLabel: 'More menu actions',
    });

    act(() => {
      quickActionsTrigger.props.onPress();
    });

    const quickActionsModal = tree.root.findByProps({
      testID: 'theme-aware-menu-quick-actions-modal',
    });
    expect(quickActionsModal.props.onRequestClose).toEqual(
      expect.any(Function),
    );

    act(() => {
      quickActionsModal.props.onRequestClose();
    });
    expect(
      tree.root.findAllByProps({
        testID: 'theme-aware-menu-quick-actions-modal',
      }),
    ).toHaveLength(0);

    act(() => {
      quickActionsTrigger.props.onPress();
    });
    const backdrop = tree.root.findByProps({
      testID: 'theme-aware-menu-quick-actions-backdrop',
    });

    act(() => {
      backdrop.props.onPress();
    });
    expect(
      tree.root.findAllByProps({
        testID: 'theme-aware-menu-quick-actions-modal',
      }),
    ).toHaveLength(0);
  });

  it('exposes disabled web actions and closes after an action is selected', () => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      value: 'web',
    });
    const disabledAction = jest.fn();
    const onSelect = jest.fn();
    act(() => {
      mountedTree = renderer.create(
        <ThemeAwareMenu
          defaultOpen
          quickActions={[
            {
              disabled: true,
              id: 'disabled',
              label: 'Disabled action',
              onSelect: disabledAction,
            },
            { id: 'settings', label: 'Settings', onSelect },
          ]}
        >
          <Text>Drawer content</Text>
        </ThemeAwareMenu>,
      );
    });
    const tree = mountedTree;
    if (!tree) {
      throw new Error('Expected the menu renderer to be initialized.');
    }
    const quickActionsTrigger = tree.root.findByProps({
      accessibilityLabel: 'More menu actions',
    });

    act(() => {
      quickActionsTrigger.props.onPress();
    });

    const disabledMenuItem = tree.root.findByProps({
      accessibilityLabel: 'Disabled action',
    });
    expect(disabledMenuItem.props.disabled).toBe(true);
    expect(disabledMenuItem.props.accessibilityState).toEqual({
      disabled: true,
    });

    const settingsMenuItem = tree.root.findByProps({
      accessibilityLabel: 'Settings',
    });
    act(() => {
      settingsMenuItem.props.onPress();
    });

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(disabledAction).not.toHaveBeenCalled();
    expect(
      tree.root.findAllByProps({
        testID: 'theme-aware-menu-quick-actions-modal',
      }),
    ).toHaveLength(0);
  });

  it('uses menu colors for native quick actions when inversion is disabled', () => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      value: 'ios',
    });
    act(() => {
      mountedTree = renderer.create(
        <ThemeAwareMenu
          defaultOpen
          quickActionsColorSchemeInversion={false}
          quickActions={[
            { id: 'settings', label: 'Settings', onSelect: jest.fn() },
          ]}
        >
          <Text>Drawer content</Text>
        </ThemeAwareMenu>,
      );
    });
    const tree = mountedTree;
    if (!tree) {
      throw new Error('Expected the menu renderer to be initialized.');
    }
    const quickActionsTrigger = tree.root.findByProps({
      accessibilityLabel: 'More menu actions',
    });

    act(() => {
      quickActionsTrigger.props.onPress();
    });

    const quickActionsPanel = tree.root.findAllByType(View).find((instance) => {
      const style = StyleSheet.flatten(instance.props.style);
      return style?.minWidth === 180;
    });
    const actionLabel = tree.root
      .findAllByType(Text)
      .find((instance) => instance.props.children === 'Settings');

    expect(
      StyleSheet.flatten(quickActionsPanel?.props.style)?.backgroundColor,
    ).toBe('#fff');
    expect(actionLabel?.props.style).toEqual({ color: '#000' });
  });
});
