import { useThemeAwareAppUISettings } from './ThemeAwareAppUiProvider';
import { useThemeAwareColors } from './useThemeAwareColors';

export function useThemeAwareTypography() {
  const { getTextColor, textColor } = useThemeAwareColors();
  const { fontFamily } = useThemeAwareAppUISettings();

  return {
    color: textColor,
    fontFamily,
    getTextColor,
  } as const;
}
