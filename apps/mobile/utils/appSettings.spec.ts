import { describe, expect, it, jest } from '@jest/globals';

import { DEFAULT_APP_SETTINGS, parseAppSettings } from './appSettings';
import { getMessage, getThemeAwareMessage } from './i18n';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

jest.mock('theme-aware-expo-58', () => ({
  DEFAULT_CUSTOM_SCREEN_BACKGROUND_COLOR: '#F6F0E5',
  SCREEN_BACKGROUND_COLOR_OPTIONS: [
    'cream',
    'rose',
    'sage',
    'blue',
    'lavender',
    'slate',
  ],
  SCREEN_BACKGROUND_OPTIONS: [
    'none',
    'color',
    'default',
    'futuristic',
    'classic',
  ],
}));

describe('parseAppSettings', () => {
  it('uses the device language when preferences have not been saved', () => {
    expect(parseAppSettings(null, 'es')).toEqual({
      ...DEFAULT_APP_SETTINGS,
      locale: 'es',
    });
  });

  it('normalizes and restores persisted custom colors', () => {
    const restored = parseAppSettings(
      JSON.stringify({
        ...DEFAULT_APP_SETTINGS,
        themeMode: 'dark',
        customScreenBackgroundColor: '#aabbcc',
      }),
      'en',
    );

    expect(restored.themeMode).toBe('dark');
    expect(restored.customScreenBackgroundColor).toBe('#AABBCC');
  });

  it('rejects invalid persisted preference values', () => {
    expect(() =>
      parseAppSettings(
        JSON.stringify({ ...DEFAULT_APP_SETTINGS, themeMode: 'sepia' }),
        'en',
      ),
    ).toThrow('Stored app setting "themeMode" is invalid.');
  });
});

describe('localized app copy', () => {
  it('translates app settings and theme-aware library text', () => {
    expect(getMessage('es', 'settings.appearance')).toBe('Apariencia');
    expect(getThemeAwareMessage('de', 'menu.open', 'Open menu')).toBe(
      'Menü öffnen',
    );
    expect(getThemeAwareMessage('es', 'menu.open', 'Fallback menu label')).toBe(
      'Abrir menú',
    );
  });
});
