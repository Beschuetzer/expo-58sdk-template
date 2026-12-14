import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Badge, BadgeIcon, BadgeText } from './badge';
import { Box } from './box';
import {
  Button,
  ButtonGroup,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from './button';
import { HStack } from './hstack';
import { AddIcon, Icon, createIcon as createNativeIcon } from './icon';
import { Input, InputField, InputIcon, InputSlot } from './input';
import { Menu, MenuItem, MenuItemLabel, MenuSeparator } from './menu';
import {
  Select,
  SelectBackdrop,
  SelectContent,
  SelectDragIndicator,
  SelectDragIndicatorWrapper,
  SelectFlatList,
  SelectIcon,
  SelectInput,
  SelectItem,
  SelectItemText,
  SelectPortal,
  SelectScrollView,
  SelectSectionHeaderText,
  SelectSectionList,
  SelectTrigger,
  SelectVirtualizedList,
} from './select';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetFlatList,
  ActionsheetIcon,
  ActionsheetItem,
  ActionsheetItemText,
  ActionsheetScrollView,
  ActionsheetSectionHeaderText,
  ActionsheetSectionList,
  ActionsheetVirtualizedList,
} from './select/select-actionsheet';
import { Text } from './text';
import { VStack } from './vstack';

let mockColorScheme: 'light' | 'dark' = 'light';
const mockSetColorScheme = jest.fn();

jest.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicatorHost',
  FlatList: 'FlatListHost',
  ScrollView: 'ScrollViewHost',
  SectionList: 'SectionListHost',
  Text: 'TextHost',
  TextInput: 'TextInputHost',
  TouchableOpacity: 'TouchableOpacityHost',
  View: 'ViewHost',
  VirtualizedList: 'VirtualizedListHost',
}));

jest.mock('react-native-svg', () => ({
  Path: 'PathHost',
  Svg: 'SvgHost',
}));

jest.mock('nativewind', () => ({
  cssInterop: jest.fn(),
  useColorScheme: () => ({
    colorScheme: mockColorScheme,
    setColorScheme: mockSetColorScheme,
  }),
  vars: (value: object) => value,
}));

jest.mock('@gluestack-ui/utils/nativewind-utils', () => ({
  isWeb: false,
  setFlushStyles: jest.fn(),
  tva:
    () =>
    (options: { class?: string } = {}) =>
      `style:${options.class ?? ''}`,
  useStyleContext: () => ({ size: 'md', variant: 'default' }),
  withStyleContext: (component: unknown) => component,
}));

jest.mock('@gluestack-ui/core/icon/creator', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  return {
    PrimitiveIcon: 'PrimitiveIconHost',
    Svg: 'SvgHost',
    createIcon: ({
      Root = 'IconHost' as React.ElementType,
    }: {
      Root?: React.ElementType;
    }) =>
      mockReact.forwardRef((props, ref) =>
        mockReact.createElement(Root, { ...props, ref }),
      ),
  };
});

jest.mock('@gluestack-ui/core/button/creator', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  const createHost = (name: string) =>
    mockReact.forwardRef(
      (
        props: Record<string, unknown> & {
          children?: import('react').ReactNode;
        },
        ref,
      ) => mockReact.createElement(name, { ...props, ref }, props.children),
    );
  return {
    createButton: () =>
      Object.assign(createHost('UIButtonRootHost'), {
        Group: createHost('UIButtonGroupHost'),
        Icon: createHost('UIButtonIconHost'),
        Spinner: createHost('UIButtonSpinnerHost'),
        Text: createHost('UIButtonTextHost'),
      }),
  };
});

jest.mock('@gluestack-ui/core/input/creator', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  const createHost = (name: string) =>
    mockReact.forwardRef(
      (
        props: Record<string, unknown> & {
          children?: import('react').ReactNode;
        },
        ref,
      ) => mockReact.createElement(name, { ...props, ref }, props.children),
    );
  return {
    createInput: () =>
      Object.assign(createHost('UIInputRootHost'), {
        Icon: createHost('UIInputIconHost'),
        Input: createHost('UIInputFieldHost'),
        Slot: createHost('UIInputSlotHost'),
      }),
  };
});

jest.mock('@gluestack-ui/core/menu/creator', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  const createHost = (name: string) =>
    mockReact.forwardRef(
      (
        props: Record<string, unknown> & {
          children?: import('react').ReactNode;
        },
        ref,
      ) => mockReact.createElement(name, { ...props, ref }, props.children),
    );
  return {
    createMenu: (components: Record<string, unknown>) => {
      const Backdrop = components.Backdrop as React.ElementType;
      const Root = mockReact.forwardRef(
        (
          props: Record<string, unknown> & {
            children?: import('react').ReactNode;
          },
          ref,
        ) =>
          mockReact.createElement(
            'UIMenuRootHost',
            { ...props, ref },
            props.children,
            mockReact.createElement(Backdrop, { testID: 'menu-backdrop' }),
          ),
      );
      return Object.assign(Root, {
        Backdrop: components.Backdrop,
        Item: components.Item,
        ItemLabel: createHost('UIMenuItemLabelHost'),
        Separator: components.Separator,
      });
    },
  };
});

jest.mock('@gluestack-ui/core/select/creator', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  const createHost = (name: string) =>
    mockReact.forwardRef(
      (
        props: Record<string, unknown> & {
          children?: import('react').ReactNode;
        },
        ref,
      ) => mockReact.createElement(name, { ...props, ref }, props.children),
    );
  return {
    createSelect: (
      components: Record<string, unknown>,
      actionsheet: Record<string, unknown>,
    ) => Object.assign(createHost('UISelectRootHost'), components, actionsheet),
  };
});

jest.mock('@gluestack-ui/core/actionsheet/creator', () => {
  const mockReact = jest.requireActual<typeof import('react')>('react');
  const createHost = (name: string) =>
    mockReact.forwardRef(
      (
        props: Record<string, unknown> & {
          children?: import('react').ReactNode;
        },
        ref,
      ) => mockReact.createElement(name, { ...props, ref }, props.children),
    );
  return {
    createActionsheet: (components: Record<string, unknown>) =>
      Object.assign(createHost('UIActionsheetRootHost'), {
        ...components,
        DragIndicatorWrapper: components.IndicatorWrapper,
      }),
  };
});

jest.mock('@legendapp/motion', () => ({
  AnimatePresence: 'AnimatePresenceHost',
  Motion: { View: 'MotionViewHost' },
  createMotionAnimatedComponent: (component: unknown) => component,
}));

jest.mock('@expo/html-elements', () => ({
  H4: 'H4Host',
}));

jest.mock('react-native-reanimated', () => {
  const animation = {
    duration: () => animation,
    withInitialValues: () => animation,
  };
  return {
    __esModule: true,
    default: {
      createAnimatedComponent: (component: unknown) => component,
    },
    FadeOut: animation,
    ZoomIn: animation,
  };
});

const { Box: WebBox } =
  jest.requireActual<typeof import('./box/index.web')>('./box/index.web');
const { HStack: WebHStack } =
  jest.requireActual<typeof import('./hstack/index.web')>('./hstack/index.web');
const {
  AddIcon: WebAddIcon,
  Icon: WebIcon,
  createIcon: createWebIcon,
} = jest.requireActual<typeof import('./icon/index.web')>('./icon/index.web');
const { Text: WebText } =
  jest.requireActual<typeof import('./text/index.web')>('./text/index.web');
const { VStack: WebVStack } =
  jest.requireActual<typeof import('./vstack/index.web')>('./vstack/index.web');

function findHosts(screen: renderer.ReactTestRenderer, name: string) {
  return screen.root.findAll((instance) => String(instance.type) === name);
}

describe('local UI primitives', () => {
  beforeEach(() => {
    mockColorScheme = 'light';
    mockSetColorScheme.mockClear();
  });

  it('forwards layout and text styling for native and web primitives', () => {
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <>
          <Box testID="box" className="box-class" />
          <WebBox data-testid="web-box" className="web-box-class" />
          <HStack testID="hstack" className="horizontal" space="md" reversed />
          <WebHStack data-testid="web-hstack" className="web-horizontal" />
          <VStack testID="vstack" className="vertical" space="lg" />
          <WebVStack data-testid="web-vstack" className="web-vertical" />
          <Text testID="native-text" bold underline size="lg" italic>
            Native text
          </Text>
          <WebText data-testid="web-text" strikeThrough highlight>
            Web text
          </WebText>
        </>,
      );
    });

    expect(findHosts(screen, 'ViewHost')).toHaveLength(3);
    expect(findHosts(screen, 'div')).toHaveLength(3);
    expect(findHosts(screen, 'TextHost')[0].props.className).toContain(
      'style:',
    );
    expect(findHosts(screen, 'span')[0].props.className).toContain('style:');
    act(() => screen.unmount());
  });

  it('applies badge, button, and input variants and icon sizing', () => {
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <>
          <Badge variant="destructive" className="badge">
            <BadgeText className="badge-text">Alert</BadgeText>
            <BadgeIcon size={20} />
            <BadgeIcon width={12} />
            <BadgeIcon />
          </Badge>
          <Button variant="outline" size="lg" className="button">
            <ButtonText size="sm">Continue</ButtonText>
            <ButtonSpinner />
            <ButtonIcon size="sm" />
            <ButtonIcon width={12} />
            <ButtonIcon />
          </Button>
          <ButtonGroup
            space="lg"
            isAttached
            flexDirection="row-reverse"
            testID="button-group"
          >
            Grouped button
          </ButtonGroup>
          <Input className="input" testID="input">
            <InputSlot>
              <InputIcon />
            </InputSlot>
            <InputField placeholder="Search" />
          </Input>
        </>,
      );
    });

    expect(findHosts(screen, 'ViewHost')).toHaveLength(1);
    expect(findHosts(screen, 'UIButtonRootHost')).toHaveLength(1);
    expect(findHosts(screen, 'UIButtonTextHost')).toHaveLength(1);
    expect(findHosts(screen, 'UIButtonSpinnerHost')).toHaveLength(1);
    expect(findHosts(screen, 'UIButtonIconHost')).toHaveLength(3);
    expect(findHosts(screen, 'UIButtonGroupHost')).toHaveLength(1);
    expect(findHosts(screen, 'UIInputRootHost')).toHaveLength(1);
    expect(findHosts(screen, 'UIInputSlotHost')).toHaveLength(1);
    expect(findHosts(screen, 'UIInputIconHost')).toHaveLength(1);
    expect(findHosts(screen, 'UIInputFieldHost')).toHaveLength(1);
    expect(findHosts(screen, 'PrimitiveIconHost')).toHaveLength(3);
    act(() => screen.unmount());
  });

  it('renders menu, select, and action-sheet controls with their forwarded options', () => {
    const getItem = (_data: unknown[], index: number) => index;
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <>
          <Menu className="menu" trigger={() => <Text>Open menu</Text>}>
            <MenuItem testID="menu-item">
              <MenuItemLabel bold underline italic highlight>
                Open
              </MenuItemLabel>
            </MenuItem>
            <MenuSeparator />
          </Menu>
          <Select>
            <SelectTrigger size="xl" variant="rounded">
              <SelectInput value="selected" />
              <SelectIcon size="lg" />
              <SelectIcon width={12} />
              <SelectIcon />
            </SelectTrigger>
            <SelectPortal>
              <SelectBackdrop />
              <SelectContent>
                <SelectDragIndicatorWrapper>
                  <SelectDragIndicator />
                </SelectDragIndicatorWrapper>
                <SelectItem label="One" value="one">
                  <SelectItemText bold size="lg">
                    One
                  </SelectItemText>
                </SelectItem>
                <SelectScrollView />
                <SelectVirtualizedList
                  data={[]}
                  getItem={getItem}
                  getItemCount={() => 0}
                  renderItem={() => null}
                />
                <SelectFlatList data={[]} renderItem={() => null} />
                <SelectSectionList
                  sections={[]}
                  renderItem={() => null}
                  renderSectionHeader={() => null}
                />
                <SelectSectionHeaderText bold italic>
                  Group
                </SelectSectionHeaderText>
              </SelectContent>
            </SelectPortal>
          </Select>
          <Actionsheet>
            <ActionsheetContent>
              <ActionsheetBackdrop />
              <ActionsheetDragIndicatorWrapper>
                <ActionsheetDragIndicator />
              </ActionsheetDragIndicatorWrapper>
              <ActionsheetItem>
                <ActionsheetItemText bold underline strikeThrough size="xl">
                  Action
                </ActionsheetItemText>
              </ActionsheetItem>
              <ActionsheetScrollView />
              <ActionsheetVirtualizedList
                data={[]}
                getItem={getItem}
                getItemCount={() => 0}
                renderItem={() => null}
              />
              <ActionsheetFlatList data={[]} renderItem={() => null} />
              <ActionsheetSectionList
                sections={[]}
                renderItem={() => null}
                renderSectionHeader={() => null}
              />
              <ActionsheetSectionHeaderText size="lg" sub italic highlight>
                Actions
              </ActionsheetSectionHeaderText>
              <ActionsheetIcon as={WebIcon} size="lg" />
              <ActionsheetIcon />
            </ActionsheetContent>
          </Actionsheet>
        </>,
      );
    });

    expect(findHosts(screen, 'UIMenuRootHost')).toHaveLength(1);
    expect(findHosts(screen, 'UISelectRootHost')).toHaveLength(1);
    expect(findHosts(screen, 'UIActionsheetRootHost')).toHaveLength(2);
    expect(findHosts(screen, 'VirtualizedListHost')).toHaveLength(2);
    expect(findHosts(screen, 'FlatListHost')).toHaveLength(2);
    expect(findHosts(screen, 'SectionListHost')).toHaveLength(2);
    expect(findHosts(screen, 'TouchableOpacityHost').length).toBeGreaterThan(0);
    expect(findHosts(screen, 'PrimitiveIconHost').length).toBeGreaterThan(0);
    act(() => screen.unmount());
  });

  it('exposes generated platform icons and renders custom icon components', () => {
    const NativeCustomIcon = createNativeIcon({
      path: <PathHost />,
      viewBox: '0 0 24 24',
    });
    const WebCustomIcon = createWebIcon({
      path: <PathHost />,
      viewBox: '0 0 24 24',
    });
    let screen!: renderer.ReactTestRenderer;
    act(() => {
      screen = renderer.create(
        <>
          <Icon />
          <Icon size="lg" />
          <AddIcon />
          <NativeCustomIcon />
          <WebIcon />
          <WebIcon size="lg" />
          <WebAddIcon />
          <WebCustomIcon style={{ color: 'red', fill: 'blue' }} />
          <WebCustomIcon className="explicit-class" />
        </>,
      );
    });

    expect(findHosts(screen, 'SvgHost').length).toBeGreaterThan(0);
    expect(findHosts(screen, 'PrimitiveIconHost').length).toBeGreaterThan(0);
    expect(AddIcon).toBeDefined();
    expect(WebAddIcon).toBeDefined();
    act(() => screen.unmount());
  });
});

function PathHost() {
  return <svg />;
}
