global.alert = jest.fn();

jest.mock('expo-router', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(name, props, children);
  const router = {
    back: jest.fn(),
    canGoBack: jest.fn(() => true),
    dismissTo: jest.fn(),
    navigate: jest.fn(),
    push: jest.fn(),
    replace: jest.fn(),
    setParams: jest.fn(),
  };
  const Stack = Object.assign(createHost('ExpoRouterStackHost'), {
    Screen: createHost('ExpoRouterStackScreenHost'),
  });
  const Tabs = Object.assign(createHost('ExpoRouterTabsHost'), {
    Screen: createHost('ExpoRouterTabsScreenHost'),
  });

  return {
    Link: createHost('ExpoRouterLinkHost'),
    Redirect: createHost('ExpoRouterRedirectHost'),
    Slot: createHost('ExpoRouterSlotHost'),
    Stack,
    Tabs,
    router,
    useFocusEffect: (callback: React.EffectCallback) =>
      React.useEffect(callback, [callback]),
    useGlobalSearchParams: () => ({}),
    useLocalSearchParams: () => ({}),
    usePathname: () => '/',
    useRouter: () => router,
    useSegments: () => [],
  };
});

jest.mock('expo-router/react-navigation', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(name, props, children);

  return {
    HeaderBackButton: createHost('ExpoHeaderBackButtonHost'),
    HeaderHeightContext: React.createContext(0),
    HeaderTitle: createHost('ExpoHeaderTitleHost'),
  };
});

jest.mock('@expo/vector-icons/FontAwesome', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    __esModule: true,
    default: ({ ...props }: Record<string, unknown>) =>
      React.createElement('FontAwesomeHost', props),
  };
});

jest.mock('react-native-gesture-handler', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(name, props, children);

  return {
    GestureDetector: createHost('GestureDetectorHost'),
    GestureHandlerRootView: createHost('GestureHandlerRootViewHost'),
    ScrollView: createHost('GestureHandlerScrollViewHost'),
    usePanGesture: () => ({}),
  };
});

jest.mock('react-native-worklets', () => ({
  scheduleOnRN: <Args extends unknown[], ReturnValue>(
    callback: (...args: Args) => ReturnValue,
    ...args: Args
  ) => callback(...args),
}));

jest.mock('react-native-reanimated', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const animation = {
    duration: () => animation,
    easing: () => animation,
    withInitialValues: () => animation,
  };
  class AnimatedValue {
    private mockValue: number;

    constructor(value: number) {
      this.mockValue = value;
    }

    interpolate() {
      return this.mockValue;
    }

    setValue(value: number) {
      this.mockValue = value;
    }
  }
  const Animated = {
    View: 'AnimatedViewHost',
    Value: AnimatedValue,
    createAnimatedComponent: (component: unknown) => component,
    timing: (_value: AnimatedValue, _config: Record<string, unknown>) => ({
      start: (callback?: (result: { finished: boolean }) => void) =>
        callback?.({ finished: true }),
      stop: jest.fn(),
    }),
  };

  return {
    __esModule: true,
    Easing: { linear: jest.fn() },
    FadeIn: animation,
    FadeOut: animation,
    ZoomIn: animation,
    ZoomOut: animation,
    default: Animated,
    useAnimatedStyle: (callback: () => object) => callback(),
    useSharedValue: (value: number) => React.useRef({ value }).current,
    withSpring: (value: number) => value,
    withTiming: (value: number) => value,
  };
});

jest.mock('@marceloterreiro/flash-calendar', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(name, props, children);
  const Day = Object.assign(createHost('FlashCalendarDayHost'), {
    Container: createHost('FlashCalendarDayContainerHost'),
  });

  return {
    Calendar: {
      Item: {
        Day,
        Empty: createHost('FlashCalendarEmptyHost'),
        WeekName: createHost('FlashCalendarWeekNameHost'),
      },
      Row: {
        Week: createHost('FlashCalendarWeekRowHost'),
      },
      VStack: createHost('FlashCalendarVStackHost'),
    },
    useCalendar: () => ({
      weekDaysList: [],
      weeksList: [],
    }),
  };
});

jest.mock('react-native-svg', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(name, props, children);
  const Svg = createHost('SvgHost');

  return {
    __esModule: true,
    Circle: createHost('SvgCircleHost'),
    Path: createHost('SvgPathHost'),
    Rect: createHost('SvgRectHost'),
    Svg,
    default: Svg,
  };
});

jest.mock('react-native-safe-area-context', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const insets = { bottom: 0, left: 0, right: 0, top: 0 };
  const frame = { height: 640, width: 320, x: 0, y: 0 };
  const SafeAreaInsetsContext = React.createContext(insets);
  const SafeAreaFrameContext = React.createContext(frame);

  return {
    SafeAreaFrameContext,
    SafeAreaInsetsContext,
    SafeAreaProvider: ({
      children,
      initialMetrics,
    }: {
      children?: React.ReactNode;
      initialMetrics?: {
        frame?: typeof frame;
        insets?: typeof insets;
      };
    }) =>
      React.createElement(
        SafeAreaFrameContext.Provider,
        { value: initialMetrics?.frame ?? frame },
        React.createElement(
          SafeAreaInsetsContext.Provider,
          { value: initialMetrics?.insets ?? insets },
          children,
        ),
      ),
    SafeAreaView: ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement('SafeAreaViewHost', props, children),
    initialWindowMetrics: { frame, insets },
    useSafeAreaFrame: () => React.useContext(SafeAreaFrameContext),
    useSafeAreaInsets: () => React.useContext(SafeAreaInsetsContext),
  };
});

jest.mock('@gluestack-ui/core/select/creator', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(name, props, children);

  return {
    createSelect: () =>
      Object.assign(createHost('GluestackSelectHost'), {
        Backdrop: createHost('GluestackSelectBackdropHost'),
        Content: createHost('GluestackSelectContentHost'),
        DragIndicator: createHost('GluestackSelectDragIndicatorHost'),
        DragIndicatorWrapper: createHost(
          'GluestackSelectDragIndicatorWrapperHost',
        ),
        FlatList: createHost('GluestackSelectFlatListHost'),
        Icon: createHost('GluestackSelectIconHost'),
        Input: createHost('GluestackSelectInputHost'),
        Item: createHost('GluestackSelectItemHost'),
        ItemText: createHost('GluestackSelectItemTextHost'),
        Portal: createHost('GluestackSelectPortalHost'),
        ScrollView: createHost('GluestackSelectScrollViewHost'),
        SectionHeaderText: createHost('GluestackSelectSectionHeaderTextHost'),
        SectionList: createHost('GluestackSelectSectionListHost'),
        Trigger: createHost('GluestackSelectTriggerHost'),
        VirtualizedList: createHost('GluestackSelectVirtualizedListHost'),
      }),
  };
});

jest.mock('@gluestack-ui/core/actionsheet/creator', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(name, props, children);

  return {
    createActionsheet: () =>
      Object.assign(createHost('GluestackActionsheetHost'), {
        Backdrop: createHost('GluestackActionsheetBackdropHost'),
        Content: createHost('GluestackActionsheetContentHost'),
        DragIndicator: createHost('GluestackActionsheetDragIndicatorHost'),
        DragIndicatorWrapper: createHost(
          'GluestackActionsheetDragIndicatorWrapperHost',
        ),
        FlatList: createHost('GluestackActionsheetFlatListHost'),
        Icon: createHost('GluestackActionsheetIconHost'),
        Item: createHost('GluestackActionsheetItemHost'),
        ItemText: createHost('GluestackActionsheetItemTextHost'),
        ScrollView: createHost('GluestackActionsheetScrollViewHost'),
        SectionHeaderText: createHost(
          'GluestackActionsheetSectionHeaderTextHost',
        ),
        SectionList: createHost('GluestackActionsheetSectionListHost'),
        VirtualizedList: createHost('GluestackActionsheetVirtualizedListHost'),
      }),
  };
});

jest.mock('@gluestack-ui/core/modal/creator', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(name, props, children);

  return {
    createModal: () =>
      Object.assign(createHost('GluestackModalHost'), {
        Backdrop: createHost('GluestackModalBackdropHost'),
        Body: createHost('GluestackModalBodyHost'),
        CloseButton: createHost('GluestackModalCloseButtonHost'),
        Content: createHost('GluestackModalContentHost'),
        Footer: createHost('GluestackModalFooterHost'),
        Header: createHost('GluestackModalHeaderHost'),
      }),
  };
});

jest.mock('@gluestack-ui/core/button/creator', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(name, props, children);

  return {
    createButton: ({
      Group,
      Icon,
      Root,
      Spinner,
      Text,
    }: {
      Group: React.ElementType;
      Icon: React.ElementType;
      Root: React.ElementType;
      Spinner: React.ElementType;
      Text: React.ElementType;
    }) =>
      Object.assign(
        ({
          children,
          ...props
        }: Record<string, unknown> & { children?: React.ReactNode }) =>
          React.createElement(Root, props, children),
        { Group, Icon, Root, Spinner, Text },
      ),
  };
});

jest.mock('@gluestack-ui/core/input/creator', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(name, props, children);

  return {
    createInput: () =>
      Object.assign(createHost('GluestackInputHost'), {
        Icon: createHost('GluestackInputIconHost'),
        Input: createHost('GluestackInputFieldHost'),
        Slot: createHost('GluestackInputSlotHost'),
      }),
  };
});

jest.mock('@gluestack-ui/core/icon/creator', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(name, props, children);

  return {
    PrimitiveIcon: createHost('GluestackPrimitiveIconHost'),
    Svg: createHost('GluestackSvgHost'),
    createIcon: () => createHost('GluestackIconHost'),
  };
});

jest.mock('@gluestack-ui/core/overlay/creator', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    OverlayProvider: ({ children }: { children?: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
  };
});

jest.mock('@gluestack-ui/core/toast/creator', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    ToastProvider: ({ children }: { children?: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
  };
});

jest.mock('@expo/html-elements', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    H4: ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement('ExpoHeading4Host', props, children),
  };
});

jest.mock('@legendapp/motion', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(name, props, children);

  return {
    AnimatePresence: createHost('LegendAnimatePresenceHost'),
    Motion: {
      View: createHost('LegendMotionViewHost'),
    },
    createMotionAnimatedComponent: (component: unknown) => component,
  };
});

jest.mock('reanimated-color-picker', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const createHost =
    (name: string) =>
    ({
      children,
      ...props
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(name, props, children);

  return {
    __esModule: true,
    default: createHost('ColorPickerHost'),
    HueSlider: createHost('ColorPickerHueSliderHost'),
    Panel1: createHost('ColorPickerPanelHost'),
  };
});

jest.mock('expo-checkbox', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    Checkbox: (props: Record<string, unknown>) =>
      React.createElement('ExpoCheckboxHost', props),
  };
});

jest.mock('expo-image-picker', () => ({
  MediaTypeOptions: { Images: 'images' },
  launchCameraAsync: jest.fn(async () => ({ assets: null, canceled: true })),
  launchImageLibraryAsync: jest.fn(async () => ({
    assets: null,
    canceled: true,
  })),
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: false })),
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({
    granted: false,
  })),
}));

jest.mock('expo-image', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    Image: (props: Record<string, unknown>) =>
      React.createElement('ExpoImageHost', props),
  };
});

jest.mock('expo-linear-gradient', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    LinearGradient: (props: Record<string, unknown>) =>
      React.createElement('ExpoLinearGradientHost', props),
  };
});

jest.mock('react-test-renderer', () => {
  const renderer = jest.requireActual<typeof import('react-test-renderer')>(
    'react-test-renderer',
  );
  let actDepth = 0;
  const act = (callback: () => void | Promise<void>) => {
    actDepth += 1;
    let released = false;
    const release = () => {
      if (released) return;
      actDepth -= 1;
      released = true;
    };

    try {
      let callbackResult: void | Promise<void> = undefined;
      const wrappedCallback: () => void = () => {
        callbackResult = callback();
        return callbackResult as void;
      };
      const result = renderer.act(wrappedCallback);
      if (callbackResult !== undefined) {
        Promise.resolve(callbackResult).then(release, release);
      } else {
        release();
      }
      return result;
    } catch (error) {
      release();
      throw error;
    }
  };
  const create = (...args: Parameters<typeof renderer.create>) => {
    if (actDepth > 0) {
      return renderer.create(...args);
    }

    let testRenderer: ReturnType<typeof renderer.create> | undefined;
    act(() => {
      testRenderer = renderer.create(...args);
    });

    if (!testRenderer) {
      throw new Error('React test renderer did not create a test instance');
    }

    return testRenderer;
  };
  const defaultExport = { ...renderer, act, create };

  return {
    __esModule: true,
    ...defaultExport,
    default: defaultExport,
  };
});

const resetExpoEnv = () => {
  const nextEnv = { ...process.env };
  for (const key of ['EXPO_PUBLIC_ENV']) {
    delete nextEnv[key];
  }

  Object.defineProperty(process, 'env', {
    value: nextEnv,
    configurable: true,
    writable: true,
  });
};

resetExpoEnv();

if (typeof global.fetch !== 'function') {
  global.fetch = jest.fn();
}

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-redux', () => ({
  useSelector: jest.fn(),
  useDispatch: jest.fn(() => jest.fn()),
}));

jest.mock('react-native-css-interop', () => {
  const React = jest.requireActual('react') as typeof import('react');
  return {
    createElement: React.createElement,
    createInteropElement: React.createElement,
  };
});

jest.mock('nativewind', () => ({
  cssInterop: (component: unknown) => component,
  useColorScheme: () => ({
    colorScheme: 'light',
    setColorScheme: jest.fn(),
  }),
  vars: (variables: Record<string, string>) => variables,
}));
