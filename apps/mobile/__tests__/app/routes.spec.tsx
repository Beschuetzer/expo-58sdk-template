import { afterEach, expect, jest, test } from '@jest/globals';
import { act, create } from 'react-test-renderer';
import { Platform } from 'react-native';

import RootHtml from '../../app/+html';
import NotFoundScreen from '../../app/+not-found';
import HomeScreen from '../../app/(tabs)/index';
import ModalScreen from '../../app/modal';

jest.mock('expo-router', () => ({
  Link: 'RouterLinkHost',
  Stack: { Screen: 'StackScreenHost' },
}));

jest.mock('expo-router/html', () => ({
  ScrollViewStyleReset: 'ScrollViewStyleResetHost',
}));

jest.mock('expo-status-bar', () => ({
  StatusBar: 'StatusBarHost',
}));

jest.mock('theme-aware-expo-58', () => ({
  ThemeAwareScreen: 'ThemeAwareScreenHost',
  ThemeAwareText: 'ThemeAwareTextHost',
}));

jest.mock('@/components/Themed', () => ({
  Text: 'ThemedTextHost',
  View: 'ThemedViewHost',
}));

jest.mock('@/utils/i18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

const platformOSDescriptor = Object.getOwnPropertyDescriptor(Platform, 'OS');

function setPlatformOS(platformOS: string) {
  Object.defineProperty(Platform, 'OS', {
    configurable: true,
    value: platformOS,
  });
}

afterEach(() => {
  if (platformOSDescriptor) {
    Object.defineProperty(Platform, 'OS', platformOSDescriptor);
  }
});

test('renders translated home content through the theme-aware components', () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<HomeScreen />);
  });

  const rendered = JSON.stringify(tree!.toJSON());
  expect(rendered).toContain('ThemeAwareScreenHost');
  expect(rendered).toContain('home.title');
  expect(rendered).toContain('home.description');
  expect(rendered).toContain('home.accountSettings');
  act(() => tree!.unmount());
});

test('renders modal translations and selects the platform status-bar style', () => {
  setPlatformOS('ios');
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<ModalScreen />);
  });
  expect(JSON.stringify(tree!.toJSON())).toContain('modal.title');
  expect(JSON.stringify(tree!.toJSON())).toContain('modal.description');
  expect(tree!.root.findByProps({ style: 'light' }).props.style).toBe('light');
  act(() => tree!.unmount());

  setPlatformOS('android');
  act(() => {
    tree = create(<ModalScreen />);
  });
  expect(tree!.root.findByProps({ style: 'auto' }).props.style).toBe('auto');
  act(() => tree!.unmount());
});

test('renders the not-found route with a home link and screen title', () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<NotFoundScreen />);
  });

  const screen = tree!.root.find(
    (instance) =>
      instance.props.options &&
      instance.props.options.title === 'Oops!',
  );
  expect(screen.props.options).toEqual({ title: 'Oops!' });
  expect(tree!.root.findByProps({ href: '/' }).props.href).toBe('/');
  expect(JSON.stringify(tree!.toJSON())).toContain(
    "This screen doesn't exist.",
  );
  act(() => tree!.unmount());
});

test('sets the web document metadata and responsive background', () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<RootHtml>page content</RootHtml>);
  });

  const rendered = JSON.stringify(tree!.toJSON());
  expect(rendered).toContain('"lang":"en"');
  expect(rendered).toContain('viewport');
  expect(rendered).toContain('ScrollViewStyleResetHost');
  expect(rendered).toContain('prefers-color-scheme: dark');
  expect(rendered).toContain('page content');
  act(() => tree!.unmount());
});
