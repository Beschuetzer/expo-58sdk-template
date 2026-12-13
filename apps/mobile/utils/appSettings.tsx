import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import {
  DEFAULT_CUSTOM_SCREEN_BACKGROUND_COLOR,
  SCREEN_BACKGROUND_COLOR_OPTIONS,
  SCREEN_BACKGROUND_OPTIONS,
} from 'theme-aware-expo-58';
import type {
  ScreenBackgroundColor,
  ScreenBackgroundOption,
} from 'theme-aware-expo-58';

export const APP_SETTINGS_STORAGE_KEY = '@es8/mobile-settings';
export const APP_THEME_MODES = ['system', 'light', 'dark'] as const;
export const APP_LOCALES = ['en', 'es', 'de'] as const;
export const APP_FONT_NAMES = ['system', 'serif', 'monospace'] as const;

export type ThemeMode = (typeof APP_THEME_MODES)[number];
export type AppLocale = (typeof APP_LOCALES)[number];
export type AppFontName = (typeof APP_FONT_NAMES)[number];

export type AppSettings = {
  themeMode: ThemeMode;
  locale: AppLocale;
  fontName: AppFontName;
  screenBackground: ScreenBackgroundOption;
  screenBackgroundColor: ScreenBackgroundColor;
  customScreenBackgroundColor: string;
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  themeMode: 'system',
  locale: 'en',
  fontName: 'system',
  screenBackground: 'none',
  screenBackgroundColor: 'cream',
  customScreenBackgroundColor: DEFAULT_CUSTOM_SCREEN_BACKGROUND_COLOR,
};

const SCREEN_BACKGROUND_COLOR_CHOICES = [
  'custom',
  ...SCREEN_BACKGROUND_COLOR_OPTIONS,
] as const;

export function isThemeMode(value: string): value is ThemeMode {
  return APP_THEME_MODES.some((option) => option === value);
}

export function isAppLocale(value: string): value is AppLocale {
  return APP_LOCALES.some((option) => option === value);
}

export function isAppFontName(value: string): value is AppFontName {
  return APP_FONT_NAMES.some((option) => option === value);
}

export function isScreenBackgroundOption(
  value: string,
): value is ScreenBackgroundOption {
  return SCREEN_BACKGROUND_OPTIONS.some((option) => option === value);
}

export function isScreenBackgroundColor(
  value: string,
): value is ScreenBackgroundColor {
  return SCREEN_BACKGROUND_COLOR_CHOICES.some((option) => option === value);
}

type AppSettingsContextValue = AppSettings & {
  isReady: boolean;
  hasPersistenceError: boolean;
  setThemeMode: (themeMode: ThemeMode) => Promise<void>;
  setLocale: (locale: AppLocale) => Promise<void>;
  setFontName: (fontName: AppFontName) => Promise<void>;
  setScreenBackground: (
    screenBackground: ScreenBackgroundOption,
  ) => Promise<void>;
  setScreenBackgroundColor: (
    screenBackgroundColor: ScreenBackgroundColor,
  ) => Promise<void>;
  setCustomScreenBackgroundColor: (color: string) => Promise<void>;
};

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readOption<T extends readonly string[]>(
  value: unknown,
  options: T,
  fallback: T[number],
  fieldName: string,
): T[number] {
  if (value === undefined) {
    return fallback;
  }

  const option = options.find((candidate) => candidate === value);
  if (option !== undefined) {
    return option;
  }

  throw new Error(`Stored app setting "${fieldName}" is invalid.`);
}

function readCustomColor(value: unknown): string {
  if (value === undefined) {
    return DEFAULT_APP_SETTINGS.customScreenBackgroundColor;
  }

  if (typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)) {
    return value.toUpperCase();
  }

  throw new Error('Stored custom screen background color is invalid.');
}

function getDeviceLocale(): AppLocale {
  const languageCode = getLocales()[0]
    ?.languageTag?.replace('_', '-')
    .split('-')[0]
    ?.toLowerCase();

  return (
    APP_LOCALES.find((locale) => locale === languageCode) ??
    DEFAULT_APP_SETTINGS.locale
  );
}

export function parseAppSettings(
  serialized: string | null,
  fallbackLocale: AppLocale,
): AppSettings {
  if (serialized === null) {
    return { ...DEFAULT_APP_SETTINGS, locale: fallbackLocale };
  }

  const parsed: unknown = JSON.parse(serialized);
  if (!isRecord(parsed)) {
    throw new Error('Stored app settings must be an object.');
  }

  return {
    themeMode: readOption(
      parsed.themeMode,
      APP_THEME_MODES,
      DEFAULT_APP_SETTINGS.themeMode,
      'themeMode',
    ),
    locale: readOption(parsed.locale, APP_LOCALES, fallbackLocale, 'locale'),
    fontName: readOption(
      parsed.fontName,
      APP_FONT_NAMES,
      DEFAULT_APP_SETTINGS.fontName,
      'fontName',
    ),
    screenBackground: readOption(
      parsed.screenBackground,
      SCREEN_BACKGROUND_OPTIONS,
      DEFAULT_APP_SETTINGS.screenBackground,
      'screenBackground',
    ),
    screenBackgroundColor: readOption(
      parsed.screenBackgroundColor,
      SCREEN_BACKGROUND_COLOR_CHOICES,
      DEFAULT_APP_SETTINGS.screenBackgroundColor,
      'screenBackgroundColor',
    ),
    customScreenBackgroundColor: readCustomColor(
      parsed.customScreenBackgroundColor,
    ),
  };
}

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const [deviceLocale] = useState(getDeviceLocale);
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_APP_SETTINGS,
    locale: deviceLocale,
  }));
  const settingsRef = useRef(settings);
  const [isReady, setIsReady] = useState(false);
  const [hasPersistenceError, setHasPersistenceError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function restoreSettings() {
      try {
        const serialized = await AsyncStorage.getItem(APP_SETTINGS_STORAGE_KEY);
        const restoredSettings = parseAppSettings(serialized, deviceLocale);
        if (isMounted) {
          settingsRef.current = restoredSettings;
          setSettings(restoredSettings);
        }
      } catch (error) {
        console.error('Failed to restore mobile app settings.', error);
        if (isMounted) {
          setHasPersistenceError(true);
        }
      } finally {
        if (isMounted) {
          setIsReady(true);
        }
      }
    }

    restoreSettings();

    return () => {
      isMounted = false;
    };
  }, [deviceLocale]);

  const updateSettings = useCallback(async (updates: Partial<AppSettings>) => {
    const previousSettings = settingsRef.current;
    const nextSettings = { ...previousSettings, ...updates };
    settingsRef.current = nextSettings;
    setSettings(nextSettings);

    try {
      await AsyncStorage.setItem(
        APP_SETTINGS_STORAGE_KEY,
        JSON.stringify(nextSettings),
      );
      setHasPersistenceError(false);
    } catch (error) {
      console.error('Failed to persist mobile app settings.', error);
      setHasPersistenceError(true);
      if (settingsRef.current === nextSettings) {
        settingsRef.current = previousSettings;
        setSettings(previousSettings);
      }
    }
  }, []);

  const setThemeMode = useCallback(
    (themeMode: ThemeMode) => updateSettings({ themeMode }),
    [updateSettings],
  );
  const setLocale = useCallback(
    (locale: AppLocale) => updateSettings({ locale }),
    [updateSettings],
  );
  const setFontName = useCallback(
    (fontName: AppFontName) => updateSettings({ fontName }),
    [updateSettings],
  );
  const setScreenBackground = useCallback(
    (screenBackground: ScreenBackgroundOption) =>
      updateSettings({ screenBackground }),
    [updateSettings],
  );
  const setScreenBackgroundColor = useCallback(
    (screenBackgroundColor: ScreenBackgroundColor) =>
      updateSettings({ screenBackgroundColor }),
    [updateSettings],
  );
  const setCustomScreenBackgroundColor = useCallback(
    async (color: string) => {
      if (!/^#[\da-f]{6}$/i.test(color)) {
        console.error(
          'Rejected invalid custom screen background color.',
          color,
        );
        setHasPersistenceError(true);
        return;
      }

      await updateSettings({
        customScreenBackgroundColor: color.toUpperCase(),
      });
    },
    [updateSettings],
  );

  const value = useMemo(
    () => ({
      ...settings,
      isReady,
      hasPersistenceError,
      setThemeMode,
      setLocale,
      setFontName,
      setScreenBackground,
      setScreenBackgroundColor,
      setCustomScreenBackgroundColor,
    }),
    [
      settings,
      isReady,
      hasPersistenceError,
      setThemeMode,
      setLocale,
      setFontName,
      setScreenBackground,
      setScreenBackgroundColor,
      setCustomScreenBackgroundColor,
    ],
  );

  return (
    <AppSettingsContext.Provider value={value}>
      {children}
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings() {
  const context = useContext(AppSettingsContext);
  if (context === null) {
    throw new Error('useAppSettings must be used within AppSettingsProvider.');
  }

  return context;
}
