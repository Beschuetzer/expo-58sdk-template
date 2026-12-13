import { useThemeAwareColors } from 'theme-aware-expo-58';

import { APP_THEME_MODES, useAppSettings } from './appSettings';

export function useThemeMode() {
  const { themeMode, setThemeMode } = useAppSettings();
  const { colorScheme } = useThemeAwareColors();

  return {
    mode: themeMode,
    modes: APP_THEME_MODES,
    colorScheme,
    setMode: setThemeMode,
  } as const;
}
