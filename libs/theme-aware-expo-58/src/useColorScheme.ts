import { useColorScheme as useNativeWindColorScheme } from 'nativewind';

import { useThemeAwareAppUISettings } from './ThemeAwareAppUiProvider';
import type { ColorScheme } from './colors';

export function useColorScheme(): ColorScheme {
  const { colorScheme } = useThemeAwareAppUISettings();
  const nativeWindColorScheme = useNativeWindColorScheme().colorScheme;

  return colorScheme ?? (nativeWindColorScheme === 'dark' ? 'dark' : 'light');
}
