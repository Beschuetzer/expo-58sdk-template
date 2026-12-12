import { useColorScheme as useNativeWindColorScheme } from 'nativewind';

import { useRelationshipAppUISettings } from './ThemeAwareAppUiProvider';
import type { ColorScheme } from './colors';

export function useColorScheme(): ColorScheme {
  const { colorScheme } = useRelationshipAppUISettings();
  const nativeWindColorScheme = useNativeWindColorScheme().colorScheme;

  return colorScheme ?? (nativeWindColorScheme === 'dark' ? 'dark' : 'light');
}
